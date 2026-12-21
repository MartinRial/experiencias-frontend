import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";

test("el servicio usa el token vigente y nunca envía una solicitud sin sesión", async t => {
    const previous = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
    let token;
    Object.defineProperty(globalThis, "localStorage", {
        configurable: true,
        value: { getItem: key => key === "token" ? token : null },
    });
    t.after(() => {
        if (previous) Object.defineProperty(globalThis, "localStorage", previous);
        else delete globalThis.localStorage;
    });

    const baseURL = "https://example.invalid/api/v1";
    const vite = await createServer({
        root: fileURLToPath(new URL("../", import.meta.url)),
        configFile: false, envFile: false,
        server: { middlewareMode: true, hmr: false, watch: null, ws: false },
        optimizeDeps: { noDiscovery: true },
        define: { "import.meta.env.VITE_API_URL": JSON.stringify(baseURL) },
    });
    t.after(() => vite.close());
    const { uploadImage, deleteImage } = await vite.ssrLoadModule("/src/services/imageService.mjs");
    const { api } = await vite.ssrLoadModule("/src/config/api.js");
    const publicId = "experiencias_uy/creador/foto";
    const requests = [];
    api.defaults.adapter = async config => {
        requests.push(config);
        return { data: { public_id: publicId } };
    };
    await assert.rejects(uploadImage("imagen"), /sesión/);
    await assert.rejects(deleteImage(publicId), /sesión/);
    assert.equal(requests.length, 0);

    token = randomUUID();
    const result = await uploadImage("imagen");
    assert.equal(api.getUri(requests[0]), baseURL + "/images");
    assert.equal(requests[0].method, "post");
    assert.equal(requests[0].headers.Authorization, "Bearer " + token);
    assert.deepEqual(JSON.parse(requests[0].data), { file: "imagen" });

    token = randomUUID();
    await deleteImage(result.public_id);
    assert.equal(api.getUri(requests[1]), baseURL + "/images/" + encodeURIComponent(publicId));
    assert.equal(requests[1].method, "delete");
    assert.equal(requests[1].headers.Authorization, "Bearer " + token);
});
