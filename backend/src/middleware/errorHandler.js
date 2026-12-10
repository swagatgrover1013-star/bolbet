/*
 * Turns any error into a JSON reply { error: "message" } with a sensible status.
 * Errors raised inside stored procedures with SIGNAL carry our own error
 * numbers (MYSQL_ERRNO 4000/4030/4040/4090, see 05_procedures.sql), so the
 * message written in SQL reaches the user unchanged.
 */
const SIGNAL_STATUS = { 4000: 400, 4030: 403, 4040: 404, 4090: 409, 1644: 400 };

export function notFoundRoute(req, res) {
  res.status(404).json({ error: "No such endpoint: " + req.method + " " + req.originalUrl });
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  let status = err.status || 500;
  let message = err.message || "Something went wrong.";

  if (err.errno && SIGNAL_STATUS[err.errno]) {
    status = SIGNAL_STATUS[err.errno];
    message = err.sqlMessage;
  } else if (err.code === "ER_DUP_ENTRY") {
    status = 409;
    message = "That already exists.";
  } else if (err.code === "ER_CHECK_CONSTRAINT_VIOLATED") {
    status = 400;
    message = "Some of the details are in the wrong format.";
  } else if (err.code === "ER_DATA_TOO_LONG") {
    status = 400;
    message = "One of the fields is too long.";
  } else if (err.code === "ER_NO_REFERENCED_ROW_2") {
    status = 400;
    message = "That refers to something that doesn't exist.";
  } else if (["ECONNREFUSED", "ER_ACCESS_DENIED_ERROR", "ER_BAD_DB_ERROR", "PUBLIC_KEY_RETRIEVAL_NOT_ALLOWED"].includes(err.code)) {
    status = 503;
    message = "The database isn't reachable. Is MySQL running and installed?";
  } else if (err.type === "entity.parse.failed") {
    status = 400;
    message = "The request body isn't valid JSON.";
  }

  if (status >= 500) console.error("[api]", req.method, req.originalUrl, err);
  // Never leak raw internal errors to the browser
  const safeMessage = status === 500 && !err.status ? "Something went wrong on the server." : message;
  res.status(status).json({ error: safeMessage });
}
