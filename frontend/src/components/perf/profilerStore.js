/*
 * Keeps the last React <Profiler> measurements OUTSIDE React state.
 * Profiler's onRender runs after each commit; calling setState on the
 * component that contains the Profiler would cause another commit, and so
 * on forever. A small external store read with useSyncExternalStore by a
 * component next to (not inside) the Profiler avoids that loop.
 */
let entries = [];
const listeners = new Set();

export const profilerStore = {
  record(id, phase, actualDuration, baseDuration) {
    entries = [{ n: (entries[0] ? entries[0].n : 0) + 1, id, phase, actual: actualDuration, base: baseDuration }, ...entries].slice(0, 8);
    listeners.forEach(listener => listener());
  },
  clear() {
    entries = [];
    listeners.forEach(listener => listener());
  },
  subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  get: () => entries
};
