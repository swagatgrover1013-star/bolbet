import { api } from "./client";

export const metaApi = {
  health: () => api.get("/health"),
  feed: (limit = 12) => api.get("/feed", { params: { limit } }),
  leaderboard: period => api.get("/leaderboard", { params: { period } }),
  colleges: () => api.get("/meta/colleges"),
  dbOverview: () => api.get("/meta/db-overview")
};
