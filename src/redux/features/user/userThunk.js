import { createAsyncThunk } from "@reduxjs/toolkit";
import { loginService, registerService, upgradePlanService } from "../../../services/userServices";

function sessionRequest(name, service) {
  return createAsyncThunk(name, async (data, { rejectWithValue }) => {
    try {
      const { data: { token, user } } = await service(data);
      if (!token || !user?.id || !["user", "creator"].includes(user.role)) {
        return rejectWithValue("Respuesta de sesión inválida");
      }
      return { token, user };
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || "No se pudo completar la operación");
    }
  });
}

export const loginUserThunk = sessionRequest("user/login", loginService);
export const registerUserThunk = sessionRequest("user/register", registerService);
export const upgradePlanThunk = sessionRequest("user/upgradePlan", upgradePlanService);
