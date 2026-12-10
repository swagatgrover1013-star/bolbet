import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { query, callProcedure } from "../config/db.js";
import { env } from "../config/env.js";
import { getUserById } from "../services/userService.js";
import { badRequest, unauthorized } from "../utils/httpError.js";

const RESERVED_USERNAMES = ["admin", "bolbet", "root", "support", "system"];
export const USERNAME_RE = /^[a-z0-9_]{3,15}$/;

async function createSession(userId) {
  const token = crypto.randomBytes(32).toString("hex");      // 64 hex characters
  await query(
    "INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, NOW() + INTERVAL ? DAY)",
    [token, userId, env.sessionDays]
  );
  return token;
}

/* POST /api/auth/register  ->  sp_register_user (one transaction in MySQL) */
export async function register(req, res) {
  const b = req.body;
  if (RESERVED_USERNAMES.includes(b.username)) throw badRequest("That username is reserved.");

  // Only the bcrypt hash is stored, never the password itself.
  const passwordHash = await bcrypt.hash(b.password, 10);
  const { out } = await callProcedure(
    "sp_register_user",
    [
      b.username, b.fullName.trim(), b.email.trim(), (b.phone || "").trim() || null, passwordHash,
      b.avatar || "you", b.collegeId || null, b.year || null, (b.interests || []).join(",")
    ],
    ["user_id"]
  );

  const token = await createSession(out.user_id);
  res.status(201).json({ token, user: await getUserById(out.user_id) });
}

/* POST /api/auth/login */
export async function login(req, res) {
  const username = String(req.body.username || "").trim().toLowerCase();
  const password = String(req.body.password || "");

  const rows = await query(
    "SELECT user_id, password_hash FROM users WHERE username = ? AND role <> 'bot'",
    [username]
  );
  const ok = rows.length && rows[0].password_hash && (await bcrypt.compare(password, rows[0].password_hash));
  if (!ok) throw unauthorized("Wrong username or password.");

  const token = await createSession(rows[0].user_id);
  res.json({ token, user: await getUserById(rows[0].user_id) });
}

/* POST /api/auth/logout */
export async function logout(req, res) {
  if (req.token) await query("DELETE FROM sessions WHERE token = ?", [req.token]);
  res.json({ ok: true });
}

/* GET /api/auth/me */
export async function me(req, res) {
  res.json(await getUserById(req.user.id));
}

/* GET /api/auth/check-username?username=chaos_king */
export async function checkUsername(req, res) {
  const username = String(req.query.username || "").trim().toLowerCase();
  if (!USERNAME_RE.test(username)) return res.json({ username, available: false, reason: "format" });
  if (RESERVED_USERNAMES.includes(username)) return res.json({ username, available: false, reason: "reserved" });

  const rows = await query("SELECT 1 FROM users WHERE username = ?", [username]);
  res.json({ username, available: rows.length === 0 });
}
