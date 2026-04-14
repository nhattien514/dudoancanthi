import { Pool } from "pg";

const pool = new Pool(
  process.env.DATABASE_URL
    ? {
        connectionString: process.env.DATABASE_URL,
        ssl: { rejectUnauthorized: false },
      }
    : {
        host: process.env.DB_HOST || "localhost",
        port: Number(process.env.DB_PORT) || 5433,
        database: process.env.DB_NAME || "premo_myopia",
        user: process.env.DB_USER || "premo",
        password: process.env.DB_PASSWORD,
      }
);

pool.on("error", (err) => {
  console.error("Unexpected database pool error", err);
});

export default pool;
