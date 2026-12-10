import { prisma } from "../db";
import { decryptSecret } from "../crypto";
import { fetchExternalJson } from "../http-client";
import { DEFAULT_AI_REPO_RULES, type AiRepoRules } from "../default-catalog";
import { recomputeUserActivityInDb } from "../verification-prisma";
import { formatDateUtc } from "../activity";

export interface ClassifiedRepo {
  name: string;
  fullName: string;
  url: string;
  description: string | null;
  stars: number;
  forks: number;
  language: string | null;
  topics: string[];
  isAiRelated: boolean;
  isMcpServer: boolean;
  matchedAiSignals: string[];
  matchedMcpSignals: string[];
}

export interface RepresentativePrRepo {
  fullName: string;
  url: string;
  stars: number;
  mergedPrCount: number;
  samplePrTitle: string;
  samplePrUrl: string;
}

export async function getAiRepoRules(): Promise<AiRepoRules> {
  const row = await prisma.systemConfig.findUnique({
    where: { key: "ai_repo_rules" },
  });
  if (!row || !row.valueJson) return DEFAULT_AI_REPO_RULES;
  const val = row.valueJson as Partial<AiRepoRules>;
  return {
    aiTopics: Array.isArray(val.aiTopics) ? val.aiTopics : DEFAULT_AI_REPO_RULES.aiTopics,
    aiKeywords: Array.isArray(val.aiKeywords) ? val.aiKeywords : DEFAULT_AI_REPO_RULES.aiKeywords,
    mcpTopics: Array.isArray(val.mcpTopics) ? val.mcpTopics : DEFAULT_AI_REPO_RULES.mcpTopics,
    mcpKeywords: Array.isArray(val.mcpKeywords) ? val.mcpKeywords : DEFAULT_AI_REPO_RULES.mcpKeywords,
    mcpNamePatterns: Array.isArray(val.mcpNamePatterns)
      ? val.mcpNamePatterns
      : DEFAULT_AI_REPO_RULES.mcpNamePatterns,
  };
}

export function classifyRepository(
  repo: {
    name: string;
    fullName: string;
    url: string;
    description: string | null;
    stars: number;
    forks?: number;
    language?: string | null;
    topics: string[];
    hasMcpConfigFile?: boolean;
  },
  rules: AiRepoRules
): ClassifiedRepo {
  const lowerTopics = repo.topics.map((t) => t.toLowerCase());
  const lowerDesc = `${repo.name} ${repo.description ?? ""}`.toLowerCase();
  const lowerName = repo.name.toLowerCase();

  const matchedAiSignals: string[] = [];
  const matchedMcpSignals: string[] = [];

  for (const t of rules.mcpTopics) {
    if (lowerTopics.includes(t.toLowerCase())) {
      matchedMcpSignals.push(`topic:${t}`);
    }
  }
  for (const kw of rules.mcpKeywords) {
    if (lowerDesc.includes(kw.toLowerCase())) {
      matchedMcpSignals.push(`keyword:${kw}`);
    }
  }
  for (const pat of rules.mcpNamePatterns) {
    if (lowerName.includes(pat.toLowerCase())) {
      matchedMcpSignals.push(`name:${pat}`);
    }
  }
  if (repo.hasMcpConfigFile) {
    matchedMcpSignals.push("file:mcp-config");
  }

  for (const t of rules.aiTopics) {
    if (lowerTopics.includes(t.toLowerCase())) {
      matchedAiSignals.push(`topic:${t}`);
    }
  }
  for (const kw of rules.aiKeywords) {
    if (lowerDesc.includes(kw.toLowerCase())) {
      matchedAiSignals.push(`keyword:${kw}`);
    }
  }

  const isMcpServer = matchedMcpSignals.length > 0;
  const isAiRelated = isMcpServer || matchedAiSignals.length > 0;

  return {
    name: repo.name,
    fullName: repo.fullName,
    url: repo.url,
    description: repo.description,
    stars: repo.stars,
    forks: repo.forks ?? 0,
    language: repo.language ?? null,
    topics: repo.topics,
    isAiRelated,
    isMcpServer,
    matchedAiSignals: Array.from(new Set([...matchedAiSignals, ...matchedMcpSignals])).slice(0, 5),
    matchedMcpSignals: Array.from(new Set(matchedMcpSignals)).slice(0, 5),
  };
}

