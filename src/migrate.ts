import fs from "fs";
import path from "path";
import pool from "./db";

export async function runMigrations(): Promise<void> {
  const schemaPath = path.resolve(process.cwd(), "src", "schema.sql");
  const sql = fs.readFileSync(schemaPath, "utf-8");
  await pool.query(sql);
  console.log("Database migrations completed successfully.");
}
