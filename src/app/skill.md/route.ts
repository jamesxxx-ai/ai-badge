import { usageSkill } from "@/lib/agent-docs";
import { textDocument } from "@/lib/agent-http";
export const dynamic = "force-dynamic";
export async function GET() { return textDocument(usageSkill, "text/markdown"); }
