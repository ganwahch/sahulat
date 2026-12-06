import { Router } from "express";
import authRoutes from "./authRoutes.js";
import providerRoutes from "./providerRoutes.js";
import serviceRoutes from "./serviceRoutes.js";
import bookingRoutes from "./bookingRoutes.js";
import notificationRoutes from "./notificationRoutes.js";
import adminRoutes from "./adminRoutes.js";
import { publicTrack } from "../controllers/trackController.js";

const router = Router();

// Health check.
router.get("/health", (req, res) => res.json({ success: true, status: "ok" }));

// Public tracking (QR link target).
router.get("/track/:trackingNumber", publicTrack);

router.use("/auth", authRoutes);
router.use("/providers", providerRoutes);
router.use("/services", serviceRoutes);
router.use("/bookings", bookingRoutes);
router.use("/notifications", notificationRoutes);
router.use("/admin", adminRoutes);

export default router;
