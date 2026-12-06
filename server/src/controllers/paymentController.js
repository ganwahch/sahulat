import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { generateReceiptNo } from "../utils/ids.js";
import { notify } from "../utils/notify.js";
import { emitToUser } from "../config/socket.js";
import Booking from "../models/Booking.js";
import Payment from "../models/Payment.js";
import User from "../models/User.js";

// POST /api/bookings/:id/pay   (role: customer, must own the booking)
// Pays for a booking from the simulated Sahulat Wallet.
//
// IDEMPOTENCY: the client sends an "idempotencyKey" (a unique id it generates
// once per pay attempt). If the SAME key arrives again (e.g. the response was
// lost and the client retried), we return the already-created payment instead
// of charging the wallet a second time. This prevents double charges on retry.
export const payBooking = asyncHandler(async (req, res) => {
  const { idempotencyKey } = req.body;
  if (!idempotencyKey) throw new ApiError(400, "idempotencyKey is required");

  // 1) If this key was already processed, return the existing receipt. Safe retry.
  const existing = await Payment.findOne({ idempotencyKey });
  if (existing) {
    return res.status(200).json({
      success: true,
      idempotent: true,
      message: "Payment already processed for this key",
      payment: existing,
    });
  }

  const booking = await Booking.findById(req.params.id);
  if (!booking) throw new ApiError(404, "Booking not found");

  // Only the booking's own customer may pay for it.
  if (booking.customer.toString() !== req.user._id.toString()) {
    throw new ApiError(403, "Forbidden: you can only pay for your own bookings");
  }
  if (booking.paymentStatus === "paid") {
    throw new ApiError(409, "This booking is already paid");
  }

  const amount = booking.amount;

  // 2) Deduct from wallet atomically: the update only succeeds if the balance
  //    is still >= amount, so two concurrent requests can't overdraw.
  const updatedUser = await User.findOneAndUpdate(
    { _id: req.user._id, walletBalance: { $gte: amount } },
    { $inc: { walletBalance: -amount } },
    { new: true }
  );
  if (!updatedUser) {
    throw new ApiError(400, "Insufficient wallet balance");
  }

  // 3) Create the payment record. If two requests raced with the SAME key,
  //    the unique index on idempotencyKey makes one of them fail (code 11000);
  //    we refund that caller and return the winning payment.
  let payment;
  try {
    payment = await Payment.create({
      booking: booking._id,
      customer: req.user._id,
      amount,
      status: "success",
      idempotencyKey,
      receiptNo: generateReceiptNo(),
    });
  } catch (err) {
    if (err.code === 11000) {
      // Refund this duplicate attempt and return the original payment.
      await User.findByIdAndUpdate(req.user._id, { $inc: { walletBalance: amount } });
      const winner = await Payment.findOne({ idempotencyKey });
      return res.status(200).json({ success: true, idempotent: true, payment: winner });
    }
    throw err;
  }

  // 4) Mark booking paid.
  booking.paymentStatus = "paid";
  await booking.save();

  await notify({
    user: req.user._id,
    type: "payment",
    title: "Payment successful",
    message: `You paid PKR ${amount} for booking ${booking.trackingNumber}. Receipt ${payment.receiptNo}.`,
    booking: booking._id,
  });

  // Live push so an open booking page reflects the "paid" status instantly.
  [booking.customer, booking.provider].forEach((id) =>
    emitToUser(id, "booking:updated", {
      bookingId: booking._id.toString(),
      trackingNumber: booking.trackingNumber,
      status: booking.status,
      paymentStatus: "paid",
    })
  );

  res.status(201).json({
    success: true,
    payment,
    walletBalance: updatedUser.walletBalance,
  });
});

// GET /api/bookings/:id/receipt   - receipt for a paid booking (owner/admin).
export const getReceipt = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id)
    .populate("service", "title category")
    .populate("customer", "name email")
    .populate("provider", "name");
  if (!booking) throw new ApiError(404, "Booking not found");

  const isOwner = booking.customer._id.toString() === req.user._id.toString();
  if (req.user.role !== "admin" && !isOwner) {
    throw new ApiError(403, "Forbidden: not your receipt");
  }

  const payment = await Payment.findOne({ booking: booking._id });
  if (!payment) throw new ApiError(404, "No payment found for this booking");

  res.json({
    success: true,
    receipt: {
      receiptNo: payment.receiptNo,
      trackingNumber: booking.trackingNumber,
      service: booking.service?.title,
      category: booking.category,
      area: booking.area,
      customer: booking.customer?.name,
      provider: booking.provider?.name || "—",
      amount: payment.amount,
      method: payment.method,
      status: payment.status,
      paidAt: payment.createdAt,
    },
  });
});
