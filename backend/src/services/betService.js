import { query, callProcedure } from "../config/db.js";
import { mapBet } from "../utils/mappers.js";

/*
 * Bets come from the view v_bet_summary (counts already joined in).
 * A LEFT JOIN adds the current user's own vote, if they have one.
 */
const BET_SELECT = `
  SELECT s.*, v.chosen_option AS my_vote, v.payout AS my_payout
    FROM v_bet_summary s
    LEFT JOIN votes v ON v.bet_id = s.bet_id AND v.user_id = ?`;

async function reactionsFor(userId, betId = null) {
  if (!userId) return new Map();
  const rows = await query(
    "SELECT bet_id, reaction_type FROM reactions WHERE user_id = ?" + (betId ? " AND bet_id = ?" : ""),
    betId ? [userId, betId] : [userId]
  );
  const byBet = new Map();
  rows.forEach(r => byBet.set(r.bet_id, [...(byBet.get(r.bet_id) || []), r.reaction_type]));
  return byBet;
}

export async function listBets(userId) {
  const rows = await query(BET_SELECT + " ORDER BY s.created_at DESC", [userId || null]);
  const reactions = await reactionsFor(userId);
  return rows.map(row => mapBet(row, reactions.get(row.bet_id) || []));
}

export async function getBet(betId, userId) {
  const rows = await query(BET_SELECT + " WHERE s.bet_id = ?", [userId || null, betId]);
  if (!rows.length) return null;
  const reactions = await reactionsFor(userId, betId);
  return mapBet(rows[0], reactions.get(betId) || []);
}

/* Close every bet whose timer ran out (stored procedure with a cursor). */
export async function resolveExpiredBets() {
  const { out } = await callProcedure("sp_resolve_expired_bets", [], ["resolved"]);
  return out.resolved || 0;
}
