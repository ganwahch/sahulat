import { verifyToken } from "../utils/token.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import User from "../models/User.js";

// protect = authentication.
// Reads the Bearer token, verifies it, loads the user, and attaches it to req.
// Every protected route runs this first so later middleware/controllers can
// trust req.user.
export const protect = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.split(" ")[1] : null;

  if (!token) {
    throw new ApiError(401, "Not authorized: no token provided");
  }

  let payload;
  try {
    payload = verifyToken(token);
  } catch (err) {
    throw new ApiError(401, "Not authorized: invalid or expired token");
  }

  // Load the fresh user (so a deleted/role-changed user can't keep access).
  const user = await User.findById(payload.id);
  if (!user) {
    throw new ApiError(401, "Not authorized: user no longer exists");
  }

  req.user = user;
  next();
});
