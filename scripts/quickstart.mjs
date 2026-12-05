import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";

function run(cmd, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, {
      stdio: "inherit",
      shell: process.platform === "win32",
    });
    child.on("exit", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${cmd} ${args.join(" ")} failed with exit code ${code}`));
    });
  });
}

async function main() {
  if (!fs.existsSync(path.resolve(process.cwd(), "node_modules"))) {
    console.log("[AI Badge Quickstart] Installing dependencies...");
    await run("npm", ["install"]);
  }
  await run("npx", ["prisma", "generate"]);
  await run("node", ["scripts/dev-with-db.mjs"]);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
