import fs from "node:fs";
import path from "node:path";
import { spawn, spawnSync } from "node:child_process";
import { ensureEmbeddedPostgres } from "./pg-helper.mjs";

function loadDotEnv() {
  const envPath = path.resolve(process.cwd(), ".env");
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, "utf8").split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const idx = trimmed.indexOf("=");
    if (idx === -1) continue;
    const key = trimmed.slice(0, idx).trim();
    let val = trimmed.slice(idx + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (process.env[key] === undefined) process.env[key] = val;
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

async function waitForHttp(url, timeoutMs = 25_000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const r = await fetch(url);
      if (r.ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 400));
  }
  throw new Error(`Timed out waiting for local server at ${url}`);
}

function ensureTunnelSshKey(dataDir) {
  fs.mkdirSync(dataDir, { recursive: true });
  const keyPath = path.join(dataDir, "share_tunnel_ed25519");
  if (!fs.existsSync(keyPath)) {
    spawnSync(
      "ssh-keygen",
      ["-t", "ed25519", "-N", "", "-f", keyPath, "-C", "ai-badge-share"],
      { stdio: "ignore" }
    );
    fs.chmodSync(keyPath, 0o600);
  }
  return keyPath;
}

async function main() {
  loadDotEnv();
  const port = Number(process.env.SHARE_PORT || 3088);
  const localUrl = `http://127.0.0.1:${port}`;
  const dataDir = path.resolve(process.cwd(), ".data");
  const sshKeyPath = ensureTunnelSshKey(dataDir);

  // 1. Start embedded PostgreSQL
  const pgHandle = await ensureEmbeddedPostgres();
  const baseDb =
    process.env.DATABASE_URL ||
    "postgresql://postgres:postgres@127.0.0.1:5433/postgres?sslmode=disable";
  const parsedDb = new URL(baseDb);
  parsedDb.searchParams.set("connection_limit", "1");
  const pushUrl = parsedDb.toString();
  parsedDb.searchParams.set("pgbouncer", "true");
  const runtimeDbUrl = parsedDb.toString();

  await runCmd("npx", ["prisma", "db", "push", "--skip-generate"], {
    DATABASE_URL: pushUrl,
  });
  await runCmd("npx", ["tsx", "prisma/seed.ts"], {
    DATABASE_URL: runtimeDbUrl,
    USE_EMBEDDED_POSTGRES: "true",
  });

  // 2. Build production bundle if missing
  if (!fs.existsSync(path.resolve(process.cwd(), ".next/BUILD_ID"))) {
    console.log("[AI Badge Share] Building production Next.js bundle...");
    await runCmd("npm", ["run", "build"]);
  }

  // 3. Start Next.js production server
  console.log(`[AI Badge Share] Starting Next.js server at ${localUrl} ...`);
  const nextProc = spawn("npx", ["next", "start", "-p", String(port)], {
    stdio: "inherit",
    env: {
      ...process.env,
      DATABASE_URL: runtimeDbUrl,
      USE_EMBEDDED_POSTGRES: "true",
      ENABLE_DEV_AUTH: "true",
    },
  });

  await waitForHttp(`${localUrl}/api/mcp`);

  // 4. Open self-healing public HTTPS tunnel over TCP port 443 with pinned SSH identity
  let shuttingDown = false;
  let activeSsh = null;
  let printedBanner = false;

  const startTunnelLoop = () => {
    if (shuttingDown) return;
    const sshArgs = [
      "-T",
      "-p",
      "443",
      "-i",
      sshKeyPath,
      "-o",
      "IdentitiesOnly=yes",
      "-o",
      "StrictHostKeyChecking=accept-new",
      "-o",
      "ServerAliveInterval=20",
      "-o",
      "ServerAliveCountMax=3",
      "-o",
      "ExitOnForwardFailure=yes",
      "-R",
      `80:127.0.0.1:${port}`,
      "serveo.net",
    ];

    activeSsh = spawn("ssh", sshArgs, { stdio: ["ignore", "pipe", "pipe"] });

    const onOutput = (chunk) => {
      const text = chunk.toString();
      const match = text.match(/https:\/\/[a-zA-Z0-9.-]+\.serveousercontent\.com|https:\/\/[a-zA-Z0-9.-]+\.serveo\.net/);
      if (match) {
        const publicUrl = match[0];
        fs.writeFileSync(
          path.join(dataDir, "public-share-url.txt"),
          publicUrl,
          "utf8"
        );
        if (!printedBanner) {
          printedBanner = true;
          console.log("\n==========================================================");
          console.log("🌐 AI Badge 公开分享链接已上线（固定密钥自动保活）：");
          console.log(`👉 首页（含示例卡片）： ${publicUrl}`);
          console.log(`👉 示例展示主页 1：     ${publicUrl}/u/alexchen`);
          console.log(`👉 真实数据主页 2：     ${publicUrl}/u/punkpeye`);
          console.log(`👉 编辑与验证台：       ${publicUrl}/dashboard`);
          console.log(`👉 远程 HTTPS MCP：     ${publicUrl}/api/mcp`);
          console.log("==========================================================\n");
        } else {
          console.log(`[AI Badge Share] Tunnel auto-reconnected: ${publicUrl}`);
        }
      }
    };

    activeSsh.stdout.on("data", onOutput);
    activeSsh.stderr.on("data", onOutput);

    activeSsh.on("exit", () => {
      if (!shuttingDown) {
        setTimeout(startTunnelLoop, 1000);
      }
    });
  };

  console.log("[AI Badge Share] Establishing port-443 HTTPS public tunnel...");
  startTunnelLoop();

  const shutdown = async () => {
    shuttingDown = true;
    activeSsh?.kill("SIGTERM");
    nextProc.kill("SIGTERM");
    if (pgHandle) {
      await pgHandle.stop().catch(() => {});
    }
    process.exit(0);
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

main().catch((err) => {
  console.error("[AI Badge Share] Failed:", err);
  process.exit(1);
});
