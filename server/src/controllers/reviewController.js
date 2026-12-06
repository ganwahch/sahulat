import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import Booking from "../models/Booking.js";
import Review from "../models/Review.js";
import ProviderProfile from "../models/ProviderProfile.js";

// POST /api/bookings/:id/review   (role: customer, owns a COMPLETED booking)
// Stretch goal: reviews with rating aggregation on the provider profile.
export const createReview = asyncHandler(async (req, res) => {
  const { rating, comment } = req.body;
  if (!rating || rating < 1 || rating > 5) {
    throw new ApiError(400, "rating must be between 1 and 5");
  }

  const booking = await Booking.findById(req.params.id);
  if (!booking) throw new ApiError(404, "Booking not found");
  if (booking.customer.toString() !== req.user._id.toString()) {
    throw new ApiError(403, "Forbidden: not your booking");
  }
  if (booking.status !== "Completed") {
    throw new ApiError(400, "You can only review a completed booking");
  }
  if (!booking.provider) throw new ApiError(400, "This booking has no provider to review");

  const existing = await Review.findOne({ booking: booking._id });
  if (existing) throw new ApiError(409, "You already reviewed this booking");

  const review = await Review.create({
    booking: booking._id,
    customer: req.user._id,
    provider: booking.provider,
    rating,
    comment,
  });

  // Recompute the provider's rating average from all their reviews.
  const agg = await Review.aggregate([
    { $match: { provider: booking.provider } },
    { $group: { _id: "$provider", avg: { $avg: "$rating" }, count: { $sum: 1 } } },
  ]);
  if (agg.length) {
    await ProviderProfile.findOneAndUpdate(
      { user: booking.provider },
      { ratingAvg: Math.round(agg[0].avg * 10) / 10, ratingCount: agg[0].count }
    );
  }

  res.status(201).json({ success: true, review });
});

// GET /api/providers/:userId/reviews   (public)
export const listProviderReviews = asyncHandler(async (req, res) => {
  const reviews = await Review.find({ provider: req.params.userId })
    .populate("customer", "name")
    .sort({ createdAt: -1 });
  res.json({ success: true, count: reviews.length, reviews });
});
