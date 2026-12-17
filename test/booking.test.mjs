import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, afterEach, test } from "node:test";
import { fileURLToPath } from "node:url";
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

const baseURL = "https://example.invalid/api/v1";
const dom = new JSDOM("<!doctype html>", { url: baseURL });
for (const key of ["window", "document", "localStorage", "FileReader"]) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable: true, value: dom.window[key] });
    after(() => {
        if (previous) Object.defineProperty(globalThis, key, previous);
        else delete globalThis[key];
    });
}
after(() => dom.window.close());

// React DOM detecta qué eventos del formulario admite el navegador al importar el módulo.
const { act, cleanup, fireEvent, render, waitFor } = await import("@testing-library/react");
const { MemoryRouter } = await import("react-router-dom");
afterEach(cleanup);

function testToken(exp = Math.floor(Date.now() / 1000) + 3600) {
    return ["test", Buffer.from(JSON.stringify({ exp })).toString("base64url"), randomUUID()].join(".");
}

async function setup(t, role = "user") {
    localStorage.clear();
    const token = testToken();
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
        define: { "import.meta.env.VITE_API_URL": JSON.stringify(baseURL + "/") },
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
    const { api } = await vite.ssrLoadModule("/src/config/api.js");
    assert.equal(api.defaults.baseURL, baseURL);
    api.defaults.adapter = async () => { throw new Error("Solicitud sin simular"); };
    return { api, token, user, store, show, vite };
}

test("Home muestra primero las experiencias con imágenes y conserva el orden de cada grupo", async t => {
    const { api, show } = await setup(t);
    const experiences = [
        { ...partial, _id: "a".repeat(24), title: "Sin foto A", images: [] },
        { ...partial, _id: "b".repeat(24), title: "Con foto A", images: ["https://example.invalid/a.webp"] },
        { ...partial, _id: "c".repeat(24), title: "Sin foto B", images: [] },
        { ...partial, _id: "d".repeat(24), title: "Con foto B", images: ["https://example.invalid/b.webp"] },
    ];
    t.mock.method(api, "get", async url => {
        assert.equal(url, "/experiences");
        return { data: { experiences } };
    });

    const home = await show("Home");
    await waitFor(() => assert.deepEqual(
        Array.from(home.container.querySelectorAll(".exp-title"), title => title.textContent),
        ["Con foto A", "Con foto B", "Sin foto A", "Sin foto B"]
    ));
});

test("al publicar, solo envía la imagen después de subirla y la conserva en la experiencia", async t => {
    const { api, store, show } = await setup(t, "creator");
    const category = { _id: "f".repeat(24), name: "Aventura" };
    const image = {
        secure_url: "https://res.cloudinary.com/test/image/upload/experiencias_uy/test.webp",
        public_id: "experiencias_uy/test",
    };
    const posts = [];
    t.mock.method(api, "get", async url => {
        assert.equal(url, "/categories");
        return { data: { data: [category] } };
    });
    t.mock.method(api, "post", async (url, body) => {
        posts.push({ url, body });
        if (url === "/images") return { data: image };
        if (url === "/experiences") {
            return { data: { success: true, data: { _id: "a".repeat(24), ...body, category } } };
        }
        throw new Error(`Solicitud inesperada: ${url}`);
    });

    const form = await show("AddExperience");
    await waitFor(() => assert.equal(form.getByLabelText(/Categoría/).options.length, 2));
    fireEvent.change(form.getByLabelText(/Título/), { target: { value: "Paseo con foto" } });
    fireEvent.change(form.getByLabelText(/Descripción/), { target: { value: "Una salida de prueba con imagen." } });
    fireEvent.change(form.getByLabelText(/Departamento/), {
        target: { value: form.getByLabelText(/Departamento/).options[1].value },
    });
    fireEvent.change(form.getByLabelText(/Precio/), { target: { value: "25" } });
    fireEvent.change(form.getByLabelText(/Fecha y hora/), { target: { value: "2099-01-10T12:00" } });
    fireEvent.change(form.getByLabelText(/Capacidad/), { target: { value: "4" } });
    fireEvent.change(form.getByLabelText(/Categoría/), { target: { value: category._id } });
    fireEvent.change(form.getByLabelText("Seleccionar imagen"), {
        target: { files: [new window.File(["foto"], "paseo.jpg", { type: "image/jpeg" })] },
    });
    await waitFor(() => assert.ok(form.container.querySelector(".upload-preview img")));

    const publish = form.getByRole("button", { name: "Publicar experiencia" });
    assert.equal(publish.disabled, true);
    assert.equal(posts.some(request => request.url === "/experiences"), false);

    await act(async () => fireEvent.click(form.getByRole("button", { name: "Subir Imagen" })));
    await waitFor(() => assert.ok(form.container.querySelector(".images-preview img")));
    assert.equal(publish.disabled, false);
    await act(async () => fireEvent.click(publish));

    const upload = posts.find(request => request.url === "/images");
    const create = posts.find(request => request.url === "/experiences");
    assert.match(upload.body.file, /^data:image\/jpeg;base64,/);
    assert.deepEqual(create.body.images, [image.secure_url]);
    assert.deepEqual(store.getState().experienciasSlice.ownList[0].images, [image.secure_url]);
});

