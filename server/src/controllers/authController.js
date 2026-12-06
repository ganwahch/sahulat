import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { signToken } from "../utils/token.js";
import User, { ROLES } from "../models/User.js";

// Shape the user object we send back (never include the password hash).
const publicUser = (u) => ({
  id: u._id,
  name: u.name,
  email: u.email,
  role: u.role,
  phone: u.phone,
  city: u.city,
  walletBalance: u.walletBalance,
});

// POST /api/auth/register
// Customers and providers can self-register. Admin requires a valid invite code.
export const register = asyncHandler(async (req, res) => {
  const { name, email, password, role = "customer", phone, city, adminInviteCode } = req.body;

  if (!name || !email || !password) {
    throw new ApiError(400, "name, email and password are required");
  }
  if (!ROLES.includes(role)) {
    throw new ApiError(400, "Invalid role");
  }

  // Admin sign-up is gated behind a secret invite code from the environment.
  if (role === "admin") {
    if (!adminInviteCode || adminInviteCode !== process.env.ADMIN_INVITE_CODE) {
      throw new ApiError(403, "Invalid admin invite code");
    }
  }

  const exists = await User.findOne({ email: email.toLowerCase() });
  if (exists) throw new ApiError(409, "Email already registered");

  // Password is hashed automatically by the User model's pre-save hook.
  const user = await User.create({ name, email, password, role, phone, city });

  const token = signToken(user);
  res.status(201).json({ success: true, token, user: publicUser(user) });
});

// POST /api/auth/login
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) throw new ApiError(400, "email and password are required");

  // Must explicitly select the password because the schema hides it by default.
  const user = await User.findOne({ email: email.toLowerCase() }).select("+password");
  if (!user) throw new ApiError(401, "Invalid credentials");

  const ok = await user.matchPassword(password);
  if (!ok) throw new ApiError(401, "Invalid credentials");

  const token = signToken(user);
  res.json({ success: true, token, user: publicUser(user) });
});

// GET /api/auth/me  (returns the currently logged-in user)
export const getMe = asyncHandler(async (req, res) => {
  res.json({ success: true, user: publicUser(req.user) });
});
