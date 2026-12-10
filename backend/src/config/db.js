import mysql from "mysql2/promise";
import { env } from "./env.js";

/* One connection pool for the whole API. */
export const pool = mysql.createPool({
  ...env.db,
  ssl: env.ssl,
  allowPublicKeyRetrieval: env.allowPublicKeyRetrieval,
  connectionLimit: process.env.VERCEL ? 3 : 10,   // serverless: keep few connections per instance
  decimalNumbers: true,     // return DECIMAL / SUM() results as numbers, not strings
  dateStrings: false
});

/* Run a query and return just the rows. */
export async function query(sql, params = []) {
  const [rows] = await pool.query(sql, params);
  return rows;
}

/*
 * Call a stored procedure.
 *   callProcedure("sp_place_vote", [userId, betId, "A"], ["new_clout"])
 * runs   CALL sp_place_vote(?, ?, ?, @new_clout)
 * then   SELECT @new_clout AS new_clout
 * on the SAME connection (session variables belong to one connection).
 * Returns { out: { new_clout: 1250 }, resultSets: [ [...rows], ... ] }
 */
export async function callProcedure(name, inArgs = [], outNames = []) {
  const conn = await pool.getConnection();
  try {
    const placeholders = [...inArgs.map(() => "?"), ...outNames.map(n => "@" + n)].join(", ");
    const [results] = await conn.query(`CALL ${name}(${placeholders})`, inArgs);

    let out = {};
    if (outNames.length) {
      const [rows] = await conn.query("SELECT " + outNames.map(n => `@${n} AS ${n}`).join(", "));
      out = rows[0];
    }
    // A CALL returns each SELECT inside the procedure as an array, then a status packet.
    const resultSets = Array.isArray(results) ? results.filter(Array.isArray) : [];
    return { out, resultSets };
  } finally {
    conn.release();
  }
}

/* Run several statements as one transaction from the API side. */
export async function withTransaction(work) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const result = await work(conn);
    await conn.commit();
    return result;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}
