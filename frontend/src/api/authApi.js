import { api } from "./client";

export const authApi = {
  register: data => api.post("/auth/register", data),
  login: (username, password) => api.post("/auth/login", { username, password }),
  logout: () => api.post("/auth/logout"),
  me: () => api.get("/auth/me"),
  checkUsername: (username, signal) => api.get("/auth/check-username", { params: { username }, signal })
};
