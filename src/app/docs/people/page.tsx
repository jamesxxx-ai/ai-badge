import { AgentDocumentation } from '@/components/AgentDocumentation';
import { peopleDocs } from '@/lib/people-docs';
import { getDynamicAppBaseUrl } from '@/lib/request-origin';
export const dynamic='force-dynamic';
const description="Discover opted-in AI practitioners: search parameters, service pricing, OAuth evidence, anonymous reads, and static-check limitations.";
export async function generateMetadata(){const base=await getDynamicAppBaseUrl();return {title:"Here people search, services & verification",description,alternates:{canonical:base+'/docs/people',types:{'text/markdown':base+'/docs/people.md'}}};}
export default async function Page(){const base=await getDynamicAppBaseUrl();return <AgentDocumentation markdown={peopleDocs(base)} rawPath='/docs/people.md' base={base} path='/docs/people' description={description}/>;}
