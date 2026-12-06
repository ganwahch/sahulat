import mongoose from "mongoose";

const paymentSchema = new mongoose.Schema(
  {
    booking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Booking",
      required: true,
    },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    amount: { type: Number, required: true, min: 0 },
    method: { type: String, default: "wallet" }, // simulated wallet only
    status: {
      type: String,
      enum: ["success", "failed"],
      default: "success",
    },

    // --- Idempotency ---
    // The client sends a unique key per "pay" attempt. If the same key arrives
    // again (e.g. a retry after a dropped response), we return the EXISTING
    // payment instead of charging the wallet twice. unique+sparse enforces it
    // at the database level as a safety net.
    idempotencyKey: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },

    // Short receipt id shown to the user, e.g. RCPT-AB12CD.
    receiptNo: { type: String, required: true, unique: true },
  },
  { timestamps: true }
);

export default mongoose.model("Payment", paymentSchema);
