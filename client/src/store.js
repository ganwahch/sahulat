import { configureStore } from "@reduxjs/toolkit";
import authReducer from "./features/auth/authSlice";

// The single Redux store. Currently holds auth state; other UI state is kept
// local to components for simplicity.
export const store = configureStore({
  reducer: {
    auth: authReducer,
  },
});
