import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import Booking from "../models/Booking.js";

// GET /api/track/:trackingNumber   (PUBLIC - no auth)
// Stretch goal: public tracking page (the QR code on a receipt points here).
// Returns only LIMITED info - no names, address, phone or amount - so the link
// is safe to share.
export const publicTrack = asyncHandler(async (req, res) => {
  const booking = await Booking.findOne({ trackingNumber: req.params.trackingNumber })
    .populate("service", "title category");
  if (!booking) throw new ApiError(404, "No booking found for that tracking number");

  res.json({
    success: true,
    tracking: {
      trackingNumber: booking.trackingNumber,
      service: booking.service?.title,
      category: booking.category,
      area: booking.area,
      status: booking.status,
      // Timeline with status + time only (no who/notes), safe for public view.
      timeline: booking.statusHistory.map((h) => ({ status: h.status, at: h.at })),
    },
  });
});
