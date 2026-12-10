import { summarizeVerification, type AccountEvidence } from "./verification-summary";
import type { PublicService } from "./services-input";
import type { AiCreation } from "./ai-creations";
export interface DiscoverabilityProfile {
  user: { avatarUrl: string | null };
  visibility: { allowAgentRead: boolean; discoverable: boolean };
  selfReported: { bio: string | null; city: string | null; specialties: string[]; productLinks: unknown[]; creations: AiCreation[] };
  services: PublicService[];
  github: { verification: AccountEvidence } | null; huggingFace: { verification: AccountEvidence } | null;
  socials: { provider: string; verification: AccountEvidence }[];
  toolsWall: { lights: { tier: string }[] };
}
/** Disclosed information readiness, not skill, credibility, search rank or hiring suitability. */
export function computeDiscoverability(p: DiscoverabilityProfile) {
  const verified = new Set(summarizeVerification(p).items.filter(v => v.status === "VERIFIED" && v.method === "OAUTH").map(v=>v.field));
  const rules: { dimension: string; label: string; points: number; met: boolean }[] = [
    { dimension:"Profile completeness",label:"Publish an avatar",points:5,met:Boolean(p.user.avatarUrl) },
    { dimension:"Profile completeness",label:"Publish a bio of at least 30 characters",points:8,met:(p.selfReported.bio?.length??0)>=30 },
    { dimension:"Profile completeness",label:"Publish a location",points:2,met:Boolean(p.selfReported.city) },
    { dimension:"Profile completeness",label:"Publish at least 3 specialties",points:6,met:p.selfReported.specialties.length>=3 },
    { dimension:"Profile completeness",label:"Publish a project link",points:4,met:p.selfReported.productLinks.length>0 },
    { dimension:"Profile completeness",label:"Publish an agent creation",points:5,met:p.selfReported.creations.length>0 },
    ...([['github','GitHub',10],['x','X',8],['youtube','YouTube',8],['huggingFace','Hugging Face',4]] as const).map(([key,label,points])=>({dimension:"Verification",label:`Publish current ${label} OAuth / API verification`,points,met:verified.has(key)})),
    { dimension:"Services & pricing",label:"Publish a service with a description",points:8,met:p.services.some(s=>Boolean(s.title&&s.description)) },
    { dimension:"Services & pricing",label:"Add a price range to a public service",points:6,met:p.services.some(s=>s.priceMinMinor!==null&&s.priceMaxMinor!==null) },
    { dimension:"Services & pricing",label:"Add delivery times to a public service",points:4,met:p.services.some(s=>s.deliveryDaysMin!==null&&s.deliveryDaysMax!==null) },
    { dimension:"Services & pricing",label:"Set availability for a public service",points:4,met:p.services.some(s=>Boolean(s.availability)) },
    { dimension:"Services & pricing",label:"Add a contact URL to a public service",points:3,met:p.services.some(s=>Boolean(s.contactUrl)) },
    { dimension:"Agent readability",label:"Allow agent reading",points:5,met:p.visibility.allowAgentRead },
    { dimension:"Agent readability",label:"Opt in to discovery by need",points:5,met:p.visibility.discoverable&&p.visibility.allowAgentRead },
    { dimension:"Agent readability",label:"Publish a readable creation with inputs, outputs, and runtime requirements",points:5,met:p.visibility.allowAgentRead&&p.selfReported.creations.some(c=>Boolean(c.runtime&&c.inputs&&c.outputs&&(c.delivery==='INLINE'?c.content:c.url))) },
  ];
  const breakdown = ["Profile completeness","Verification","Services & pricing","Agent readability"].map(d=>({dimension:d,score:rules.filter(r=>r.dimension===d&&r.met).reduce((n,r)=>n+r.points,0),max:rules.filter(r=>r.dimension===d).reduce((n,r)=>n+r.points,0)}));
  return { score:breakdown.reduce((n,d)=>n+d.score,0),breakdown,nextSteps:rules.filter(r=>!r.met).map(r=>({action:r.label,points:r.points})),method:"public-information-readiness-v1",note:"This score measures voluntarily public information, not ability or reputation. You never need to share information just to raise your score." };
}
