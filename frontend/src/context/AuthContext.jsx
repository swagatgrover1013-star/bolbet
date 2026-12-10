import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useDispatch } from "react-redux";
import { authApi } from "../api/authApi";
import { usersApi } from "../api/usersApi";
import { TOKEN_KEY, LOGOUT_EVENT } from "../api/client";
import { storage } from "../utils/storage";
import { useLocalStorage } from "../hooks/useLocalStorage";
import { cloutSynced } from "../store/walletSlice";
import { useToast } from "./ToastContext";

/*
 * Who is logged in. The token lives in localStorage so a refresh keeps you
 * logged in; the profile itself is always loaded fresh from the API.
 */
const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const dispatch = useDispatch();
  const toast = useToast();
  const [token, setToken] = useLocalStorage(TOKEN_KEY, null);
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(Boolean(token));

  const applyUser = useCallback(next => {
    setUser(next);
    dispatch(cloutSynced(next ? next.clout : null));
  }, [dispatch]);

  // Whenever the token changes (refresh, login, logout) load the profile for it.
  useEffect(() => {
    if (!token) { applyUser(null); setChecking(false); return; }
    let cancelled = false;
    setChecking(true);
    authApi.me()
      .then(res => { if (!cancelled) applyUser(res.data); })
      .catch(err => { if (!cancelled && err.response && err.response.status === 401) setToken(null); })
      .finally(() => { if (!cancelled) setChecking(false); });
    return () => { cancelled = true; };
  }, [token, applyUser, setToken]);

  // The axios interceptor fires this when the server rejects our token.
  useEffect(() => {
    function onExpired() {
      setToken(null);
      toast("Your session expired. Log in again.", "info");
    }
    window.addEventListener(LOGOUT_EVENT, onExpired);
    return () => window.removeEventListener(LOGOUT_EVENT, onExpired);
  }, [setToken, toast]);

  const startSession = useCallback(data => {
    storage.save(TOKEN_KEY, data.token);          // save now so the very next request is authorised
    setToken(data.token);
    applyUser(data.user);
    return data.user;
  }, [setToken, applyUser]);

  const login = useCallback(async (username, password) => {
    const res = await authApi.login(username, password);
    return startSession(res.data);
  }, [startSession]);

  const register = useCallback(async data => {
    const res = await authApi.register(data);
    return startSession(res.data);
  }, [startSession]);

  const logout = useCallback(async () => {
    try { await authApi.logout(); } catch (e) { /* the session is dropped locally anyway */ }
    storage.remove(TOKEN_KEY);
    setToken(null);
    applyUser(null);
  }, [setToken, applyUser]);

  const refreshUser = useCallback(async () => {
    const res = await authApi.me();
    applyUser(res.data);
    return res.data;
  }, [applyUser]);

  const linkGithub = useCallback(async login => {
    const res = await usersApi.linkGithub(login);
    applyUser(res.data);
  }, [applyUser]);

  const value = useMemo(
    () => ({ user, checking, login, register, logout, refreshUser, linkGithub }),
    [user, checking, login, register, logout, refreshUser, linkGithub]
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
