/**
 * Future Supabase Edge Function entrypoint. NOT deployed.
 * Configure verify_jwt=true and allowed origins before use.
 */
import { handleRequest } from "./tenant-data.ts";
Deno.serve((request:Request)=>handleRequest(request,{
  url:Deno.env.get("SUPABASE_URL")??"",
  publicKey:Deno.env.get("SUPABASE_ANON_KEY")??""
}));
