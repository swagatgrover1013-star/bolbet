import { api } from "./client";

export const usersApi = {
  stats: () => api.get("/users/me/stats"),
  badges: () => api.get("/users/me/badges"),
  ledger: () => api.get("/users/me/ledger"),
  linkGithub: github => api.patch("/users/me/github", { github })
};