test("Reservar Ahora envía una persona, actualiza el último cupo y cancelar lo libera", async (t) => {
    const { api, token, store, show } = await setup(t);
    const booking = { _id: "b".repeat(24), experience: partial, numberOfParticipants: 1, totalPrice: 20 };
    const post = t.mock.method(api, "post", async () => ({ data: { data: booking } }));
    const patch = t.mock.method(api, "patch", async () => ({ data: { data: booking } }));
    const get = t.mock.method(api, "get", async url => {
        if (url === "/experiences") return { data: { experiences: [partial, expired] } };
        if (url === "/bookings/my-bookings") return { data: { data: [booking] } };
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
    assert.equal(url, "/bookings");
    assert.deepEqual(body, { experienceId: partial._id, numberOfParticipants: 1 });
    assert.equal(config.headers.Authorization, "Bearer " + token);
    assert.ok(home.getByRole("button", { name: /Sin cupos/ }).disabled);
    assert.deepEqual(stats(), ["2", "0"]);

    const mine = await show("Bookings");
    await act(async () => fireEvent.click(mine.getByRole("button", { name: /Cancelar reserva/ })));
    assert.equal(patch.mock.callCount(), 1);
    assert.equal(patch.mock.calls[0].arguments[0], "/bookings/" + booking._id + "/cancel");
    assert.equal(patch.mock.calls[0].arguments[2].headers.Authorization, "Bearer " + token);
    assert.deepEqual(store.getState().bookingsSlice.list, []);
    assert.equal(store.getState().experienciasSlice.list[0].availableSpots, 1);
    const detail = "/experiences/" + partial._id;
    assert.deepEqual(get.mock.calls.map(call => call.arguments[0]), [
        "/experiences", detail, "/bookings/my-bookings", detail,
    ]);
});

test("cambiar de plan sustituye el usuario y el token en Redux, almacenamiento y peticiones", async t => {
    const { store, api, vite, user, token } = await setup(t, "creator");
    const { upgradePlanThunk } = await vite.ssrLoadModule("/src/redux/features/user/userThunk.js");
    const { getExperienciasByUserThunk } = await vite.ssrLoadModule("/src/redux/features/experiences/experienceThunk.js");
    const updated = { token: testToken(), user: { ...user, plan: "premium" } };
    const requests = [];
    api.defaults.adapter = async config => {
        requests.push(config);
        return { data: config.method === "patch" ? updated : { experiences: [] } };
    };
    await store.dispatch(upgradePlanThunk()).unwrap();
    assert.equal(store.getState().userSlice.token, updated.token);
    assert.equal(localStorage.getItem("token"), updated.token);
    assert.equal(JSON.parse(localStorage.getItem("user")).plan, "premium");
    await store.dispatch(getExperienciasByUserThunk()).unwrap();
    assert.equal(requests[0].headers.Authorization, "Bearer " + token);
    assert.equal(requests[1].headers.Authorization, "Bearer " + updated.token);
});

test("un 401 de la sesión activa limpia las listas privadas y un 401 antiguo no afecta a la nueva", async t => {
    const { store, api, vite, token, user } = await setup(t);
    const { getExperienciasThunk } = await vite.ssrLoadModule("/src/redux/features/experiences/experienceThunk.js");
    const { getMyBookingsThunk } = await vite.ssrLoadModule("/src/redux/features/bookings/bookingThunk.js");
    const { loginUserThunk } = await vite.ssrLoadModule("/src/redux/features/user/userThunk.js");
    const { deleteImage } = await vite.ssrLoadModule("/src/services/imageService.mjs");
    api.defaults.adapter = async config => {
        if (config.url === "/experiences") return { data: { experiences: [partial] } };
        if (config.url === "/bookings/my-bookings") return { data: { data: [{ _id: "b".repeat(24) }] } };
        if (config.url === "/login") return { data: { token: testToken(), user } };
        throw Object.assign(new Error("401"), { config, response: { status: 401 } });
    };
    await store.dispatch(getExperienciasThunk()).unwrap();
    await store.dispatch(getMyBookingsThunk()).unwrap();
    assert.equal(store.getState().bookingsSlice.list.length, 1);
    await assert.rejects(deleteImage("test"));
    assert.equal(store.getState().userSlice.user, null);
    assert.deepEqual(store.getState().bookingsSlice.list, []);
    assert.deepEqual(store.getState().experienciasSlice.list, []);
    assert.equal(localStorage.getItem("token"), null);
    assert.equal(localStorage.getItem("user"), null);

    const next = await store.dispatch(loginUserThunk({})).unwrap();
    await assert.rejects(api.get("/experiences/test", { headers: { Authorization: "Bearer " + token } }));
    assert.equal(store.getState().userSlice.token, next.token);
});

test("catálogo y experiencias propias permanecen separados incluso al cerrar sesión con una carga pendiente", async t => {
    const { store, api, vite } = await setup(t, "creator");
    const { getExperienciasThunk, getExperienciasByUserThunk } =
        await vite.ssrLoadModule("/src/redux/features/experiences/experienceThunk.js");
    const { logout } = await vite.ssrLoadModule("/src/redux/features/user/userSlice.js");
    const { loginUserThunk } = await vite.ssrLoadModule("/src/redux/features/user/userThunk.js");
    const get = t.mock.method(api, "get", async url => ({
        data: { experiences: url === "/experiences" ? [partial, expired] : [partial] },
    }));
    await store.dispatch(getExperienciasThunk()).unwrap();
    await store.dispatch(getExperienciasByUserThunk()).unwrap();
    assert.equal(store.getState().experienciasSlice.list.length, 2);
    assert.equal(store.getState().experienciasSlice.ownList.length, 1);
    const pending = Promise.withResolvers();
    get.mock.mockImplementation(() => pending.promise);
    const late = store.dispatch(getExperienciasByUserThunk());
    store.dispatch(logout());
    assert.deepEqual(store.getState().experienciasSlice.ownList, []);
    const next = { token: testToken(), user: { id: "9".repeat(24), role: "user" } };
    t.mock.method(api, "post", async () => ({ data: next }));
    await store.dispatch(loginUserThunk({})).unwrap();
    pending.resolve({ data: { experiences: [partial] } });
    await late;
    assert.equal(store.getState().userSlice.user.id, next.user.id);
    assert.deepEqual(store.getState().experienciasSlice.ownList, []);
    assert.deepEqual(store.getState().experienciasSlice.list, []);
});

test("una sesión vencida o dañada no se restaura al recargar", async t => {
    const { vite } = await setup(t);
    const { loadSession } = await vite.ssrLoadModule("/src/redux/session.js");
    assert.ok(loadSession().user);
    localStorage.setItem("token", testToken(1));
    assert.equal(loadSession(), undefined);
    assert.equal(localStorage.getItem("user"), null);
    localStorage.setItem("token", testToken());
    localStorage.setItem("user", "{");
    assert.equal(loadSession(), undefined);
    assert.equal(localStorage.getItem("token"), null);
});

test("dos imágenes mantienen su identificador y un borrado fallido conserva la miniatura", async t => {
    const { show, api } = await setup(t, "creator");
    t.mock.method(api, "get", async () => ({ data: { data: [], experiences: [] } }));
    let n = 0;
    t.mock.method(api, "post", async () => {
        n++;
        return { data: { public_id: "test/" + n, secure_url: "https://example.invalid/" + n } };
    });
    const del = t.mock.method(api, "delete", async () => { throw new Error("conflicto"); });
    const view = await show("Dashboard");
    const input = view.container.querySelector("input[type=file]");
    for (const name of ["uno", "dos"]) {
        fireEvent.change(input, { target: { files: [new window.File([name], name + ".png", { type: "image/png" })] } });
        const upload = view.getByRole("button", { name: "Subir Imagen" });
        await waitFor(() => assert.equal(upload.disabled, false), { container: view.container });
        await act(async () => fireEvent.click(upload));
    }
    const remove = () => view.getAllByRole("button", { name: "Eliminar imagen" });
    assert.equal(remove().length, 2);
    await act(async () => fireEvent.click(remove()[0]));
    assert.equal(del.mock.calls[0].arguments[0], "/images/test%2F1");
    assert.equal(remove().length, 2);
    del.mock.mockImplementation(async () => ({ data: {} }));
    await act(async () => fireEvent.click(remove()[0]));
    assert.equal(remove().length, 1);
    assert.equal(view.getByAltText("Preview").src, "https://example.invalid/2");
});

test("si otro usuario ocupa el último cupo se refresca solo la experiencia afectada", async t => {
    const { api, show, store } = await setup(t);
    const get = t.mock.method(api, "get", async url => url === "/experiences"
        ? { data: { experiences: [partial] } } : { data: { data: full } });
    t.mock.method(api, "post", async () => {
        throw Object.assign(new Error(), { response: { status: 400, data: { message: "Sin capacidad" } } });
    });
    const home = await show("Home");
    await act(async () => fireEvent.click(home.getByRole("button", { name: /Reservar Ahora/ })));
    assert.equal(store.getState().bookingsSlice.error, "Sin capacidad");
    assert.ok(home.getByRole("button", { name: /Sin cupos/ }).disabled);
    assert.deepEqual(get.mock.calls.map(call => call.arguments[0]), [
        "/experiences", "/experiences/" + partial._id,
    ]);
});

test("una reserva duplicada bloquea otro intento aunque todavía haya cupos", async t => {
    const { api, show } = await setup(t);
    t.mock.method(api, "get", async url => url === "/experiences"
        ? { data: { experiences: [partial] } } : { data: { data: { ...partial, hasConfirmedBooking: true } } });
    t.mock.method(api, "post", async () => {
        throw Object.assign(new Error(), { response: { status: 409, data: { message: "Ya tienes una reserva" } } });
    });
    const home = await show("Home");
    await act(async () => fireEvent.click(home.getByRole("button", { name: /Reservar Ahora/ })));
    assert.ok(home.getByText("1 cupo disponible"));
    assert.ok(home.getByRole("button", { name: /Ya reservaste/ }).disabled);
});

test("si falla el refresco no se muestra el dato anterior ni se pierde la reserva confirmada", async t => {
    const { api, store, show } = await setup(t);
    t.mock.method(api, "get", async url => {
        if (url === "/experiences") return { data: { experiences: [partial] } };
        throw new Error("Sin conexión");
    });
    t.mock.method(api, "post", async () => ({ data: { data: { _id: "b".repeat(24) } } }));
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
    const patch = t.mock.method(api, "patch", async () => {
        throw Object.assign(new Error(), { response: { status: 404, data: { message: "Reserva inexistente" } } });
    });
    const get = t.mock.method(api, "get", async () => ({ data: { data: patch.mock.callCount() ? [] : [booking] } }));
    t.mock.method(window, "confirm", () => true);
    const mine = await show("Bookings");
    await act(async () => fireEvent.click(mine.getByRole("button", { name: /Cancelar reserva/ })));
    assert.deepEqual(store.getState().bookingsSlice.list, []);
    const path = "/bookings/my-bookings";
    assert.deepEqual(get.mock.calls.map(call => call.arguments[0]), [path, path]);
});

test("el vencimiento actualiza la tarjeta y las estadísticas sin recargar la página", async t => {
    const { show, api } = await setup(t);
    const now = Date.now();
    t.mock.timers.enable({ apis: ["Date", "setTimeout"], now });
    const exp = { ...partial, date: new Date(now + 5000).toISOString() };
    const get = t.mock.method(api, "get", async () => ({ data: { experiences: [exp] } }));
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
    const get = t.mock.method(api, "get", async url => url === "/categories"
        ? { data: { data: [category] } } : { data: { experiences } });
    const dashboard = await show("Dashboard");
    const stats = dashboard.container.querySelectorAll(".stat-content h3");
    assert.deepEqual(Array.from(stats, el => el.textContent), ["4", "1", "USD 50", "0"]);
    assert.ok(dashboard.getByText(/2 disponibles/));
    assert.ok(dashboard.getByText("2 cupos disponibles"));
    assert.match(dashboard.container.querySelectorAll(".chart-container")[1].textContent, /\[20,30\]/);

    const post = t.mock.method(api, "post", async (_, data) => ({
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
        "/categories", "/experiences/user/" + user.id,
    ]);
});
