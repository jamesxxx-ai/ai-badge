import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { spawn } from "node:child_process";
import { ensureEmbeddedPostgres } from "./pg-helper.mjs";

function loadEnvIfNeeded() {
  const envPath = path.resolve(process.cwd(), ".env");
  if (!fs.existsSync(envPath)) {
    const secret = crypto.randomBytes(32).toString("hex");
    const encKey = crypto.randomBytes(32).toString("hex");
    const content = [
      'DATABASE_URL="postgresql://postgres:postgres@127.0.0.1:5433/postgres?sslmode=disable"',
      'USE_EMBEDDED_POSTGRES="true"',
      'EMBEDDED_PG_PORT="5433"',
      'NEXT_PUBLIC_APP_URL="http://localhost:3000"',
      `APP_SECRET="${secret}"`,
      `TOKEN_ENCRYPTION_KEY="${encKey}"`,
      'ENABLE_DEV_AUTH="true"',
      'ADMIN_USERNAMES="alexchen,admin"',
      'CRON_SECRET="local-dev-cron-secret"',
      "",
    ].join("\n");
    fs.writeFileSync(envPath, content, "utf8");
    console.log("[AI Badge] Auto-created .env with fresh encryption keys.");
  }

  const lines = fs.readFileSync(envPath, "utf8").split("\n");
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let val = trimmed.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (process.env[key] === undefined) {
      process.env[key] = val;
    }
  }
}

function runCmd(cmd, args, extraEnv = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, {
      stdio: "inherit",
      env: { ...process.env, ...extraEnv },
      shell: process.platform === "win32",
    });
    child.on("exit", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${cmd} ${args.join(" ")} exited with code ${code}`));
    });
  });
}

async function main() {
  loadEnvIfNeeded();
  const pgHandle = await ensureEmbeddedPostgres();

  const parsedDb = new URL(process.env.DATABASE_URL);
  parsedDb.searchParams.set("connection_limit", "1");
  const pushUrl = parsedDb.toString();
  parsedDb.searchParams.set("pgbouncer", "true");
  const runtimeDbUrl = parsedDb.toString();

  console.log("[AI Badge] Syncing PostgreSQL schema with Prisma...");
  await runCmd("npx", ["prisma", "db", "push", "--skip-generate"], { DATABASE_URL: pushUrl });

  console.log("[AI Badge] Seeding default AI tools, identification rules, and showcase profile...");
  await runCmd("npx", ["tsx", "prisma/seed.ts"], { DATABASE_URL: runtimeDbUrl });

  const port = process.env.PORT || "3000";
  console.log(`\n🚀 [AI Badge] Starting Next.js server on http://localhost:${port} ...\n`);
  const nextProc = spawn("npx", ["next", "dev", "-p", port], {
    stdio: "inherit",
    env: { ...process.env, DATABASE_URL: runtimeDbUrl },
  });

  const shutdown = async () => {
    nextProc.kill("SIGINT");
    if (pgHandle) {
      await pgHandle.stop().catch(() => {});
    }
    process.exit(0);
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

main().catch((err) => {
  console.error("[AI Badge] Startup error:", err);
  process.exit(1);
});
