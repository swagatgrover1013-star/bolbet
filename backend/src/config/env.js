import "dotenv/config";

export const env = {
  port: Number(process.env.PORT) || 5000,
  clientOrigin: process.env.CLIENT_ORIGIN || "http://localhost:5173",
  sessionDays: Number(process.env.SESSION_DAYS) || 7,
  db: {
    host: process.env.DB_HOST || "localhost",
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || "bolbet_app",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "bolbet"
  },
  // Cloud MySQL (Aiven, Railway, ...) needs TLS: set DB_SSL=true and,
  // if the provider gives you a CA certificate, paste it into DB_SSL_CA.
  ssl: process.env.DB_SSL === "true"
    ? { ca: process.env.DB_SSL_CA ? process.env.DB_SSL_CA.replace(/\\n/g, "\n") : undefined,
        rejectUnauthorized: process.env.DB_SSL_CA ? true : process.env.DB_SSL_REJECT_UNAUTHORIZED !== "false" }
    : undefined,
  // MySQL 8's default login (caching_sha2_password) needs the server's RSA key
  // when TLS is off. Fetching it is only safe when MySQL is on this machine.
  allowPublicKeyRetrieval: process.env.DB_ALLOW_PUBLIC_KEY_RETRIEVAL
    ? process.env.DB_ALLOW_PUBLIC_KEY_RETRIEVAL === "true"
    : ["localhost", "127.0.0.1", "::1"].includes(process.env.DB_HOST || "localhost")
};
