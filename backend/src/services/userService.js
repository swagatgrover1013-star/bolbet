import { query } from "../config/db.js";
import { mapUser } from "../utils/mappers.js";

/* Full profile of one user, including the categories they picked. */
export async function getUserById(userId) {
  const rows = await query(
    `SELECT u.*, c.name AS college
       FROM users u
       LEFT JOIN colleges c ON c.college_id = u.college_id
      WHERE u.user_id = ?`,
    [userId]
  );
  if (!rows.length) return null;

  const interests = await query(
    `SELECT c.name
       FROM user_interests ui
       JOIN categories c ON c.category_id = ui.category_id
      WHERE ui.user_id = ?
      ORDER BY c.name`,
    [userId]
  );
  return mapUser(rows[0], interests.map(r => r.name));
}

export async function getClout(userId) {
  const rows = await query("SELECT clout FROM users WHERE user_id = ?", [userId]);
  return rows.length ? rows[0].clout : null;
}
