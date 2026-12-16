import { api, authHeaders } from "../config/api";

export const createBookingService = data =>
  api.post("/bookings", data, { headers: authHeaders() });

export const getMyBookingsService = () =>
  api.get("/bookings/my-bookings", { headers: authHeaders() });

export const cancelBookingService = id =>
  api.patch(`/bookings/${id}/cancel`, {}, { headers: authHeaders() });
