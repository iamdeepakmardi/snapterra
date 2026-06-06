import type { Knex } from "knex";
import dotenv from "dotenv";

dotenv.config();
console.log("DATABASE_URL in knexfile:", process.env.DATABASE_URL);

export const development: Knex.Config = {
  client: "postgresql",
  connection: process.env.DATABASE_URL,
  migrations: {
    directory: "./src/db/migrations",
    extension: "ts",
  },
};

export const production: Knex.Config = {
  client: "postgresql",
  connection: process.env.DATABASE_URL,
  migrations: {
    directory: "./src/db/migrations",
    extension: "ts",
  },
};

const config = {
  development,
  production,
  test_mode: development,
};

export default config;
