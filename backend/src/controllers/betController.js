import { callProcedure } from "../config/db.js";
import { listBets, getBet, resolveExpiredBets } from "../services/betService.js";
import { getClout } from "../services/userService.js";

/* GET /api/bets  ->  every bet + (if logged in) your vote and clout */
export async function list(req, res) {
  // Close anything that has expired first, so the list is never stale.
  // If that fails we still return the bets.
  try { await resolveExpiredBets(); }
  catch (err) { console.warn("[bets] could not resolve expired bets:", err.message); }

  const userId = req.user ? req.user.id : null;
  const [bets, clout] = await Promise.all([listBets(userId), userId ? getClout(userId) : null]);
  res.json({ bets, clout });
}

/* GET /api/bets/:id */
export async function getOne(req, res) {
  const bet = await getBet(req.params.id, req.user ? req.user.id : null);
  if (!bet) return res.status(404).json({ error: "That bet doesn't exist." });
  res.json(bet);
}

/* POST /api/bets  ->  sp_create_bet */
export async function create(req, res) {
  const { question, optionA, optionB, category, hours } = req.body;
  const { out } = await callProcedure(
    "sp_create_bet",
    [req.user.id, category, question, optionA, optionB, Number(hours)],
    ["bet_id"]
  );
  res.status(201).json(await getBet(out.bet_id, req.user.id));
}

/* DELETE /api/bets/:id  ->  sp_delete_bet (checks you created it) */
export async function remove(req, res) {
  await callProcedure("sp_delete_bet", [req.user.id, req.params.id]);
  res.json({ id: req.params.id });
}

/* POST /api/bets/:id/vote  { side: "A" | "B" }  ->  sp_place_vote */
export async function vote(req, res) {
  const side = String(req.body.side || "").toUpperCase();
  const { out } = await callProcedure("sp_place_vote", [req.user.id, req.params.id, side], ["new_clout"]);
  res.json({ bet: await getBet(req.params.id, req.user.id), clout: out.new_clout });
}

/* POST /api/bets/:id/reactions  { type: "doubt" | "hype" | "shook" }  ->  sp_toggle_reaction */
export async function react(req, res) {
  const { out } = await callProcedure(
    "sp_toggle_reaction",
    [req.user.id, req.params.id, String(req.body.type || "")],
    ["active"]
  );
  res.json({ bet: await getBet(req.params.id, req.user.id), active: Boolean(out.active) });
}
