import { z } from 'zod';
import { AgentReadError,readAgentCollection,readAgentContent,readAgentProfile,usernameSchema } from './agent-reader';
import { findPeople,peopleQuerySchema } from './search-index';
import { consumePublicSearch } from './public-read-limit';
import { usageContext } from './tool-usage';
export { MCP_READ_TOOL_DEFINITIONS } from './mcp-tool-definitions';
const profileArgs=z.object({username:usernameSchema}).strict();
const contentArgs=z.object({username:usernameSchema,toolId:z.uuid()}).strict();
export async function callAgentReadTool(name:string,args:unknown,base:string,request?:Request) {
 try {
  let value:unknown;
  switch(name){
   case 'find_people': {
    const parsed=peopleQuerySchema.safeParse(args);if(!parsed.success)throw new AgentReadError(400,'INVALID_ARGUMENT','Supply skill or need and a limit from 1 to 10.');
    const quota=await consumePublicSearch(request||new Request(base+'/api/mcp'));
    if(!quota.allowed)return {content:[{type:'text',text:JSON.stringify({code:'RATE_LIMITED',message:'Search quota exhausted.',retryAfterSeconds:quota.retryAfterSec})}],isError:true};
    value=await findPeople(parsed.data,base);break;
   }
   case 'get_profile':case 'list_profile_tools': {
    const parsed=profileArgs.safeParse(args);if(!parsed.success)throw new AgentReadError(400,'INVALID_ARGUMENT','Use the exact public profile username.');
    value=name==='get_profile'?await readAgentProfile(parsed.data.username,base):await readAgentCollection(parsed.data.username,base);break;
   }
   case 'get_tool_content': {
    const parsed=contentArgs.safeParse(args);if(!parsed.success)throw new AgentReadError(400,'INVALID_ARGUMENT','Use the username and tool UUID from the collection.');
    value=await readAgentContent(parsed.data.username,parsed.data.toolId,base,request?usageContext(request,'MCP_GET_TOOL_CONTENT'):undefined);break;
   }
   default:throw new AgentReadError(400,'INVALID_ARGUMENT','Unknown read tool.');
  }
  return {content:[{type:'text',text:JSON.stringify(value)}],structuredContent:value,isError:false};
 } catch(error){return {content:[{type:'text',text:JSON.stringify({code:error instanceof AgentReadError?error.code:'SERVICE_UNAVAILABLE',message:error instanceof AgentReadError?error.message:'Service unavailable; retry later.'})}],isError:true};}
}
