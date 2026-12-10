import { useSyncExternalStore } from "react";

/* One shared clock for every countdown on screen, using useSyncExternalStore.
   Only one setInterval runs no matter how many bet cards are visible. */
const clock = { now: Date.now(), listeners: new Set() };
setInterval(() => {
  clock.now = Date.now();
  clock.listeners.forEach(listener => listener());
}, 1000);

const subscribe = listener => {
  clock.listeners.add(listener);
  return () => clock.listeners.delete(listener);
};
const getNow = () => clock.now;

export function useNow() {
  return useSyncExternalStore(subscribe, getNow);
}
