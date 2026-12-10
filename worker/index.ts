import handler from 'vinext/server/fetch-handler';
import { contact, type Env } from '../lib/contact';
import { normalizedPageUrl, protectIndexing } from '../lib/seo/http';
export default {async fetch(request:Request,env:Env,ctx:ExecutionContext){
 const normalized=normalizedPageUrl(request);
 if(normalized)return protectIndexing(request,Response.redirect(normalized.href,308));
 const response=new URL(request.url).pathname==='/api/contact'
  ?await contact(request,env):await handler.fetch(request,env,ctx);
 return protectIndexing(request,response);
}};
