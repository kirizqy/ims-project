const { spawnSync } = require("node:child_process");
const { existsSync } = require("node:fs");
const { resolve } = require("node:path");
const { config } = require("dotenv");

const envPath = resolve(__dirname, "..", ".env.test");

if (!existsSync(envPath)) {
  console.error("Missing apps/api/.env.test. Copy apps/api/.env.test.example first.");
  process.exit(1);
}

config({ path: envPath, override: true, quiet: true });

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  console.error("DATABASE_URL is required in apps/api/.env.test.");
  process.exit(1);
}

try {
  const databaseName = new URL(databaseUrl).pathname.replace(/^\//, "");

  if (!/test/i.test(databaseName)) {
    console.error("Refusing to run against a non-test database. Database name must contain 'test'.");
    process.exit(1);
  }
} catch {
  console.error("DATABASE_URL in apps/api/.env.test is not a valid PostgreSQL URL.");
  process.exit(1);
}

const args = process.argv.slice(2);
const prismaArgs = args[0] === "prisma" ? args.slice(1) : args;
const command = "prisma";
const result = spawnSync(command, prismaArgs, {
  env: process.env,
  shell: process.platform === "win32",
  stdio: "inherit",
});

if (result.error) {
  console.error(result.error.message);
}

process.exit(result.status ?? 1);
