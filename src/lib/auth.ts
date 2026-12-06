import crypto from "crypto";
import { cookies } from "next/headers";
import { prisma } from "./db";
import { sha256Hex } from "./crypto";
import type { User } from "@prisma/client";
import { isPublicPreview } from "./deployment-mode";

export const SESSION_COOKIE_NAME = "aibadge_session";
const SESSION_DURATION_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

export async function createUserSession(
  userId: string,
  userAgent?: string | null
): Promise<string> {
  const rawToken = crypto.randomBytes(32).toString("base64url");
  const tokenHash = sha256Hex(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);

  await prisma.userSession.create({
    data: {
      tokenHash,
      userId,
      expiresAt,
      userAgent: userAgent?.slice(0, 255) ?? null,
    },
  });

  const isHttps = (process.env.NEXT_PUBLIC_APP_URL || "").startsWith("https://");
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production" || isHttps,
    path: "/",
    expires: expiresAt,
  });

  return rawToken;
}

export async function destroyCurrentSession(): Promise<void> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (rawToken) {
    const tokenHash = sha256Hex(rawToken);
    await prisma.userSession.deleteMany({ where: { tokenHash } });
  }
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function getCurrentUser(): Promise<User | null> {
  if (isPublicPreview()) return null;
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!rawToken) return null;

  const tokenHash = sha256Hex(rawToken);
  const session = await prisma.userSession.findUnique({
    where: { tokenHash },
    include: { user: true },
  });

  if (!session) return null;
  if (session.expiresAt.getTime() <= Date.now()) {
    await prisma.userSession.delete({ where: { id: session.id } }).catch(() => {});
    return null;
  }

  return session.user;
}

export function isAdminUser(user: User | null): boolean {
  if (!user) return false;
  if (user.role === "ADMIN") return true;
  const adminList = (process.env.ADMIN_USER_IDS || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  return adminList.includes(user.id);
}

export async function ensureUserDefaults(userId: string) {
  await Promise.all([
    prisma.selfProfile.upsert({
      where: { userId },
      create: {
        userId,
        specialties: [],
        productLinksJson: [],
        hackathonAwardsJson: [],
        currentStatus: "HIDDEN",
      },
      update: {},
    }),
    prisma.visibilitySetting.upsert({
      where: { userId },
      create: { userId, allowAgentRead: false, showOnLeaderboard: false },
      update: {},
    }),
  ]);
}
