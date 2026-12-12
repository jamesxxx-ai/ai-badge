# MCP Registry release procedure

Registry name: `app.vercel.ai-badge/mcp`. Compatibility endpoint: `https://ai-badge.vercel.app/api/mcp`.

Primary site: `https://heyhere.vercel.app`; new clients may use `https://heyhere.vercel.app/api/mcp`. The existing registry namespace, proof route and registered endpoint stay available on the old domain. A domain change does not require users to reinstall or reconfigure their existing MCP client.

This is a remote-only listing. `server.json` uses the official Registry schema; it is distinct from the MCP server-card schema. The Registry is a metadata directory, not a certification that author tools are safe or functional.

## Validate and publish

Use the official `modelcontextprotocol/registry` mcp-publisher release. This release was prepared with v1.8.23; the darwin_arm64 archive SHA-256 was checked against GitHub release metadata before execution.

1. Keep `server.json` version and `AGENT_VERSION` aligned. Run `mcp-publisher validate server.json` against the official Registry.
2. Deploy the reviewed application. Confirm its MCP initialize version and run `node scripts/check-first-call.mjs https://ai-badge.vercel.app`. The check executes the exact published read-only client and compares examples/schemas against live results.
3. Verify `https://ai-badge.vercel.app/.well-known/mcp-registry-auth` returns the public proof record with HTTP 200, no redirect, and text/plain. This public key proves namespace control; it is not an application access token.
4. Authenticate using `mcp-publisher login http --domain ai-badge.vercel.app --private-key-file <local-hex-seed-file>` in a protected ignored directory. Never pass private key bytes in a shell argument, commit them, or put them in the public proof file. Local publishing material is under `.data/mcp-publisher/`, permissions 0700/0600. Keep recovery copies only in an owner-controlled secret store; a repository backup alone cannot recover this key.
5. Run `mcp-publisher publish <absolute-path-to-server.json>`. Read back the exact name/version from the official Registry API, then initialize the listed remote and perform a public read. An empty search result or a successful validate command does not prove publication.

The proof key belongs only to this Registry namespace. No GitHub token or application login secret is needed. If the key is lost, create a new key and replace the public proof through a reviewed site deployment before authenticating; do not silently rotate it during routine publishing. Treat publisher token files as secrets and keep them out of Git.

## First-call documentation

- `/docs/first-call.md`: executable native MCP client, GET-only path, parameter and response examples, HTTP/tool error distinction, retry and origin rules.
- `/docs/mcp-tools.json`: exactly the live `tools/list` definitions, generated from the shared pure module. This is read-only metadata, not an alternate execution API.
- `/docs/examples.json`: full synthetic profile, collection and artifact responses generated using the real serializers. No user records or private credentials.
- `/docs.md` and the portable Skill link these resources.

Root compatibility paths `/first-call.md`, `/mcp-tools.json` and `/examples.json` reuse these exact handlers. They return HTTP 200 directly (GET and HEAD), preserving content types, CORS, cache policy and bodies. The guide's canonical URL remains `/docs/first-call.md`. This accommodates observed Agent requests that dropped `/docs/`; it adds no new execution or account access. `check-first-call.mjs` compares both paths without following redirects.

Examples and schemas are checked against actual REST/MCP results. No example invokes `verify`, installs a Skill, or modifies a production account. The shared projection remains behind the existing `allowAgentRead` check for real users.

## Official references

- [Remote server publishing](https://modelcontextprotocol.io/registry/remote-servers)
- [HTTP domain authentication](https://modelcontextprotocol.io/registry/authentication#http-authentication)
- [Publisher quickstart](https://modelcontextprotocol.io/registry/quickstart)
