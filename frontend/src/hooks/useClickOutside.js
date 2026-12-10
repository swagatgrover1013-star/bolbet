import { useEffect, useRef } from "react";

/* Calls handler when you click outside `ref` (closes dropdowns). */
export function useClickOutside(ref, handler, active = true) {
  const handlerRef = useRef(handler);
  handlerRef.current = handler;

  useEffect(() => {
    if (!active) return;
    function onDown(e) {
      if (ref.current && !ref.current.contains(e.target)) handlerRef.current(e);
    }
    document.addEventListener("mousedown", onDown);
    document.addEventListener("touchstart", onDown);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("touchstart", onDown);
    };
  }, [ref, active]);
}
