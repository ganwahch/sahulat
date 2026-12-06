import { asyncHandler } from "../utils/asyncHandler.js";
import Booking from "../models/Booking.js";
import Payment from "../models/Payment.js";
import User from "../models/User.js";
import ProviderProfile from "../models/ProviderProfile.js";

// GET /api/admin/dashboard   (role: admin)
// Aggregated marketplace stats: bookings grouped by status / category / area,
// simulated revenue, and headline counts. Uses MongoDB aggregation pipelines.
export const getDashboard = asyncHandler(async (req, res) => {
  const [byStatus, byCategory, byArea, revenueAgg, totals, pendingProviders] =
    await Promise.all([
      Booking.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
      Booking.aggregate([{ $group: { _id: "$category", count: { $sum: 1 } } }]),
      Booking.aggregate([
        { $group: { _id: "$area", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 10 },
      ]),
      // Revenue = sum of successful payments (simulated money).
      Payment.aggregate([
        { $match: { status: "success" } },
        { $group: { _id: null, total: { $sum: "$amount" }, count: { $sum: 1 } } },
      ]),
      Promise.all([
        User.countDocuments({ role: "customer" }),
        User.countDocuments({ role: "provider" }),
        Booking.countDocuments(),
      ]),
      ProviderProfile.countDocuments({ verificationStatus: "pending" }),
    ]);

  // Turn [{_id, count}] arrays into plain {key: count} objects for the frontend.
  const toMap = (arr) => arr.reduce((acc, x) => ({ ...acc, [x._id ?? "unknown"]: x.count }), {});

  res.json({
    success: true,
    dashboard: {
      bookingsByStatus: toMap(byStatus),
      bookingsByCategory: toMap(byCategory),
      bookingsByArea: byArea.map((a) => ({ area: a._id, count: a.count })),
      revenue: revenueAgg[0]?.total || 0,
      paymentsCount: revenueAgg[0]?.count || 0,
      totalCustomers: totals[0],
      totalProviders: totals[1],
      totalBookings: totals[2],
      pendingProviderApplications: pendingProviders,
    },
  });
});

// GET /api/admin/bookings.csv   (role: admin)
// Stretch goal: CSV export of booking reports. Streams a downloadable CSV.
export const exportBookingsCsv = asyncHandler(async (req, res) => {
  const bookings = await Booking.find()
    .populate("service", "title")
    .populate("customer", "name email")
    .populate("provider", "name")
    .sort({ createdAt: -1 });

  // Wrap each field in quotes and escape any inner quotes (safe CSV).
  const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const header = [
    "Tracking #", "Service", "Category", "Area", "Customer", "Provider",
    "Amount (PKR)", "Status", "Payment", "Created At",
  ];
  const rows = bookings.map((b) => [
    b.trackingNumber, b.service?.title, b.category, b.area,
    b.customer?.name, b.provider?.name || "-", b.amount, b.status,
    b.paymentStatus, new Date(b.createdAt).toISOString(),
  ].map(esc).join(","));

  const csv = [header.map(esc).join(","), ...rows].join("\n");

  res.setHeader("Content-Type", "text/csv");
  res.setHeader("Content-Disposition", 'attachment; filename="sahulat-bookings.csv"');
  res.send(csv);
});
