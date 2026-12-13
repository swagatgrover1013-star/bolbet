import { useEffect, useState } from "react";

/*
 * true once `timestamp` is in the past.
 * Unlike useNow (which re-renders every second), this re-renders the
 * component exactly once: when the moment arrives. Bet cards use it to
 * disable voting at closing time without ticking every second.
 */
const MAX_TIMEOUT = 2147483647;                 // setTimeout's limit (~24.8 days)

export function useHasPassed(timestamp) {
  const [passed, setPassed] = useState(() => Date.now() >= timestamp);

  useEffect(() => {
    const wait = timestamp - Date.now();
    setPassed(wait <= 0);
    if (wait <= 0) return;
    const timer = setTimeout(() => setPassed(true), Math.min(wait, MAX_TIMEOUT));
    return () => clearTimeout(timer);
  }, [timestamp]);

  return passed;
}
