// src/redux/features/bookings/bookingThunk.js
import { createAsyncThunk } from "@reduxjs/toolkit";
import { refreshExperience } from "../experiences/experienceThunk";
import {
  cancelBookingService,
  createBookingService,
  getMyBookingsService,
} from "../../../services/bookingServices";

//  Crear reserva
export const createBookingThunk = createAsyncThunk(
  "bookings/create",
  async (reserva, { dispatch, rejectWithValue }) => {
    try {
      const response = await createBookingService(reserva);
      await dispatch(refreshExperience(reserva.experienceId));
      return response.data.data;
    } catch (error) {
      if ([400, 404, 409].includes(error.response?.status)) {
        await dispatch(refreshExperience(reserva.experienceId));
      }
      return rejectWithValue(
        error.response?.data?.message || "Error al crear la reserva"
      );
    }
  }
);

//  Obtener reservas del usuario
export const getMyBookingsThunk = createAsyncThunk(
  "bookings/getMyBookings",
  async (_, { rejectWithValue }) => {
    try {
      const response = await getMyBookingsService();
      return response.data.data || [];
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || "Error al obtener reservas"
      );
    }
  }
);

export const cancelBookingThunk = createAsyncThunk(
  "bookings/cancel",
  async (booking, { dispatch, rejectWithValue }) => {
    try {
      await cancelBookingService(booking._id);
      await dispatch(refreshExperience(booking.experience?._id));
      return booking._id;
    } catch (error) {
      if ([404, 409].includes(error.response?.status)) {
        await dispatch(getMyBookingsThunk());
        await dispatch(refreshExperience(booking.experience?._id));
      }
      return rejectWithValue(error.response?.data?.message || "Error al cancelar la reserva");
    }
  }
);
