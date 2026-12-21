import { api, authHeaders } from "../config/api";

export async function uploadImage(base64) {
    const response = await api.post("/images", { file: base64 }, { headers: authHeaders(), timeout: 60000 });
    return response.data;
}

export async function deleteImage(publicId) {
    const response = await api.delete(`/images/${encodeURIComponent(publicId)}`, { headers: authHeaders() });
    return response.data;
}
