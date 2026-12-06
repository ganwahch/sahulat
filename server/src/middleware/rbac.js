import { ApiError } from "../utils/ApiError.js";

// authorize = role-based access control (RBAC).
// Usage: router.post("/x", protect, authorize("admin"), handler)
// Must run AFTER protect, because it reads req.user.role.
export const authorize = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(new ApiError(401, "Not authorized"));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new ApiError(
          403,
          `Forbidden: role "${req.user.role}" cannot access this resource`
        )
      );
    }
    next();
  };
};

// Ownership helper. Many routes must allow an admin OR the resource's owner.
// Example inside a controller:
//   ensureOwnerOrAdmin(req.user, booking.customer);
export const ensureOwnerOrAdmin = (user, ownerId) => {
  const isAdmin = user.role === "admin";
  const isOwner = ownerId && ownerId.toString() === user._id.toString();
  if (!isAdmin && !isOwner) {
    throw new ApiError(403, "Forbidden: you do not own this resource");
  }
};
