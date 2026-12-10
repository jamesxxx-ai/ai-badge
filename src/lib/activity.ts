export interface ActivityScoreInput {
  verifiedOrSemiToolsCount: number;
  selfReportedToolsCount: number;
  aiReposCount: number;
  publishedMcpCount: number;
  totalGithubStars: number;
  mergedExternalPrCount: number;
  hfModelsCount: number;
  hfDatasetsCount: number;
  hfSpacesCount: number;
  hfTotalDownloads: number;
  hfTotalLikes: number;
  activeDays30d: number;
  currentStreak: number;
}

export interface ActivityScoreBreakdown {
  totalScore: number;
  toolsScore: number;       // max 25
  githubScore: number;      // max 35
  hfScore: number;          // max 15
  consistencyScore: number; // max 25
  formulaSummary: string;
  details: {
    toolsFormula: string;
    githubFormula: string;
    hfFormula: string;
    consistencyFormula: string;
  };
}

/**
 * Transparent, bounded (0–100) AI Activity Score calculator.
 * All weights and caps are openly displayed on the user's profile page.
 */
export function calculateActivityScore(
  input: ActivityScoreInput
): ActivityScoreBreakdown {
  // 1. AI Tool Exploration (Max 25 pts): 5 pts per verified/semi-verified tool, 1 pt per self-reported (max 5 pts from self-reported)
  const verifiedPts = input.verifiedOrSemiToolsCount * 5;
  const selfPts = Math.min(5, input.selfReportedToolsCount * 1);
  const toolsScore = Math.min(25, verifiedPts + selfPts);

  // 2. Open Source & AI Contributions (Max 35 pts)
  // 2a. AI repos & MCP servers (Max 15 pts): 3 pts per AI repo + 4 pts per published MCP server
  const aiRepoPts = Math.min(
    15,
    input.aiReposCount * 3 + input.publishedMcpCount * 4
  );
  // 2b. Stars & Merged External PRs (Max 20 pts): floor(4 * log10(stars + 1)) + min(10, mergedPRs * 2)
  const starPts = Math.floor(4 * Math.log10(Math.max(0, input.totalGithubStars) + 1));
  const prPts = Math.min(10, input.mergedExternalPrCount * 2);
  const impactPts = Math.min(20, starPts + prPts);
  const githubScore = Math.min(35, aiRepoPts + impactPts);

  // 3. Hugging Face Ecosystem (Max 15 pts): 3 pts per artifact + floor(2 * log10(downloads + likes + 1))
  const hfRepoCount =
    input.hfModelsCount + input.hfDatasetsCount + input.hfSpacesCount;
  const hfEngagement = Math.max(0, input.hfTotalDownloads + input.hfTotalLikes);
  const hfScore = Math.min(
    15,
    hfRepoCount * 3 + Math.floor(2 * Math.log10(hfEngagement + 1))
  );

  // 4. Consistency & Recent Momentum (Max 25 pts)
  const recent30Pts = Math.min(15, input.activeDays30d * 0.6);
  const streakPts = Math.min(10, input.currentStreak * 0.7);
  const consistencyScore = Math.min(25, Math.round(recent30Pts + streakPts));

  const totalScore = Math.min(
    100,
    Math.max(0, toolsScore + githubScore + hfScore + consistencyScore)
  );

  return {
    totalScore,
    toolsScore,
    githubScore,
    hfScore,
    consistencyScore,
    formulaSummary:
      "Total (0–100) = Tool exploration (≤25) + Open-source and AI contributions (≤35) + Hugging Face ecosystem (≤15) + Recent activity (≤25)",
    details: {
      toolsFormula: `min(25, verified tools(${input.verifiedOrSemiToolsCount})×5 + min(5, self-reported tools(${input.selfReportedToolsCount})×1)) = ${toolsScore}`,
      githubFormula: `min(15, AI projects(${input.aiReposCount})×3 + MCP servers(${input.publishedMcpCount})×4) + min(20, ⌊4·log10(stars(${input.totalGithubStars})+1)⌋ + min(10, external merged PRs(${input.mergedExternalPrCount})×2)) = ${githubScore}`,
      hfFormula: `min(15, (models+datasets+Spaces=${hfRepoCount})×3 + ⌊2·log10(downloads and likes(${hfEngagement})+1)⌋) = ${hfScore}`,
      consistencyFormula: `round(min(15, active days in last 30(${input.activeDays30d})×0.6) + min(10, current streak(${input.currentStreak})×0.7)) = ${consistencyScore}`,
    },
  };
}

