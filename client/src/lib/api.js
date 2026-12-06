import axios from "axios";

// A single Axios instance used by the whole app.
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
});

// Request interceptor: attach the JWT (if we have one) to every request so
// protected endpoints work automatically.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("sahulat_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Response interceptor: if the token is invalid/expired, clear it so the app
// falls back to the login screen.
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem("sahulat_token");
    }
    return Promise.reject(err);
  }
);

// Helper to pull a readable message out of an Axios error.
export const errMsg = (err) =>
  err?.response?.data?.message || err?.message || "Something went wrong";

export default api;
