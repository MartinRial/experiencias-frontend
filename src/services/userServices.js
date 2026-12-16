import { api, authHeaders } from "../config/api";

export const loginService = credentials => api.post("/login", credentials);
export const registerService = data => api.post("/signup", data);
export const upgradePlanService = () =>
  api.patch("/users/update-plan", {}, { headers: authHeaders() });
