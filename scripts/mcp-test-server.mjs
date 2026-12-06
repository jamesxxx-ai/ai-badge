// Isolated local integration environment. Never uses the project's normal .env/database.
import { ensureEmbeddedPostgres, isPortOpen } from "./pg-helper.mjs";
import { spawn } from "node:child_process";
import { randomBytes, createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
const port = Number(process.env.MCP_TEST_PORT || 3124);
const pgPort = Number(process.env.MCP_TEST_PG_PORT || 5549);
if (await isPortOpen(port) || await isPortOpen(pgPort)) throw new Error("Test ports are already occupied. Choose different MCP_TEST_PORT/MCP_TEST_PG_PORT values.");
const dir = path.resolve(`.data/mcp-integration-${Date.now()}`);
await mkdir(dir, { recursive: true });
const dbUrl = `postgresql://postgres:postgres@127.0.0.1:${pgPort}/postgres?sslmode=disable&connection_limit=1&pgbouncer=true`;
const env = { ...process.env, DATABASE_URL: dbUrl, PUBLIC_PREVIEW: "false", ENABLE_DEV_AUTH: "true", NODE_ENV: "development", NEXT_PUBLIC_APP_URL: `http://127.0.0.1:${port}`, APP_SECRET: randomBytes(32).toString("hex"), TOKEN_ENCRYPTION_KEY: randomBytes(32).toString("hex"), SEED_LOCAL_DEMO: "false" };
const pg = await ensureEmbeddedPostgres({ dataDir: path.join(dir, "pg"), port: pgPort });
const run = (command, args) => new Promise((resolve, reject) => {
  const child = spawn(command, args, { env, stdio: "inherit" });
  child.once("error", reject); child.once("exit", code => code === 0 ? resolve() : reject(new Error(`${command} exited ${code}`)));
});
let server;
process.on("SIGINT", () => server?.kill("SIGINT"));
process.on("SIGTERM", () => server?.kill("SIGTERM"));
try {
  await run("npx", ["prisma", "migrate", "deploy"]);
  await run("npx", ["tsx", "prisma/seed.ts"]);
  const { PrismaClient } = await import("@prisma/client");
  const db = new PrismaClient({ datasourceUrl: dbUrl });
  const user = await db.user.create({ data: { username: "mcp-integration", displayName: "MCP Integration Test", selfProfile: { create: { specialties: [], productLinksJson: [], hackathonAwardsJson: [] } }, visibilitySetting: { create: { allowAgentRead: true } } } });
  const session = randomBytes(32).toString("base64url");
  await db.userSession.create({ data: { userId: user.id, tokenHash: createHash("sha256").update(session).digest("hex"), expiresAt: new Date(Date.now() + 86400000) } });
  await db.$disconnect();
  await writeFile(".data/mcp-test-runtime.json", JSON.stringify({ origin: env.NEXT_PUBLIC_APP_URL, databaseUrl: dbUrl, cookie: `aibadge_session=${session}`, userId: user.id }), { mode: 0o600 });
  server = spawn("npx", ["next", "dev", "--hostname", "127.0.0.1", "--port", String(port)], { env, stdio: "inherit" });
  console.log(`Isolated MCP test environment: ${env.NEXT_PUBLIC_APP_URL}/verify`);
  await new Promise(resolve => server.once("exit", resolve));
} finally { if (pg) await pg.stop(); }
