import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export function resolveDatabaseUrl(rawUrl?: string): string | undefined {
  const url = rawUrl || process.env.DATABASE_URL;
  if (!url) return undefined;
  if (process.env.USE_EMBEDDED_POSTGRES === "true") {
    const parsed = new URL(url);
    if (!parsed.searchParams.has("connection_limit")) {
      parsed.searchParams.set("connection_limit", "1");
    }
    // PGLiteSocketServer shares one PGlite session across sequential TCP sockets (like PgBouncer),
    // so pgbouncer=true prevents Postgres 42P05 "prepared statement s0 already exists" errors!
    if (!parsed.searchParams.has("pgbouncer")) {
      parsed.searchParams.set("pgbouncer", "true");
    }
    return parsed.toString();
  }
  return url;
}

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    datasources: {
      db: {
        url: resolveDatabaseUrl(),
      },
    },
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
