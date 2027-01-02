import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createCore } from '../lib/core.js';

function memoryStore(){
  const map=new Map();
  return {
    map,
    async list(prefix){return [...map.keys()].filter(p=>p.startsWith(prefix)).map(pathname=>({pathname}));},
    async read(path){return map.has(path)?JSON.parse(JSON.stringify(map.get(path))):null;},
    async write(path,value,{overwrite=false}={}){
      if(!overwrite&&map.has(path))throw Object.assign(new Error('exists'),{code:'exists'});
      map.set(path,JSON.parse(JSON.stringify(value))); return {pathname:path};
    }
  };
}
let notifications=[];
const core=createCore({store:memoryStore(),env:{ADMIN_TOKEN:'admin-secret'},notify:async(user,payload)=>{notifications.push({userId:user.id,...payload});return [201];}});
const admin=await core.auth('admin-secret');
const created=await core.action(admin,{action:'createShop',idempotencyKey:'create-1'});
assert.ok(created.managerPath.startsWith('/manager?k='));
const managerToken=new URLSearchParams(created.managerPath.split('?')[1]).get('k');
let manager=await core.auth(managerToken);
await core.action(manager,{action:'setupManager',shopName:'Café Test',managerName:'Maria',weeklyLimit:48,availabilityDeadlineDay:28});
manager=await core.auth(managerToken);
const annaR=await core.action(manager,{action:'addEmployee',name:'Anna',job:'Service'});
const nikosR=await core.action(manager,{action:'addEmployee',name:'Nikos',job:'Service'});
const elenaR=await core.action(manager,{action:'addEmployee',name:'Elena',job:'Kitchen'});
const tokenOf=p=>new URLSearchParams(p.split('?')[1]).get('k');
let anna=await core.auth(tokenOf(annaR.employeePath));
let nikos=await core.auth(tokenOf(nikosR.employeePath));
await core.action(anna,{action:'confirmEmployee',name:'Anna'});
anna=await core.auth(tokenOf(annaR.employeePath));
const today=new Date().toISOString().slice(0,10);
const future=new Date(Date.now()+5*86400000).toISOString().slice(0,10);
const shiftR=await core.action(manager,{action:'addShift',employeeId:annaR.employee.id,date:future,start:'14:00',end:'22:00',role:'Service',status:'published'});
await assert.rejects(()=>core.action(manager,{action:'addShift',employeeId:annaR.employee.id,date:future,start:'15:00',end:'16:00'}),/shift_overlap/);
let st=await core.state(anna);
assert.equal(st.shifts.length,1);
assert.equal(st.eligible[shiftR.shift.id].find(x=>x.user.id===nikosR.employee.id).eligible,true);
assert.equal(st.eligible[shiftR.shift.id].find(x=>x.user.id===elenaR.employee.id).eligible,false); assert.ok(st.eligible[shiftR.shift.id].find(x=>x.user.id===elenaR.employee.id).reasons.includes('different_job'));
// manager changes job; employee cannot; existing shift role/history unchanged; eligibility updates
let elena=await core.auth(tokenOf(elenaR.employeePath));
await assert.rejects(()=>core.action(elena,{action:'updateEmployee',employeeId:elenaR.employee.id,job:'Service'}),/forbidden/);
const elenaShift=await core.action(manager,{action:'addShift',employeeId:elenaR.employee.id,date:new Date(Date.now()+8*86400000).toISOString().slice(0,10),start:'08:00',end:'16:00',role:'Kitchen',status:'published'});
const jobChange=await core.action(manager,{action:'updateEmployee',employeeId:elenaR.employee.id,name:'Elena',phone:'',job:'Service'});
assert.equal(jobChange.oldJob,'Kitchen'); assert.equal(jobChange.newJob,'Service');
const noop=await core.action(manager,{action:'updateEmployee',employeeId:elenaR.employee.id,name:'Elena',phone:'',job:'Service'});
assert.equal(noop.unchanged,true);
st=await core.state(anna);
assert.equal(st.eligible[shiftR.shift.id].find(x=>x.user.id===elenaR.employee.id).eligible,true);
st=await core.state(manager);
assert.equal(st.shifts.find(x=>x.id===elenaShift.shift.id).role,'Kitchen');
assert.ok(st.audit.some(a=>a.type==='employee_job_changed'&&a.data.oldJob==='Kitchen'&&a.data.newJob==='Service'));
assert.ok(notifications.some(n=>n.type==='employee_job_changed'&&n.userId===elenaR.employee.id));
assert.ok(notifications.some(n=>n.type==='employee_job_changed'&&n.userId===st.manager.id));
// pending swap revalidated at colleague accept and manager approve
const pendingElena=await core.action(anna,{action:'requestSwap',shiftId:shiftR.shift.id,toId:elenaR.employee.id});
await core.action(manager,{action:'updateEmployee',employeeId:elenaR.employee.id,job:'Kitchen'});
await assert.rejects(()=>core.action(elena,{action:'swapDecision',swapId:pendingElena.swap.id,decision:'accept'}),/colleague_ineligible/);
await core.action(manager,{action:'updateEmployee',employeeId:elenaR.employee.id,job:'Service'});
await core.action(elena,{action:'swapDecision',swapId:pendingElena.swap.id,decision:'accept'});
await core.action(manager,{action:'updateEmployee',employeeId:elenaR.employee.id,job:'Kitchen'});
await assert.rejects(()=>core.action(manager,{action:'swapDecision',swapId:pendingElena.swap.id,decision:'approve'}),/colleague_ineligible/);
await core.action(manager,{action:'updateEmployee',employeeId:elenaR.employee.id,job:'Service'});
await core.action(manager,{action:'swapDecision',swapId:pendingElena.swap.id,decision:'reject'});
// availability next month
const nm=new Date(); nm.setMonth(nm.getMonth()+1); const month=nm.toISOString().slice(0,7);
await core.action(anna,{action:'saveAvailability',month,days:{[month+'-10']:'cannot',[month+'-11']:'want'}});
st=await core.state(manager); assert.equal(st.availability[0].days[month+'-10'],'cannot');
// duplicate swap blocked, decline leaves schedule
const swap1=await core.action(anna,{action:'requestSwap',shiftId:shiftR.shift.id,toId:nikosR.employee.id,reason:'family'});
await assert.rejects(()=>core.action(anna,{action:'requestSwap',shiftId:shiftR.shift.id,toId:nikosR.employee.id}),/duplicate_swap/);
await core.action(nikos,{action:'swapDecision',swapId:swap1.swap.id,decision:'decline'});
st=await core.state(manager); assert.equal(st.shifts.find(s=>s.id===shiftR.shift.id).employeeId,annaR.employee.id);
// accept -> manager reject leaves schedule
const swap2=await core.action(anna,{action:'requestSwap',shiftId:shiftR.shift.id,toId:nikosR.employee.id});
await core.action(nikos,{action:'swapDecision',swapId:swap2.swap.id,decision:'accept'});
st=await core.state(manager); assert.equal(st.shifts.find(s=>s.id===shiftR.shift.id).employeeId,annaR.employee.id);
await core.action(manager,{action:'swapDecision',swapId:swap2.swap.id,decision:'reject'});
st=await core.state(manager); assert.equal(st.shifts.find(s=>s.id===shiftR.shift.id).employeeId,annaR.employee.id);
// accept -> approve changes schedule + notifications
const swap3=await core.action(anna,{action:'requestSwap',shiftId:shiftR.shift.id,toId:nikosR.employee.id});
await core.action(nikos,{action:'swapDecision',swapId:swap3.swap.id,decision:'accept'});
const approved=await core.action(manager,{action:'swapDecision',swapId:swap3.swap.id,decision:'approve'});
assert.equal(approved.shift.employeeId,nikosR.employee.id);
assert.ok(notifications.some(n=>n.type==='swap_approved'&&n.userId===annaR.employee.id));
assert.ok(notifications.some(n=>n.type==='swap_approved'&&n.userId===nikosR.employee.id));
// cross-shop isolation + revoke
const other=await core.action(admin,{action:'createShop'});
const otherManager=await core.auth(tokenOf(other.managerPath));
await assert.rejects(()=>core.action(otherManager,{action:'employeeLink',employeeId:annaR.employee.id,mode:'revoke'}),/not_found/);
await assert.rejects(()=>core.action(otherManager,{action:'updateEmployee',employeeId:annaR.employee.id,job:'Kitchen'}),/not_found/);
await core.action(manager,{action:'employeeLink',employeeId:elenaR.employee.id,mode:'revoke'});
await assert.rejects(()=>core.auth(tokenOf(elenaR.employeePath)),/access_revoked/);
// synthetic 50 staff / 350 shifts scalability sanity
{
  const t0=Date.now(); const core2=createCore({store:memoryStore(),env:{ADMIN_TOKEN:'admin2'}});
  const a2=await core2.auth('admin2'); const c2=await core2.action(a2,{action:'createShop'});
  let m2=await core2.auth(tokenOf(c2.managerPath));
  await core2.action(m2,{action:'setupManager',shopName:'Big Café',managerName:'Boss',weeklyLimit:48,availabilityDeadlineDay:28});
  m2=await core2.auth(tokenOf(c2.managerPath));
  const staff=[];
  for(let i=0;i<50;i++)staff.push(await core2.action(m2,{action:'addEmployee',name:'Staff '+String(i+1).padStart(2,'0'),job:i%3===0?'Kitchen':i%3===1?'Service':'Bar'}));
  for(let i=0;i<50;i++)for(let d=0;d<7;d++){
    const date=new Date(Date.now()+(10+d)*86400000).toISOString().slice(0,10);
    await core2.action(m2,{action:'addShift',employeeId:staff[i].employee.id,date,start:'08:00',end:'12:00',role:staff[i].employee.job,status:'published'});
  }
  const first=await core2.auth(tokenOf(staff[1].employeePath));
  const bigState=await core2.state(first);
  assert.equal(bigState.employees.length,50); assert.equal(bigState.shifts.length,7);
  assert.equal(Object.values(bigState.eligible)[0].length,49);
  assert.ok(Date.now()-t0<10000,'50 staff sanity too slow');
  console.log('50 staff / 350 shifts sanity passed', {ms:Date.now()-t0});
}
// idempotency duplicate returns stored result without token
const dup=await core.action(admin,{action:'createShop',idempotencyKey:'create-1'});
assert.equal(dup.duplicate,true); assert.equal(dup.managerPath,'');
// export + audit
const exp=await core.action(manager,{action:'exportShop',format:'csv'}); assert.ok(exp.content.startsWith('"date","employee"'));
st=await core.state(manager); assert.ok(st.audit.some(a=>a.type==='swap_approved'));
// i18n parity + back history + responsive markers
const app=fs.readFileSync(new URL('../app.js',import.meta.url),'utf8');
const css=fs.readFileSync(new URL('../styles.css',import.meta.url),'utf8');
function keys(lang){const order=['el','de','en','ru'];const start=app.indexOf('\n'+lang+':{');const next=order[order.indexOf(lang)+1];const end=next?app.indexOf('\n'+next+':{',start):app.indexOf('\n};',start);const block=app.slice(start,end);return [...new Set([...block.matchAll(/(?:^|[,{])([A-Za-z][A-Za-z0-9]*):/g)].map(x=>x[1]))].sort();}
const base=keys('el'); for(const l of ['de','en','ru'])assert.deepEqual(keys(l),base,l+' parity');
assert.match(app,/history\.pushState/); assert.match(app,/popstate/); assert.match(app,/sheetOpen/);
assert.match(css,/@media\(min-width:700px\)/); assert.match(css,/@media\(min-width:1024px\)/);
assert.match(css,/prefers-reduced-motion/); assert.match(css,/aspect-ratio:1\/1/); assert.match(css,/\.calendarCard\{width:91%/); assert.match(app,/pollNotifications/); assert.match(app,/playNotifSound/); assert.match(app,/pushStatusHtml/); assert.match(app,/filterEmployees/); assert.match(app,/data-team-job/); assert.match(app,/showMoreTeam/); assert.match(app,/sk-cache-/); assert.match(app,/data-edit-employee/); assert.match(app,/data-job-chip/); assert.match(app,/t\('approvals'\)/); assert.match(app,/t\('team'\)/); assert.match(app,/calendar\(monthCursor,mine/);
// v3.1 notification text: every created type mapped in app + push, never raw type in UI
const api=fs.readFileSync(new URL('../api/[...slug].js',import.meta.url),'utf8');
const coreSrc=fs.readFileSync(new URL('../lib/core.js',import.meta.url),'utf8');
const createdTypes=[...new Set([...coreSrc.matchAll(/notifyUser\([^,]+,'([a-z_]+)'/g)].map(x=>x[1]).concat([...coreSrc.matchAll(/'(swap_accepted|swap_declined)'/g)].map(x=>x[1])))].sort();
assert.deepEqual(createdTypes,['availability_saved','employee_job_changed','employee_updated','schedule_published','shift_published','swap_accepted','swap_approved','swap_cancelled','swap_declined','swap_manager_approval','swap_rejected','swap_request']);
for(const type of createdTypes){assert.ok(app.includes(type+':['),type+' app mapping');assert.equal((api.match(new RegExp(type+':\\[','g'))||[]).length,4,type+' push DE/EL/RU/EN');}
assert.ok(app.includes("test:['ntTest','nbTest']"));assert.equal((api.match(/generic:\[/g)||[]).length,4);
assert.doesNotMatch(app,/t\(n\.type\)\|\|n\.type/);assert.doesNotMatch(app,/t\(n\?\.type\)\|\|n\?\.type/);
assert.match(app,/notificationText\(n\)/);assert.match(app,/notifBannerClose/);assert.match(app,/openNotification\(n\)/);assert.match(app,/6000/);
assert.match(app,/function notifBannerHtml/);assert.match(app,/bannerQueue/);assert.match(app,/dismissedNotifIds/);assert.match(app,/data-notif-close/);assert.match(app,/e\.stopPropagation\(\);dismissActiveBanner\(false\)/);assert.match(app,/enqueueNotifications\(\[\.\.\.news\]\.reverse\(\)\)/);
assert.match(css,/v3\.2 in-flow notification banner/);assert.match(css,/\.notifBanner\{position:static/);assert.match(css,/transform:none;transition:none/);assert.match(css,/\.notifBannerClose\{[^}]*width:48px;height:48px/);
assert.match(app,/sk-notif-mode-/);assert.match(app,/notifModeApp/);assert.match(app,/notifModeSystem/);assert.match(app,/\/api\/unsubscribe/);assert.match(app,/notifMode==='app'/);assert.match(api,/\/api\/unsubscribe/);assert.match(api,/deleted:true/);
assert.match(app,/margin-bottom:11px/);assert.match(css,/\.nextLine\{margin-bottom:11px\}/);
assert.ok(notifications.some(n=>n.type==='shift_published'&&n.data.job==='Service'));
assert.ok(notifications.some(n=>n.type==='availability_saved'&&n.data.employeeName==='Anna'));
assert.match(app,/eligibilityReason/);assert.match(app,/swapReasonOverlap/);assert.match(app,/swapReasonDifferentJob/);assert.match(app,/swapReasonRest/);assert.match(app,/swapReasonWeekly/);assert.match(app,/swapReasonInactive/);assert.match(app,/swapReasonRevoked/);assert.match(app,/Number\(b\.eligible\)-Number\(a\.eligible\)/);assert.match(css,/\.swapReason\.bad/);
// v3.3 ergonomics/alignment + truthful live indicator
assert.match(app,/const VERSION='v3\.3'/);assert.match(coreSrc,/VERSION = 'v3\.3'/);
assert.match(app,/live:'Ζωντανά'/);assert.match(app,/reconnecting:'Reconnecting…'/);assert.match(app,/offlineShort:'Нет сети'/);
assert.match(app,/function liveStatus/);assert.match(app,/lastServerOkAt/);assert.match(app,/lastServerFailAt/);assert.match(app,/now-lastServerOkAt<=45000/);assert.match(app,/now-lastServerOkAt>120000/);assert.match(app,/navigator\.onLine/);assert.match(app,/markServerOk\(\)/);assert.match(app,/markServerFail\(\)/);assert.match(app,/addEventListener\('offline'/);assert.match(app,/addEventListener\('online'/);assert.match(app,/visibilitychange/);assert.match(app,/data-live-status/);
assert.match(css,/v3\.3 ergonomics\/alignment/);assert.match(css,/\.liveDot/);assert.match(css,/@keyframes livePulse/);assert.match(css,/prefers-reduced-motion:reduce\)\{\.liveDot\{animation:none/);
assert.match(app,/colleagueCard/);assert.match(app,/colleagueMain/);assert.match(app,/colleagueStatus/);assert.doesNotMatch(app,/swapReason \$\{x\.eligible/);assert.equal((app.match(/t\('eligible'\)/g)||[]).length,1);
assert.match(css,/\.colleagueCard\{display:flex;align-items:center;[^}]*min-height:68px/);assert.match(css,/\.colleagueMain strong\{color:var\(--text\)/);assert.match(css,/\.colleagueStatus\.ok/);
assert.match(app,/compactTimeRange/);assert.match(app,/replace\(\/:00\$\//);assert.match(css,/\.day\{aspect-ratio:1\/1;min-height:0;border-radius:13px/);assert.match(css,/\.day \.time\{[^}]*white-space:nowrap;overflow:visible;text-overflow:clip/);assert.match(css,/\.calHead\{display:grid;grid-template-columns:44px minmax\(0,1fr\) 44px/);assert.match(css,/\.calHead h2\{[^}]*white-space:nowrap/);
assert.match(app,/nextMain/);assert.match(app,/nextMeta/);assert.match(css,/\.nextLine\{display:flex;align-items:center;[^}]*margin-bottom:11px/);
assert.match(app,/navLabel/);assert.match(css,/\.capsule button\{display:flex;flex-direction:column;[^}]*min-height:50px/);assert.match(css,/\.capsule button\.active\{background:rgba\(45,212,167,\.18\)/);console.log('shift-plan core tests passed', {languages:base.length,notifications:notifications.length});
