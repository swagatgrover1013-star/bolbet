import { useCallback, useRef, useState } from "react";
import { errorMessage } from "../api/client";

/* Runs any promise and tracks its loading / success / error state, with retry. */
export function useAsync() {
  const [state, setState] = useState({ status: "idle", data: null, error: null });
  const last = useRef(null);

  const run = useCallback(async (factory, messages) => {
    last.current = { factory, messages };
    setState(s => ({ ...s, status: "loading", error: null }));
    try {
      const data = await factory();
      setState({ status: "success", data, error: null });
      return data;
    } catch (err) {
      setState({ status: "error", data: null, error: errorMessage(err, messages) });
    }
  }, []);

  const retry = useCallback(() => {
    if (last.current) run(last.current.factory, last.current.messages);
  }, [run]);

  return { ...state, run, retry };
}
