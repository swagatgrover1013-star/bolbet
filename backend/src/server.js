import { app } from "./app.js";
import { env } from "./config/env.js";
import { pool } from "./config/db.js";
import { resolveExpiredBets } from "./services/betService.js";

async function start() {
  try {
    const [rows] = await pool.query("SELECT VERSION() AS version");
    console.log(`[db] connected to MySQL ${rows[0].version} as ${env.db.user}`);
  } catch (err) {
    console.error(`[db] could not connect (${err.code}): ${err.message}`);
    console.error("[db] Did you run database/install.sql and create backend/.env?");
  }

  app.listen(env.port, () => console.log(`[api] BOLBET API on http://localhost:${env.port}/api`));

  // Backup for the MySQL event: close expired bets every 30 seconds.
  setInterval(() => {
    resolveExpiredBets()
      .then(n => { if (n) console.log(`[bets] resolved ${n} expired bet(s)`); })
      .catch(() => {});
  }, 30000);
}

start();
