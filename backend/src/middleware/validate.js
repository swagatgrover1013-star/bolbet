import { badRequest } from "../utils/httpError.js";

/*
 * Small request validator.
 *   validateBody({ title: v => v.length >= 5 || "At least 5 characters." })
 * Each rule returns true, or an error message.
 * The database checks everything again (CHECK constraints, procedures),
 * this just gives faster, friendlier messages.
 */
export function validateBody(rules) {
  return (req, res, next) => {
    const body = req.body || {};
    for (const [field, rule] of Object.entries(rules)) {
      const value = body[field] === undefined || body[field] === null ? "" : body[field];
      const result = rule(typeof value === "string" ? value.trim() : value, body);
      if (result !== true) return next(badRequest(typeof result === "string" ? result : field + " is not valid."));
    }
    next();
  };
}

/* Parse a positive integer route param like /bets/:id */
export function idParam(name = "id") {
  return (req, res, next) => {
    const id = Number(req.params[name]);
    if (!Number.isInteger(id) || id <= 0) return next(badRequest("Invalid " + name + "."));
    req.params[name] = id;
    next();
  };
}
