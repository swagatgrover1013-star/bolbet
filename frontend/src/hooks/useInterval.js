import { useEffect, useRef } from "react";

/* Calls `callback` every `delay` ms (null pauses it). The latest callback is
   always used, so it never runs with stale props. Used to poll the API. */
export function useInterval(callback, delay) {
  const saved = useRef(callback);
  saved.current = callback;

  useEffect(() => {
    if (delay === null) return;
    const id = setInterval(() => saved.current(), delay);
    return () => clearInterval(id);
  }, [delay]);
}
