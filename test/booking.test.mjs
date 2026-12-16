import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, afterEach, test } from "node:test";
import { fileURLToPath } from "node:url";
import axios from "axios";
import { JSDOM } from "jsdom";
import React from "react";
import { Provider } from "react-redux";
import { createServer } from "vite";

const partial = {
    _id: "a".repeat(24), title: "Paseo", date: "2099-01-10T12:00:00Z",
    capacity: 8, availableSpots: 1, isAvailable: true, isExpired: false, price: 20,
};
const full = { ...partial, availableSpots: 0, isAvailable: false };
const expired = { ...full, _id: "c".repeat(24), date: "2000-01-01", isExpired: true };

const api = "https://example.invalid/api/v1";
const dom = new JSDOM("<!doctype html>", { url: api });
for (const key of ["window", "document", "localStorage"]) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable: true, value: dom.window[key] });
    after(() => {
        if (previous) Object.defineProperty(globalThis, key, previous);
        else delete globalThis[key];
    });
}
after(() => dom.window.close());

// React DOM detecta qué eventos del formulario admite el navegador al importar el módulo.
const { act, cleanup, fireEvent, render } = await import("@testing-library/react");
const { MemoryRouter } = await import("react-router-dom");
afterEach(cleanup);

async function setup(t, role = "user") {
    localStorage.clear();
    const token = randomUUID();
    localStorage.setItem("token", token);
    const user = { id: "e".repeat(24), role };
    localStorage.setItem("user", JSON.stringify(user));

    // Cargar el JSX y sus imports sin abrir un puerto ni leer archivos de entorno.
    const vite = await createServer({
        root: fileURLToPath(new URL("../", import.meta.url)),
        configFile: false,
        envFile: false,
        server: { middlewareMode: true, hmr: false, watch: null, ws: false },
        plugins: [{
            name: "sin-mapa-ni-canvas",
            load(id) {
                if (id.endsWith("/Mapa.jsx")) return "export default () => null";
                if (id.endsWith("/Grafica.jsx")) return "export default ({ datos }) => JSON.stringify(datos)";
            },
        }],
        optimizeDeps: { noDiscovery: true },
        define: { "import.meta.env.VITE_API_URL": JSON.stringify(api) },
    });
    t.after(() => vite.close());
    const { default: store } = await vite.ssrLoadModule("/src/redux/store.js");
    let view;
    async function show(component) {
        const { default: Page } = await vite.ssrLoadModule("/src/components/" + component + ".jsx");
        const tree = React.createElement(Provider, { store },
            React.createElement(MemoryRouter, null, React.createElement(Page)));
        await act(async () => {
            if (view) view.rerender(tree);
            else view = render(tree);
        });
        return view;
    }
    return { api, token, user, store, show };
}

