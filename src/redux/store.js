import { combineReducers, configureStore, isFulfilled, isPending, isRejected } from "@reduxjs/toolkit";
import experienciasReducer from "./features/experiences/experienceSlice";
import userReducer, { logout } from "./features/user/userSlice";
import bookingsReducer from "./features/bookings/bookingsSlice";
import categoryReducer from "./features/categories/categorySlice";
import { api } from "../config/api";
import { loadSession, saveSession } from "./session";

const reducer = combineReducers({
  experienciasSlice: experienciasReducer,
  userSlice: userReducer,
  bookingsSlice: bookingsReducer,
  categorySlice: categoryReducer,
});

// Una respuesta iniciada antes de cerrar sesión no debe repoblar el estado de otro usuario.
const sessionMiddleware = ({ getState }) => {
  const pending = new Set();
  return next => action => {
    if (isPending(action)) pending.add(action.meta.requestId);
    if ((isFulfilled(action) || isRejected(action)) && !pending.delete(action.meta.requestId)) return;
    if (logout.match(action)) pending.clear();

    const previous = getState().userSlice;
    const result = next(action);
    const current = getState().userSlice;
    if (previous.token !== current.token || previous.user !== current.user) saveSession(current);
    return result;
  };
};

const store = configureStore({
  reducer: (state, action) => reducer(logout.match(action) ? undefined : state, action),
  preloadedState: { userSlice: loadSession() },
  middleware: getDefault => getDefault().concat(sessionMiddleware),
});

api.interceptors.response.use(undefined, error => {
  const token = store.getState().userSlice.token;
  const sent = error.config?.headers?.Authorization;
  if (error.response?.status === 401 && token && sent === `Bearer ${token}`) {
    store.dispatch(logout());
  }
  return Promise.reject(error);
});

export default store;
