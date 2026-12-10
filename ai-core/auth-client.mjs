/**
 * NEXORA development login bridge.
 * Only the publishable key is in this file. Never use a secret/service_role key here.
 * This client verifies the current user with Supabase Auth, not localStorage claims.
 * Tenant authorization and privileged actions MUST be implemented on a backend.
 */
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.95.3';
export const supabase = createClient(
  'https://dwgnlhralcunrgcvipgc.supabase.co',
  'sb_publishable_J4JFdXFg9mfIdjOi2AXFHA_9jF-fszE',
  { auth: { persistSession:true, autoRefreshToken:true, detectSessionInUrl:false } }
);

export async function verifiedUser() {
  const {data,error} = await supabase.auth.getUser();
  if (error) throw error;
  return data.user ?? null;
}

export async function signIn(email,password) {
  if(!email || !password) throw new Error('E-mail et mot de passe requis.');
  const {error} = await supabase.auth.signInWithPassword({email,password});
  if(error) throw error;
  return verifiedUser();
}

export async function signOut() {
  const {error} = await supabase.auth.signOut();
  if(error) throw error;
}
export async function myProfile() {
  const user=await verifiedUser();
  if(!user) throw new Error('Connexion requise.');
  const {data,error}=await supabase.from('profiles')
    .select('id,full_name,language')
    .eq('id',user.id).single();
  if(error) throw error;
  return data;
}
