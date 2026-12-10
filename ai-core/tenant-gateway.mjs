/**
 * NEXORA AI Core: server-side enterprise authorization boundary.
 * This is a backend-only module, NOT a browser authentication substitute.
 * Adapters must be provided by a trusted server. No secret/API token belongs here.
 */
const MEMBER_ROLES = new Set(['owner','admin','agent','viewer']);
const ACTION_ROLES = Object.freeze({
  'read_company': new Set(['owner','admin','agent','viewer']),
  'read_leads': new Set(['owner','admin','agent','viewer']),
  'write_lead': new Set(['owner','admin','agent']),
  'draft_followup': new Set(['owner','admin','agent']),
  'send_message': new Set(['owner','admin','agent']),
  'manage_members': new Set(['owner','admin'])
});
const APPROVAL_REQUIRED = new Set(['send_message']);

function fail(reason) { return Object.freeze({ok:false, reason}); }
function nonempty(value) { return typeof value==='string' && value.trim().length>0; }

/**
 * verifyToken(accessToken) => trusted user object {id}; MUST verify token server side.
 * getMembership(userId, companyId) => trusted DB row {user_id,company_id,role,status}
 *                        MUST query the database and not trust browser claims.
 * isActionApproved({userId,companyId,action,approvalId}) => true only for a
 *  persisted, single-use authorization with matching actor/tenant/action.
 * Use a transaction and enforce expiry + single use for real side effects.
 */
export function createTenantGateway({verifyToken, getMembership, isActionApproved}) {
  if([verifyToken,getMembership,isActionApproved].some(fn=>typeof fn!=='function'))
    throw new TypeError('Trusted server adapters required');
  return Object.freeze({
    async authorize({accessToken,companyId,action,approvalId}) {
      if (!nonempty(accessToken)) return fail('authentication_required');
      if (!nonempty(companyId)) return fail('company_required');
      if (!Object.hasOwn(ACTION_ROLES,action)) return fail('unknown_action');
      let user;
      try {user=await verifyToken(accessToken);}
      catch {return fail('invalid_session');}
      if(!user||!nonempty(user.id)) return fail('invalid_session');
      let membership;
      try {membership=await getMembership(user.id,companyId);}
      catch {return fail('membership_lookup_failed');}
      if(!membership||membership.user_id!==user.id||membership.company_id!==companyId||
        membership.status!=='active'||!MEMBER_ROLES.has(membership.role))
        return fail('company_access_denied');
      if(!ACTION_ROLES[action].has(membership.role)) return fail('insufficient_role');
      if(APPROVAL_REQUIRED.has(action)){
        if(!nonempty(approvalId)) return fail('explicit_approval_required');
        let allowed=false;
        try{allowed=await isActionApproved({userId:user.id,companyId,action,approvalId})===true;}
        catch{return fail('approval_lookup_failed');}
        if(!allowed) return fail('explicit_approval_required');
      }
      return Object.freeze({ok:true,principal:Object.freeze({userId:user.id,companyId,role:membership.role}),action});
    }
  });
}
