import { publicRead, publicReadOptions, publicReadMethodNotAllowed } from "@/lib/public-read-http";
import { consumePublicSearch } from "@/lib/public-read-limit";
import { AgentReadError } from "@/lib/agent-reader";
import { findPeople, peopleQuerySchema } from "@/lib/search-index";
import { getDynamicAppBaseUrl } from "@/lib/request-origin";
export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  return publicRead(req,async()=>{
    const params=new URL(req.url).searchParams;
    if([...params.keys()].some(k=>!['skill','need','limit'].includes(k))||['skill','need','limit'].some(k=>params.getAll(k).length>1)) throw new AgentReadError(400,'INVALID_ARGUMENT','Use skill, need and limit only, once each.');
    const parsed=peopleQuerySchema.safeParse({...(params.has('skill')?{skill:params.get('skill')}:{}),...(params.has('need')?{need:params.get('need')}:{}),...(params.has('limit')?{limit:Math.min(10,Number(params.get('limit')))}:{})});
    if(!parsed.success) throw new AgentReadError(400,'INVALID_ARGUMENT','Provide skill (1–40 characters) or need (1–200), and limit 1–10.');
    return Response.json(await findPeople(parsed.data,await getDynamicAppBaseUrl()));
  },consumePublicSearch);
}
export const OPTIONS=publicReadOptions;
export const POST=publicReadMethodNotAllowed;
export const PUT=publicReadMethodNotAllowed;
export const PATCH=publicReadMethodNotAllowed;
export const DELETE=publicReadMethodNotAllowed;
