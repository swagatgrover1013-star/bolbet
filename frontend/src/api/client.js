import axios from "axios";
import { storage } from "../utils/storage";
import { sleep } from "../utils/format";
import { config as appConfig } from "../config/appConfig";

export const TOKEN_KEY = "bolbet-token";
export const LOGOUT_EVENT = "bolbet:session-expired";

/* Our own backend (VITE_API_URL). In development Vite forwards /api to http://localhost:5000. */
export const api = axios.create({ baseURL: appConfig.apiUrl, timeout: 12000 });

/* Third-party APIs (TVMaze, GitHub). Separate instance so our token is never sent to them. */
export const external = axios.create({ timeout: 12000 });

// Request interceptor: attach the login token to every call to our API.
api.interceptors.request.use(config => {
  const token = storage.load(TOKEN_KEY, null);
  if (token) config.headers.Authorization = "Bearer " + token;
  return config;
});

// Response interceptor: if the server says our token is no longer valid, log out.
api.interceptors.response.use(
  response => response,
  error => {
    if (error.response && error.response.status === 401 && storage.load(TOKEN_KEY, null)) {
      window.dispatchEvent(new Event(LOGOUT_EVENT));
    }
    return Promise.reject(error);
  }
);

// Only retry problems that might fix themselves: no network, server errors, rate limits.
export function isRetryable(err) {
  if (axios.isCancel(err)) return false;
  const status = err.response && err.response.status;
  return !status || status >= 500 || status === 429;
}

// Try a request, and if it fails for a retryable reason wait and try again
// (500ms, then 1000ms). This is called exponential backoff.
export async function withRetry(request, retries = 2, delay = 500) {
  try {
    return await request();
  } catch (err) {
    if (retries <= 0 || !isRetryable(err)) throw err;
    await sleep(delay);
    return withRetry(request, retries - 1, delay * 2);
  }
}

// Turn an axios error into a sentence a person can read.
// Our backend sends { error: "..." }, often written in the SQL procedure itself.
export function errorMessage(err, custom = {}) {
  if (!err) return "Something went wrong.";
  const status = err.response && err.response.status;
  if (status && custom[status]) return custom[status];
  const serverMessage = err.response && err.response.data && err.response.data.error;
  if (serverMessage) return serverMessage;
  if (status === 404) return "We couldn't find that.";
  if (status === 403 || status === 429) return "Too many requests. Give it a minute, then retry.";
  if (status >= 500) return "The server is having a moment. Try again.";
  if (err.code === "ECONNABORTED") return "That took too long. Check your connection.";
  if (!status) return "Network error. Is the backend running?";
  return err.message || "Something went wrong.";
}
