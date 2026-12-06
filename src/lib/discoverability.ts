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
    { dimension:"资料完整度",label:"公开头像",points:5,met:Boolean(p.user.avatarUrl) },
    { dimension:"资料完整度",label:"公开至少 30 字的简介",points:8,met:(p.selfReported.bio?.length??0)>=30 },
    { dimension:"资料完整度",label:"公开城市",points:2,met:Boolean(p.selfReported.city) },
    { dimension:"资料完整度",label:"公开至少 3 个技能标签",points:6,met:p.selfReported.specialties.length>=3 },
    { dimension:"资料完整度",label:"公开一个产品链接",points:4,met:p.selfReported.productLinks.length>0 },
    { dimension:"资料完整度",label:"公开一个 Agent 作品",points:5,met:p.selfReported.creations.length>0 },
    ...([['github','GitHub',10],['x','X',8],['youtube','YouTube',8],['huggingFace','Hugging Face',4]] as const).map(([key,label,points])=>({dimension:"核验信息",label:`公开仍有效的 ${label} OAuth/API 核验信息`,points,met:verified.has(key)})),
    { dimension:"服务与报价",label:"公开一项有说明的服务",points:8,met:p.services.some(s=>Boolean(s.title&&s.description)) },
    { dimension:"服务与报价",label:"为公开服务填写报价区间",points:6,met:p.services.some(s=>s.priceMinMinor!==null&&s.priceMaxMinor!==null) },
    { dimension:"服务与报价",label:"为公开服务填写交付周期",points:4,met:p.services.some(s=>s.deliveryDaysMin!==null&&s.deliveryDaysMax!==null) },
    { dimension:"服务与报价",label:"说明公开服务的档期",points:4,met:p.services.some(s=>Boolean(s.availability)) },
    { dimension:"服务与报价",label:"提供公开服务的联系链接",points:3,met:p.services.some(s=>Boolean(s.contactUrl)) },
    { dimension:"Agent 可读",label:"允许 Agent 读取",points:5,met:p.visibility.allowAgentRead },
    { dimension:"Agent 可读",label:"主动开启按需求发现",points:5,met:p.visibility.discoverable&&p.visibility.allowAgentRead },
    { dimension:"Agent 可读",label:"公开一个输入、输出、运行环境齐全的可读作品",points:5,met:p.visibility.allowAgentRead&&p.selfReported.creations.some(c=>Boolean(c.runtime&&c.inputs&&c.outputs&&(c.delivery==='INLINE'?c.content:c.url))) },
  ];
  const breakdown = ["资料完整度","核验信息","服务与报价","Agent 可读"].map(d=>({dimension:d,score:rules.filter(r=>r.dimension===d&&r.met).reduce((n,r)=>n+r.points,0),max:rules.filter(r=>r.dimension===d).reduce((n,r)=>n+r.points,0)}));
  return { score:breakdown.reduce((n,d)=>n+d.score,0),breakdown,nextSteps:rules.filter(r=>!r.met).map(r=>({action:r.label,points:r.points})),method:"public-information-readiness-v1",note:"分数衡量自愿公开的信息完整度，不是专业能力或信誉评级。不必为了分数公开不愿展示的信息。" };
}
