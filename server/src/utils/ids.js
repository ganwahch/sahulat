import { getNextSequence } from "../models/Counter.js";

// Generate the next booking tracking number in the form SH-2026-0001.
// Uses the atomic Counter so numbers are sequential and never duplicated.
export const generateTrackingNumber = async () => {
  const year = new Date().getFullYear();
  const seq = await getNextSequence(`booking-${year}`);
  const padded = String(seq).padStart(4, "0"); // 1 -> "0001"
  return `SH-${year}-${padded}`;
};

// Generate a short, readable receipt number, e.g. RCPT-K3F9Q2.
export const generateReceiptNo = () => {
  const random = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `RCPT-${random}`;
};
