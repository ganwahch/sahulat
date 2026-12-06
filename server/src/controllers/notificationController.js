import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import Notification from "../models/Notification.js";

// GET /api/notifications   - current user's notifications (newest first).
export const listNotifications = asyncHandler(async (req, res) => {
  const notifications = await Notification.find({ user: req.user._id })
    .sort({ createdAt: -1 })
    .limit(50);
  res.json({ success: true, count: notifications.length, notifications });
});

// GET /api/notifications/unread-count   - number of unread notifications.
export const getUnreadCount = asyncHandler(async (req, res) => {
  const count = await Notification.countDocuments({ user: req.user._id, read: false });
  res.json({ success: true, count });
});

// PATCH /api/notifications/:id/read   - mark one as read (must own it).
export const markRead = asyncHandler(async (req, res) => {
  const notification = await Notification.findOne({
    _id: req.params.id,
    user: req.user._id, // ownership enforced in the query itself
  });
  if (!notification) throw new ApiError(404, "Notification not found");

  notification.read = true;
  await notification.save();
  res.json({ success: true, notification });
});

// PATCH /api/notifications/read-all   - mark all of the user's as read.
export const markAllRead = asyncHandler(async (req, res) => {
  await Notification.updateMany(
    { user: req.user._id, read: false },
    { $set: { read: true } }
  );
  res.json({ success: true, message: "All notifications marked as read" });
});
