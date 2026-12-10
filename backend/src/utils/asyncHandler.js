/* Lets route handlers be async: any thrown error goes to the error middleware. */
export const asyncHandler = handler => (req, res, next) =>
  Promise.resolve(handler(req, res, next)).catch(next);
