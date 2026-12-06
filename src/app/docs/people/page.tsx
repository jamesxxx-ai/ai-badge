import { AgentDocumentation } from '@/components/AgentDocumentation';
import { peopleDocs } from '@/lib/people-docs';
import { getDynamicAppBaseUrl } from '@/lib/request-origin';
export const dynamic='force-dynamic';
const description='按需求发现自愿公开的 AI 从业者：搜索参数、服务报价、OAuth 证据、匿名读取与静态检查的边界。';
export async function generateMetadata(){const base=await getDynamicAppBaseUrl();return {title:'AI Badge 找人 API、服务与核验说明',description,alternates:{canonical:base+'/docs/people',types:{'text/markdown':base+'/docs/people.md'}}};}
export default async function Page(){const base=await getDynamicAppBaseUrl();return <AgentDocumentation markdown={peopleDocs(base)} rawPath='/docs/people.md' base={base} path='/docs/people' description={description}/>;}
