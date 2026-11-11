import test from 'node:test';
import assert from 'node:assert/strict';
import { handleNavigation, resolveNeighbor } from '../server/navigation';
import { registry, validateRegistry, type Registry } from '../src/lib/members';
const fixture=():Registry=>structuredClone(registry);
const request=(path:string,method='GET')=>new Request(`https://ring.example${path}`,{method});
test('next and previous wrap in deterministic navigation order',()=>{
  const data=fixture();
  assert.equal(resolveNeighbor(data,data.order.at(-1)!,'next')?.id,data.order[0]);
  assert.equal(resolveNeighbor(data,data.order[0],'prev')?.id,data.order.at(-1));
  for (let i=0;i<data.order.length;i++) assert.equal(resolveNeighbor(data,data.order[i],'next')?.id,data.order[(i+1)%data.order.length]);
});
test('removing a member updates existing stable embed URLs',()=>{
  const data=fixture(), source=data.order[0], removed=data.order[1], expected=data.order[2];
  data.members=data.members.filter(member=>member.id!==removed); data.order=data.order.filter(id=>id!==removed);
  assert.equal(resolveNeighbor(data,source,'next')?.id,expected);
  assert.equal(handleNavigation(request(`/next/${removed}`),data)?.status,404);
});
test('inactive destinations are skipped; inactive sources return 404',()=>{
  const data=fixture(); data.members.find(m=>m.id===data.order[1])!.active=false;
  assert.equal(resolveNeighbor(data,data.order[0],'next')?.id,data.order[2]);
  assert.equal(handleNavigation(request(`/prev/${data.order[1]}`),data)?.status,404);
});
test('adding a member needs no changes to existing source embed',()=>{
  const data=fixture(); const extra={...data.members[0],id:'new-member',website:'https://example.org/'};
  data.members.push(extra);data.order.splice(1,0,extra.id);
  assert.equal(handleNavigation(request(`/next/${data.order[0]}`),data)?.headers.get('Location'),extra.website);
});
test('zero members and unknown or malformed IDs fail safely',()=>{
  const data:Registry={members:[],order:[]};
  for(const path of ['/next/a','/prev/a','/next/','/next/a/b','/next/%3Cscript%3E']) assert.equal(handleNavigation(request(path),data)?.status,404);
  assert.equal(handleNavigation(request('/directory')),null);
});
test('single member links to itself in both directions',()=>{
  const member=registry.members[0],data={members:[member],order:[member.id]};
  assert.equal(resolveNeighbor(data,member.id,'next')?.id,member.id);
  assert.equal(resolveNeighbor(data,member.id,'prev')?.id,member.id);
});
test('redirects are temporary and uncacheable; HEAD has no body',async()=>{
  const response=handleNavigation(request('/next/demo-alice'))!;
  assert.equal(response.status,302);assert.equal(response.headers.get('Cache-Control'),'no-store');
  assert.equal(response.headers.get('Location'),resolveNeighbor(registry,'demo-alice','next')?.website);
  assert.equal(await handleNavigation(request('/next/invalid','HEAD'))!.text(),'');
  assert.equal(handleNavigation(request('/next/demo-alice','POST'))?.status,405);
});
test('registry rejects dangerous URLs, duplicate IDs, and inconsistent order',()=>{
  let data=fixture();data.members[0].website='javascript:alert(1)';assert.throws(()=>validateRegistry(data));
  data=fixture();data.members[1].id=data.members[0].id;assert.throws(()=>validateRegistry(data));
  data=fixture();data.order.push(data.order[0]);assert.throws(()=>validateRegistry(data));
  data=fixture();data.order.pop();assert.throws(()=>validateRegistry(data));
});
test('deployment adapter preserves redirects and delegates asset requests',async()=>{
  const {default:worker}=await import('../server/worker');
  let assetRequests=0;
  const env={ASSETS:{fetch:async()=>{assetRequests++;return new Response('assets');}}};
  assert.equal((await worker.fetch(request('/next/demo-alice'),env)).status,302);
  assert.equal(assetRequests,0);
  assert.equal(await (await worker.fetch(request('/'),env)).text(),'assets');
  assert.equal(assetRequests,1);
});
