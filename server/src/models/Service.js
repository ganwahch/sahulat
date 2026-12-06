import mongoose from "mongoose";

// Categories of services Sahulat offers. Used for filtering + admin dashboard.
export const CATEGORIES = ["home", "health", "bills", "tutoring"];

const serviceSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true }, // e.g. "AC Repair"
    category: { type: String, enum: CATEGORIES, required: true },
    description: { type: String, trim: true },
    basePrice: { type: Number, required: true, min: 0 }, // price in PKR
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.model("Service", serviceSchema);
