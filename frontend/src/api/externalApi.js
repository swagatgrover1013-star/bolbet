import { external, withRetry } from "./client";

const TVMAZE = "https://api.tvmaze.com";
const GITHUB = "https://api.github.com";

export const tvApi = {
  search: (q, signal) => external.get(TVMAZE + "/search/shows", { params: { q }, signal }),
  page: page => external.get(TVMAZE + "/shows", { params: { page } })
};

export async function fetchGithub(login) {
  // Two requests at the same time; Promise.all waits for both.
  const [profile, repos] = await Promise.all([
    withRetry(() => external.get(GITHUB + "/users/" + login)),
    withRetry(() => external.get(GITHUB + "/users/" + login + "/repos", { params: { sort: "updated", per_page: 6 } }))
  ]);
  return { profile: profile.data, repos: repos.data };
}
