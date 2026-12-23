import { createSlice } from "@reduxjs/toolkit";

const allowedDensities = new Set(["comfortable", "compact"]);

const uiSlice = createSlice({
  name: "ui",
  initialState: { tableDensity: "comfortable" },
  reducers: {
    setTableDensity(state, action) {
      if (allowedDensities.has(action.payload)) {
        state.tableDensity = action.payload;
      }
    },
  },
});

export const { setTableDensity } = uiSlice.actions;
export const selectTableDensity = (state) => state.ui?.tableDensity || "comfortable";
export default uiSlice.reducer;
