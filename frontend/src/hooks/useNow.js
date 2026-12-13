import { useSyncExternalStore } from "react";

/*
 * One shared clock for every countdown on screen, using useSyncExternalStore.
 * Only one setInterval runs no matter how many countdowns are visible, and it
 * only runs while at least one component is subscribed (no timer on pages
 * without countdowns, and none left running in tests).
 */
const clock = { now: Date.now(), listeners: new Set(), timer: null };

function tick() {
  clock.now = Date.now();
  clock.listeners.forEach(listener => listener());
}

const subscribe = listener => {
  clock.listeners.add(listener);
  if (!clock.timer) {
    clock.now = Date.now();
    clock.timer = setInterval(tick, 1000);
  }
  return () => {
    clock.listeners.delete(listener);
    if (clock.listeners.size === 0) {
      clearInterval(clock.timer);
      clock.timer = null;
    }
  };
};
const getNow = () => clock.now;

export function useNow() {
  return useSyncExternalStore(subscribe, getNow);
}

/* For tests and the render lab: how many components are listening right now. */
export const clockListenerCount = () => clock.listeners.size;
