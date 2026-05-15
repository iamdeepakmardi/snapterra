import { Pool } from "pg";
import { isProduction } from "@/lib/env";

let pool: Pool;

declare global {
  var pool: Pool | undefined;
}

if (isProduction) {
  pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false },
  });
} else {
  if (!global.pool) {
    global.pool = new Pool({
      connectionString: process.env.DATABASE_URL,
    });
  }
  pool = global.pool;
}

export const connectDB = async () => {
  try {
    const client = await pool.connect();
    console.log("PG Database connected successfully");
    client.release();
  } catch (error) {
    console.error("Database connection failed: ", error);
  }
};

export const query = async (text: string, params?: unknown[]) => {
  try {
    const result = await pool.query(text, params);
    return result;
  } catch (error) {
    console.error("DB error: ", error);
    throw error;
  }
};

export const getClient = async () => {
  return await pool.connect();
};

export default pool;
