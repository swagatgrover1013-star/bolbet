import { api } from "./client";

export const postsApi = {
  list: ({ page, limit, q }) => api.get("/posts", { params: { page, limit, q: q || undefined } }),
  create: post => api.post("/posts", post),
  update: (id, changes) => api.put("/posts/" + id, changes),
  remove: id => api.delete("/posts/" + id),
  like: id => api.post("/posts/" + id + "/like")
};