const GITHUB_GRAPHQL_QUERY = `
query GetAiBadgeStats($login: String!, $prQuery: String!) {
  user(login: $login) {
    login
    avatarUrl
    url
    repositories(
      first: 100
      ownerAffiliations: OWNER
      isFork: false
      privacy: PUBLIC
      orderBy: { field: STARGAZERS, direction: DESC }
    ) {
      totalCount
      nodes {
        name
        nameWithOwner
        url
        description
        stargazerCount
        forkCount
        primaryLanguage {
          name
        }
        repositoryTopics(first: 15) {
          nodes {
            topic {
              name
            }
          }
        }
        mcpJson: object(expression: "HEAD:mcp.json") {
          __typename
        }
        smitheryYaml: object(expression: "HEAD:smithery.yaml") {
          __typename
        }
      }
    }
    repositoriesContributedTo(
      first: 100
      contributionTypes: [COMMIT, PULL_REQUEST, REPOSITORY]
      includeUserRepositories: false
    ) {
      totalCount
      nodes {
        nameWithOwner
        url
        stargazerCount
      }
    }
    contributionsCollection {
      contributionCalendar {
        totalContributions
        weeks {
          contributionDays {
            date
            contributionCount
            weekday
          }
        }
      }
    }
  }
  mergedExternalPrs: search(query: $prQuery, type: ISSUE, first: 40) {
    issueCount
    nodes {
      ... on PullRequest {
        title
        url
        mergedAt
        repository {
          nameWithOwner
          url
          stargazerCount
          isPrivate
        }
      }
    }
  }
}
`;

