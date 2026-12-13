import { configureStore } from "@reduxjs/toolkit";
import betsReducer from "./betsSlice";
import walletReducer from "./walletSlice";
import feedReducer from "./feedSlice";
import wallReducer from "./wallSlice";
import { loggerMiddleware } from "./actionLog";
import { config } from "../config/appConfig";

/*
 * Global state that many pages share:
 *   bets   — every bet, your votes, reactions, results
 *   wallet — your clout
 *   feed   — the activity feed and ticker
 *   wall   — the current page of Wall posts
 * The database is the source of truth; nothing is kept in localStorage any more.
 */
export const rootReducer = {
  bets: betsReducer,
  wallet: walletReducer,
  feed: feedReducer,
  wall: wallReducer
};

/* A factory, so tests can create a fresh store (optionally with starting state). */
export function makeStore(preloadedState) {
  return configureStore({
    reducer: rootReducer,
    preloadedState,
    middleware: getDefaultMiddleware => getDefaultMiddleware().concat(loggerMiddleware),
    devTools: config.reduxDevTools            // off in production builds (see .env.production)
  });
}

export const store = makeStore();
