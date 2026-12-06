import { apiReferenceDocs } from "@/lib/agent-reference-docs";
import { textDocument } from "@/lib/agent-http";
export const dynamic = "force-dynamic";
export async function GET() { return textDocument(apiReferenceDocs, "text/markdown", "/docs/api"); }
