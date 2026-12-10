import { configureStore } from "@reduxjs/toolkit";
import betsReducer from "./betsSlice";
import walletReducer from "./walletSlice";
import feedReducer from "./feedSlice";
import wallReducer from "./wallSlice";
import { loggerMiddleware } from "./actionLog";

/*
 * Global state that many pages share:
 *   bets   — every bet, your votes, reactions, results
 *   wallet — your clout
 *   feed   — the activity feed and ticker
 *   wall   — the current page of Wall posts
 * The database is the source of truth; nothing is kept in localStorage any more.
 */
export const store = configureStore({
  reducer: {
    bets: betsReducer,
    wallet: walletReducer,
    feed: feedReducer,
    wall: wallReducer
  },
  middleware: getDefaultMiddleware => getDefaultMiddleware().concat(loggerMiddleware)
});
