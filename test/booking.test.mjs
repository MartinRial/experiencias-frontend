import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { configureStore } from "@reduxjs/toolkit";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import axios from "axios";
import { JSDOM } from "jsdom";
import React from "react";
import { Provider } from "react-redux";
import { createServer } from "vite";

test("Reservar Ahora envía el identificador y una persona a través de Redux y Axios", async (t) => {
    const api = "https://example.invalid/api/v1";
    const dom = new JSDOM("<!doctype html>", { url: api });
    for (const key of ["window", "document", "localStorage"]) {
        const previous = Object.getOwnPropertyDescriptor(globalThis, key);
        Object.defineProperty(globalThis, key, { configurable: true, value: dom.window[key] });
        t.after(() => {
            if (previous) Object.defineProperty(globalThis, key, previous);
            else delete globalThis[key];
        });
    }
    const token = randomUUID();
    localStorage.setItem("token", token);
    const post = t.mock.method(axios, "post", async () => ({ data: { data: {} } }));
    t.mock.method(axios, "get", async () => ({ data: { experiences: [] } }));

    // Cargar el JSX y sus imports sin abrir un puerto ni leer archivos de entorno.
    const vite = await createServer({
        root: fileURLToPath(new URL("../", import.meta.url)),
        configFile: false,
        envFile: false,
        server: { middlewareMode: true, hmr: false, watch: null, ws: false },
        optimizeDeps: { noDiscovery: true },
        define: { "import.meta.env.VITE_API_URL": JSON.stringify(api) },
    });
    try {
        const { default: ExperienceList } = await vite.ssrLoadModule("/src/components/ExperienceList.jsx");
        const state = { userSlice: { user: { role: "user" } }, bookingsSlice: {}, experienciasSlice: {} };
        const store = configureStore({ reducer: () => state });
        const experience = { _id: "a".repeat(24), capacity: 2, title: "Paseo", date: "2099-01-01" };
        const list = React.createElement(ExperienceList, { showAll: true, experiences: [experience] });
        const view = render(React.createElement(Provider, { store }, list));
        await act(async () => {
            fireEvent.click(view.getByRole("button", { name: /Reservar Ahora/ }));
        });

        assert.equal(post.mock.callCount(), 1);
        const [url, body, config] = post.mock.calls[0].arguments;
        assert.equal(url, api + "/bookings");
        assert.deepEqual(body, { experienceId: experience._id, numberOfParticipants: 1 });
        assert.equal(config.headers.Authorization, "Bearer " + token);
    } finally {
        cleanup();
        await vite.close();
        dom.window.close();
    }
});
