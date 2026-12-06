import { Server } from "socket.io";
import { verifyToken } from "../utils/token.js";

// Holds the single Socket.IO server instance once initialised.
let io = null;

// Initialise Socket.IO on top of the HTTP server.
// Sockets are JWT-authenticated: the client sends its token in the handshake,
// we verify it, and then join that socket to a private room named by the user's
// id. Emitting to "user:<id>" then reaches every device that user has open.
export const initSocket = (httpServer) => {
  io = new Server(httpServer, {
    cors: {
      origin: process.env.CLIENT_URL || "http://localhost:5173",
      credentials: true,
    },
  });

  // Authentication middleware — runs once per connection.
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) return next(new Error("No token"));
    try {
      const payload = verifyToken(token); // { id, role }
      socket.userId = payload.id;
      socket.role = payload.role;
      next();
    } catch {
      next(new Error("Invalid token"));
    }
  });

  io.on("connection", (socket) => {
    // Each user has their own room; we emit targeted events to it.
    socket.join(`user:${socket.userId}`);
    console.log(`🔌 socket connected: user ${socket.userId} (${socket.role})`);

    socket.on("disconnect", () => {
      console.log(`❌ socket disconnected: user ${socket.userId}`);
    });
  });

  return io;
};

// Emit an event to one specific user's room (all their open tabs/devices).
// Safe to call even if sockets aren't initialised (e.g. in the seed script).
export const emitToUser = (userId, event, payload) => {
  if (!io || !userId) return;
  io.to(`user:${userId}`).emit(event, payload);
};

export const getIO = () => io;
