import { useEffect, useState } from "react";
import axios from "axios";
import { tvApi } from "../api/externalApi";
import { withRetry, errorMessage } from "../api/client";

/* Search TVMaze. Each new query cancels the previous request with AbortController. */
export function useShowSearch(query) {
  const [state, setState] = useState({ status: "idle", data: [], error: null });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!query) { setState({ status: "idle", data: [], error: null }); return; }
    const controller = new AbortController();
    setState(s => ({ ...s, status: "loading", error: null }));
    withRetry(() => tvApi.search(query, controller.signal))
      .then(res => setState({ status: "success", data: res.data.map(r => r.show), error: null }))
      .catch(err => {
        if (axios.isCancel(err)) return;
        setState({ status: "error", data: [], error: errorMessage(err) });
      });
    return () => controller.abort();
  }, [query, attempt]);

  return { ...state, retry: () => setAttempt(a => a + 1) };
}
