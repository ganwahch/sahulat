// Wraps an async route handler so any thrown/rejected error is passed to
// Express's error middleware instead of crashing the process. Saves us from
// writing try/catch in every controller.
export const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);