test("Reservar Ahora envía una persona, actualiza el último cupo y cancelar lo libera", async (t) => {
    const { api, token, store, show } = await setup(t);
    const booking = { _id: "b".repeat(24), experience: partial, numberOfParticipants: 1, totalPrice: 20 };
    const post = t.mock.method(axios, "post", async () => ({ data: { data: booking } }));
    const patch = t.mock.method(axios, "patch", async () => ({ data: { data: booking } }));
    const get = t.mock.method(axios, "get", async url => {
        if (url === api + "/experiences") return { data: { experiences: [partial, expired] } };
        if (url === api + "/bookings/my-bookings") return { data: { data: [booking] } };
        return { data: { data: patch.mock.callCount() ? partial : full } };
    });
    t.mock.method(window, "confirm", () => true);
    const home = await show("Home");
    const stats = () => Array.from(home.container.querySelectorAll(".stat-content h3"), el => el.textContent);
    assert.deepEqual(stats(), ["2", "1"]);
    assert.ok(home.getByText("1 cupo disponible"));
    assert.ok(home.getByRole("button", { name: /Vencida/ }).disabled);
    await act(async () => fireEvent.click(home.getByRole("button", { name: /Reservar Ahora/ })));

    assert.equal(post.mock.callCount(), 1);
    const [url, body, config] = post.mock.calls[0].arguments;
    assert.equal(url, api + "/bookings");
    assert.deepEqual(body, { experienceId: partial._id, numberOfParticipants: 1 });
    assert.equal(config.headers.Authorization, "Bearer " + token);
    assert.ok(home.getByRole("button", { name: /Sin cupos/ }).disabled);
    assert.deepEqual(stats(), ["2", "0"]);

    const mine = await show("Bookings");
    await act(async () => fireEvent.click(mine.getByRole("button", { name: /Cancelar reserva/ })));
    assert.equal(patch.mock.callCount(), 1);
    assert.equal(patch.mock.calls[0].arguments[0], api + "/bookings/" + booking._id + "/cancel");
    assert.equal(patch.mock.calls[0].arguments[2].headers.Authorization, "Bearer " + token);
    assert.deepEqual(store.getState().bookingsSlice.list, []);
    assert.equal(store.getState().experienciasSlice.list[0].availableSpots, 1);
    const detail = api + "/experiences/" + partial._id;
    assert.deepEqual(get.mock.calls.map(call => call.arguments[0]), [
        api + "/experiences", detail, api + "/bookings/my-bookings", detail,
    ]);
});

test("si otro usuario ocupa el último cupo se refresca solo la experiencia afectada", async t => {
    const { api, show, store } = await setup(t);
    const get = t.mock.method(axios, "get", async url => url === api + "/experiences"
        ? { data: { experiences: [partial] } } : { data: { data: full } });
    t.mock.method(axios, "post", async () => {
        throw Object.assign(new Error(), { response: { status: 400, data: { message: "Sin capacidad" } } });
    });
    const home = await show("Home");
    await act(async () => fireEvent.click(home.getByRole("button", { name: /Reservar Ahora/ })));
    assert.equal(store.getState().bookingsSlice.error, "Sin capacidad");
    assert.ok(home.getByRole("button", { name: /Sin cupos/ }).disabled);
    assert.deepEqual(get.mock.calls.map(call => call.arguments[0]), [
        api + "/experiences", api + "/experiences/" + partial._id,
    ]);
});

test("una reserva duplicada bloquea otro intento aunque todavía haya cupos", async t => {
    const { api, show } = await setup(t);
    t.mock.method(axios, "get", async url => url === api + "/experiences"
        ? { data: { experiences: [partial] } } : { data: { data: { ...partial, hasConfirmedBooking: true } } });
    t.mock.method(axios, "post", async () => {
        throw Object.assign(new Error(), { response: { status: 409, data: { message: "Ya tienes una reserva" } } });
    });
    const home = await show("Home");
    await act(async () => fireEvent.click(home.getByRole("button", { name: /Reservar Ahora/ })));
    assert.ok(home.getByText("1 cupo disponible"));
    assert.ok(home.getByRole("button", { name: /Ya reservaste/ }).disabled);
});

test("si falla el refresco no se muestra el dato anterior ni se pierde la reserva confirmada", async t => {
    const { api, store, show } = await setup(t);
    t.mock.method(axios, "get", async url => {
        if (url === api + "/experiences") return { data: { experiences: [partial] } };
        throw new Error("Sin conexión");
    });
    t.mock.method(axios, "post", async () => ({ data: { data: { _id: "b".repeat(24) } } }));
    const home = await show("Home");
    await act(async () => fireEvent.click(home.getByRole("button", { name: /Reservar Ahora/ })));
    assert.equal(store.getState().bookingsSlice.list.length, 1);
    assert.ok(home.getByRole("button", { name: /Disponibilidad sin confirmar/ }).disabled);
    assert.equal(home.queryByText("1 cupo disponible"), null);
    assert.equal(home.container.querySelectorAll(".stat-content h3")[1].textContent, "—");
});

