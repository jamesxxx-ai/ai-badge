import { mcpReferenceDocs } from "@/lib/agent-reference-docs";
import { textDocument } from "@/lib/agent-http";
export const dynamic = "force-dynamic";
export async function GET() { return textDocument(mcpReferenceDocs, "text/markdown", "/docs/mcp"); }
