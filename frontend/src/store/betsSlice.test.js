import reducer, { fetchBets, voteOnBet, deleteBet, createBet } from "./betsSlice";
import { makeStore } from "./index";
import { betsApi } from "../api/betsApi";
import { makeBet, ok, httpError } from "../test/fixtures";

jest.mock("../api/betsApi");                 // no real HTTP requests in tests

const initial = { items: [], status: "idle", fetching: false, error: null };

describe("bets reducer (pure function: state + action -> new state)", () => {
  test("fetch pending -> loading, fulfilled -> stores the bets", () => {
    let state = reducer(initial, { type: fetchBets.pending.type });
    expect(state).toMatchObject({ status: "loading", fetching: true });

    const bets = [makeBet({ id: 1 }), makeBet({ id: 2 })];
    state = reducer(state, { type: fetchBets.fulfilled.type, payload: { bets, clout: 10 } });
    expect(state).toMatchObject({ status: "succeeded", fetching: false, error: null });
    expect(state.items).toHaveLength(2);
  });

  test("a failed refresh keeps the bets already on screen", () => {
    const loaded = { ...initial, status: "succeeded", items: [makeBet()] };
    const state = reducer(loaded, { type: fetchBets.rejected.type, payload: "Server down" });
    expect(state.status).toBe("succeeded");
    expect(state.error).toBe("Server down");
    expect(state.items).toHaveLength(1);
  });

  test("a failed first load is reported as failed", () => {
    const state = reducer({ ...initial, status: "loading" }, { type: fetchBets.rejected.type, payload: "Server down" });
    expect(state.status).toBe("failed");
  });

  test("a vote replaces only that bet, and leaves the others as the SAME objects", () => {
    const a = makeBet({ id: 1 }), b = makeBet({ id: 2 });
    const before = { ...initial, items: [a, b] };
    const voted = { ...a, myVote: "A", votesA: a.votesA + 1 };
    const after = reducer(before, { type: voteOnBet.fulfilled.type, payload: { bet: voted, clout: 20 } });
    expect(after.items[0]).toEqual(voted);
    expect(after.items[1]).toBe(b);          // same reference: React.memo(BetCard) can skip it
  });

  test("create adds to the top, delete removes by id", () => {
    let state = reducer({ ...initial, items: [makeBet({ id: 1 })] }, { type: createBet.fulfilled.type, payload: makeBet({ id: 9 }) });
    expect(state.items.map(b => b.id)).toEqual([9, 1]);
    state = reducer(state, { type: deleteBet.fulfilled.type, payload: 1 });
    expect(state.items.map(b => b.id)).toEqual([9]);
  });
});

describe("bets thunks with a real store (integration: thunk + API + reducers)", () => {
  test("fetchBets loads bets and the wallet slice picks up the clout", async () => {
    betsApi.list.mockReturnValue(ok({ bets: [makeBet()], clout: 777 }));
    const store = makeStore();
    await store.dispatch(fetchBets({ force: true }));
    expect(store.getState().bets.items).toHaveLength(1);
    expect(store.getState().wallet.clout).toBe(777);
  });

  test("fetchBets is skipped while another fetch is running (condition)", async () => {
    let finish;
    betsApi.list.mockReturnValue(new Promise(resolve => { finish = resolve; }));
    const store = makeStore();
    const first = store.dispatch(fetchBets());
    store.dispatch(fetchBets());              // ignored: one is already in flight
    finish({ data: { bets: [], clout: null } });
    await first;
    expect(betsApi.list).toHaveBeenCalledTimes(1);
  });

  test("voteOnBet surfaces the server's error message", async () => {
    betsApi.vote.mockRejectedValue(httpError(409, "You already voted on this bet."));
    const store = makeStore();
    await expect(store.dispatch(voteOnBet({ id: 1, side: "A" })).unwrap()).rejects.toBe("You already voted on this bet.");
  });
});
