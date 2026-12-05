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
  await run("npx", ["prisma", "generate"]);

  const dbUrl = process.env.DATABASE_URL || "";
  const isRemotePostgres =
    dbUrl.startsWith("postgres") &&
    !dbUrl.includes("127.0.0.1") &&
    !dbUrl.includes("localhost");

  if (isRemotePostgres && process.env.PUBLIC_PREVIEW !== "true") {
    console.log("[Vercel Build] Detected cloud PostgreSQL DATABASE_URL -> syncing schema & seeding default tools...");
    await run("npx", ["prisma", "db", "push", "--skip-generate"]);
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
