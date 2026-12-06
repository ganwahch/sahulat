import "dotenv/config";
import express from "express";
import http from "http";
import cors from "cors";
import morgan from "morgan";
import path from "path";
import { fileURLToPath } from "url";

import { connectDB } from "./config/db.js";
import { initSocket } from "./config/socket.js";
import apiRoutes from "./routes/index.js";
import { notFound, errorHandler } from "./middleware/error.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// --- Global middleware ---
app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    credentials: true,
  })
);
app.use(express.json()); // parse JSON request bodies
app.use(express.urlencoded({ extended: true })); // parse form-encoded bodies
if (process.env.NODE_ENV !== "production") app.use(morgan("dev")); // request logging

// Serve uploaded files statically so document URLs like /uploads/x.pdf open.
app.use("/uploads", express.static(path.join(__dirname, "..", "uploads")));

// --- API routes ---
app.use("/api", apiRoutes);

// --- Error handling (must be last) ---
app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

// Wrap Express in a raw HTTP server so Socket.IO can share the same port.
const server = http.createServer(app);
initSocket(server); // attach real-time layer (JWT-authenticated)

// Connect to the DB first, then start listening. If the DB fails, exit so the
// problem is obvious instead of serving requests with no database.
connectDB()
  .then(() => {
    server.listen(PORT, () =>
      console.log(`🚀 Sahulat API + Socket.IO running on http://localhost:${PORT}`)
    );
  })
  .catch((err) => {
    console.error("Failed to start server:", err.message);
    process.exit(1);
  });
