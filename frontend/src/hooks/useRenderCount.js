import { useLayoutEffect, useRef } from "react";

/*
 * Counts how many times a component has rendered (committed to the screen)
 * and writes the number straight into a DOM node, so showing the count does
 * NOT cause another render.
 *   const countRef = useRenderCount();
 *   <b ref={countRef} />
 * Note: in development, React.StrictMode mounts components twice on purpose,
 * so a count can start at 2 there. Production builds count exactly.
 */
export function useRenderCount() {
  const count = useRef(0);
  const node = useRef(null);

  useLayoutEffect(() => {                    // no dependency array: runs after EVERY render
    count.current += 1;
    const el = node.current;
    if (!el) return;
    el.textContent = String(count.current);
    const card = el.closest("[data-render-card]");
    if (card) {                              // restart the flash animation
      card.classList.remove("flash");
      void card.offsetWidth;
      card.classList.add("flash");
    }
  });

  return node;
}
