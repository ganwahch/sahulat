import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import api from "../../lib/api";

// --- Async thunks (talk to the backend) ---

export const loginUser = createAsyncThunk("auth/login", async (creds, thunk) => {
  try {
    const { data } = await api.post("/auth/login", creds);
    return data; // { token, user }
  } catch (err) {
    return thunk.rejectWithValue(err.response?.data?.message || "Login failed");
  }
});

export const registerUser = createAsyncThunk("auth/register", async (body, thunk) => {
  try {
    const { data } = await api.post("/auth/register", body);
    return data;
  } catch (err) {
    return thunk.rejectWithValue(err.response?.data?.message || "Register failed");
  }
});

// Restore the user from a saved token on page refresh.
export const loadUser = createAsyncThunk("auth/load", async (_, thunk) => {
  try {
    const { data } = await api.get("/auth/me");
    return data.user;
  } catch {
    return thunk.rejectWithValue(null);
  }
});

const token = localStorage.getItem("sahulat_token");

const authSlice = createSlice({
  name: "auth",
  initialState: {
    token: token || null,
    user: null,
    status: "idle",
    error: null,
    booted: false, // becomes true once we've tried to restore the session
  },
  reducers: {
    logout(state) {
      state.user = null;
      state.token = null;
      localStorage.removeItem("sahulat_token");
    },
    // Keep the user's wallet balance in sync after a payment without a refetch.
    setWalletBalance(state, action) {
      if (state.user) state.user.walletBalance = action.payload;
    },
  },
  extraReducers: (builder) => {
    const authed = (state, action) => {
      state.status = "succeeded";
      state.user = action.payload.user;
      state.token = action.payload.token;
      localStorage.setItem("sahulat_token", action.payload.token);
    };
    builder
      .addCase(loginUser.pending, (s) => { s.status = "loading"; s.error = null; })
      .addCase(loginUser.fulfilled, authed)
      .addCase(loginUser.rejected, (s, a) => { s.status = "failed"; s.error = a.payload; })
      .addCase(registerUser.pending, (s) => { s.status = "loading"; s.error = null; })
      .addCase(registerUser.fulfilled, authed)
      .addCase(registerUser.rejected, (s, a) => { s.status = "failed"; s.error = a.payload; })
      .addCase(loadUser.fulfilled, (s, a) => { s.user = a.payload; s.booted = true; })
      .addCase(loadUser.rejected, (s) => { s.user = null; s.token = null; s.booted = true; });
  },
});

export const { logout, setWalletBalance } = authSlice.actions;
export default authSlice.reducer;
