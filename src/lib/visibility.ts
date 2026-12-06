/** One owner for privacy keys, request validation and missing-row defaults. */
export const defaultVisibility = {
  showToolsWall: true, showSelfReportedTools: true, showGithub: true, showHuggingFace: true,
  showMcpServices: true, showHeatmap: true, showActivityScore: true, showBio: true, showCity: true,
  showSpecialties: true, showProducts: true, showCreations: true, showAwards: true, showSocials: true,
  showCurrentStatus: true, allowAgentRead: false, showOnLeaderboard: false, discoverable: false,
  showServices: true, showUsageStats: true, showDiscoverScore: true,
};
export type VisibilityKey = keyof typeof defaultVisibility;
export const visibilityKeys = Object.keys(defaultVisibility) as VisibilityKey[];
export function canDiscover(v: { discoverable?: boolean; allowAgentRead?: boolean }) {
  return v.discoverable === true && v.allowAgentRead === true;
}
