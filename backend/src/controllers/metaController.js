import { query, callProcedure } from "../config/db.js";
import { mapFeed } from "../utils/mappers.js";
import { badRequest } from "../utils/httpError.js";

/* GET /api/feed?limit=12  (rows are written by triggers) */
export async function feed(req, res) {
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 12));
  const rows = await query(
    "SELECT feed_id, message, highlight, created_at FROM activity_feed ORDER BY created_at DESC, feed_id DESC LIMIT ?",
    [limit]
  );
  res.json(rows.map(mapFeed));
}

/* GET /api/leaderboard?period=weekly|alltime  ->  sp_get_leaderboard */
export async function leaderboard(req, res) {
  const period = String(req.query.period || "weekly");
  if (!["weekly", "alltime"].includes(period)) throw badRequest("Period must be weekly or alltime.");

  const { resultSets } = await callProcedure("sp_get_leaderboard", [period, 10]);
  const rows = resultSets[0] || [];
  const meId = req.user ? req.user.id : null;

  // If you're logged in but not in the top 10, add your own row at the bottom.
  let me = null;
  if (meId && !rows.some(r => r.user_id === meId)) {
    const view = period === "weekly" ? "v_leaderboard_weekly" : "v_leaderboard_alltime";
    const mine = await query(`SELECT * FROM ${view} WHERE user_id = ?`, [meId]);
    if (mine.length) me = mine[0];
  }

  const shape = r => ({
    userId: r.user_id, username: r.username, fullName: r.full_name, avatar: r.avatar_seed,
    score: r.score, title: r.title, position: r.position, me: r.user_id === meId
  });
  res.json({ period, rows: rows.map(shape), me: me ? shape(me) : null });
}

/* GET /api/meta/colleges */
export async function colleges(req, res) {
  const rows = await query("SELECT college_id, name, city FROM colleges ORDER BY college_id");
  res.json(rows.map(r => ({ id: r.college_id, name: r.name, city: r.city })));
}

/* GET /api/meta/categories  ->  view v_category_stats */
export async function categories(req, res) {
  const rows = await query("SELECT * FROM v_category_stats ORDER BY category_id");
  res.json(rows.map(r => ({ id: r.category_id, name: r.name, liveBets: r.live_bets, totalBets: r.total_bets, totalVotes: r.total_votes })));
}

/* GET /api/meta/db-overview  ->  row count per table (view built with UNION ALL) */
export async function dbOverview(req, res) {
  const rows = await query("SELECT table_name, row_count FROM v_db_overview");
  res.json(rows.map(r => ({ table: r.table_name, rows: r.row_count })));
}

/* GET /api/health */
export async function health(req, res) {
  const [row] = await query("SELECT NOW() AS now, VERSION() AS version");
  res.json({ ok: true, database: "bolbet", mysql: row.version, serverTime: row.now });
}
