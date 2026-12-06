import { readFile } from "node:fs/promises";
import { spawn } from "node:child_process";
const cfg = JSON.parse(await readFile(".data/mcp-test-runtime.json", "utf8"));
if (!cfg.origin.startsWith("http://127.0.0.1:")) throw new Error("Only isolated local integration environments are supported");
for (const file of ["scripts/check-mcp-integration.mjs", "scripts/check-account-integration.mjs", "scripts/check-creations-integration.mjs", "scripts/check-agent-integration.mjs", "scripts/check-agent-reliability.mjs", "scripts/check-first-call.mjs", "scripts/check-people-services.mjs"]) {
  await new Promise((resolve, reject) => {
    const child = spawn("npx", ["tsx", file], { stdio: "inherit", env: { ...process.env, DATABASE_URL: cfg.databaseUrl, PUBLIC_PREVIEW: "false" } });
    child.once("error", reject); child.once("exit", code => code === 0 ? resolve() : reject(new Error(`${file}: ${code}`)));
  });
}
