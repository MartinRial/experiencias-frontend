import { api, authHeaders } from "../config/api";

export const getExperienciasService = () =>
  api.get("/experiences", { headers: authHeaders() });

export const getExperienciaService = id =>
  api.get(`/experiences/${id}`, { headers: authHeaders() });

export const getExperienciasByUserService = userId =>
  api.get(`/experiences/user/${userId}`, { headers: authHeaders() });

export const addExperienciaService = data =>
  api.post("/experiences", data, { headers: authHeaders() });

export const updateExperienciaService = (id, data) =>
  api.put(`/experiences/${id}`, data, { headers: authHeaders() });

export const deleteExperienciaService = id =>
  api.delete(`/experiences/${id}`, { headers: authHeaders() });
