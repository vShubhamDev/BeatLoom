// Async handler wrapper — wraps async route handlers to pass errors to next()
export const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};
