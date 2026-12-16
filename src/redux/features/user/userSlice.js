import { createSlice, isAnyOf } from "@reduxjs/toolkit";
import { loginUserThunk, registerUserThunk, upgradePlanThunk } from "./userThunk";

const initialState = { token: null, user: null, loading: false, error: null };
const requests = [loginUserThunk, registerUserThunk, upgradePlanThunk];

const userSlice = createSlice({
  name: "userSlice",
  initialState,
  reducers: {
    logout: () => initialState,
  },
  extraReducers: builder => {
    builder
      .addMatcher(isAnyOf(...requests.map(request => request.pending)), state => {
        state.loading = true;
        state.error = null;
      })
      .addMatcher(isAnyOf(...requests.map(request => request.fulfilled)), (state, action) => {
        state.loading = false;
        state.token = action.payload.token;
        state.user = action.payload.user;
      })
      .addMatcher(isAnyOf(...requests.map(request => request.rejected)), (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export const { logout } = userSlice.actions;
export default userSlice.reducer;
