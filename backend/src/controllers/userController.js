import { query } from "../config/db.js";
import { getUserById } from "../services/userService.js";

/* GET /api/users/me/stats  ->  view v_user_stats (uses fn_user_accuracy, fn_win_streak) */
export async function myStats(req, res) {
  const rows = await query("SELECT * FROM v_user_stats WHERE user_id = ?", [req.user.id]);
  const s = rows[0];
  res.json({
    betsPlaced: s.bets_placed,
    wins: s.wins,
    losses: s.losses,
    openCalls: s.open_calls,
    accuracy: s.accuracy,         // null until a bet you voted on resolves
    streak: s.streak,
    clout: s.clout,
    rankTitle: s.rank_title
  });
}

/* GET /api/users/me/badges  ->  every badge, with earned_at if you have it (LEFT JOIN) */
export async function myBadges(req, res) {
  const rows = await query(
    `SELECT b.badge_id, b.title, b.required_bets, b.icon, ub.earned_at
       FROM badges b
       LEFT JOIN user_badges ub ON ub.badge_id = b.badge_id AND ub.user_id = ?
      ORDER BY b.required_bets`,
    [req.user.id]
  );
  res.json(rows.map(r => ({
    id: r.badge_id, title: r.title, need: r.required_bets, icon: r.icon,
    unlocked: Boolean(r.earned_at), earnedAt: r.earned_at ? new Date(r.earned_at).getTime() : null
  })));
}

/* GET /api/users/me/ledger  ->  last 20 clout changes */
export async function myLedger(req, res) {
  const rows = await query(
    `SELECT l.txn_id, l.amount, l.reason, l.created_at, b.question
       FROM clout_ledger l
       LEFT JOIN bets b ON b.bet_id = l.bet_id
      WHERE l.user_id = ?
      ORDER BY l.txn_id DESC
      LIMIT 20`,
    [req.user.id]
  );
  res.json(rows.map(r => ({
    id: r.txn_id, amount: r.amount, reason: r.reason, question: r.question,
    createdAt: new Date(r.created_at).getTime()
  })));
}

/* PATCH /api/users/me/github  { github: "torvalds" }  (column-level UPDATE grant) */
export async function updateGithub(req, res) {
  const github = String(req.body.github || "").trim() || null;
  await query("UPDATE users SET github_login = ? WHERE user_id = ?", [github, req.user.id]);
  res.json(await getUserById(req.user.id));
}
