// Agents sometimes drop /docs/ when reconstructing a document URL.
// Serve the canonical handler directly so GET-only clients need no redirect.
export const dynamic = "force-dynamic";
export { GET } from "../docs/first-call.md/route";
