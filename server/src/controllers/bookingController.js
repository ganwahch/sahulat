import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { ensureOwnerOrAdmin } from "../middleware/rbac.js";
import { generateTrackingNumber } from "../utils/ids.js";
import { notify } from "../utils/notify.js";
import { emitToUser } from "../config/socket.js";
import Booking, { ALLOWED_TRANSITIONS } from "../models/Booking.js";
import Service from "../models/Service.js";
import ProviderProfile from "../models/ProviderProfile.js";
import User from "../models/User.js";

// POST /api/bookings   (role: customer)
// Creates a booking in "Requested" state with a tracking number and the first
// history entry. A provider may optionally be chosen now (must be verified).
export const createBooking = asyncHandler(async (req, res) => {
  const { serviceId, providerId, area, address, scheduledFor } = req.body;
  if (!serviceId || !area) throw new ApiError(400, "serviceId and area are required");

  const service = await Service.findById(serviceId);
  if (!service || !service.active) throw new ApiError(404, "Service not found");

  // If a provider is chosen, make sure they exist and are verified.
  let providerUserId;
  if (providerId) {
    const provProfile = await ProviderProfile.findOne({ user: providerId });
    if (!provProfile || provProfile.verificationStatus !== "verified") {
      throw new ApiError(400, "Selected provider is not a verified provider");
    }
    providerUserId = providerId;
  }

  const trackingNumber = await generateTrackingNumber();

  const booking = await Booking.create({
    trackingNumber,
    customer: req.user._id,
    provider: providerUserId,
    service: service._id,
    category: service.category, // snapshot for reporting
    area,
    address,
    scheduledFor,
    amount: service.basePrice, // price locked at booking time
    status: "Requested",
    statusHistory: [
      { status: "Requested", changedBy: req.user._id, note: "Booking created", at: new Date() },
    ],
  });

  // Notify the assigned provider of the new job (stored notification + live).
  if (providerUserId) {
    await notify({
      user: providerUserId,
      type: "booking",
      title: "New job request",
      message: `New booking ${trackingNumber} for ${service.title} in ${area}.`,
      booking: booking._id,
    });
    // Real-time "new job" alert so the provider's job list can refresh instantly.
    emitToUser(providerUserId, "job:new", {
      bookingId: booking._id,
      trackingNumber,
      service: service.title,
      area,
    });
  }

  res.status(201).json({ success: true, booking });
});

// GET /api/bookings   (any role) - results are scoped to the caller's role.
// Supports ?status= ?category= ?area= ?q= (tracking number) filters.
export const listBookings = asyncHandler(async (req, res) => {
  const { status, category, area, q } = req.query;
  const filter = {};

  // Role scoping: customers see their own, providers see jobs assigned to them,
  // admins see everything.
  if (req.user.role === "customer") filter.customer = req.user._id;
  else if (req.user.role === "provider") filter.provider = req.user._id;

  if (status) filter.status = status;
  if (category) filter.category = category;
  if (area) filter.area = { $regex: area, $options: "i" };
  if (q) filter.trackingNumber = { $regex: q, $options: "i" };

  const bookings = await Booking.find(filter)
    .populate("service", "title category")
    .populate("customer", "name email")
    .populate("provider", "name email")
    .sort({ createdAt: -1 });

  res.json({ success: true, count: bookings.length, bookings });
});

// GET /api/bookings/:id   - owner (customer/provider) or admin only.
export const getBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id)
    .populate("service", "title category")
    .populate("customer", "name email phone")
    .populate("provider", "name email phone");
  if (!booking) throw new ApiError(404, "Booking not found");

  // Ownership: admin, the customer, or the assigned provider may view it.
  const isParty =
    req.user.role === "admin" ||
    booking.customer._id.toString() === req.user._id.toString() ||
    (booking.provider && booking.provider._id.toString() === req.user._id.toString());
  if (!isParty) throw new ApiError(403, "Forbidden: not your booking");

  res.json({ success: true, booking });
});

// PATCH /api/bookings/:id/status   - advance the lifecycle safely.
// Rules enforced here:
//  - transition must be allowed by the state machine (no skipping/going back)
//  - only the right role may make a given transition
//  - history is appended, never edited
export const updateBookingStatus = asyncHandler(async (req, res) => {
  const { status: nextStatus, note } = req.body;
  if (!nextStatus) throw new ApiError(400, "status is required");

  const booking = await Booking.findById(req.params.id);
  if (!booking) throw new ApiError(404, "Booking not found");

  const current = booking.status;
  const allowedNext = ALLOWED_TRANSITIONS[current] || [];
  if (!allowedNext.includes(nextStatus)) {
    throw new ApiError(
      400,
      `Cannot change status from "${current}" to "${nextStatus}". Allowed: ${
        allowedNext.join(", ") || "none (terminal state)"
      }`
    );
  }

  const isAdmin = req.user.role === "admin";
  const isCustomer = booking.customer.toString() === req.user._id.toString();
  const isAssignedProvider =
    booking.provider && booking.provider.toString() === req.user._id.toString();

  // Permission rules per transition:
  if (nextStatus === "Cancelled") {
    // Customer (owner), assigned provider, or admin may cancel.
    if (!isAdmin && !isCustomer && !isAssignedProvider) {
      throw new ApiError(403, "Forbidden: you cannot cancel this booking");
    }
  } else {
    // Forward progress (Accepted / On the way / In Progress / Completed)
    // is done by the provider or admin only.
    if (req.user.role === "customer") {
      throw new ApiError(403, "Customers can only cancel, not advance a booking");
    }
    // A provider accepting an unassigned booking self-assigns to it.
    if (nextStatus === "Accepted" && !booking.provider && req.user.role === "provider") {
      booking.provider = req.user._id;
    }
    // From here on the provider must be the assigned one.
    if (!isAdmin && !(booking.provider && booking.provider.toString() === req.user._id.toString())) {
      throw new ApiError(403, "Forbidden: only the assigned provider or an admin can do this");
    }
  }

  // Apply the change + append an immutable history entry.
  booking.status = nextStatus;
  booking.statusHistory.push({
    status: nextStatus,
    changedBy: req.user._id,
    note,
    at: new Date(),
  });
  await booking.save();

  // Notify the other party about the change.
  const parties = [];
  if (booking.customer) parties.push(booking.customer);
  if (booking.provider) parties.push(booking.provider);

  await Promise.all(
    parties
      .filter((id) => id.toString() !== req.user._id.toString()) // not the actor
      .map((id) =>
        notify({
          user: id,
          type: "booking",
          title: `Booking ${booking.trackingNumber} is now "${nextStatus}"`,
          message: note || `Status updated to ${nextStatus}.`,
          booking: booking._id,
        })
      )
  );

  // Real-time status push to BOTH parties (including the actor's other tabs) so
  // an open booking page / list updates live without a refresh.
  parties.forEach((id) =>
    emitToUser(id, "booking:updated", {
      bookingId: booking._id.toString(),
      trackingNumber: booking.trackingNumber,
      status: nextStatus,
    })
  );

  res.json({ success: true, booking });
});
