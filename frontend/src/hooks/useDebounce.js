import { useEffect, useState } from "react";

/* Waits until the value stops changing for `delay` ms. Used for search boxes
   so we don't call an API on every key press. */
export function useDebounce(value, delay = 300) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);       // cancel if the value changes again first
  }, [value, delay]);
  return debounced;
}
