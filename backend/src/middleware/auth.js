import { query } from "../config/db.js";
import { unauthorized } from "../utils/httpError.js";

/*
 * Runs on every request. If an "Authorization: Bearer <token>" header points
 * at a live session, req.user is set; otherwise the request continues as a guest.
 */
export async function loadUser(req, res, next) {
  const header = req.get("authorization") || "";
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : null;
  if (!token) return next();

  try {
    const rows = await query(
      `SELECT u.user_id, u.username, u.role
         FROM sessions s
         JOIN users u ON u.user_id = s.user_id
        WHERE s.token = ? AND s.expires_at > NOW()`,
      [token]
    );
    if (rows.length) {
      req.user = { id: rows[0].user_id, username: rows[0].username, role: rows[0].role };
      req.token = token;
    }
    next();
  } catch (err) {
    next(err);
  }
}

/* Put this on routes that need a logged-in user. */
export function requireAuth(req, res, next) {
  if (!req.user) return next(unauthorized());
  next();
}
