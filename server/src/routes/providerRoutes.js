import { Router } from "express";
import {
  applyAsProvider,
  getMyProviderProfile,
  listVerifiedProviders,
  listPendingProviders,
  verifyProvider,
  rejectProvider,
} from "../controllers/providerController.js";
import { listProviderReviews } from "../controllers/reviewController.js";
import { protect } from "../middleware/auth.js";
import { authorize } from "../middleware/rbac.js";
import { upload } from "../middleware/upload.js";

const router = Router();

// Public: list verified providers + a provider's reviews.
router.get("/", listVerifiedProviders);
router.get("/:userId/reviews", listProviderReviews);

// Provider: apply (with up to 5 document files) + view own profile.
router.post("/apply", protect, authorize("provider"), upload.array("documents", 5), applyAsProvider);
router.get("/me", protect, authorize("provider"), getMyProviderProfile);

// Admin: review applications.
router.get("/pending", protect, authorize("admin"), listPendingProviders);
router.patch("/:id/verify", protect, authorize("admin"), verifyProvider);
router.patch("/:id/reject", protect, authorize("admin"), rejectProvider);

export default router;
