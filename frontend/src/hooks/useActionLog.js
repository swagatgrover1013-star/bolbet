import { useSyncExternalStore } from "react";
import { subscribeLog, getLog } from "../store/actionLog";

/* Live list of Redux actions recorded by the logger middleware. */
export function useActionLog() {
  return useSyncExternalStore(subscribeLog, getLog);
}
