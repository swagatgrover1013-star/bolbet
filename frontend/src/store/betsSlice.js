import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { betsApi } from "../api/betsApi";
import { withRetry, errorMessage } from "../api/client";

/*
 * Bets now live in MySQL. Every thunk calls the API, and the API calls a
 * stored procedure (sp_place_vote, sp_create_bet, ...). Redux keeps the
 * latest copy so every page can read it without fetching again.
 */

// READ. "condition" skips the request if one is already running (polling + manual refresh).
export const fetchBets = createAsyncThunk(
  "bets/fetch",
  async (_arg, { rejectWithValue }) => {
    try {
      const res = await withRetry(() => betsApi.list());
      return res.data;                                // { bets: [...], clout }
    } catch (err) {
      return rejectWithValue(errorMessage(err));
    }
  },
  {
    condition(arg = {}, { getState }) {
      if (!arg.force && getState().bets.fetching) return false;
    }
  }
);

export const voteOnBet = createAsyncThunk("bets/vote", async ({ id, side }, { rejectWithValue }) => {
  try {
    const res = await betsApi.vote(id, side);
    return res.data;                                  // { bet, clout }
  } catch (err) {
    return rejectWithValue(errorMessage(err));
  }
});

export const createBet = createAsyncThunk("bets/create", async (values, { rejectWithValue }) => {
  try {
    const res = await betsApi.create(values);
    return res.data;                                  // the new bet
  } catch (err) {
    return rejectWithValue(errorMessage(err));
  }
});

export const deleteBet = createAsyncThunk("bets/delete", async (id, { rejectWithValue }) => {
  try {
    await betsApi.remove(id);
    return id;
  } catch (err) {
    return rejectWithValue(errorMessage(err));
  }
});

export const toggleReaction = createAsyncThunk("bets/react", async ({ id, type }, { rejectWithValue }) => {
  try {
    const res = await betsApi.react(id, type);
    return res.data;                                  // { bet, active }
  } catch (err) {
    return rejectWithValue(errorMessage(err));
  }
});

function replaceBet(state, bet) {
  const index = state.items.findIndex(b => b.id === bet.id);
  if (index >= 0) state.items[index] = bet;
  else state.items.unshift(bet);
}

const betsSlice = createSlice({
  name: "bets",
  initialState: { items: [], status: "idle", fetching: false, error: null },
  reducers: {},
  extraReducers: builder => {
    builder
      // Each async thunk dispatches pending -> fulfilled OR rejected.
      .addCase(fetchBets.pending, state => {
        state.fetching = true;
        if (state.status === "idle" || state.status === "failed") state.status = "loading";
      })
      .addCase(fetchBets.fulfilled, (state, action) => {
        state.fetching = false;
        state.status = "succeeded";
        state.error = null;
        state.items = action.payload.bets;
      })
      .addCase(fetchBets.rejected, (state, action) => {
        state.fetching = false;
        state.error = action.payload || action.error.message;
        if (state.items.length === 0) state.status = "failed";
      })
      .addCase(voteOnBet.fulfilled, (state, action) => { replaceBet(state, action.payload.bet); })
      .addCase(toggleReaction.fulfilled, (state, action) => { replaceBet(state, action.payload.bet); })
      .addCase(createBet.fulfilled, (state, action) => { state.items.unshift(action.payload); })
      .addCase(deleteBet.fulfilled, (state, action) => {
        state.items = state.items.filter(b => b.id !== action.payload);
      });
  }
});

export default betsSlice.reducer;

export const selectBets = state => state.bets.items;
export const selectBetsStatus = state => state.bets.status;
export const selectBetsError = state => state.bets.error;