export async function syncGithubForUser(params: {
  userId: string;
  githubUsername?: string;
  force?: boolean;
}) {
  const existingSnapshot = await prisma.githubSnapshot.findUnique({
    where: { userId: params.userId },
  });

  // 24h cache guard unless force=true
  if (
    !params.force &&
    existingSnapshot &&
    existingSnapshot.syncStatus === "OK" &&
    Date.now() - existingSnapshot.syncedAt.getTime() < 24 * 60 * 60 * 1000
  ) {
    return existingSnapshot;
  }

  const account = await prisma.connectedAccount.findUnique({
    where: {
      userId_provider: {
        userId: params.userId,
        provider: "GITHUB",
      },
    },
  });

  const login =
    params.githubUsername?.trim() ||
    account?.username?.trim() ||
    existingSnapshot?.githubUsername;

  if (!login) {
    throw new Error("No GitHub username connected");
  }

  let bearerToken: string | null = null;
  if (account?.encryptedAccessToken) {
    try {
      bearerToken = decryptSecret(account.encryptedAccessToken);
    } catch {
      throw new Error("OAuth credential unavailable; reauthorization required");
    }
  }
  if (!bearerToken && process.env.GITHUB_PUBLIC_TOKEN) {
    bearerToken = process.env.GITHUB_PUBLIC_TOKEN;
  }

  const rules = await getAiRepoRules();

  try {
    if (bearerToken) {
      return await syncViaGraphql({
        userId: params.userId,
        login,
        expectedAccount: account,
        bearerToken,
        rules,
      });
    } else {
      return await syncViaOfficialPublicRest({
        userId: params.userId,
        login,
        expectedAccount: account,
        rules,
      });
    }
  } catch (err) {
    const errMsg = err instanceof Error && /HTTP 401/.test(err.message) ? "Authorization expired (HTTP 401)" : "Platform sync failed";
    await prisma.connectedAccount.updateMany({where:{userId:params.userId,provider:"GITHUB",encryptedAccessToken:account?.encryptedAccessToken??null},data:{lastSyncStatus:errMsg.includes("401")?"REAUTH_REQUIRED":"STALE",lastSyncError:errMsg}});
    // Preserve last successful snapshot when upstream fails!
    if (existingSnapshot) {
      return await prisma.githubSnapshot.update({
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

async function syncViaGraphql(params: {
  userId: string;
  login: string;
  expectedAccount: { id:string; encryptedAccessToken:string|null } | null;
  bearerToken: string;
  rules: AiRepoRules;
}) {
  const prQuery = `is:pr is:merged is:public author:${params.login} -user:${params.login}`;
  const gqlResp = await fetchExternalJson<{
    data?: {
      user?: {
        login: string;
  expectedAccount: { id:string; encryptedAccessToken:string|null } | null;
        avatarUrl: string;
        url: string;
        repositories: {
          totalCount: number;
          nodes: Array<{
            name: string;
            nameWithOwner: string;
            url: string;
            description: string | null;
            stargazerCount: number;
            forkCount: number;
            primaryLanguage: { name: string } | null;
            repositoryTopics: { nodes: Array<{ topic: { name: string } }> };
            mcpJson: { __typename: string } | null;
            smitheryYaml: { __typename: string } | null;
          }>;
        };
        repositoriesContributedTo: {
          totalCount: number;
          nodes: Array<{
            nameWithOwner: string;
            url: string;
            stargazerCount: number;
          }>;
        };
        contributionsCollection: {
          contributionCalendar: {
            totalContributions: number;
            weeks: Array<{
              contributionDays: Array<{
                date: string;
                contributionCount: number;
                weekday: number;
              }>;
            }>;
          };
        };
      };
      mergedExternalPrs?: {
        issueCount: number;
        nodes: Array<{
          title?: string;
          url?: string;
          repository?: {
            nameWithOwner: string;
            url: string;
            stargazerCount: number;
            isPrivate: boolean;
          };
        }>;
      };
    };
    errors?: Array<{ message: string }>;
  }>("https://api.github.com/graphql", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${params.bearerToken}`,
      "Content-Type": "application/json",
      "User-Agent": "AI-Badge-MVP/0.1",
    },
    body: JSON.stringify({
      query: GITHUB_GRAPHQL_QUERY,
      variables: { login: params.login, prQuery },
    }),
    cacheKey: `gh-gql:${params.login.toLowerCase()}`,
    cacheTtlMs: 5 * 60 * 1000,
    rateLimitBucket: "github-graphql",
    rateLimitMaxPerMin: 20,
  });

  if (!gqlResp.data?.user) {
    const reason = gqlResp.errors?.map((e) => e.message).join("; ") || "GitHub user not found";
    throw new Error(reason);
  }

  const ghUser = gqlResp.data.user;
  const classified = ghUser.repositories.nodes.map((node) =>
    classifyRepository(
      {
        name: node.name,
        fullName: node.nameWithOwner,
        url: node.url,
        description: node.description,
        stars: node.stargazerCount,
        forks: node.forkCount,
        language: node.primaryLanguage?.name ?? null,
        topics: node.repositoryTopics.nodes.map((t) => t.topic.name),
        hasMcpConfigFile: Boolean(node.mcpJson || node.smitheryYaml),
      },
      params.rules
    )
  );

  const totalStars = classified.reduce((acc, r) => acc + r.stars, 0);
  const topRepos = classified.slice(0, 5);
  const aiRepos = classified.filter((r) => r.isAiRelated);
  const aiReposStars = aiRepos.reduce((acc, r) => acc + r.stars, 0);
  const mcpRepos = classified.filter((r) => r.isMcpServer);

  const prSearch = gqlResp.data.mergedExternalPrs;
  const mergedExternalPrCount = prSearch?.issueCount ?? 0;

  const prRepoMap = new Map<string, RepresentativePrRepo>();
  const externalRepoSet = new Set<string>(
    ghUser.repositoriesContributedTo.nodes.map((n) => n.nameWithOwner)
  );

  for (const pr of prSearch?.nodes ?? []) {
    if (!pr.repository || pr.repository.isPrivate) continue;
    externalRepoSet.add(pr.repository.nameWithOwner);
    const existing = prRepoMap.get(pr.repository.nameWithOwner);
    if (existing) {
      existing.mergedPrCount += 1;
    } else {
      prRepoMap.set(pr.repository.nameWithOwner, {
        fullName: pr.repository.nameWithOwner,
        url: pr.repository.url,
        stars: pr.repository.stargazerCount,
        mergedPrCount: 1,
        samplePrTitle: pr.title ?? "Merged Pull Request",
        samplePrUrl: pr.url ?? pr.repository.url,
      });
    }
  }

  const representativePrRepos = Array.from(prRepoMap.values())
    .sort((a, b) => b.stars - a.stars || b.mergedPrCount - a.mergedPrCount)
    .slice(0, 5);

  const contributedReposCount = Math.max(
    ghUser.repositoriesContributedTo.totalCount,
    externalRepoSet.size
  );

  const contributedReposMethod =
    "GitHub GraphQL: repositoriesContributedTo excludes the user's own repositories and includes COMMIT, PULL_REQUEST, and REPOSITORY contributions. Results are combined and deduplicated with repositories receiving the user's merged PRs.";

  const calendar = ghUser.contributionsCollection.contributionCalendar;
  const dailyGithubCounts: Array<{ date: string; count: number }> = [];
  for (const w of calendar.weeks) {
    for (const d of w.contributionDays) {
      if (d.contributionCount > 0) {
        dailyGithubCounts.push({ date: d.date, count: d.contributionCount });
      }
    }
  }

  return await persistGithubSnapshot({
    expectedAccount: params.expectedAccount,
    userId: params.userId,
    githubUsername: ghUser.login,
    avatarUrl: ghUser.avatarUrl,
    profileUrl: ghUser.url,
    totalPublicRepos: ghUser.repositories.totalCount,
    totalStars,
    topRepos,
    contributedReposCount,
    contributedReposMethod,
    mergedExternalPrCount,
    representativePrRepos,
    aiReposCount: aiRepos.length,
    aiReposStars,
    aiRepos: aiRepos.slice(0, 12),
    publishedMcpCount: mcpRepos.length,
    publishedMcp: mcpRepos.slice(0, 10),
    contributionCalendar: {
      totalContributions: calendar.totalContributions,
      weeksCount: calendar.weeks.length,
    },
    totalLastYearContribs: calendar.totalContributions,
    dailyGithubCounts,
  });
}

async function syncViaOfficialPublicRest(params: {
  userId: string;
  login: string;
  expectedAccount: { id:string; encryptedAccessToken:string|null } | null;
  rules: AiRepoRules;
}) {
  const headers = {
    Accept: "application/vnd.github+json",
    "User-Agent": "AI-Badge-MVP/0.1",
  };

  const [userProfile, reposPage1, prSearch, publicEvents] = await Promise.all([
    fetchExternalJson<{
      login: string;
  expectedAccount: { id:string; encryptedAccessToken:string|null } | null;
      avatar_url: string;
      html_url: string;
      public_repos: number;
    }>(`https://api.github.com/users/${encodeURIComponent(params.login)}`, {
      headers,
      cacheKey: `gh-rest-user:${params.login.toLowerCase()}`,
      cacheTtlMs: 10 * 60 * 1000,
      rateLimitBucket: "github-rest",
    }),
    fetchExternalJson<
      Array<{
        name: string;
        full_name: string;
        html_url: string;
        description: string | null;
        stargazers_count: number;
        forks_count: number;
        fork: boolean;
        language: string | null;
        topics?: string[];
      }>
    >(
      `https://api.github.com/users/${encodeURIComponent(
        params.login
      )}/repos?per_page=100&type=owner&sort=updated`,
      {
        headers,
        cacheKey: `gh-rest-repos:${params.login.toLowerCase()}`,
        cacheTtlMs: 10 * 60 * 1000,
        rateLimitBucket: "github-rest",
      }
    ),
    fetchExternalJson<{
      total_count: number;
      items: Array<{
        title: string;
        html_url: string;
        repository_url: string;
        closed_at?: string;
      }>;
    }>(
      `https://api.github.com/search/issues?q=${encodeURIComponent(
        `is:pr is:merged is:public author:${params.login} -user:${params.login}`
      )}&per_page=40`,
      {
        headers,
        cacheKey: `gh-rest-prs:${params.login.toLowerCase()}`,
        cacheTtlMs: 10 * 60 * 1000,
        rateLimitBucket: "github-rest",
      }
    ).catch(() => ({ total_count: 0, items: [] })),
    fetchExternalJson<
      Array<{
        type: string;
        created_at: string;
        repo?: { name: string };
      }>
    >(
      `https://api.github.com/users/${encodeURIComponent(
        params.login
      )}/events/public?per_page=100`,
      {
        headers,
        cacheKey: `gh-rest-events:${params.login.toLowerCase()}`,
        cacheTtlMs: 10 * 60 * 1000,
        rateLimitBucket: "github-rest",
      }
    ).catch(() => []),
  ]);

  const nonForkRepos = reposPage1
    .filter((r) => !r.fork)
    .sort((a, b) => b.stargazers_count - a.stargazers_count);

  const classified = nonForkRepos.map((r) =>
    classifyRepository(
      {
        name: r.name,
        fullName: r.full_name,
        url: r.html_url,
        description: r.description,
        stars: r.stargazers_count,
        forks: r.forks_count,
        language: r.language,
        topics: r.topics ?? [],
      },
      params.rules
    )
  );

  const totalStars = classified.reduce((acc, r) => acc + r.stars, 0);
  const topRepos = classified.slice(0, 5);
  const aiRepos = classified.filter((r) => r.isAiRelated);
  const aiReposStars = aiRepos.reduce((acc, r) => acc + r.stars, 0);
  const mcpRepos = classified.filter((r) => r.isMcpServer);

  const prRepoMap = new Map<string, RepresentativePrRepo>();
  for (const item of prSearch.items) {
    const repoFullName = item.repository_url.replace(
      "https://api.github.com/repos/",
      ""
    );
    const existing = prRepoMap.get(repoFullName);
    if (existing) {
      existing.mergedPrCount += 1;
    } else {
      prRepoMap.set(repoFullName, {
        fullName: repoFullName,
        url: `https://github.com/${repoFullName}`,
        stars: 0,
        mergedPrCount: 1,
        samplePrTitle: item.title,
        samplePrUrl: item.html_url,
      });
    }
  }

  // Enrich external repos seen in public events
  const externalReposFromEvents = new Set<string>(prRepoMap.keys());
  const eventCountsByDay = new Map<string, number>();

  for (const ev of publicEvents) {
    if (ev.created_at) {
      const day = ev.created_at.slice(0, 10);
      eventCountsByDay.set(day, (eventCountsByDay.get(day) ?? 0) + 1);
    }
    if (
      ev.repo?.name &&
      !ev.repo.name.toLowerCase().startsWith(`${params.login.toLowerCase()}/`)
    ) {
      externalReposFromEvents.add(ev.repo.name);
    }
  }

  for (const item of prSearch.items) {
    if (item.closed_at) {
      const day = item.closed_at.slice(0, 10);
      eventCountsByDay.set(day, (eventCountsByDay.get(day) ?? 0) + 1);
    }
  }

  const dailyGithubCounts = Array.from(eventCountsByDay.entries()).map(
    ([date, count]) => ({ date, count })
  );
  const totalLastYearContribs = dailyGithubCounts.reduce(
    (sum, d) => sum + d.count,
    0
  );

  const contributedReposMethod =
    "GitHub public REST (without a token): unique external repositories with merged PRs or recent public contribution events. Connecting GitHub OAuth enables the fuller GraphQL repositoriesContributedTo and 365-day contributionCalendar metrics.";

  return await persistGithubSnapshot({
    expectedAccount: params.expectedAccount,
    userId: params.userId,
    githubUsername: userProfile.login,
    avatarUrl: userProfile.avatar_url,
    profileUrl: userProfile.html_url,
    totalPublicRepos: userProfile.public_repos,
    totalStars,
    topRepos,
    contributedReposCount: externalReposFromEvents.size,
    contributedReposMethod,
    mergedExternalPrCount: prSearch.total_count,
    representativePrRepos: Array.from(prRepoMap.values()).slice(0, 5),
    aiReposCount: aiRepos.length,
    aiReposStars,
    aiRepos: aiRepos.slice(0, 12),
    publishedMcpCount: mcpRepos.length,
    publishedMcp: mcpRepos.slice(0, 10),
    contributionCalendar: {
      mode: "REST_PUBLIC_EVENTS",
      totalContributions: totalLastYearContribs,
      days: dailyGithubCounts,
    },
    totalLastYearContribs,
    dailyGithubCounts,
  });
}

async function persistGithubSnapshot(data: {
  expectedAccount: { id:string; encryptedAccessToken:string|null } | null;
  userId: string;
  githubUsername: string;
  avatarUrl: string | null;
  profileUrl: string | null;
  totalPublicRepos: number;
  totalStars: number;
  topRepos: ClassifiedRepo[];
  contributedReposCount: number;
  contributedReposMethod: string;
  mergedExternalPrCount: number;
  representativePrRepos: RepresentativePrRepo[];
  aiReposCount: number;
  aiReposStars: number;
  aiRepos: ClassifiedRepo[];
  publishedMcpCount: number;
  publishedMcp: ClassifiedRepo[];
  contributionCalendar: unknown;
  totalLastYearContribs: number;
  dailyGithubCounts: Array<{ date: string; count: number }>;
}) {
  const now = new Date();
  const snapshot = await prisma.githubSnapshot.upsert({
    where: { userId: data.userId },
    create: {
      userId: data.userId,
      githubUsername: data.githubUsername,
      avatarUrl: data.avatarUrl,
      profileUrl: data.profileUrl,
      totalPublicRepos: data.totalPublicRepos,
      totalStars: data.totalStars,
      topReposJson: data.topRepos as unknown as object,
      contributedReposCount: data.contributedReposCount,
      contributedReposMethod: data.contributedReposMethod,
      mergedExternalPrCount: data.mergedExternalPrCount,
      representativePrReposJson: data.representativePrRepos as unknown as object,
      aiReposCount: data.aiReposCount,
      aiReposStars: data.aiReposStars,
      aiReposJson: data.aiRepos as unknown as object,
      publishedMcpCount: data.publishedMcpCount,
      publishedMcpJson: data.publishedMcp as unknown as object,
      contributionCalendarJson: data.contributionCalendar as object,
      totalLastYearContribs: data.totalLastYearContribs,
      syncedAt: now,
      lastAttemptAt: now,
      syncStatus: "OK",
      syncError: null,
    },
    update: {
      githubUsername: data.githubUsername,
      avatarUrl: data.avatarUrl,
      profileUrl: data.profileUrl,
      totalPublicRepos: data.totalPublicRepos,
      totalStars: data.totalStars,
      topReposJson: data.topRepos as unknown as object,
      contributedReposCount: data.contributedReposCount,
      contributedReposMethod: data.contributedReposMethod,
      mergedExternalPrCount: data.mergedExternalPrCount,
      representativePrReposJson: data.representativePrRepos as unknown as object,
      aiReposCount: data.aiReposCount,
      aiReposStars: data.aiReposStars,
      aiReposJson: data.aiRepos as unknown as object,
      publishedMcpCount: data.publishedMcpCount,
      publishedMcpJson: data.publishedMcp as unknown as object,
      contributionCalendarJson: data.contributionCalendar as object,
      totalLastYearContribs: data.totalLastYearContribs,
      syncedAt: now,
      lastAttemptAt: now,
      syncStatus: "OK",
      syncError: null,
    },
  });

  // Batch sync DailyActivity githubCount rows for last 365 days efficiently
  const existingDaily = await prisma.dailyActivity.findMany({
    where: { userId: data.userId },
  });
  const mergedByDate = new Map<
    string,
    { githubCount: number; toolVerifyCount: number; hfPublishCount: number }
  >();
  for (const r of existingDaily) {
    mergedByDate.set(r.date, {
      githubCount: 0,
      toolVerifyCount: r.toolVerifyCount,
      hfPublishCount: r.hfPublishCount,
    });
  }

  const cutoff = formatDateUtc(new Date(Date.now() - 370 * 24 * 60 * 60 * 1000));
  for (const item of data.dailyGithubCounts) {
    if (item.date < cutoff) continue;
    const prev = mergedByDate.get(item.date);
    mergedByDate.set(item.date, {
      githubCount: item.count,
      toolVerifyCount: prev?.toolVerifyCount ?? 0,
      hfPublishCount: prev?.hfPublishCount ?? 0,
    });
  }

  const rowsToInsert = Array.from(mergedByDate.entries())
    .map(([date, c]) => ({
      userId: data.userId,
      date,
      githubCount: c.githubCount,
      toolVerifyCount: c.toolVerifyCount,
      hfPublishCount: c.hfPublishCount,
      totalCount: c.githubCount + c.toolVerifyCount + c.hfPublishCount,
    }))
    .filter((r) => r.totalCount > 0);

  await prisma.dailyActivity.deleteMany({ where: { userId: data.userId } });
  const BATCH_SIZE = 80;
  for (let i = 0; i < rowsToInsert.length; i += BATCH_SIZE) {
    await prisma.dailyActivity.createMany({
      data: rowsToInsert.slice(i, i + BATCH_SIZE),
    });
  }

  await prisma.connectedAccount
    .updateMany({
      where: { userId: data.userId, provider: "GITHUB", id:data.expectedAccount?.id??"absent-account", encryptedAccessToken:data.expectedAccount?.encryptedAccessToken },
      data: {
        lastSyncedAt: now,
          metricsVerifiedAt: now,
        lastSyncStatus: "OK",
        lastSyncError: null,
        metricsJson: {
          totalStars: data.totalStars,
          totalPublicRepos: data.totalPublicRepos,
          aiReposCount: data.aiReposCount,
          publishedMcpCount: data.publishedMcpCount,
        },
      },
    })
    .catch(() => {});

  await recomputeUserActivityInDb(data.userId);
  return snapshot;
}