test("al entrar directamente en Mis Reservas se concilia una cancelación previa sin pedir experiencias", async t => {
    const { show, store, api } = await setup(t);
    const booking = { _id: "b".repeat(24), experience: partial, numberOfParticipants: 1, totalPrice: 20 };
    const patch = t.mock.method(axios, "patch", async () => {
        throw Object.assign(new Error(), { response: { status: 404, data: { message: "Reserva inexistente" } } });
    });
    const get = t.mock.method(axios, "get", async () => ({ data: { data: patch.mock.callCount() ? [] : [booking] } }));
    t.mock.method(window, "confirm", () => true);
    const mine = await show("Bookings");
    await act(async () => fireEvent.click(mine.getByRole("button", { name: /Cancelar reserva/ })));
    assert.deepEqual(store.getState().bookingsSlice.list, []);
    const path = api + "/bookings/my-bookings";
    assert.deepEqual(get.mock.calls.map(call => call.arguments[0]), [path, path]);
});

test("el vencimiento actualiza la tarjeta y las estadísticas sin recargar la página", async t => {
    const { show } = await setup(t);
    const now = Date.now();
    t.mock.timers.enable({ apis: ["Date", "setTimeout"], now });
    const exp = { ...partial, date: new Date(now + 5000).toISOString() };
    const get = t.mock.method(axios, "get", async () => ({ data: { experiences: [exp] } }));
    const home = await show("Home");
    assert.ok(home.getByText("1 cupo disponible"));
    act(() => t.mock.timers.tick(5000));
    assert.ok(home.getByRole("button", { name: /Vencida/ }).disabled);
    assert.equal(home.container.querySelectorAll(".stat-content h3")[1].textContent, "0");
    assert.equal(get.mock.callCount(), 1);
});

test("dashboard carga una sola vez y suma por mes únicamente los cupos vendibles", async t => {
    const { show, api, user } = await setup(t, "creator");
    const category = { _id: "1".repeat(24), name: "Turismo" };
    const experiences = [
        { ...partial, _id: "d".repeat(24), date: "2099-02-10", availableSpots: 2, price: 15 },
        { ...partial, category, createdAt: new Date().toISOString() },
        { ...full, _id: "f".repeat(24) }, expired,
    ];
    const get = t.mock.method(axios, "get", async url => url === api + "/categories"
        ? { data: { data: [category] } } : { data: { experiences } });
    const dashboard = await show("Dashboard");
    const stats = dashboard.container.querySelectorAll(".stat-content h3");
    assert.deepEqual(Array.from(stats, el => el.textContent), ["4", "1", "USD 50", "0"]);
    assert.ok(dashboard.getByText(/2 disponibles/));
    assert.ok(dashboard.getByText("2 cupos disponibles"));
    assert.match(dashboard.container.querySelectorAll(".chart-container")[1].textContent, /\[20,30\]/);

    const post = t.mock.method(axios, "post", async (_, data) => ({
        data: { data: { ...data, _id: "2".repeat(24), availableSpots: data.capacity, isAvailable: true } },
    }));
    const form = dashboard.container.querySelector(".form-experience");
    const values = {
        title: "Excursión", description: "Visita guiada", department: "Salto", category: category._id,
        price: "10", date: "2099-01-12T09:00", capacity: "3",
    };
    for (const [name, value] of Object.entries(values)) {
        fireEvent.change(form.elements.namedItem(name), { target: { value } });
    }
    await act(async () => fireEvent.submit(form));
    assert.equal(post.mock.callCount(), 1);
    assert.equal(post.mock.calls[0].arguments[1].category, category._id);
    assert.ok(dashboard.getByText("3 cupos disponibles"));
    assert.ok(dashboard.getByText("USD 80"));
    assert.match(dashboard.container.querySelector(".chart-container").textContent, /\[2,3\]/);
    assert.deepEqual(get.mock.calls.map(call => call.arguments[0]).sort(), [
        api + "/categories", api + "/experiences/user/" + user.id,
    ]);
});
