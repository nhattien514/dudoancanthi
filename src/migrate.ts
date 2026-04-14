import fs from "fs/promises";
import path from "path";
import pool from "./db";

export async function runMigrations(): Promise<void> {
  const schemaPath = path.resolve(process.cwd(), "src", "schema.sql");
  try {
    const sql = await fs.readFile(schemaPath, "utf-8");
    await pool.query(sql);
    console.log("Database migrations completed successfully.");
  } catch (err) {
    throw new Error(`Migration failed: ${(err as Error).message}`);
  }
}
