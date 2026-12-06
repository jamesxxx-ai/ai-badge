# Optimization review and implementation scope

Reviewed against origin/main a75827c on 2026-12-07 (Asia/Shanghai). The user authorized verification first, then development of applicable recommendations 1/2/3/4/6/7. No inquiry/checkout, SDK, sandbox execution or third-party attestations. The user will supply the new name/domain later; retain the current identity until then.

## Confirmed in the owning code

- Custom OAuth/cookie sessions, not Auth.js; X and YouTube authorization exists, but no refresh_token grant.
- ConnectedAccount lacks verification timestamps/method; social UI unconditionally labels VERIFIED; public Agent projection omits socials.
- Database defaults for allowAgentRead/showOnLeaderboard are true while login defaults are false; loader leaderboard fallback is true. Visibility keys are duplicated.
- No opt-in people search, services, usage records, static checks or discoverability score.
- Agent collection/content loads the entire profile, including activity and catalog.
- Shared rate bucket deletes expired rows on every request; MCP audit trusts forwarded IP differently from read limiter.
- Cron takes 200 unsorted users and processes serially without a time budget.
- Profile HTML lacks JSON-LD/noindex controls. Homepage/global metadata differ.
- Existing writes under /api/me already receive Origin protection in middleware. New subroutes inherit this protection.
- Existing integration scripts cover several /api/me mutations; the plan's claim of no write-route testing is incomplete. New refresh/search/service/concurrency tests are still needed.

## Corrections to the proposed design

1. Search is opt-in, bounded and rate-limited, but this reduces bulk discovery rather than guaranteeing non-enumerability. Recheck current visibility and build returned fields from current public data; a stale index must never expose a hidden field. No owner bypass.
2. Keep currency minor units explicit; JPY has zero decimal places. Do not universally divide prices by 100.
3. OAuth identity proof and fresh metric collection are different evidence. Do not invent a historical verifiedAt on migration. Reauthorization failures downgrade current verification; LinkedIn self-entered profile URLs must never become verified sameAs links.
4. Refresh rotation needs serialization/CAS plus a request deadline; merely wrapping writeback in a transaction does not prevent concurrent redemption. Preserve existing refresh tokens when the provider omits a replacement for the same identity.
5. Anonymous IP+UA/day de-duplication counts reader-days, not authenticated or 30-day unique Agents. Deduplicate across REST/MCP. Show UNVERIFIED_TRAFFIC and separate lifetime aggregates from retained actor hashes.
6. L1 is a static/reachability check only. Never execute downloaded content. Keep v1 verification.status=AUTHOR_DECLARED and runtimeTested=false; add staticCheck metadata rather than break the existing v1 enum contract. L2/L3 remain deferred.
7. Validate DNS addresses and pin the socket to an approved public address; forbid redirects, private/non-global IPs, custom ports, credentials, oversized responses and long requests before probing author URLs.
8. Score cards recheck privacy on every request and use no-store. No one-hour public cache after opt-out. Score measures disclosed fields, not professional ability; no pressure to disclose hidden fields.
9. Keep sitemap for indexable HTML pages, with bounded opted-in profiles; machine endpoints remain in llms.txt/ARD/Link discovery. Do not add JSON endpoints just to inflate sitemap coverage.
10. SearchAction is only valid for an actual search surface, not a documentation link. No unsupported rich-result promises.
11. Real X/YouTube app permissions, pricing, verification and two-hour production refresh are external acceptance steps, not proven by unit tests. No purchased domain or completed platform review is assumed.

## Work checklist

- [x] Schema/migration and shared privacy defaults
- [x] OAuth refresh, evidence and fair cron scheduling
- [x] Service editor, public display and API projection
- [x] Opt-in search, REST/MCP, indexes and limits
- [x] Anonymous read counts and safe L1 static checks
- [x] Discoverability score/share page, JSON-LD and branding consistency
- [x] Tests, isolated migrations/integration, build and browser readback
- [x] Documentation, release notes and reviewable PR

## Reference checks

- Google OAuth refresh: https://developers.google.com/identity/protocols/oauth2/web-server
- X OAuth authorization/refresh: https://docs.x.com/fundamentals/authentication/oauth-2-0/authorization-code

## Local acceptance results

- Upstream main rechecked at a75827c89eddd08213366638f4b44b957c9c6223 on 2026-12-07 (Asia/Shanghai).
- 90 unit tests passed, including rotating refresh lease contention, reconnect/CAS protection, invalid_grant, syntax/SSRF boundaries, privacy defaults, score formula, JPY conversion and best-effort usage writes.
- All existing MCP/account/creation/Agent/reliability/first-call integration scripts passed in an isolated PGlite PostgreSQL environment. Three versioned migrations applied successfully, including GIN indexes and inquiry-disabled constraint. No production DB mutation.
- New people/services integration passed: explicit consent, no empty directory, CSRF, live public projections, hidden-service removal, JSON-LD, current score privacy, stale-index privacy, standard MCP SDK success-schema validation, cross-protocol/day de-duplication, owner REST exclusion, 31st-search 429 with headers.
- Browser Chrome: new local fixture account created through dev login; service title/description/tags/USD range/contact saved, success state observed, public page showed the same self-reported terms. Synthetic score page and disclosure observed. No real client installation/execution, mobile-device or social-platform preview acceptance claimed.
- Optimized Next.js production build passed using synthetic preview mode; lint/types passed. Isolated development server was stopped before building to avoid shared .next races.
- Branding and domain migration deferred per user: wants a rename and will supply name/domain later. X/Google app credentials, application review and real multi-hour refresh remain external acceptance items. No production deployment or MCP Registry 0.6.0 publication performed.
- Additional corrections during development: missing platform metrics are not fabricated as zero; stale snapshots cannot be shown under a newly rebound different username. Preview builds enforce synthetic mode unless explicitly configured with an isolated test database.
- Live external MCP probe from this machine was blocked correctly: local DNS returned 198.18.4.211 (benchmark/non-global range). No allowlist bypass or alternate DNS route was used. The real deployment environment still needs a remote L1 probe acceptance; mocked tests verify IP pinning, mixed DNS rejection, redirect/size rejection and initialize/notifications/tools-list sequence.
