import { existsSync } from "node:fs";
import { join } from "node:path";
import { config } from "dotenv";

process.env.NODE_ENV = "test";

const envPath = join(process.cwd(), ".env.test");

if (existsSync(envPath)) {
  config({ path: envPath, override: true, quiet: true });
}

process.env.JWT_SECRET ??= "test-secret";
process.env.JWT_EXPIRES_IN ??= "1h";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL is required. Copy apps/api/.env.test.example to apps/api/.env.test.");
}

const databaseName = new URL(databaseUrl).pathname.replace(/^\//, "");

if (!/test/i.test(databaseName)) {
  throw new Error("Refusing to run e2e tests against a non-test database. Database name must contain 'test'.");
}
