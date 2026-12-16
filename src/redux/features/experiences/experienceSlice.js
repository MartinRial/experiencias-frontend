import { createSlice, isAnyOf } from "@reduxjs/toolkit";
import {
  getExperienciasThunk,
  refreshExperience,
  getExperienciasByUserThunk,
  addExperienciaThunk,
  updateExperienciaThunk,
  deleteExperienciaThunk,
} from "./experienceThunk";

const normalizeExp = exp => ({
  ...exp,
  id: exp.id ?? exp._id,
  images: Array.isArray(exp.images) ? exp.images : [],
});

const ownRequests = [
  getExperienciasByUserThunk, addExperienciaThunk, updateExperienciaThunk, deleteExperienciaThunk,
];

const experienciasSlice = createSlice({
  name: "experienciasSlice",
  initialState: {
    list: [], loading: false, error: null,
    ownList: [], ownLoading: false, ownError: null,
  },
  reducers: {},
  extraReducers: builder => {
    builder
      .addCase(getExperienciasThunk.pending, state => {
        state.loading = true;
        state.error = null;
      })
      .addCase(getExperienciasThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.list = action.payload.map(normalizeExp);
      })
      .addCase(getExperienciasThunk.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(refreshExperience.fulfilled, (state, action) => {
        const index = state.list.findIndex(exp => exp.id === action.meta.arg);
        if (index !== -1) state.list[index] = normalizeExp(action.payload);
      })
      .addCase(refreshExperience.rejected, (state, action) => {
        const id = action.meta.arg;
        if (action.payload === 404) {
          state.list = state.list.filter(exp => exp.id !== id);
          return;
        }
        const exp = state.list.find(item => item.id === id);
        if (exp) {
          exp.isAvailable = false;
          exp.availableSpots = null;
        }
      })
      .addCase(getExperienciasByUserThunk.fulfilled, (state, action) => {
        state.ownList = action.payload.map(normalizeExp);
      })
      .addCase(getExperienciasByUserThunk.rejected, (state, action) => {
        state.ownError = action.payload;
      })
      .addCase(addExperienciaThunk.fulfilled, (state, action) => {
        state.ownList.unshift(normalizeExp(action.payload));
      })
      .addCase(updateExperienciaThunk.fulfilled, (state, action) => {
        const updated = normalizeExp(action.payload);
        const index = state.ownList.findIndex(exp => exp.id === updated.id);
        if (index !== -1) state.ownList[index] = updated;
      })
      .addCase(deleteExperienciaThunk.fulfilled, (state, action) => {
        state.ownList = state.ownList.filter(exp => exp.id !== action.payload);
      })
      .addMatcher(isAnyOf(...ownRequests.map(request => request.pending)), state => {
        state.ownLoading = true;
        state.ownError = null;
      })
      .addMatcher(isAnyOf(...ownRequests.map(request => request.settled)), state => {
        state.ownLoading = false;
      });
  },
});

export default experienciasSlice.reducer;
