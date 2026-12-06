import { firstCallDocs } from "@/lib/agent-first-call";
import { textDocument } from "@/lib/agent-http";
export const dynamic = "force-dynamic";
export async function GET() { return textDocument(firstCallDocs, "text/markdown", "/docs/first-call.md"); }
