import net from "node:net";
import fs from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";

export function isPortOpen(port, host = "127.0.0.1") {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    socket.setTimeout(600);
    socket.once("connect", () => {
      socket.destroy();
      resolve(true);
    });
    socket.once("timeout", () => {
      socket.destroy();
      resolve(false);
    });
    socket.once("error", () => {
      socket.destroy();
      resolve(false);
    });
    socket.connect(port, host);
  });
}

/**
 * Extracts complete PostgreSQL v3 wire-protocol frames from an accumulating TCP buffer.
 * Prevents partial TCP chunks from trapping PGlite Wasm on large (>16KB) SQL/JSON payloads!
 */
function extractCompletePgFrames(buffer, isStartupPhase) {
  const frames = [];
  let offset = 0;
  let startup = isStartupPhase;

  while (offset < buffer.length) {
    if (startup) {
      if (buffer.length - offset < 4) break;
      const len = buffer.readUInt32BE(offset);
      if (buffer.length - offset < len) break;
      const code = len >= 8 ? buffer.readUInt32BE(offset + 4) : 0;
      const frame = buffer.subarray(offset, offset + len);
      frames.push({ frame, isSslRequest: len === 8 && code === 80877103 });
      offset += len;
      // SSLRequest (80877103) is followed by the real StartupMessage; StartupMessage (196608) ends startup phase
      if (!(len === 8 && code === 80877103)) {
        startup = false;
      }
    } else {
      if (buffer.length - offset < 5) break;
      const msgLen = buffer.readUInt32BE(offset + 1);
      const totalLen = 1 + msgLen;
      if (buffer.length - offset < totalLen) break;
      frames.push({
        frame: buffer.subarray(offset, offset + totalLen),
        isSslRequest: false,
      });
      offset += totalLen;
    }
  }

  return {
    frames,
    remaining: buffer.subarray(offset),
    nextStartupPhase: startup,
  };
}

export async function ensureEmbeddedPostgres({
  dataDir = path.resolve(process.cwd(), ".data/pgdata"),
  port = Number(process.env.EMBEDDED_PG_PORT || 5433),
  host = "127.0.0.1",
} = {}) {
  if (process.env.USE_EMBEDDED_POSTGRES === "false") {
    return null;
  }

  const alreadyListening = await isPortOpen(port, host);
  if (alreadyListening) {
    console.log(`[AI Badge DB] PostgreSQL already listening on ${host}:${port}`);
    return null;
  }

  fs.mkdirSync(dataDir, { recursive: true });
  console.log(
    `[AI Badge DB] Starting embedded PostgreSQL (PGlite) at ${dataDir} on ${host}:${port}...`
  );
  const db = new PGlite(dataDir);
  await db.waitReady;

  // Serialize execution onto PGlite while properly framing TCP streams per socket
  let mutex = Promise.resolve();
  const runSerialized = (fn) => {
    const next = mutex.then(fn, fn);
    mutex = next.catch(() => {});
    return next;
  };

  const sockets = new Set();
  const server = net.createServer((socket) => {
    sockets.add(socket);
    let recvBuf = Buffer.alloc(0);
    let isStartupPhase = true;

    socket.on("data", (chunk) => {
      recvBuf = Buffer.concat([recvBuf, chunk]);
      const parsed = extractCompletePgFrames(recvBuf, isStartupPhase);
      recvBuf = parsed.remaining;
      isStartupPhase = parsed.nextStartupPhase;

      for (const item of parsed.frames) {
        if (item.isSslRequest) {
          // Reply 'N' (SSL not needed on 127.0.0.1 loopback)
          if (socket.writable) socket.write(Buffer.from("N"));
          continue;
        }
        const payload = new Uint8Array(item.frame);
        runSerialized(async () => {
          if (!socket.writable) return;
          const out = await db.execProtocolRaw(payload);
          if (out.length > 0 && socket.writable) {
            socket.write(Buffer.from(out));
          }
        }).catch((err) => {
          console.error("[AI Badge DB] Protocol error:", err);
          socket.destroy();
        });
      }
    });

    socket.on("error", () => {});
    socket.on("close", () => {
      sockets.delete(socket);
    });
  });

  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, host, resolve);
  });

  console.log(
    `[AI Badge DB] Embedded PostgreSQL ready at postgresql://postgres:postgres@${host}:${port}/postgres?sslmode=disable`
  );

  return {
    db,
    server,
    async stop() {
      for (const s of sockets) s.destroy();
      await new Promise((resolve) => server.close(resolve));
      await db.close();
    },
  };
}
