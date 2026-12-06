import mongoose from "mongoose";

// A tiny collection that stores auto-increment counters.
// We use it to generate sequential booking numbers like SH-2026-0001.
const counterSchema = new mongoose.Schema({
  _id: { type: String, required: true }, // e.g. "booking-2026"
  seq: { type: Number, default: 0 },
});

const Counter = mongoose.model("Counter", counterSchema);

// Atomically increment and return the next sequence number for a given key.
// findOneAndUpdate with $inc is atomic in MongoDB, so two bookings created at
// the same time can never get the same number.
export const getNextSequence = async (key) => {
  const updated = await Counter.findByIdAndUpdate(
    key,
    { $inc: { seq: 1 } },
    { new: true, upsert: true } // create the counter if it doesn't exist yet
  );
  return updated.seq;
};

export default Counter;
