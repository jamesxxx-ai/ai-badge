import { peopleDocs } from '@/lib/people-docs';
import { textDocument } from '@/lib/agent-http';
export const dynamic='force-dynamic';
export async function GET(){return textDocument(peopleDocs,'text/markdown','/docs/people');}
