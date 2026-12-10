import { useEffect, useState } from "react";
import axios from "axios";
import { authApi } from "../api/authApi";
import { useDebounce } from "./useDebounce";

/* Async validation: is this username free? Asks our backend (which asks
   MySQL) after you stop typing. Old requests are cancelled. */
export function useUsernameCheck(username, enabled) {
  const debounced = useDebounce(username, 500);
  const [result, setResult] = useState({ status: "idle", for: "" });

  useEffect(() => {
    if (!enabled || !debounced) { setResult({ status: "idle", for: "" }); return; }
    const controller = new AbortController();
    setResult({ status: "checking", for: debounced });
    authApi.checkUsername(debounced, controller.signal)
      .then(res => setResult({ status: res.data.available ? "available" : "taken", for: debounced }))
      .catch(err => { if (!axios.isCancel(err)) setResult({ status: "unknown", for: debounced }); });
    return () => controller.abort();          // cancel the old request if the name changes
  }, [debounced, enabled]);

  if (!enabled || !username) return "idle";
  return result.for === username ? result.status : "checking";
}
