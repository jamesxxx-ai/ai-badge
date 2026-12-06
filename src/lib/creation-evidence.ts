import { createHash } from 'node:crypto';
import { creationExport, type AiCreation } from './ai-creations';
export interface CreationEvidence {
  usage?: { readerDays30d: number; readerDaysTotal: number; since: string; trust: 'UNVERIFIED_TRAFFIC'; method: string };
  staticCheck?: { status: string; checkedAt: string; contentSha256: string; method: string; detail: string };
}
export type CreationEvidenceMap = Record<string, CreationEvidence>;
export function creationFingerprint(item: AiCreation) {
  return createHash('sha256').update(JSON.stringify([item.kind,item.delivery,item.format,item.delivery === 'INLINE' ? creationExport(item).text : item.url])).digest('hex');
}
