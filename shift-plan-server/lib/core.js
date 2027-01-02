// SchichtKlar pilot core: transport/storage independent business logic.
// Storage adapter contract: list(prefix)->[{pathname}], read(path)->object|null,
// write(path,value,{overwrite}) throws {code:'exists'} when overwrite=false and path exists.
export const VERSION = 'v3.3';
const enc = new TextEncoder();
export const b64u = (buf) => { const b = new Uint8Array(buf); let s=''; for (const c of b) s += String.fromCharCode(c); return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''); };
export const uid = () => b64u(crypto.getRandomValues(new Uint8Array(12)));
export const randomToken = () => b64u(crypto.getRandomValues(new Uint8Array(32)));
export async function sha256(s){ return b64u(await crypto.subtle.digest('SHA-256', enc.encode(String(s)))); }
export function safeEq(a,b){ a=String(a||''); b=String(b||''); if(!a||a.length!==b.length)return false; let d=0; for(let i=0;i<a.length;i++)d|=a.charCodeAt(i)^b.charCodeAt(i); return d===0; }
export const clean=(v,n=120)=>String(v==null?'':v).replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,n);
const pad=(n,w=6)=>String(n).padStart(w,'0');
const now=()=>Date.now();
const err=(code,status=400)=>Object.assign(new Error(code),{code,status});
const isDate=s=>/^\d{4}-\d{2}-\d{2}$/.test(s||'') && !Number.isNaN(Date.parse(s+'T12:00:00Z'));
const isMonth=s=>/^\d{4}-\d{2}$/.test(s||'');
const isTime=s=>/^([01]\d|2[0-3]):[0-5]\d$/.test(s||'');
export function addDays(date,n){ const d=new Date(date+'T12:00:00Z'); d.setUTCDate(d.getUTCDate()+n); return d.toISOString().slice(0,10); }
export function monthOf(date){ return String(date).slice(0,7); }
export function nextMonth(month){ const [y,m]=month.split('-').map(Number); return m===12?`${y+1}-01`:`${y}-${String(m+1).padStart(2,'0')}`; }
export function shiftRange(s){
  const start=Date.parse(`${s.date}T${s.start}:00Z`); let end=Date.parse(`${s.date}T${s.end}:00Z`);
  if(end<=start) end+=86400000;
  return {start,end,hours:(end-start)/3600000};
}
function weekStart(date){ const d=new Date(date+'T12:00:00Z'); const day=(d.getUTCDay()+6)%7; d.setUTCDate(d.getUTCDate()-day); return d.toISOString().slice(0,10); }
function overlaps(a,b){ const x=shiftRange(a),y=shiftRange(b); return x.start<y.end && y.start<x.end; }
function restOk(candidate, shifts){
  const c=shiftRange(candidate);
  return shifts.every(s=>{ const r=shiftRange(s); if(c.start<r.end&&r.start<c.end)return false;
    const gap=c.start>=r.end?c.start-r.end:r.start-c.end; return gap>=11*3600000; });
}
function weeklyHours(employeeId,date,shifts,excludeId){
  const ws=weekStart(date), we=addDays(ws,7);
  return shifts.filter(s=>s.employeeId===employeeId&&s.status==='published'&&s.id!==excludeId&&s.date>=ws&&s.date<we)
    .reduce((sum,s)=>sum+shiftRange(s).hours,0);
}
export function eligibility(shop,shift,from,to,shifts){
  const checks={active:to.status==='active',sameJob:true,noOverlap:true,rest:true,weekly:true};
  const requiredJob=(shift.role||from.job||'').trim().toLowerCase();
  if(requiredJob&&to.job&&requiredJob!==to.job.trim().toLowerCase())checks.sameJob=false;
  const mine=shifts.filter(s=>s.employeeId===to.id&&s.status==='published'&&s.id!==shift.id);
  checks.noOverlap=!mine.some(s=>overlaps(shift,s));
  checks.rest=restOk(shift,mine);
  const before=weeklyHours(to.id,shift.date,shifts,shift.id);
  const after=before+shiftRange(shift).hours;
  checks.weekly=after<=(shop.weeklyLimit||48);
  const reasons=[]; if(!checks.active)reasons.push(to.status==='revoked'?'revoked':'inactive'); if(!checks.sameJob)reasons.push('different_job'); if(!checks.noOverlap)reasons.push('overlap'); else if(!checks.rest)reasons.push('rest'); if(!checks.weekly)reasons.push('weekly_limit');
  return {eligible:Object.values(checks).every(Boolean),checks,reasons,weeklyBefore:before,weeklyAfter:after};
}

