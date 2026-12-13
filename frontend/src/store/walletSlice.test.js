import reducer, { cloutSynced } from "./walletSlice";
import { fetchBets, voteOnBet } from "./betsSlice";

describe("wallet slice", () => {
  test("starts as a guest (null clout) and can be synced", () => {
    const state = reducer(undefined, { type: "@@init" });
    expect(state.clout).toBeNull();
    expect(reducer(state, cloutSynced(150)).clout).toBe(150);
  });

  test("reacts to actions owned by the bets slice (extraReducers)", () => {
    let state = reducer({ clout: 100 }, { type: fetchBets.fulfilled.type, payload: { bets: [], clout: 120 } });
    expect(state.clout).toBe(120);
    state = reducer(state, { type: voteOnBet.fulfilled.type, payload: { bet: {}, clout: 130 } });
    expect(state.clout).toBe(130);
  });

  test("a guest fetch (clout: null) does not wipe a known value", () => {
    const state = reducer({ clout: 100 }, { type: fetchBets.fulfilled.type, payload: { bets: [], clout: null } });
    expect(state.clout).toBe(100);
  });
});
