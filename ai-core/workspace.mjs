/**
 * NEXORA — personal company workspace client.
 * Data is fetched with the current authenticated user's Supabase JWT and RLS.
 * All checks below are UI gating, NOT a server permission boundary.
 */
import {supabase, verifiedUser} from "./auth-client.mjs";

export async function listMyCompanies() {
  const user=await verifiedUser();
  if(!user) throw new Error("Connexion requise.");
  const {data:memberships,error:mError}=await supabase
    .from("nexora_company_members")
    .select("company_id,role,status")
    .eq("user_id",user.id)
    .eq("status","active");
  if(mError) throw mError;
  if(!memberships?.length) return [];
  const ids=[...new Set(memberships.map(m=>m.company_id))];
  const {data:companies,error:cError}=await supabase
    .from("nexora_companies")
    .select("id,name,owner_id")
    .in("id",ids);
  if(cError) throw cError;
  // v1: only owners see company details, as per current RLS.
  // Never infer company access from locally entered names or IDs.
  const byId=new Map((companies??[]).map(c=>[c.id,c]));
  return memberships.map(m=>({
    id:m.company_id,
    name:byId.get(m.company_id)?.name??"Entreprise (nom réservé au propriétaire)",
    role:m.role,
    status:m.status,
    isOwner:byId.get(m.company_id)?.owner_id===user.id
  }));
}

export async function readCompanyLeads(companyId) {
  const user=await verifiedUser();
  if(!user) throw new Error("Connexion requise.");
  const companies=await listMyCompanies();
  if(!companies.some(c=>c.id===companyId && c.status==="active"))
    throw new Error("Accès à cette entreprise non autorisé.");
  const {data,error}=await supabase
    .from("nexora_company_leads")
    .select("id,company_id,title,created_at")
    .eq("company_id",companyId)
    .order("created_at",{ascending:false})
    .limit(30);
  if(error) throw error;
  return (data??[]).filter(item=>item.company_id===companyId);
}
