import axios from "axios";

export const API_URL = import.meta.env.VITE_API_URL?.trim().replace(/\/+$/, "");
if (!API_URL) throw new Error("Falta configurar VITE_API_URL");

export const api = axios.create({ baseURL: API_URL, timeout: 15000 });

export function authHeaders() {
  const token = localStorage.getItem("token");
  if (!token) throw new Error("Iniciá sesión para continuar");
  return { Authorization: `Bearer ${token}` };
}
