import { selectBetStats, selectVotesByCategory, shareOfA } from "./selectors";
import { SAMPLE_BETS, makeBet } from "../test/fixtures";

const stateWith = items => ({ bets: { items } });

describe("dashboard selectors", () => {
  test("selectBetStats totals", () => {
    const stats = selectBetStats(stateWith(SAMPLE_BETS));
    expect(stats).toMatchObject({ total: 4, live: 3, closed: 1, votes: 500, avgVotes: 125 });
    expect(stats.mostDivided.id).toBe(3);      // 51 / 49 is the closest call
  });

  test("empty list gives zeros, not NaN", () => {
    expect(selectBetStats(stateWith([]))).toEqual({ total: 0, live: 0, closed: 0, votes: 0, avgVotes: 0, mostDivided: null });
  });

  test("memoised: same input -> the very same object (no recalculation)", () => {
    const state = stateWith(SAMPLE_BETS);
    expect(selectBetStats(state)).toBe(selectBetStats({ ...state, wallet: { clout: 5 } }));
    expect(selectBetStats(stateWith([...SAMPLE_BETS]))).not.toBe(selectBetStats(state));
  });

  test("votes by category, biggest first", () => {
    expect(selectVotesByCategory(stateWith(SAMPLE_BETS))).toEqual([
      { label: "Academics", value: 300 },
      { label: "Campus Drama", value: 100 },
      { label: "Sports", value: 100 }
    ]);
  });

  test("shareOfA is 50 when nobody voted", () => {
    expect(shareOfA(makeBet({ votesA: 0, votesB: 0 }))).toBe(50);
    expect(shareOfA(makeBet({ votesA: 3, votesB: 1 }))).toBe(75);
  });
});
