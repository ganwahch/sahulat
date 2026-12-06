import mongoose from "mongoose";

// Notifications are stored in MongoDB so they survive page reloads and we can
// show an unread count + mark-as-read. (Real-time push via Socket.IO is out of
// scope for this build; the REST endpoints below are the single source of truth.)
const notificationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    type: { type: String, default: "info" }, // e.g. "booking", "payment"
    title: { type: String, required: true },
    message: { type: String, required: true },
    booking: { type: mongoose.Schema.Types.ObjectId, ref: "Booking" },
    read: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.model("Notification", notificationSchema);
