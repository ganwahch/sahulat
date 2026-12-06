import { Router } from "express";
import { getDashboard, exportBookingsCsv } from "../controllers/adminController.js";
import { protect } from "../middleware/auth.js";
import { authorize } from "../middleware/rbac.js";

const router = Router();

// Admin-only analytics dashboard.
router.get("/dashboard", protect, authorize("admin"), getDashboard);
// Admin-only CSV export of all bookings.
router.get("/bookings.csv", protect, authorize("admin"), exportBookingsCsv);

export default router;
