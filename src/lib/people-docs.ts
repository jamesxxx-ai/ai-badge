export function peopleDocs(base:string){return `# Here: people, services & verification

Here is your personal home in the agent era. Search includes only users who opt in to discovery and agent reading. Empty results are valid; results are not recommendations or guarantees.

## Find people

GET  ${base}/api/v1/people?skill=mcp&limit=5

Provide skill (1–40 characters), need (1–200 characters), or both. limit defaults to 5 and is capped at 10. There is no pagination or empty-query directory. Queries use text matching and are not executed by an LLM.

Connect MCP at  ${base}/api/mcp, follow the [initialization instructions](${base}/docs/mcp.md), then call:

~~~json
{"jsonrpc":"2.0","id":5,"method":"tools/call","params":{"name":"find_people","arguments":{"skill":"mcp","limit":5}}}
~~~

A real site may have no matching opted-in users. This is a valid empty response:

~~~json
{"people":[],"bounded":true,"trust":"Only opted-in public fields. Author statements and anonymous traffic are not recommendations.","isDemo":false}
~~~

Each result includes username, displayName, headline, profileUrl, agentUrl, tags, verification.oauthVerified/semiVerified, availability, servicesCount, and matched.skill/need. usage30d is included only when the author enables statistics and represents anonymous reader-days. Follow agentUrl for services and contact options. Do not automatically send messages, place orders, or make payments.

## Rate limits and matching

REST and MCP search share 30 requests per IP per minute and 500 per day. REST 429 responses include Retry-After and RateLimit-* headers. MCP errors include RATE_LIMITED and retryAfterSeconds. Ordinary reads have a separate shared limit of 240 per minute. Self-hosted installations without a trusted edge use a conservative shared client allowance.

Up to 200 candidates are considered. need uses Unicode tokenization, including Chinese. An exact skill-tag match scores +3; a text match +1. Each matching need token adds +1, up to +10. Zero-relevance candidates are excluded. Ordering then considers recent OAuth/API verification, relevance, OAuth count, MCP connection count, a bounded anonymous-read weight (log(1+n), capped at 3), index update time, and username. This is transparent matching, not an ability ranking. Query, result, and rate bounds reduce bulk collection but cannot guarantee that public profiles cannot be enumerated.

Results re-read current public fields; the index selects candidates only. Hidden fields are removed immediately. Failed index updates may delay new matches until scheduled rebuilding. Disabling discovery deletes the index. HTML pages remain reachable by known links; noindex is not access control.

## Services and pricing

get_profile, profile.json, and agent.md share one allowlisted services projection: title, description, tags, price (decimal min/max, integer minMinor/maxMinor, currency, unit), deliveryDays, availability, availableFrom, contact, and provenance=SELF_REPORTED. JPY has a scale of 1; USD/CNY/EUR/GBP/HKD/SGD use 100. Prices, availability, and delivery commitments are author-declared. Disabling showServices or an item's isPublic hides it across API, MCP, JSON-LD, and search.

## Evidence

VERIFIED means OAuth account ownership plus recent authorized API metrics; the default freshness window is 7 days. OWNERSHIP_VERIFIED covers ownership only, such as LinkedIn, and does not count as metric verification. STALE marks old data; REAUTH_REQUIRED requires reconnecting; SELF_REPORTED is an author statement. verifiedAt and metricsVerifiedAt are distinct. Unknown historical verification times are null, never inferred. MCP connections do not prove official client identity, ability, or subscriptions. Production X/YouTube OAuth availability depends on app configuration, platform review, and real-account acceptance testing.

## Anonymous reads and static checks

Only successful reads of hosted INLINE content count. REST and MCP deduplicate by creation × UTC date × IP/UA HMAC; switching protocols on the same day does not add a read. HMAC input rotates daily and raw IPs are not stored. Multi-address traffic can inflate counts; these are not authenticated agents. Signed-in authors' REST self-reads are excluded; anonymous MCP cannot identify self-reads. Daily records last 90 days; cumulative counts are stored separately. Deleting a creation deletes its statistics. Disabling statistics hides usage from the UI, agent outputs, and search.

Static checks inspect exported syntax, HTTPS reachability, or MCP initialize/tools/list. External probes require HTTPS/443, all resolved DNS addresses must be public, the actual connection IP is pinned, redirects are not followed, and time and 256 KiB response limits apply. Author code is never executed. Inline content is checked on save; external links are queued or checked at the author's request. Checks bind to a hash of type, format, and content/entry (staticCheck.contentSha256, distinct from the exported body checksum entry.sha256) and expire after 7 days. External content can change after checking.

In v1, verification.status remains AUTHOR_DECLARED and runtimeTested is always false. Static evidence has its own staticCheck.status. Static validation is not sandbox execution. L2 sandbox tests and L3 signed receipts are not available.

## Discoverability score

This measures voluntarily public information, not ability or Ora's website score. Profile (30): avatar 5, bio of 30 characters 8, location 2, three specialties 6, project URL 4, creation 5. Verification (30): GitHub 10, X 8, YouTube 8, HF 4; recent OAuth/API evidence only. Services (25): service 8, price 6, delivery 4, availability 4, contact 3. Agent readability (15): read access 5, discovery opt-in 5, a creation with runtime/inputs/outputs 5. Duplicate services and anonymous traffic do not increase the score.

/u/{username}/score and its image re-check discovery, agent reading, and score visibility. Disabling any gate prevents access here; external screenshots cannot be recalled. This score is separate from AI Activity Score. Do not publish information just to raise a score.

`}
