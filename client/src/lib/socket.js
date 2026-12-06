import { io } from "socket.io-client";

// Socket.IO server lives at the API origin (without the /api path).
const SOCKET_URL =
  (import.meta.env.VITE_API_URL || "http://localhost:5000/api").replace(/\/api\/?$/, "");

let socket = null;
let currentToken = null;

// Return a connected socket for this token, creating one only if needed.
// This is idempotent per-token, so it doesn't matter whether App or a child
// component (whose effects run first) calls it first — there's one connection.
export const ensureSocket = (token) => {
  if (!token) return null;
  if (socket && currentToken === token) return socket; // reuse existing
  if (socket) socket.disconnect(); // token changed (e.g. different user)
  currentToken = token;
  socket = io(SOCKET_URL, {
    auth: { token }, // read by the server's socket auth middleware
    transports: ["websocket", "polling"],
  });
  return socket;
};

export const getSocket = () => socket;

export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
    currentToken = null;
  }
};
