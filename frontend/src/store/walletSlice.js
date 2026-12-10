import { createSlice } from "@reduxjs/toolkit";
import { fetchBets, voteOnBet } from "./betsSlice";

/*
 * Your clout. The real number is users.clout in MySQL (kept equal to the
 * ledger by a trigger); this slice just mirrors the latest value the API sent.
 */
const walletSlice = createSlice({
  name: "wallet",
  initialState: { clout: null },                 // null = guest
  reducers: {
    cloutSynced(state, action) { state.clout = action.payload; }
  },
  // extraReducers lets this slice react to actions owned by ANOTHER slice.
  extraReducers: builder => {
    builder
      .addCase(fetchBets.fulfilled, (state, action) => {
        if (action.payload.clout != null) state.clout = action.payload.clout;
      })
      .addCase(voteOnBet.fulfilled, (state, action) => { state.clout = action.payload.clout; });
  }
});

export const { cloutSynced } = walletSlice.actions;
export default walletSlice.reducer;

export const selectClout = state => state.wallet.clout;
