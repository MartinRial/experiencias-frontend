import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { registerHooks } from "node:module";
import { test } from "node:test";

// Sustituir solo la configuración de Vite para ejecutar el servicio en Node sin cargar .env.
const api = "https://example.invalid/api/v1";
const hooks = registerHooks({
    resolve(specifier, context, nextResolve) {
        if (specifier === "../config/api") {
            return { shortCircuit: true, url: `data:text/javascript,export const API_URL = "${api}"` };
        }
        return nextResolve(specifier, context);
    },
});
const { uploadImage, deleteImage } = await import("../src/services/imageService.mjs");
hooks.deregister();

test("el servicio usa el token vigente y nunca envía una solicitud sin sesión", async (t) => {
    const previous = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
    let token;
    Object.defineProperty(globalThis, "localStorage", {
        configurable: true,
        value: { getItem: (key) => key === "token" ? token : null },
    });
    t.after(() => {
        if (previous) Object.defineProperty(globalThis, "localStorage", previous);
        else delete globalThis.localStorage;
    });
    const publicId = "experiencias_uy/creador/foto";
    const fetch = t.mock.method(globalThis, "fetch", async () => ({
        ok: true, json: async () => ({ public_id: publicId }),
    }));

    await assert.rejects(uploadImage("imagen"), /sesión/);
    await assert.rejects(deleteImage(publicId), /sesión/);
    assert.equal(fetch.mock.callCount(), 0);

    token = randomUUID();
    const result = await uploadImage("imagen");
    assert.deepEqual(fetch.mock.calls[0].arguments, [api + "/images", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ file: "imagen" }),
    }]);

    token = randomUUID();
    await deleteImage(result.public_id);
    assert.deepEqual(fetch.mock.calls[1].arguments, [api + "/images/" + encodeURIComponent(publicId), {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
    }]);
});
