import { configureStore } from "@reduxjs/toolkit";
import uiReducer from "../features/ui/uiSlice";

export function createAppStore(preloadedState) {
  return configureStore({
    reducer: { ui: uiReducer },
    preloadedState,
  });
}