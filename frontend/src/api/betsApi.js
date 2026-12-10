import { api } from "./client";

export const betsApi = {
  list: () => api.get("/bets"),
  create: bet => api.post("/bets", bet),
  remove: id => api.delete("/bets/" + id),
  vote: (id, side) => api.post("/bets/" + id + "/vote", { side }),
  react: (id, type) => api.post("/bets/" + id + "/reactions", { type })
};
