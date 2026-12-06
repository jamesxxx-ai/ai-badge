import { randomBytes } from "crypto";
import { Prisma } from "@prisma/client";
import { prisma } from "./db";

export const RESERVED_USERNAMES = new Set(["alexchen", "demo", "admin", "api", "try", "dashboard", "privacy", "support"]);

/** Resolve ownership by immutable provider ID, never by display name or handle. */
export async function resolveLoginIdentity(profile: {
  providerEnum: "X" | "GITHUB";
  providerAccountId: string;
  username: string | null;
  displayName: string | null;
  avatarUrl: string | null;
}) {
  const where = { provider_providerAccountId: { provider: profile.providerEnum, providerAccountId: profile.providerAccountId } };
  const existing = await prisma.connectedAccount.findUnique({ where, include: { user: true } });
  if (existing) return existing.user;

  const base = (profile.username || "builder").toLowerCase().replace(/[^a-z0-9_-]/g, "").slice(0, 24) || "builder";
  for (let attempt = 0; attempt < 4; attempt++) {
    const username = attempt === 0 && !RESERVED_USERNAMES.has(base) ? base : `${base}_${randomBytes(4).toString("hex")}`;
    try {
      return await prisma.user.create({
        data: {
          username, displayName: profile.displayName || username, avatarUrl: profile.avatarUrl,
          connectedAccounts: { create: { provider: profile.providerEnum, providerAccountId: profile.providerAccountId, username: profile.username, displayName: profile.displayName } },
          selfProfile: { create: { specialties: [], productLinksJson: [], hackathonAwardsJson: [], currentStatus: "HIDDEN" } },
          visibilitySetting: { create: { allowAgentRead: false, showOnLeaderboard: false } },
        },
      });
    } catch (error) {
      if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== "P2002") throw error;
      // Another callback may already have claimed the same provider identity.
      const winner = await prisma.connectedAccount.findUnique({ where, include: { user: true } });
      if (winner) return winner.user;
    }
  }
  throw new Error("Could not allocate a unique profile URL");
}
