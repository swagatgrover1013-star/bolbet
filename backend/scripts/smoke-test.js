/*
 * API smoke test: runs real HTTP requests against a running backend + a freshly
 * installed database, and checks the important flows end to end.
 *   npm run smoke                        (API at http://localhost:5000/api)
 *   API_URL=https://example.com/api npm run smoke
 * Exits with code 1 if any check fails, so CI can use it.
 * Note: it creates (and then deletes) a bet and casts one vote.
 */
const API = (process.env.API_URL || "http://localhost:5000/api").replace(/\/+$/, "");
let passed = 0;
let failed = 0;

async function call(method, path, { token, body } = {}) {
  const res = await fetch(API + path, {
    method,
    headers: { "content-type": "application/json", ...(token ? { authorization: "Bearer " + token } : {}) },
    body: body ? JSON.stringify(body) : undefined
  });
  let data = null;
  try { data = await res.json(); } catch { /* empty body */ }
  return { status: res.status, data };
}

function check(name, condition, detail = "") {
  if (condition) { passed++; console.log("  ok   " + name); }
  else { failed++; console.log("  FAIL " + name + (detail ? "  -> " + detail : "")); }
}

async function login(username) {
  const r = await call("POST", "/auth/login", { body: { username, password: "Password@123" } });
  return r.data && r.data.token;
}

async function main() {
  console.log("Smoke testing " + API);

  const health = await call("GET", "/health");
  check("GET /health", health.status === 200 && health.data.ok === true, JSON.stringify(health.data));

  const list = await call("GET", "/bets");
  check("GET /bets returns bets", list.status === 200 && list.data.bets.length > 0);

  const bad = await call("POST", "/auth/login", { body: { username: "meera", password: "wrong" } });
  check("wrong password -> 401", bad.status === 401);

  const meera = await login("meera");
  const arjun = await login("arjun");
  check("meera and arjun can log in", Boolean(meera && arjun));

  const me = await call("GET", "/auth/me", { token: meera });
  check("GET /auth/me", me.status === 200 && me.data.username === "meera");

  const noAuth = await call("POST", "/bets", { body: {} });
  check("creating a bet needs a login -> 401", noAuth.status === 401);

  const invalid = await call("POST", "/bets", { token: meera, body: { question: "Short?", optionA: "a", optionB: "b", category: "Sports", hours: 5 } });
  check("invalid bet -> 400", invalid.status === 400);

  const created = await call("POST", "/bets", {
    token: meera,
    body: { question: "Will the CI pipeline pass on the first try?", optionA: "Obviously", optionB: "Never", category: "Random", hours: 1 }
  });
  check("POST /bets (sp_create_bet) -> 201", created.status === 201 && created.data.id > 0, JSON.stringify(created.data));
  const betId = created.data && created.data.id;

  const before = await call("GET", "/auth/me", { token: arjun });
  const vote = await call("POST", "/bets/" + betId + "/vote", { token: arjun, body: { side: "A" } });
  check("POST /bets/:id/vote (sp_place_vote)", vote.status === 200 && vote.data.bet.myVote === "A", JSON.stringify(vote.data));
  check("voting pays the +10 clout bonus (trigger keeps clout = ledger)", vote.data && vote.data.clout === before.data.clout + 10);

  const again = await call("POST", "/bets/" + betId + "/vote", { token: arjun, body: { side: "B" } });
  check("voting twice -> 409 (UNIQUE key / SIGNAL)", again.status === 409, JSON.stringify(again.data));

  const notOwner = await call("DELETE", "/bets/" + betId, { token: arjun });
  check("only the creator can delete -> 403", notOwner.status === 403, JSON.stringify(notOwner.data));

  for (const period of ["weekly", "alltime"]) {
    const board = await call("GET", "/leaderboard?period=" + period);
    check("GET /leaderboard?period=" + period, board.status === 200 && board.data.rows.length > 0);
  }
  const badPeriod = await call("GET", "/leaderboard?period=forever");
  check("bad leaderboard period -> 400", badPeriod.status === 400);

  const cats = await call("GET", "/meta/categories");
  check("GET /meta/categories (view)", cats.status === 200 && cats.data.length === 6);

  const posts = await call("GET", "/posts");
  check("GET /posts", posts.status === 200);

  const removed = await call("DELETE", "/bets/" + betId, { token: meera });
  check("creator deletes the bet (sp_delete_bet)", removed.status === 200);

  const gone = await call("GET", "/bets/" + betId);
  check("deleted bet -> 404", gone.status === 404);

  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
}

main().catch(err => {
  console.error("Smoke test crashed:", err.message);
  process.exit(1);
});
