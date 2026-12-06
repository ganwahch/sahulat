// A small Error subclass that carries an HTTP status code.
// Controllers do: throw new ApiError(404, "Not found") and the error handler
// turns it into a clean JSON response with the right status.
export class ApiError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true; // marks "expected" errors we created on purpose
  }
}