export function createCore({store,env={},notify=async()=>[]}) {
  const rate=new Map();
  function rateLimit(key,limit=240,windowMs=60000){
    const t=now(), arr=(rate.get(key)||[]).filter(x=>t-x<windowMs); arr.push(t); rate.set(key,arr);
    if(rate.size>1000)rate.clear();
    if(arr.length>limit)throw err('rate_limited',429);
  }
  async function readLatest(prefix){
    const blobs=await store.list(prefix); const by=new Map();
    for(const b of blobs){
      const m=b.pathname.match(/\/([^/]+)\/(\d{6})\.json$/); if(!m)continue;
      const cur=by.get(m[1]); if(!cur||Number(m[2])>cur.v)by.set(m[1],{v:Number(m[2]),path:b.pathname,value:b.value});
    }
    const out=[]; for(const x of by.values()){ const v=x.value!==undefined?x.value:await store.read(x.path); if(v)out.push(v); }
    return out;
  }
  async function writeVersion(kind,record){
    const version=(record.version||0)+1; const {shop:_shop,kind:_kind,...cleanRecord}=record; const next={...cleanRecord,version,updatedAt:now()};
    const claim=`sp1/claim/${kind}-${record.id}-${pad(version)}.json`;
    const base=record._path; if(!base)throw err('storage_path',500);
    try{
      if(store.writeVersionAtomic)await store.writeVersionAtomic(claim,{id:record.id,version,at:now()},`${base}/${pad(version)}.json`,next);
      else{
        await store.write(claim,{id:record.id,version,at:now()},{overwrite:false});
        await store.write(`${base}/${pad(version)}.json`,next,{overwrite:false});
      }
    }catch(e){ if(e.code==='exists')throw err('conflict',409); throw e; }
    return next;
  }
  const paths={
    shop:id=>`sp1/shop/${id}`,
    user:(shopId,id)=>`sp1/user/${shopId}/${id}`,
    shift:(shopId,id)=>`sp1/shift/${shopId}/${id}`,
    swap:(shopId,id)=>`sp1/swap/${shopId}/${id}`,
    avail:(shopId,userId,month)=>`sp1/avail/${shopId}/${userId}-${month}`,
    notif:(userId,id)=>`sp1/notif/${userId}/${id}`,
  };
  async function shops(){ return (await readLatest('sp1/shop/')).map(s=>({...s,_path:paths.shop(s.id)})); }
  async function shopById(id){ return (await shops()).find(s=>s.id===id)||null; }
  async function users(shopId){ return (await readLatest(`sp1/user/${shopId}/`)).map(u=>({...u,_path:paths.user(shopId,u.id)})); }
  async function allUsers(){
    const out=[]; for(const s of await shops()) out.push(...await users(s.id)); return out;
  }
  async function shifts(shopId){ return (await readLatest(`sp1/shift/${shopId}/`)).map(s=>({...s,_path:paths.shift(shopId,s.id)})); }
  async function swaps(shopId){ return (await readLatest(`sp1/swap/${shopId}/`)).map(s=>({...s,_path:paths.swap(shopId,s.id)})); }
  async function availability(shopId){ return (await readLatest(`sp1/avail/${shopId}/`)).map(a=>({...a,_path:paths.avail(shopId,a.userId,a.month)})); }
  async function notifications(userId){ return (await readLatest(`sp1/notif/${userId}/`)).map(n=>({...n,_path:paths.notif(userId,n.id)})).sort((a,b)=>b.createdAt-a.createdAt).slice(0,50); }
  async function audit(shopId,actorId,type,data={}){
    const id=uid(); await store.write(`sp1/audit/${shopId}/${pad(now(),13)}-${id}.json`,{id,shopId,actorId,type,data,at:now()},{overwrite:false});
  }
  async function auditList(shopId){
    const blobs=await store.list(`sp1/audit/${shopId}/`); blobs.sort((a,b)=>b.pathname.localeCompare(a.pathname));
    const out=[]; for(const b of blobs.slice(0,30)){ const v=b.value!==undefined?b.value:await store.read(b.pathname); if(v)out.push(v); } return out;
  }
  async function tokenIndex(hash,userId){ await store.write(`sp1/token/${hash}.json`,{userId,at:now()},{overwrite:true}); }
  async function auth(token){
    if(!token)throw err('unauthorized',401);
    if(env.ADMIN_TOKEN&&safeEq(token,env.ADMIN_TOKEN))return {kind:'admin',id:'admin',role:'admin',name:'Pavlos'};
    const hash=await sha256(token);
    const idx=await store.read(`sp1/token/${hash}.json`);
    let candidates=[];
    if(idx?.userId){
      for(const s of await shops()){ const u=(await users(s.id)).find(x=>x.id===idx.userId); if(u)candidates=[u]; }
    }
    if(!candidates.length)candidates=await allUsers();
    const user=candidates.find(u=>safeEq(u.tokenHash,hash));
    if(!user)throw err('unauthorized',401);
    const shop=await shopById(user.shopId);
    if(!shop||shop.deleted||user.status!=='active')throw err('access_revoked',403);
    return {kind:'user',...user,shop};
  }
  const publicUser=u=>({id:u.id,shopId:u.shopId,role:u.role,name:u.name,job:u.job||'',phone:u.phone||'',status:u.status,confirmed:!!u.confirmed,lang:u.lang||'el',createdAt:u.createdAt});
  const publicShop=s=>({id:s.id,name:s.name||'',managerName:s.managerName||'',setupDone:!!s.setupDone,test:!!s.test,weeklyLimit:s.weeklyLimit||48,availabilityDeadlineDay:s.availabilityDeadlineDay||15,createdAt:s.createdAt});
  const publicShift=s=>({id:s.id,shopId:s.shopId,employeeId:s.employeeId,date:s.date,start:s.start,end:s.end,role:s.role||'',note:s.note||'',status:s.status,version:s.version});
  const publicSwap=s=>({id:s.id,shopId:s.shopId,shiftId:s.shiftId,fromId:s.fromId,toId:s.toId,reason:s.reason||'',status:s.status,createdAt:s.createdAt,updatedAt:s.updatedAt,version:s.version});
  async function notifyUser(user,type,data,url){
    const n={id:uid(),userId:user.id,shopId:user.shopId,type,data,url,read:false,createdAt:now(),version:0,_path:null};
    n._path=paths.notif(user.id,n.id); const saved=await writeVersion('notif',n);
    let push=[]; try{ push=await notify(user,{type,data,url,tag:'shift-'+saved.id}); }catch{ push=['err']; }
    return {notification:saved,push};
  }
  async function state(actor){
    if(actor.kind==='admin'){
      const ss=await shops(); const out=[];
      for(const s of ss){ const us=await users(s.id); out.push({...publicShop(s),deleted:!!s.deleted,employees:us.filter(u=>u.role==='employee'&&u.status==='active').length,manager:us.find(u=>u.role==='manager')?publicUser(us.find(u=>u.role==='manager')):null}); }
      return {version:VERSION,role:'admin',me:{name:'Pavlos'},shops:out.sort((a,b)=>b.createdAt-a.createdAt)};
    }
    const shop=actor.shop, us=await users(shop.id), sh=await shifts(shop.id), sw=await swaps(shop.id), av=await availability(shop.id);
    const activeUsers=us.filter(u=>u.status==='active');
    const base={version:VERSION,role:actor.role,me:publicUser(actor),shop:publicShop(shop),
      employees:activeUsers.filter(u=>u.role==='employee').map(publicUser),
      manager:activeUsers.find(u=>u.role==='manager')?publicUser(activeUsers.find(u=>u.role==='manager')):null,
      notifications:await notifications(actor.id)};
    if(actor.role==='manager'){
      return {...base,allUsers:us.map(publicUser),shifts:sh.filter(s=>s.status!=='deleted').map(publicShift),
        swaps:sw.map(publicSwap),availability:av,audit:await auditList(shop.id)};
    }
    const mine=sh.filter(s=>s.employeeId===actor.id&&s.status==='published');
    const eligible={};
    for(const s of mine){
      eligible[s.id]=us.filter(u=>u.role==='employee'&&u.id!==actor.id)
        .map(u=>({user:publicUser(u),...eligibility(shop,s,actor,u,sh)}));
    }
    return {...base,shifts:mine.map(publicShift),eligible,
      swaps:sw.filter(s=>s.fromId===actor.id||s.toId===actor.id).map(publicSwap),
      availability:av.filter(a=>a.userId===actor.id)};
  }
  async function createShop(actor,{test=false}={}){
    if(actor.kind!=='admin')throw err('forbidden',403);
    const shopId=uid(), managerId=uid(), token=randomToken(), hash=await sha256(token);
    let shop={id:shopId,name:'',managerName:'',setupDone:false,test:!!test,deleted:false,weeklyLimit:48,availabilityDeadlineDay:test?28:15,createdAt:now(),version:0,_path:paths.shop(shopId)};
    shop=await writeVersion('shop',shop);
    let manager={id:managerId,shopId,role:'manager',name:'',job:'',phone:'',status:'active',confirmed:false,lang:'el',tokenHash:hash,createdAt:now(),version:0,_path:paths.user(shopId,managerId)};
    manager=await writeVersion('user',manager); await tokenIndex(hash,managerId);
    await audit(shopId,'admin','shop_created',{test:!!test});
    return {shop:publicShop(shop),manager:publicUser(manager),managerToken:token,managerPath:`/manager?k=${token}`};
  }
  async function seedTest(actor){
    const created=await createShop(actor,{test:true}); const shopId=created.shop.id;
    const manager=(await users(shopId)).find(u=>u.role==='manager');
    let shop=await shopById(shopId);
    shop=await writeVersion('shop',{...shop,name:'Test Café SchichtKlar',managerName:'Maria Manager',setupDone:true});
    await writeVersion('user',{...manager,name:'Maria Manager',confirmed:true});
    const people=[['Anna','Service'],['Nikos','Service'],['Elena','Kitchen']]; const links=[];
    const emps=[];
    for(const [name,job] of people){
      const r=await addEmployee({kind:'user',...manager,shop},{name,job,phone:''});
      links.push({name,path:r.employeePath}); emps.push(r.employee);
    }
    const today=new Date().toISOString().slice(0,10);
    const dates=[today,addDays(today,1),addDays(today,3),addDays(today,5),addDays(today,7)];
    const plan=[[0,dates[0],'08:00','16:00'],[0,dates[2],'14:00','22:00'],[1,dates[1],'08:00','16:00'],[2,dates[2],'09:00','17:00'],[0,dates[4],'08:00','16:00']];
    for(const [i,date,start,end] of plan){
      await addShift({kind:'user',...manager,shop},{employeeId:emps[i].id,date,start,end,role:emps[i].job,note:'Test',status:'published'});
    }
    await audit(shopId,'admin','test_seeded',{});
    return {shop:publicShop(shop),managerPath:created.managerPath,employees:links};
  }
  async function addEmployee(actor,b){
    if(actor.role!=='manager')throw err('forbidden',403);
    const name=clean(b.name,80), job=clean(b.job,60), phone=clean(b.phone,30);
    if(name.length<2)throw err('bad_employee');
    if(phone&&!/^[+()0-9][+()0-9 .-]{4,24}$/.test(phone))throw err('bad_phone');
    const id=uid(), token=randomToken(), hash=await sha256(token);
    let user={id,shopId:actor.shopId,role:'employee',name,job,phone,status:'active',confirmed:false,lang:'el',tokenHash:hash,createdAt:now(),version:0,_path:paths.user(actor.shopId,id)};
    user=await writeVersion('user',user); await tokenIndex(hash,id);
    await audit(actor.shopId,actor.id,'employee_added',{employeeId:id});
    return {employee:publicUser(user),employeeToken:token,employeePath:`/employee?k=${token}`};
  }
  async function addShift(actor,b){
    if(actor.role!=='manager')throw err('forbidden',403);
    const us=await users(actor.shopId), emp=us.find(u=>u.id===b.employeeId&&u.role==='employee'&&u.status==='active');
    if(!emp||!isDate(b.date)||!isTime(b.start)||!isTime(b.end))throw err('bad_shift');
    const draft={id:uid(),shopId:actor.shopId,employeeId:emp.id,date:b.date,start:b.start,end:b.end,role:clean(b.role||emp.job,60),note:clean(b.note,160),status:b.status==='published'?'published':'draft',createdAt:now(),version:0};
    const hours=shiftRange(draft).hours; if(hours<=0||hours>16)throw err('bad_shift_hours');
    const existing=await shifts(actor.shopId);
    if(existing.some(s=>s.employeeId===emp.id&&s.status!=='deleted'&&overlaps(draft,s)))throw err('shift_overlap',409);
    draft._path=paths.shift(actor.shopId,draft.id);
    const saved=await writeVersion('shift',draft);
    await audit(actor.shopId,actor.id,'shift_added',{shiftId:saved.id,employeeId:emp.id,status:saved.status});
    if(saved.status==='published')await notifyUser(emp,'shift_published',{employeeName:emp.name,date:saved.date,start:saved.start,end:saved.end,job:saved.role},'/employee');
    return {shift:publicShift(saved)};
  }
  async function action(actor,b){
    const a=b.action;
    if(a==='createShop')return createShop(actor,b);
    if(a==='seedTest')return seedTest(actor);
    if(a==='deleteShop'){
      if(actor.kind!=='admin'&&actor.role!=='manager')throw err('forbidden',403);
      const shopId=actor.kind==='admin'?clean(b.shopId,80):actor.shopId;
      let shop=await shopById(shopId); if(!shop)throw err('not_found',404);
      if(clean(b.confirmName,100)!==(shop.name||'DELETE'))throw err('confirm_name');
      shop=await writeVersion('shop',{...shop,deleted:true});
      for(const u of await users(shopId)) if(u.status==='active')await writeVersion('user',{...u,status:'revoked'});
      await audit(shopId,actor.id,'shop_deleted',{});
      return {ok:true};
    }
    if(actor.kind==='admin')throw err('forbidden',403);
    const shop=actor.shop;
    if(a==='setupManager'){
      if(actor.role!=='manager')throw err('forbidden',403);
      const shopName=clean(b.shopName,100), managerName=clean(b.managerName,80);
      if(shopName.length<2||managerName.length<2)throw err('bad_setup');
      const savedShop=await writeVersion('shop',{...shop,name:shopName,managerName,setupDone:true,
        weeklyLimit:Math.min(60,Math.max(20,Number(b.weeklyLimit)||48)),
        availabilityDeadlineDay:Math.min(28,Math.max(1,Number(b.availabilityDeadlineDay)||15))});
      await writeVersion('user',{...actor,name:managerName,confirmed:true,lang:['de','el','ru','en'].includes(b.lang)?b.lang:actor.lang});
      await audit(shop.id,actor.id,'manager_setup',{});
      return {shop:publicShop(savedShop)};
    }
    if(a==='confirmEmployee'){
      if(actor.role!=='employee')throw err('forbidden',403);
      const name=clean(b.name||actor.name,80); if(name.length<2)throw err('bad_name');
      const saved=await writeVersion('user',{...actor,name,confirmed:true,lang:['de','el','ru','en'].includes(b.lang)?b.lang:actor.lang});
      return {me:publicUser(saved)};
    }
    if(a==='setLanguage'){
      if(!['de','el','ru','en'].includes(b.lang))throw err('bad_language');
      const saved=await writeVersion('user',{...actor,lang:b.lang}); return {me:publicUser(saved)};
    }
    if(a==='addEmployee')return addEmployee(actor,b);
    if(a==='updateEmployee'){
      if(actor.role!=='manager')throw err('forbidden',403);
      const us=await users(shop.id); const u=us.find(x=>x.id===b.employeeId&&x.role==='employee'); if(!u)throw err('not_found',404);
      const name=b.name===undefined?u.name:clean(b.name,80);
      const job=b.job===undefined?(u.job||''):clean(b.job,60);
      const phone=b.phone===undefined?(u.phone||''):clean(b.phone,30);
      if(name.length<2||job.length<2)throw err('bad_employee');
      if(name===u.name&&job===(u.job||'')&&phone===(u.phone||''))return {employee:publicUser(u),unchanged:true};
      const oldJob=u.job||'';
      const saved=await writeVersion('user',{...u,name,job,phone});
      if(job!==oldJob){
        await audit(shop.id,actor.id,'employee_job_changed',{employeeId:u.id,employeeName:saved.name,oldJob,newJob:job});
        const data={employeeId:u.id,employeeName:saved.name,oldJob,newJob:job};
        await notifyUser(saved,'employee_job_changed',data,'/employee');
        await notifyUser(actor,'employee_job_changed',data,'/manager?screen=employees');
      }else{
        await audit(shop.id,actor.id,'employee_updated',{employeeId:u.id});
        await notifyUser(saved,'employee_updated',{employeeId:u.id,employeeName:saved.name},'/employee');
      }
      return {employee:publicUser(saved),unchanged:false,oldJob,newJob:job};
    }
    if(a==='employeeLink'){
      if(actor.role!=='manager')throw err('forbidden',403);
      const us=await users(shop.id); let u=us.find(x=>x.id===b.employeeId&&x.role==='employee'); if(!u)throw err('not_found',404);
      if(b.mode==='disable'||b.mode==='revoke'||b.mode==='enable'){
        const status=b.mode==='enable'?'active':b.mode==='disable'?'disabled':'revoked';
        u=await writeVersion('user',{...u,status}); await audit(shop.id,actor.id,'employee_'+status,{employeeId:u.id});
        return {employee:publicUser(u)};
      }
      if(b.mode==='regenerate'){
        const token=randomToken(), hash=await sha256(token);
        u=await writeVersion('user',{...u,tokenHash:hash,status:'active',confirmed:false}); await tokenIndex(hash,u.id);
        await audit(shop.id,actor.id,'employee_link_regenerated',{employeeId:u.id});
        return {employee:publicUser(u),employeeToken:token,employeePath:`/employee?k=${token}`};
      }
      throw err('bad_mode');
    }
    if(a==='addShift')return addShift(actor,b);
    if(a==='updateShift'){
      if(actor.role!=='manager')throw err('forbidden',403);
      const sh=await shifts(shop.id); let s=sh.find(x=>x.id===b.shiftId); if(!s||s.status==='deleted')throw err('not_found',404);
      if(b.mode==='delete')s=await writeVersion('shift',{...s,status:'deleted'});
      else if(b.mode==='publish'||b.mode==='draft'){
        const status=b.mode==='publish'?'published':'draft';
        if(status==='published'&&sh.some(x=>x.id!==s.id&&x.employeeId===s.employeeId&&x.status==='published'&&overlaps(s,x)))throw err('shift_overlap',409);
        s=await writeVersion('shift',{...s,status});
      } else throw err('bad_mode');
      await audit(shop.id,actor.id,'shift_'+b.mode,{shiftId:s.id});
      if(b.mode==='publish'){const emp=(await users(shop.id)).find(u=>u.id===s.employeeId&&u.status==='active');if(emp)await notifyUser(emp,'shift_published',{employeeName:emp.name,date:s.date,start:s.start,end:s.end,job:s.role},'/employee');}
      return {shift:publicShift(s)};
    }
    if(a==='publishMonth'||a==='unpublishMonth'){
      if(actor.role!=='manager'||!isMonth(b.month))throw err('bad_month');
      const status=a==='publishMonth'?'published':'draft'; let count=0;
      for(const s of await shifts(shop.id)) if(s.date.startsWith(b.month)&&s.status!=='deleted'&&s.status!==status){ await writeVersion('shift',{...s,status}); count++; }
      await audit(shop.id,actor.id,a,{month:b.month,count});
      if(status==='published'){const allShifts=await shifts(shop.id);for(const u of (await users(shop.id)).filter(u=>u.role==='employee'&&u.status==='active'))
        await notifyUser(u,'schedule_published',{month:b.month,count:allShifts.filter(x=>x.employeeId===u.id&&x.date.startsWith(b.month)&&x.status==='published').length},'/employee');}
      return {ok:true,count};
    }
    if(a==='copyPreviousWeek'){
      if(actor.role!=='manager'||!isDate(b.weekStart))throw err('bad_week');
      const target=weekStart(b.weekStart), source=addDays(target,-7); const existing=await shifts(shop.id); let count=0,skipped=0;
      for(const s of existing.filter(x=>x.status!=='deleted'&&x.date>=source&&x.date<target)){
        const date=addDays(s.date,7); const emp=(await users(shop.id)).find(u=>u.id===s.employeeId); const cand={...s,id:uid(),date,role:emp?.job||s.role,status:'draft',version:0,createdAt:now(),_path:null};
        if(existing.some(x=>x.employeeId===s.employeeId&&x.status!=='deleted'&&overlaps(cand,x))){skipped++;continue;}
        cand._path=paths.shift(shop.id,cand.id); const saved=await writeVersion('shift',cand); existing.push(saved); count++;
      }
      await audit(shop.id,actor.id,'week_copied',{target,count,skipped}); return {ok:true,count,skipped};
    }
    if(a==='saveAvailability'){
      if(actor.role!=='employee'||!isMonth(b.month))throw err('bad_availability');
      const today=new Date().toISOString().slice(0,10), curMonth=monthOf(today);
      if(b.month!==nextMonth(curMonth)&&b.month!==curMonth)throw err('availability_month_closed');
      const deadline=`${curMonth}-${String(shop.availabilityDeadlineDay||15).padStart(2,'0')}`;
      if(b.month===nextMonth(curMonth)&&today>deadline)throw err('availability_deadline_passed',409);
      const days={}; for(const [date,state] of Object.entries(b.days||{})){
        if(isDate(date)&&date.startsWith(b.month)&&['want','can','prefer_not','cannot'].includes(state))days[date]=state;
      }
      const existing=(await availability(shop.id)).find(x=>x.userId===actor.id&&x.month===b.month);
      const rec=existing?{...existing,days}:{id:`${actor.id}-${b.month}`,shopId:shop.id,userId:actor.id,month:b.month,days,createdAt:now(),version:0,_path:paths.avail(shop.id,actor.id,b.month)};
      const saved=await writeVersion('avail',rec);
      await audit(shop.id,actor.id,'availability_saved',{month:b.month});
      const manager=(await users(shop.id)).find(u=>u.role==='manager'&&u.status==='active');
      if(manager)await notifyUser(manager,'availability_saved',{employeeName:actor.name,month:b.month},'/manager?screen=schedule');
      return {availability:saved};
    }
    if(a==='requestSwap'){
      if(actor.role!=='employee')throw err('forbidden',403);
      const sh=await shifts(shop.id), shift=sh.find(s=>s.id===b.shiftId);
      if(!shift||shift.employeeId!==actor.id||shift.status!=='published')throw err('shift_not_found',404);
      if(shift.date<new Date().toISOString().slice(0,10))throw err('shift_past');
      const us=await users(shop.id), to=us.find(u=>u.id===b.toId&&u.role==='employee'&&u.status==='active');
      if(!to||to.id===actor.id)throw err('bad_colleague');
      const existing=await swaps(shop.id);
      if(existing.some(s=>s.shiftId===shift.id&&['pending_colleague','accepted_pending_manager'].includes(s.status)))throw err('duplicate_swap',409);
      const elig=eligibility(shop,shift,actor,to,sh); if(!elig.eligible)throw err('colleague_ineligible',409);
      let swap={id:uid(),shopId:shop.id,shiftId:shift.id,fromId:actor.id,toId:to.id,reason:clean(b.reason,240),status:'pending_colleague',createdAt:now(),version:0,_path:null};
      swap._path=paths.swap(shop.id,swap.id); swap=await writeVersion('swap',swap);
      await audit(shop.id,actor.id,'swap_requested',{swapId:swap.id,shiftId:shift.id,toId:to.id});
      await notifyUser(to,'swap_request',{fromName:actor.name,toName:to.name,date:shift.date,start:shift.start,end:shift.end,job:shift.role,swapId:swap.id},`/employee?screen=requests&swap=${swap.id}`);
      return {swap:publicSwap(swap)};
    }
    if(a==='swapDecision'){
      const sw=await swaps(shop.id); let swap=sw.find(s=>s.id===b.swapId); if(!swap)throw err('not_found',404);
      const sh=await shifts(shop.id), shift=sh.find(s=>s.id===swap.shiftId);
      const us=await users(shop.id), from=us.find(u=>u.id===swap.fromId), to=us.find(u=>u.id===swap.toId), manager=us.find(u=>u.role==='manager');
      if(b.decision==='accept'||b.decision==='decline'){
        if(actor.id!==swap.toId||swap.status!=='pending_colleague')throw err('invalid_transition',409);
        if(b.decision==='accept'){
          if(!shift||shift.employeeId!==swap.fromId||shift.status!=='published'||!from||!to||to.status!=='active')throw err('swap_stale',409);
          const elig=eligibility(shop,shift,from,to,sh); if(!elig.eligible)throw err('colleague_ineligible',409);
        }
        swap=await writeVersion('swap',{...swap,status:b.decision==='accept'?'accepted_pending_manager':'declined'});
        await audit(shop.id,actor.id,'swap_'+b.decision,{swapId:swap.id});
        if(b.decision==='accept'&&manager)await notifyUser(manager,'swap_manager_approval',{fromName:from?.name,toName:to?.name,date:shift?.date,start:shift?.start,end:shift?.end,job:shift?.role,swapId:swap.id},`/manager?screen=requests&swap=${swap.id}`);
        if(from)await notifyUser(from,b.decision==='accept'?'swap_accepted':'swap_declined',{fromName:from?.name,toName:to?.name,date:shift?.date,start:shift?.start,end:shift?.end,job:shift?.role,swapId:swap.id},'/employee?screen=requests');
        return {swap:publicSwap(swap)};
      }
      if(b.decision==='cancel'){
        if(actor.id!==swap.fromId||!['pending_colleague','accepted_pending_manager'].includes(swap.status))throw err('invalid_transition',409);
        swap=await writeVersion('swap',{...swap,status:'cancelled'}); await audit(shop.id,actor.id,'swap_cancelled',{swapId:swap.id});
        if(to)await notifyUser(to,'swap_cancelled',{fromName:from?.name,toName:to?.name,date:shift?.date,start:shift?.start,end:shift?.end,job:shift?.role,swapId:swap.id},'/employee?screen=requests');
        return {swap:publicSwap(swap)};
      }
      if(b.decision==='approve'||b.decision==='reject'){
        if(actor.role!=='manager'||swap.status!=='accepted_pending_manager')throw err('invalid_transition',409);
        if(b.decision==='reject'){
          swap=await writeVersion('swap',{...swap,status:'rejected'}); await audit(shop.id,actor.id,'swap_rejected',{swapId:swap.id});
          for(const u of [from,to].filter(Boolean))await notifyUser(u,'swap_rejected',{fromName:from?.name,toName:to?.name,date:shift?.date,start:shift?.start,end:shift?.end,job:shift?.role,swapId:swap.id},'/employee?screen=requests');
          return {swap:publicSwap(swap)};
        }
        if(!shift||shift.employeeId!==swap.fromId||shift.status!=='published'||!from||!to)throw err('swap_stale',409);
        const elig=eligibility(shop,shift,from,to,sh); if(!elig.eligible)throw err('colleague_ineligible',409);
        const savedShift=await writeVersion('shift',{...shift,employeeId:to.id});
        swap=await writeVersion('swap',{...swap,status:'approved'});
        await audit(shop.id,actor.id,'swap_approved',{swapId:swap.id,shiftId:shift.id,fromId:from.id,toId:to.id});
        for(const u of [from,to])await notifyUser(u,'swap_approved',{fromName:from.name,toName:to.name,date:shift.date,start:shift.start,end:shift.end,job:shift.role,swapId:swap.id},'/employee');
        return {swap:publicSwap(swap),shift:publicShift(savedShift),eligibility:elig};
      }
      throw err('bad_decision');
    }
    if(a==='markNotificationsRead'){
      for(const n of await notifications(actor.id)) if(!n.read)await writeVersion('notif',{...n,read:true});
      return {ok:true};
    }
    if(a==='exportShop'){
      if(actor.role!=='manager')throw err('forbidden',403);
      const data={shop:publicShop(shop),users:(await users(shop.id)).map(publicUser),shifts:(await shifts(shop.id)).map(publicShift),swaps:(await swaps(shop.id)).map(publicSwap),availability:await availability(shop.id),audit:await auditList(shop.id)};
      if(b.format==='csv'){
        const rows=[['date','employee','start','end','role','status']];
        const names=Object.fromEntries(data.users.map(u=>[u.id,u.name]));
        for(const s of data.shifts)rows.push([s.date,names[s.employeeId]||'',s.start,s.end,s.role,s.status]);
        return {format:'csv',content:rows.map(r=>r.map(x=>`"${String(x).replace(/"/g,'""')}"`).join(',')).join('\n')};
      }
      return {format:'json',content:JSON.stringify(data,null,2)};
    }
    throw err('unknown_action');
  }
  async function idempotent(actor,b){
    const key=clean(b.idempotencyKey,100);
    if(!key)return action(actor,b);
    const hash=await sha256(actor.id+':'+key); const claim=`sp1/idem/${hash}/claim.json`, resultPath=`sp1/idem/${hash}/result.json`;
    const existing=await store.read(resultPath);
    if(existing)return {...existing,duplicate:true};
    try{ await store.write(claim,{actorId:actor.id,action:b.action,at:now()},{overwrite:false}); }
    catch(e){ if(e.code==='exists')throw err('request_in_progress',409); throw e; }
    const result=await action(actor,b);
    const stored=JSON.parse(JSON.stringify(result));
    delete stored.managerToken; delete stored.employeeToken;
    if(stored.managerPath)stored.managerPath=''; if(stored.employeePath)stored.employeePath='';
    if(stored.employees)stored.employees=stored.employees.map(x=>({name:x.name,path:''}));
    await store.write(resultPath,stored,{overwrite:true});
    return result;
  }
  return {auth,state,action:idempotent,rateLimit,publicUser,publicShop};
}
