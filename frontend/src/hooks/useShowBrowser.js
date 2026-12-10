import { useCallback, useReducer, useRef } from "react";
import { tvApi } from "../api/externalApi";
import { withRetry, errorMessage } from "../api/client";

/* Browse TVMaze page by page (250 shows per API page), revealing 12 at a time.
   useReducer keeps the related bits of state changing together. */
const CHUNK = 12;
const initialState = { items: [], visible: 0, apiPage: 0, status: "idle", error: null, hasMore: true };

function browseReducer(state, action) {
  switch (action.type) {
    case "reveal":  return { ...state, visible: Math.min(state.visible + CHUNK, state.items.length) };
    case "loading": return { ...state, status: "loading", error: null };
    case "loaded": {
      const items = state.items.concat(action.shows);
      return { ...state, items, status: "idle", apiPage: state.apiPage + 1,
               visible: Math.min(state.visible + CHUNK, items.length) };
    }
    case "end":     return { ...state, status: "idle", hasMore: false };
    case "error":   return { ...state, status: "error", error: action.error };
    default:        return state;
  }
}

export function useShowBrowser() {
  const [state, send] = useReducer(browseReducer, initialState);
  const stateRef = useRef(state);
  stateRef.current = state;

  const loadMore = useCallback(async () => {
    const s = stateRef.current;
    if (s.status === "loading" || s.status === "error") return;
    if (s.visible < s.items.length) { send({ type: "reveal" }); return; }   // still have some in memory
    if (!s.hasMore) return;
    stateRef.current = { ...s, status: "loading" };                          // block double calls
    send({ type: "loading" });
    try {
      const res = await withRetry(() => tvApi.page(s.apiPage));
      send({ type: "loaded", shows: res.data.filter(show => show.image) });
    } catch (err) {
      if (err.response && err.response.status === 404) send({ type: "end" });   // no more pages
      else send({ type: "error", error: errorMessage(err) });
    }
  }, []);

  const retry = useCallback(() => {
    stateRef.current = { ...stateRef.current, status: "idle" };
    loadMore();
  }, [loadMore]);

  return { ...state, loadMore, retry };
}
