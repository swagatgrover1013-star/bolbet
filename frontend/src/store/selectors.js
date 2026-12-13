import { createSelector } from "@reduxjs/toolkit";
import { selectBets } from "./betsSlice";
import { totalVotes } from "../utils/format";

/*
 * Memoised selectors (createSelector = "reselect").
 * They recompute only when state.bets.items changes. Polling every 15 s that
 * returns the same data, or an unrelated slice changing, gives back the SAME
 * object, so components using it don't re-render for nothing.
 */

export const shareOfA = bet => (totalVotes(bet) === 0 ? 50 : Math.round(bet.votesA / totalVotes(bet) * 100));

export const selectBetStats = createSelector([selectBets], bets => {
  const total = bets.length;
  const live = bets.filter(b => !b.closed).length;
  const votes = bets.reduce((sum, b) => sum + totalVotes(b), 0);

  // The closest call: the voted-on bet whose split is nearest to 50/50.
  let mostDivided = null;
  bets.forEach(b => {
    if (totalVotes(b) === 0) return;
    const gap = Math.abs(50 - shareOfA(b));
    if (!mostDivided || gap < mostDivided.gap) mostDivided = { bet: b, gap };
  });

  return {
    total,
    live,
    closed: total - live,
    votes,
    avgVotes: total ? Math.round(votes / total) : 0,
    mostDivided: mostDivided ? mostDivided.bet : null
  };
});

/* Votes per category, worked out in the browser from the bets already loaded. */
export const selectVotesByCategory = createSelector([selectBets], bets => {
  const totals = new Map();
  bets.forEach(b => totals.set(b.category, (totals.get(b.category) || 0) + totalVotes(b)));
  return [...totals].map(([label, value]) => ({ label, value })).sort((x, y) => y.value - x.value);
});
