import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { notify } from "../utils/notify.js";
import ProviderProfile from "../models/ProviderProfile.js";
import User from "../models/User.js";

// POST /api/providers/apply   (role: provider)
// A provider submits/updates their application with uploaded documents.
// Resets status to "pending" so an admin re-reviews after any change.
export const applyAsProvider = asyncHandler(async (req, res) => {
  const { businessName, bio, serviceAreas, categories } = req.body;

  // req.files comes from Multer (upload.array). Map each to {label, url}.
  const documents = (req.files || []).map((f) => ({
    label: f.originalname,
    url: `/uploads/${f.filename}`,
  }));

  // serviceAreas/categories may arrive as comma-separated strings from a form.
  const toArray = (v) =>
    Array.isArray(v) ? v : typeof v === "string" ? v.split(",").map((s) => s.trim()).filter(Boolean) : [];

  // Upsert: one profile per provider. New docs are added to existing ones.
  let profile = await ProviderProfile.findOne({ user: req.user._id });
  if (!profile) {
    profile = new ProviderProfile({ user: req.user._id, documents: [] });
  }
  profile.businessName = businessName ?? profile.businessName;
  profile.bio = bio ?? profile.bio;
  profile.serviceAreas = toArray(serviceAreas).length ? toArray(serviceAreas) : profile.serviceAreas;
  profile.categories = toArray(categories).length ? toArray(categories) : profile.categories;
  if (documents.length) profile.documents.push(...documents);

  profile.verificationStatus = "pending";
  profile.rejectionReason = undefined;
  await profile.save();

  res.status(201).json({ success: true, profile });
});

// GET /api/providers/me   (role: provider) - my own profile + status
export const getMyProviderProfile = asyncHandler(async (req, res) => {
  const profile = await ProviderProfile.findOne({ user: req.user._id });
  if (!profile) throw new ApiError(404, "No provider application found. Apply first.");
  res.json({ success: true, profile });
});

// GET /api/providers   (public) - only VERIFIED providers, with a verified badge.
export const listVerifiedProviders = asyncHandler(async (req, res) => {
  const profiles = await ProviderProfile.find({ verificationStatus: "verified" })
    .populate("user", "name city")
    .select("-documents"); // never expose private documents publicly
  res.json({ success: true, count: profiles.length, providers: profiles });
});

// GET /api/providers/pending   (role: admin) - applications awaiting review.
export const listPendingProviders = asyncHandler(async (req, res) => {
  const profiles = await ProviderProfile.find({ verificationStatus: "pending" })
    .populate("user", "name email city");
  res.json({ success: true, count: profiles.length, providers: profiles });
});

// PATCH /api/providers/:id/verify   (role: admin)
export const verifyProvider = asyncHandler(async (req, res) => {
  const profile = await ProviderProfile.findById(req.params.id);
  if (!profile) throw new ApiError(404, "Provider profile not found");

  profile.verificationStatus = "verified";
  profile.verifiedAt = new Date();
  profile.rejectionReason = undefined;
  await profile.save();

  await notify({
    user: profile.user,
    type: "provider",
    title: "You are verified ✅",
    message: "Your provider account has been verified. You can now receive jobs.",
  });

  res.json({ success: true, profile });
});

// PATCH /api/providers/:id/reject   (role: admin) - requires a reason.
export const rejectProvider = asyncHandler(async (req, res) => {
  const { reason } = req.body;
  if (!reason) throw new ApiError(400, "A rejection reason is required");

  const profile = await ProviderProfile.findById(req.params.id);
  if (!profile) throw new ApiError(404, "Provider profile not found");

  profile.verificationStatus = "rejected";
  profile.rejectionReason = reason;
  profile.verifiedAt = undefined;
  await profile.save();

  await notify({
    user: profile.user,
    type: "provider",
    title: "Application needs changes",
    message: `Your provider application was rejected: ${reason}`,
  });

  res.json({ success: true, profile });
});
