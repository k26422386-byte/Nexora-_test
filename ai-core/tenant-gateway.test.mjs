import test from 'node:test';
import assert from 'node:assert/strict';
import {createTenantGateway} from './tenant-gateway.mjs';

function setup({role='agent',status='active',belongs=true,approved=false}={}){
 return createTenantGateway({
   async verifyToken(token){if(token!=='valid') throw new Error('bad token'); return {id:'userA'};},
   async getMembership(id,companyId){
     if(!belongs) return {user_id:id,company_id:'companyB',role,status};
     return {user_id:id,company_id:companyId,role,status};
   },
   async isActionApproved({approvalId}) {return approved && approvalId==='approval-1';}
 });
}
const request=(action='read_leads',opts={})=>({accessToken:'valid',companyId:'companyA',action,...opts});

test('valid employee reads own enterprise leads',async()=>{
  const r=await setup().authorize(request());
  assert.equal(r.ok,true);
  assert.equal(r.principal.companyId,'companyA');
});
test('no session rejected',async()=>{
  assert.equal((await setup().authorize(request('read_leads',{accessToken:''}))).reason,'authentication_required');
});
test('invalid session rejected',async()=>{
  assert.equal((await setup().authorize(request('read_leads',{accessToken:'forged'}))).reason,'invalid_session');
});
test('forged enterprise association rejected',async()=>{
  assert.equal((await setup({belongs:false}).authorize(request())).reason,'company_access_denied');
});
test('inactive employee rejected',async()=>{
  assert.equal((await setup({status:'disabled'}).authorize(request())).reason,'company_access_denied');
});
test('viewer cannot change leads',async()=>{
  assert.equal((await setup({role:'viewer'}).authorize(request('write_lead'))).reason,'insufficient_role');
});
test('agent cannot manage company users',async()=>{
  assert.equal((await setup().authorize(request('manage_members'))).reason,'insufficient_role');
});
test('owner can manage company users',async()=>{
  assert.equal((await setup({role:'owner'}).authorize(request('manage_members'))).ok,true);
});
test('message sending requires recorded approval',async()=>{
  assert.equal((await setup().authorize(request('send_message'))).reason,'explicit_approval_required');
});
test('approval denied if not actually recorded',async()=>{
  assert.equal((await setup().authorize(request('send_message',{approvalId:'approval-1'}))).ok,false);
});
test('approved message is authorized but not executed',async()=>{
  const r=await setup({approved:true}).authorize(request('send_message',{approvalId:'approval-1'}));
  assert.equal(r.ok,true);
  assert.equal('executed' in r,false);
});
test('unexpected action fails closed',async()=>{
  assert.equal((await setup().authorize(request('__proto__'))).reason,'unknown_action');
});
