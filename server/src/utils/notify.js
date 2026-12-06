import Notification from "../models/Notification.js";
import { emitToUser } from "../config/socket.js";

// Create and store a notification for a user, then push it in real time over
// Socket.IO. Controllers call this whenever something notable happens (new
// booking, status change, payment).
// We intentionally do NOT throw on failure so a notification problem can never
// break the main action (e.g. a booking still succeeds even if notify fails).
export const notify = async ({ user, type = "info", title, message, booking }) => {
  try {
    if (!user) return null;
    const notification = await Notification.create({ user, type, title, message, booking });

    // Real-time push to the user's room (all their open tabs). The notification
    // is already saved above, so the badge/count stays correct even if the user
    // was offline and reconnects later (they fetch from the REST endpoint).
    emitToUser(user, "notification:new", notification);

    return notification;
  } catch (err) {
    console.error("notify() failed:", err.message);
    return null;
  }
};
