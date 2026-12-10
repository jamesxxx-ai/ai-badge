import { prisma } from "../db";
import { decryptSecret } from "../crypto";
import { fetchExternalJson } from "../http-client";
import { recomputeUserActivityInDb } from "../verification-prisma";
import { formatDateUtc } from "../activity";

interface HfHubItem {
  id: string;
  likes?: number;
  downloads?: number;
  createdAt?: string;
  lastModified?: string;
  pipeline_tag?: string;
  sdk?: string;
}

export async function syncHuggingFaceForUser(params: {
  userId: string;
  hfUsername?: string;
  force?: boolean;
}) {
  const existing = await prisma.huggingFaceSnapshot.findUnique({
    where: { userId: params.userId },
  });

  if (
    !params.force &&
    existing &&
    existing.syncStatus === "OK" &&
    Date.now() - existing.syncedAt.getTime() < 24 * 60 * 60 * 1000
  ) {
    return existing;
  }

  const account = await prisma.connectedAccount.findUnique({
    where: {
      userId_provider: {
        userId: params.userId,
        provider: "HUGGINGFACE",
      },
    },
  });

  const username =
    params.hfUsername?.trim() ||
    account?.username?.trim() ||
    existing?.hfUsername;

  if (!username) {
    throw new Error("No Hugging Face account connected");
  }

  const headers: Record<string, string> = {
    "User-Agent": "AI-Badge-MVP/0.1",
  };
  if (account?.encryptedAccessToken) {
    try {
      headers.Authorization = `Bearer ${decryptSecret(account.encryptedAccessToken)}`;
    } catch {
      throw new Error("OAuth credential unavailable; reauthorization required");
    }
  }

  try {
    const encAuthor = encodeURIComponent(username);
    const [models, datasets, spaces] = await Promise.all([
      fetchExternalJson<HfHubItem[]>(
        `https://huggingface.co/api/models?author=${encAuthor}&limit=100`,
        {
          headers,
          cacheKey: `hf-models:${username.toLowerCase()}`,
          cacheTtlMs: 10 * 60 * 1000,
          rateLimitBucket: "huggingface",
        }
      ),
      fetchExternalJson<HfHubItem[]>(
        `https://huggingface.co/api/datasets?author=${encAuthor}&limit=100`,
        {
          headers,
          cacheKey: `hf-datasets:${username.toLowerCase()}`,
          cacheTtlMs: 10 * 60 * 1000,
          rateLimitBucket: "huggingface",
        }
      ),
      fetchExternalJson<HfHubItem[]>(
        `https://huggingface.co/api/spaces?author=${encAuthor}&limit=100`,
        {
          headers,
          cacheKey: `hf-spaces:${username.toLowerCase()}`,
          cacheTtlMs: 10 * 60 * 1000,
          rateLimitBucket: "huggingface",
        }
      ),
    ]);

    const totalModelLikes = models.reduce((s, m) => s + (m.likes ?? 0), 0);
    const totalModelDownloads = models.reduce(
      (s, m) => s + (m.downloads ?? 0),
      0
    );
    const totalDatasetLikes = datasets.reduce((s, d) => s + (d.likes ?? 0), 0);
    const totalDatasetDownloads = datasets.reduce(
      (s, d) => s + (d.downloads ?? 0),
      0
    );
    const totalSpaceLikes = spaces.reduce((s, sp) => s + (sp.likes ?? 0), 0);

    const topItems = [
      ...models.map((m) => ({
        type: "model" as const,
        id: m.id,
        likes: m.likes ?? 0,
        downloads: m.downloads ?? 0,
        url: `https://huggingface.co/${m.id}`,
      })),
      ...datasets.map((d) => ({
        type: "dataset" as const,
        id: d.id,
        likes: d.likes ?? 0,
        downloads: d.downloads ?? 0,
        url: `https://huggingface.co/datasets/${d.id}`,
      })),
      ...spaces.map((s) => ({
        type: "space" as const,
        id: s.id,
        likes: s.likes ?? 0,
        downloads: 0,
        url: `https://huggingface.co/spaces/${s.id}`,
      })),
    ]
      .sort((a, b) => b.likes + b.downloads * 0.05 - (a.likes + a.downloads * 0.05))
      .slice(0, 6);

    const publishDateMap = new Map<string, number>();
    for (const item of [...models, ...datasets, ...spaces]) {
      const ts = item.createdAt || item.lastModified;
      if (ts && ts.length >= 10) {
        const day = ts.slice(0, 10);
        publishDateMap.set(day, (publishDateMap.get(day) ?? 0) + 1);
      }
    }

    const publishDates = Array.from(publishDateMap.entries()).map(
      ([date, count]) => ({ date, count })
    );

    const now = new Date();
    const saved = await prisma.huggingFaceSnapshot.upsert({
      where: { userId: params.userId },
      create: {
        userId: params.userId,
        hfUsername: username,
        profileUrl: `https://huggingface.co/${username}`,
        modelsCount: models.length,
        datasetsCount: datasets.length,
        spacesCount: spaces.length,
        totalModelLikes,
        totalModelDownloads,
        totalDatasetLikes,
        totalDatasetDownloads,
        totalSpaceLikes,
        topItemsJson: topItems,
        publishDatesJson: publishDates,
        syncedAt: now,
        lastAttemptAt: now,
        syncStatus: "OK",
        syncError: null,
      },
      update: {
        hfUsername: username,
        profileUrl: `https://huggingface.co/${username}`,
        modelsCount: models.length,
        datasetsCount: datasets.length,
        spacesCount: spaces.length,
        totalModelLikes,
        totalModelDownloads,
        totalDatasetLikes,
        totalDatasetDownloads,
        totalSpaceLikes,
        topItemsJson: topItems,
        publishDatesJson: publishDates,
        syncedAt: now,
        lastAttemptAt: now,
        syncStatus: "OK",
        syncError: null,
      },
    });

    const existingDaily = await prisma.dailyActivity.findMany({
      where: { userId: params.userId },
    });
    const mergedByDate = new Map<
      string,
      { githubCount: number; toolVerifyCount: number; hfPublishCount: number }
    >();
    for (const r of existingDaily) {
      mergedByDate.set(r.date, {
        githubCount: r.githubCount,
        toolVerifyCount: r.toolVerifyCount,
        hfPublishCount: 0,
      });
    }

    const cutoff = formatDateUtc(new Date(Date.now() - 370 * 24 * 60 * 60 * 1000));
    for (const p of publishDates) {
      if (p.date < cutoff) continue;
      const prev = mergedByDate.get(p.date);
      mergedByDate.set(p.date, {
        githubCount: prev?.githubCount ?? 0,
        toolVerifyCount: prev?.toolVerifyCount ?? 0,
        hfPublishCount: p.count,
      });
    }

    const rowsToInsert = Array.from(mergedByDate.entries())
      .map(([date, c]) => ({
        userId: params.userId,
        date,
        githubCount: c.githubCount,
        toolVerifyCount: c.toolVerifyCount,
        hfPublishCount: c.hfPublishCount,
        totalCount: c.githubCount + c.toolVerifyCount + c.hfPublishCount,
      }))
      .filter((r) => r.totalCount > 0);

    await prisma.dailyActivity.deleteMany({ where: { userId: params.userId } });
    for (let i = 0; i < rowsToInsert.length; i += 80) {
      await prisma.dailyActivity.createMany({
        data: rowsToInsert.slice(i, i + 80),
      });
    }

    await prisma.connectedAccount
      .updateMany({
        where: { userId: params.userId, provider: "HUGGINGFACE", providerAccountId: account?.providerAccountId, encryptedAccessToken: account?.encryptedAccessToken },
        data: {
          lastSyncedAt: now,
          metricsVerifiedAt: now,
          lastSyncStatus: "OK",
          lastSyncError: null,
          metricsJson: {
            modelsCount: models.length,
            datasetsCount: datasets.length,
            spacesCount: spaces.length,
            totalLikes: totalModelLikes + totalDatasetLikes + totalSpaceLikes,
            totalDownloads: totalModelDownloads + totalDatasetDownloads,
          },
        },
      })
      .catch(() => {});

    await recomputeUserActivityInDb(params.userId);
    return saved;
  } catch (err) {
    const errMsg = err instanceof Error && /HTTP 401/.test(err.message) ? "Authorization expired (HTTP 401)" : "Platform sync failed";
    await prisma.connectedAccount.updateMany({where:{userId:params.userId,provider:"HUGGINGFACE",encryptedAccessToken:account?.encryptedAccessToken??null},data:{lastSyncStatus:errMsg.includes("401")?"REAUTH_REQUIRED":"STALE",lastSyncError:errMsg}});
    if (existing) {
      return await prisma.huggingFaceSnapshot.update({
        where: { userId: params.userId },
        data: {
          lastAttemptAt: new Date(),
          syncStatus: "STALE",
          syncError: errMsg.slice(0, 300),
        },
      });
    }
    throw err;
  }
}