export function formatDateUtc(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function addDaysUtc(dateStr: string, deltaDays: number): string {
  const d = new Date(`${dateStr}T00:00:00.000Z`);
  d.setUTCDate(d.getUTCDate() + deltaDays);
  return formatDateUtc(d);
}

/**
 * Computes current consecutive active day streak and active days in the last 30 days.
 * `dailyTotals` maps YYYY-MM-DD -> total activity count on that day.
 */
export function computeStreakAnd30d(
  dailyTotals: Record<string, number>,
  referenceDateStr: string = formatDateUtc(new Date())
): { currentStreak: number; activeDays30d: number } {
  let activeDays30d = 0;
  for (let i = 0; i < 30; i++) {
    const day = addDaysUtc(referenceDateStr, -i);
    if ((dailyTotals[day] ?? 0) > 0) {
      activeDays30d++;
    }
  }

  let currentStreak = 0;
  // If user is active today, count backwards from today; otherwise if active yesterday, count backwards from yesterday
  let cursor = referenceDateStr;
  if ((dailyTotals[cursor] ?? 0) === 0) {
    const yesterday = addDaysUtc(referenceDateStr, -1);
    if ((dailyTotals[yesterday] ?? 0) > 0) {
      cursor = yesterday;
    } else {
      return { currentStreak: 0, activeDays30d };
    }
  }

  while ((dailyTotals[cursor] ?? 0) > 0) {
    currentStreak++;
    cursor = addDaysUtc(cursor, -1);
    if (currentStreak > 3660) break;
  }

  return { currentStreak, activeDays30d };
}

export interface HeatmapCell {
  date: string;
  weekday: number;
  githubCount: number;
  toolVerifyCount: number;
  hfPublishCount: number;
  combinedCount: number;
  githubLevel: 0 | 1 | 2 | 3 | 4;
  combinedLevel: 0 | 1 | 2 | 3 | 4;
}

export function countToLevel(count: number): 0 | 1 | 2 | 3 | 4 {
  if (count <= 0) return 0;
  if (count <= 2) return 1;
  if (count <= 5) return 2;
  if (count <= 10) return 3;
  return 4;
}

/**
 * Builds 53 weeks (Sunday-aligned, GitHub style) of daily cells merging GitHub, MCP tool verifications, and HF publishes.
 */
export function buildHeatmapGrid(
  dailyRecords: Array<{
    date: string;
    githubCount: number;
    toolVerifyCount: number;
    hfPublishCount: number;
  }>,
  referenceDateStr: string = formatDateUtc(new Date())
): { weeks: HeatmapCell[][]; totalCombined: number; totalGithub: number } {
  const byDate = new Map<
    string,
    { githubCount: number; toolVerifyCount: number; hfPublishCount: number }
  >();
  for (const r of dailyRecords) {
    byDate.set(r.date, {
      githubCount: r.githubCount,
      toolVerifyCount: r.toolVerifyCount,
      hfPublishCount: r.hfPublishCount,
    });
  }

  const endDate = new Date(`${referenceDateStr}T00:00:00.000Z`);
  // Start 52 weeks ago aligned to Sunday (weekday 0)
  const rawStart = new Date(endDate);
  rawStart.setUTCDate(rawStart.getUTCDate() - 364);
  const startWeekday = rawStart.getUTCDay();
  rawStart.setUTCDate(rawStart.getUTCDate() - startWeekday);

  const weeks: HeatmapCell[][] = [];
  let currentWeek: HeatmapCell[] = [];
  let totalCombined = 0;
  let totalGithub = 0;

  const cursor = new Date(rawStart);
  while (cursor <= endDate) {
    const dateStr = formatDateUtc(cursor);
    const weekday = cursor.getUTCDay();
    const rec = byDate.get(dateStr);
    const githubCount = rec?.githubCount ?? 0;
    const toolVerifyCount = rec?.toolVerifyCount ?? 0;
    const hfPublishCount = rec?.hfPublishCount ?? 0;
    const combinedCount = githubCount + toolVerifyCount * 2 + hfPublishCount * 3;

    totalGithub += githubCount;
    totalCombined += githubCount + toolVerifyCount + hfPublishCount;

    currentWeek.push({
      date: dateStr,
      weekday,
      githubCount,
      toolVerifyCount,
      hfPublishCount,
      combinedCount: githubCount + toolVerifyCount + hfPublishCount,
      githubLevel: countToLevel(githubCount),
      combinedLevel: countToLevel(combinedCount),
    });

    if (weekday === 6) {
      weeks.push(currentWeek);
      currentWeek = [];
    }
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }

  if (currentWeek.length > 0) {
    weeks.push(currentWeek);
  }

  return { weeks, totalCombined, totalGithub };
}
