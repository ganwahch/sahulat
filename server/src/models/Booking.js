import mongoose from "mongoose";

// The allowed booking statuses, in lifecycle order.
export const BOOKING_STATUSES = [
  "Requested",
  "Accepted",
  "On the way",
  "In Progress",
  "Completed",
  "Cancelled",
];

// Which statuses are allowed AFTER a given status.
// This state machine is enforced in the controller so statuses can't jump
// (e.g. you cannot go straight from "Requested" to "Completed").
export const ALLOWED_TRANSITIONS = {
  Requested: ["Accepted", "Cancelled"],
  Accepted: ["On the way", "Cancelled"],
  "On the way": ["In Progress", "Cancelled"],
  "In Progress": ["Completed", "Cancelled"],
  Completed: [], // terminal state
  Cancelled: [], // terminal state
};

// One immutable entry in the booking's status history.
const historyEntrySchema = new mongoose.Schema(
  {
    status: { type: String, enum: BOOKING_STATUSES, required: true },
    changedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    note: { type: String, trim: true },
    at: { type: Date, default: Date.now },
  },
  { _id: false }
);

const bookingSchema = new mongoose.Schema(
  {
    // Human-friendly tracking number, e.g. SH-2026-0001. Unique + searchable.
    trackingNumber: { type: String, required: true, unique: true, index: true },

    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    provider: { type: mongoose.Schema.Types.ObjectId, ref: "User" }, // assigned provider
    service: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Service",
      required: true,
    },

    // Snapshot fields so reporting stays correct even if the service changes.
    category: { type: String, required: true },
    area: { type: String, required: true, trim: true }, // city/area of the job
    address: { type: String, trim: true },
    scheduledFor: { type: Date },
    amount: { type: Number, required: true, min: 0 }, // price agreed at booking

    status: {
      type: String,
      enum: BOOKING_STATUSES,
      default: "Requested",
    },

    // Append-only history. We never edit or delete entries, only push new ones.
    statusHistory: { type: [historyEntrySchema], default: [] },

    paymentStatus: {
      type: String,
      enum: ["unpaid", "paid"],
      default: "unpaid",
    },
  },
  { timestamps: true }
);

export default mongoose.model("Booking", bookingSchema);
