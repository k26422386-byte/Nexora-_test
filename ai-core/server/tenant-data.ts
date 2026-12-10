/**
 * NEXORA secure tenant data endpoint — Deno / Supabase Edge Function.
 * SOURCE ONLY. Never deploy until real sessions, approvals, and origin restrictions are reviewed.
 * This endpoint is READ-ONLY, has no service_role key, no model call, no cross-tenant access.
 * Caller must send Authorization: Bearer <Supabase access token>.
 */
import { createClient } from "npm:@supabase/supabase-js@2.95.3";
import { createTenantGateway } from "../tenant-gateway.mjs";

const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function respond(status:number, body:Record<string,unknown>) {
  return new Response(JSON.stringify(body), {
    status,
    headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store","x-content-type-options":"nosniff"}
  });
}
export async function handleRequest(req:Request, env:{ url:string, publicKey:string }) {
  if (req.method!=="POST") return respond(405,{ok:false,error:"method_not_allowed"});
  const auth=req.headers.get("Authorization")??"";
  const match=/^Bearer ([A-Za-z0-9._~+/-]+={0,2})$/.exec(auth);
  if(!match) return respond(401,{ok:false,error:"authentication_required"});
  const token=match[1];
  if(!env.url||!env.publicKey) return respond(503,{ok:false,error:"server_not_configured"});
  const maxLength=8000;
  let body:unknown;
  try{
    const raw=await req.text();
    if(raw.length>maxLength) return respond(413,{ok:false,error:"payload_too_large"});
    body=JSON.parse(raw);
  }catch{return respond(400,{ok:false,error:"invalid_json"});}
  if(!body || typeof body!=="object" || Array.isArray(body)) return respond(400,{ok:false,error:"invalid_payload"});
  const value=body as Record<string,unknown>;
  if(typeof value.companyId!=="string"||!UUID.test(value.companyId)) return respond(400,{ok:false,error:"invalid_company"});
  if(value.action!=="read_leads" && value.action!=="read_company") return respond(403,{ok:false,error:"action_not_allowed"});

  // New client PER request: no JWT/user session state crosses requests.
  const client=createClient(env.url,env.publicKey,{
    global:{headers:{Authorization:auth}},
    auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}
  });
  const gateway=createTenantGateway({
    async verifyToken(accessToken:string) {
      const {data,error}=await client.auth.getUser(accessToken);
      if(error||!data?.user?.id) throw new Error("invalid session");
      return {id:data.user.id};
    },
    async getMembership(userId:string,companyId:string) {
      // The DB only exposes the caller's own active/inactive membership under RLS.
      const {data,error}=await client.from("nexora_company_members")
        .select("user_id,company_id,role,status")
        .eq("company_id",companyId).eq("user_id",userId).maybeSingle();
      if(error) throw new Error("membership query failed");
      return data;
    },
    async isActionApproved() {return false;}
  });
  const decision=await gateway.authorize({
    accessToken:token,companyId:value.companyId,action:value.action
  });
  if(!decision.ok){
    const status=decision.reason==="authentication_required"||decision.reason==="invalid_session"?401:403;
    return respond(status,{ok:false,error:decision.reason});
  }
  if(value.action==="read_company"){
    // Initial policy: owners can read company details. For others return only their own membership info.
    const {data,error}=await client.from("nexora_companies")
      .select("id,name,created_at").eq("id",value.companyId).maybeSingle();
    if(error) return respond(500,{ok:false,error:"query_failed"});
    return respond(200,{ok:true,company:data,role:decision.principal.role});
  }
  const {data,error}=await client.from("nexora_company_leads")
    .select("id,company_id,title,created_at")
    .eq("company_id",value.companyId)
    .order("created_at",{ascending:false}).limit(30);
  if(error) return respond(500,{ok:false,error:"query_failed"});
  // No notes/contact secrets returned to client in this read-only preview.
  return respond(200,{ok:true,companyId:value.companyId,leads:data??[],role:decision.principal.role});
}

// No Deno.serve invocation here. The function must remain offline until a
// reviewed deployment entrypoint explicitly imports handleRequest.
// Supabase auto-verify_jwt must remain enabled when deployed.
