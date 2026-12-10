import { nanoid } from "@reduxjs/toolkit";

/* A tiny external store holding the last 30 Redux actions,
   read by the "Under the hood" page through useSyncExternalStore. */
const actionLog = {
  entries: [],
  listeners: new Set(),
  push(type) {
    this.entries = [{ id: nanoid(), type, time: new Date().toLocaleTimeString() }, ...this.entries].slice(0, 30);
    this.listeners.forEach(listener => listener());
  }
};

export const subscribeLog = listener => {
  actionLog.listeners.add(listener);
  return () => actionLog.listeners.delete(listener);
};
export const getLog = () => actionLog.entries;

/* Middleware: sees every action after the reducers have handled it. */
export const loggerMiddleware = () => next => action => {
  const result = next(action);
  if (action && action.type) actionLog.push(action.type);
  return result;
};
