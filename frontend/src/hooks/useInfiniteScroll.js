import { useEffect, useRef } from "react";

/* Infinite scroll: watches an invisible div at the bottom of the list with
   IntersectionObserver and calls onLoadMore when it comes into view. */
export function useInfiniteScroll(onLoadMore, enabled, deps) {
  const sentinelRef = useRef(null);
  const onScreen = useRef(false);
  const callback = useRef(onLoadMore);
  callback.current = onLoadMore;

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || !enabled) return;
    const observer = new IntersectionObserver(([entry]) => {
      onScreen.current = entry.isIntersecting;
      if (entry.isIntersecting) callback.current();
    }, { rootMargin: "300px" });
    observer.observe(el);
    return () => { observer.disconnect(); onScreen.current = false; };
  }, [enabled]);

  // If the list is still too short to push the sentinel off screen, keep loading.
  useEffect(() => {
    if (!enabled || !onScreen.current) return;
    const timer = setTimeout(() => callback.current(), 150);
    return () => clearTimeout(timer);
  }, deps); // eslint-disable-line react-hooks/exhaustive-deps

  return sentinelRef;
}
