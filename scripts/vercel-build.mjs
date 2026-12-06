import { spawn } from "node:child_process";

function run(cmd, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, {
      stdio: "inherit",
      env: process.env,
      shell: process.platform === "win32",
    });
    child.on("exit", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${cmd} ${args.join(" ")} exited with code ${code}`));
    });
  });
}

async function main() {
  // Branch previews must never migrate a shared production database.
  if (process.env.VERCEL_ENV === "preview" && process.env.PREVIEW_DATABASE_ISOLATED !== "true") {
    process.env.PUBLIC_PREVIEW = "true";
    console.log("[Vercel Build] Branch preview uses synthetic data; no database migration.");
  }
  await run("npx", ["prisma", "generate"]);

  const dbUrl = process.env.DATABASE_URL || "";
  const isRemotePostgres =
    dbUrl.startsWith("postgres") &&
    !dbUrl.includes("127.0.0.1") &&
    !dbUrl.includes("localhost");

  if (isRemotePostgres && process.env.PUBLIC_PREVIEW !== "true") {
    if (!process.env.APP_SECRET || process.env.APP_SECRET.length < 32 || !process.env.TOKEN_ENCRYPTION_KEY || process.env.TOKEN_ENCRYPTION_KEY.length < 32) {
      throw new Error("Configure APP_SECRET and TOKEN_ENCRYPTION_KEY before enabling the production database.");
    }
    console.log("[Vercel Build] Applying versioned database migrations and tool catalog...");
    await run("npx", ["prisma", "migrate", "deploy"]);
    await run("npx", ["tsx", "prisma/seed.ts"]);
  } else {
    console.log("[Vercel Build] No remote DATABASE_URL detected -> skipping schema push during build.");
  }

  await run("npx", ["next", "build"]);
}

main().catch((err) => {
  console.error("[Vercel Build] Failed:", err);
  process.exit(1);
});
