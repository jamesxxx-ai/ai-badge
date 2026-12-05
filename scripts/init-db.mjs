import { spawn } from "node:child_process";
import { ensureEmbeddedPostgres } from "./pg-helper.mjs";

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
  const pgHandle = await ensureEmbeddedPostgres();
  try {
    const baseUrl =
      process.env.DATABASE_URL ||
      "postgresql://postgres:postgres@127.0.0.1:5433/postgres?sslmode=disable";
    const dbUrl = baseUrl.includes("connection_limit=")
      ? baseUrl
      : `${baseUrl}${baseUrl.includes("?") ? "&" : "?"}connection_limit=1`;

    await runCmd("npx", ["prisma", "db", "push", "--skip-generate"], {
      DATABASE_URL: dbUrl,
    });
    console.log("[AI Badge DB] Schema pushed successfully.");
  } finally {
    if (pgHandle) {
      await pgHandle.stop();
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
