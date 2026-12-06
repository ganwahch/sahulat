// 404 handler for unknown routes.
export const notFound = (req, res, next) => {
  res.status(404).json({ success: false, message: `Route not found: ${req.originalUrl}` });
};

// Central error handler. Any error passed to next(err) or thrown in an
// asyncHandler ends up here and becomes a consistent JSON response.
export const errorHandler = (err, req, res, next) => {
  let status = err.statusCode || 500;
  let message = err.message || "Server error";

  // Mongoose: invalid ObjectId -> treat as 400 Bad Request.
  if (err.name === "CastError") {
    status = 400;
    message = `Invalid ${err.path}: ${err.value}`;
  }
  // Mongoose: duplicate unique key -> 409 Conflict.
  if (err.code === 11000) {
    status = 409;
    const field = Object.keys(err.keyValue || {})[0];
    message = `Duplicate value for "${field}"`;
  }
  // Mongoose: schema validation failed -> 400 with the first message.
  if (err.name === "ValidationError") {
    status = 400;
    message = Object.values(err.errors)[0]?.message || "Validation failed";
  }

  if (status >= 500) console.error("💥", err);

  res.status(status).json({
    success: false,
    message,
    // Only expose stack traces outside production.
    ...(process.env.NODE_ENV !== "production" && { stack: err.stack }),
  });
};
