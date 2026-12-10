import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { servicesSchema } from "@/lib/services-input";
import { refreshSearchIndex } from "@/lib/search-index";
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const services = await prisma.service.findMany({ where: { userId: user.id }, orderBy: { sortOrder: "asc" } });
  return NextResponse.json({ services }, { headers: { "Cache-Control": "no-store" } });
}
export async function PUT(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const parsed = servicesSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid service format" }, { status: 400 });
  try {
    await prisma.$transaction(async tx => {
      await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${user.id} FOR UPDATE`;
      const owned = await tx.service.findMany({ where: { userId: user.id }, select: { id: true } });
      const ids = new Set(owned.map(s => s.id));
      if (parsed.data.some(s => s.id && !ids.has(s.id))) throw new Error("INVALID_SERVICE_ID");
      const kept: string[] = [];
      for (const [sortOrder, input] of parsed.data.entries()) {
        const { id, availableFrom, ...rest } = input;
        const data = { ...rest, availableFrom: availableFrom ? new Date(availableFrom) : null, sortOrder, inquiryEnabled: false };
        const row = id ? await tx.service.update({ where: { id, userId: user.id }, data }) : await tx.service.create({ data: { ...data, userId: user.id } });
        kept.push(row.id);
      }
      await tx.service.deleteMany({ where: { userId: user.id, id: { notIn: kept } } });
    });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error && e.message === "INVALID_SERVICE_ID" ? "This service ID does not belong to your account" : "Could not save. Please try again." }, { status: e instanceof Error && e.message === "INVALID_SERVICE_ID" ? 400 : 500 });
  }
  await refreshSearchIndex(user.id);
  return NextResponse.json({ ok: true });
}
