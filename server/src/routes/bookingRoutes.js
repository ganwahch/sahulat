import { Router } from "express";
import {
  createBooking,
  listBookings,
  getBooking,
  updateBookingStatus,
} from "../controllers/bookingController.js";
import { payBooking, getReceipt } from "../controllers/paymentController.js";
import { createReview } from "../controllers/reviewController.js";
import { protect } from "../middleware/auth.js";
import { authorize } from "../middleware/rbac.js";

const router = Router();

// All booking routes require authentication.
router.use(protect);

router.post("/", authorize("customer"), createBooking);
router.get("/", listBookings); // role-scoped inside the controller
router.get("/:id", getBooking); // ownership checked inside the controller

router.patch("/:id/status", updateBookingStatus); // role/ownership checked inside

// Payment (wallet) + receipt for a booking.
router.post("/:id/pay", authorize("customer"), payBooking);
router.get("/:id/receipt", getReceipt);

// Review a completed booking (stretch goal).
router.post("/:id/review", authorize("customer"), createReview);

export default router;
