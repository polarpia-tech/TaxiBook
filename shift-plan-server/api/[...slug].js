// SchichtKlar pilot v3.3 — Vercel Functions + Neon Postgres records + Web Push.
import { createPostgresStore } from '../lib/postgres-store.js';
import { createCore, VERSION, clean, sha256, b64u } from '../lib/core.js';
const enc=new TextEncoder();
const ICON_PNG_B64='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';
let storeSingleton=null;
function getStore(){
  if(!storeSingleton)storeSingleton=createPostgresStore({databaseUrl:process.env.DATABASE_URL});
  return storeSingleton;
}
const PUSH={
 el:{shift_published:['Νέα βάρδια','Πρόγραμμα ενημερώθηκε'],schedule_published:['Νέο πρόγραμμα','Δημοσιεύτηκε πρόγραμμα'],swap_request:['Αίτημα αλλαγής βάρδιας','Συνάδελφος ζητά αλλαγή'],swap_accepted:['Η αλλαγή έγινε δεκτή','Περιμένει προϊστάμενο'],swap_declined:['Η αλλαγή απορρίφθηκε','Συνάδελφος δεν μπορεί'],swap_manager_approval:['Έγκριση αλλαγής','Αλλαγή βάρδιας περιμένει έγκριση'],swap_approved:['Αλλαγή εγκρίθηκε','Πρόγραμμα ενημερώθηκε'],swap_rejected:['Αλλαγή απορρίφθηκε','Πρόγραμμα μένει ίδιο'],swap_cancelled:['Αλλαγή ακυρώθηκε','Αίτημα ακυρώθηκε'],employee_job_changed:['Αλλαγή πόστου','Το πόστο άλλαξε'],employee_updated:['Στοιχεία ενημερώθηκαν','Τα στοιχεία ενημερώθηκαν'],availability_saved:['Διαθεσιμότητα δηλώθηκε','Υπάλληλος δήλωσε διαθεσιμότητα'],test:['SchichtKlar','Δοκιμή ειδοποίησης'],generic:['Νέα ειδοποίηση','Άνοιξε την εφαρμογή για λεπτομέρειες']},
 de:{shift_published:['Neue Schicht','Dienstplan aktualisiert'],schedule_published:['Neuer Dienstplan','Dienstplan veröffentlicht'],swap_request:['Schichttausch-Anfrage','Kollege fragt Tausch an'],swap_accepted:['Tausch angenommen','Wartet auf Leitung'],swap_declined:['Tausch abgelehnt','Kollege kann nicht'],swap_manager_approval:['Tausch genehmigen','Schichttausch wartet'],swap_approved:['Tausch genehmigt','Dienstplan aktualisiert'],swap_rejected:['Tausch abgelehnt','Dienstplan bleibt gleich'],swap_cancelled:['Tausch storniert','Anfrage storniert'],employee_job_changed:['Aufgabe geändert','Neue Aufgabe gespeichert'],employee_updated:['Daten aktualisiert','Daten wurden aktualisiert'],availability_saved:['Verfügbarkeit angegeben','Mitarbeiter hat Verfügbarkeit angegeben'],test:['SchichtKlar','Testbenachrichtigung'],generic:['Neue Mitteilung','App für Details öffnen']},
 en:{shift_published:['New shift','Schedule updated'],schedule_published:['New schedule','Schedule published'],swap_request:['Shift swap request','A colleague asks to swap'],swap_accepted:['Swap accepted','Waiting for manager'],swap_declined:['Swap declined','Colleague cannot take it'],swap_manager_approval:['Approve swap','Shift swap waiting'],swap_approved:['Swap approved','Schedule updated'],swap_rejected:['Swap rejected','Schedule unchanged'],swap_cancelled:['Swap cancelled','Request cancelled'],employee_job_changed:['Job changed','New job saved'],employee_updated:['Details updated','Details were updated'],availability_saved:['Availability submitted','Employee submitted availability'],test:['SchichtKlar','Notification test'],generic:['New notification','Open the app for details']},
 ru:{shift_published:['Новая смена','График обновлён'],schedule_published:['Новый график','График опубликован'],swap_request:['Запрос обмена смены','Коллега просит обмен'],swap_accepted:['Обмен принят','Ждёт руководителя'],swap_declined:['Обмен отклонён','Коллега не может'],swap_manager_approval:['Одобрить обмен','Обмен ждёт одобрения'],swap_approved:['Обмен одобрен','График обновлён'],swap_rejected:['Обмен отклонён','График без изменений'],swap_cancelled:['Обмен отменён','Запрос отменён'],employee_job_changed:['Должность изменена','Новая должность сохранена'],employee_updated:['Данные обновлены','Данные были обновлены'],availability_saved:['Доступность указана','Сотрудник указал доступность'],test:['SchichtKlar','Тест уведомления'],generic:['Новое уведомление','Откройте приложение для деталей']}
};
const b64uDec=s=>{s=String(s).replace(/-/g,'+').replace(/_/g,'/');while(s.length%4)s+='=';const bin=atob(s),b=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)b[i]=bin.charCodeAt(i);return b;};
const json=(o,st=200)=>new Response(JSON.stringify(o),{status:st,headers:{'content-type':'application/json','cache-control':'no-store'}});
async function readSubs(userId){
  const store=getStore(); const blobs=await store.list(`sp1/sub/${userId}/`); blobs.sort((a,b)=>a.pathname.localeCompare(b.pathname));
  const by=new Map(); for(const b of blobs){const r=b.value!==undefined?b.value:await store.read(b.pathname); if(r?.sub?.endpoint)by.set(r.sub.endpoint,r.deleted?null:r);}
  return [...by.values()].filter(Boolean).slice(-8);
}
async function writeSub(userId,rec){ const h=await sha256(rec.sub.endpoint); await getStore().write(`sp1/sub/${userId}/${h}/${String(Date.now()).padStart(13,'0')}.json`,rec,{overwrite:false}); }
async function vapidJWT(env,endpoint){
  const head=b64u(enc.encode(JSON.stringify({typ:'JWT',alg:'ES256'})));
  const body=b64u(enc.encode(JSON.stringify({aud:new URL(endpoint).origin,exp:Math.floor(Date.now()/1000)+43200,sub:env.VAPID_SUBJECT||'mailto:polarpia@gmail.com'})));
  const key=await crypto.subtle.importKey('jwk',JSON.parse(env.VAPID_PRIVATE_JWK),{name:'ECDSA',namedCurve:'P-256'},false,['sign']);
  const sig=await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},key,enc.encode(head+'.'+body));
  return head+'.'+body+'.'+b64u(sig);
}
async function hkdf(salt,ikm,info,len){const k=await crypto.subtle.importKey('raw',ikm,'HKDF',false,['deriveBits']);return new Uint8Array(await crypto.subtle.deriveBits({name:'HKDF',hash:'SHA-256',salt,info},k,len*8));}
async function encryptPayload(sub,plaintext){
  const uaPub=b64uDec(sub.keys.p256dh),auth=b64uDec(sub.keys.auth);
  const eph=await crypto.subtle.generateKey({name:'ECDH',namedCurve:'P-256'},true,['deriveBits']);
  const ephPub=new Uint8Array(await crypto.subtle.exportKey('raw',eph.publicKey));
  const uaKey=await crypto.subtle.importKey('raw',uaPub,{name:'ECDH',namedCurve:'P-256'},false,[]);
  const shared=new Uint8Array(await crypto.subtle.deriveBits({name:'ECDH',public:uaKey},eph.privateKey,256));
  const ikm=await hkdf(auth,shared,new Uint8Array([...enc.encode('WebPush: info\0'),...uaPub,...ephPub]),32);
  const salt=crypto.getRandomValues(new Uint8Array(16));
  const cek=await hkdf(salt,ikm,enc.encode('Content-Encoding: aes128gcm\0'),16);
  const nonce=await hkdf(salt,ikm,enc.encode('Content-Encoding: nonce\0'),12);
  const key=await crypto.subtle.importKey('raw',cek,'AES-GCM',false,['encrypt']);
  const cipher=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv:nonce},key,new Uint8Array([...enc.encode(plaintext),2])));
  const header=new Uint8Array(21+ephPub.length); header.set(salt,0); header[18]=16; header[20]=ephPub.length; header.set(ephPub,21);
  return new Uint8Array([...header,...cipher]);
}
async function sendPush(env,sub,payload){
  const jwt=await vapidJWT(env,sub.endpoint), body=await encryptPayload(sub,JSON.stringify(payload));
  const r=await fetch(sub.endpoint,{method:'POST',headers:{'content-encoding':'aes128gcm','content-type':'application/octet-stream',ttl:'86400',urgency:'high',authorization:`vapid t=${jwt}, k=${env.VAPID_PUBLIC_KEY}`},body});
  return r.status;
}
function makeNotify(env){
  return async(user,{type,data,url,tag})=>{
    if(!env.VAPID_PUBLIC_KEY||!env.VAPID_PRIVATE_JWK)return [];
    const subs=await readSubs(user.id), out=[];
    for(const rec of subs){
      const lang=PUSH[rec.lang]?rec.lang:(user.lang||'el'); const [title,base]=PUSH[lang][type]||PUSH[lang].generic;
      const locale=lang==='el'?'el-GR':lang==='de'?'de-DE':lang==='ru'?'ru-RU':'en-GB';
      const jobNames={el:{kitchen:'Κουζίνα',service:'Service',bar:'Bar',cleaning:'Καθαρισμός'},de:{kitchen:'Küche',service:'Service',bar:'Bar',cleaning:'Reinigung'},en:{kitchen:'Kitchen',service:'Service',bar:'Bar',cleaning:'Cleaning'},ru:{kitchen:'Кухня',service:'Service',bar:'Bar',cleaning:'Уборка'}};
      const jobLabel=j=>jobNames[lang][String(j||'').trim().toLowerCase()]||j||'';
      const fmtD=d=>{try{return new Intl.DateTimeFormat(locale,{weekday:'short',day:'numeric',month:'short',timeZone:'UTC'}).format(new Date(d+'T12:00:00Z'));}catch{return '';}};
      const fmtM=m=>{try{return new Intl.DateTimeFormat(locale,{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(m+'-01T12:00:00Z'));}catch{return '';}};
      const names=data?.fromName&&data?.toName?`${data.fromName} → ${data.toName}`:(data?.employeeName||data?.fromName||data?.toName||'');
      const when=[data?.date?fmtD(data.date):'',data?.start&&data?.end?`${data.start}–${data.end}`:''].filter(Boolean).join(' · ');
      let detail='';
      if(type==='shift_published')detail=[when,jobLabel(data?.job||data?.role)].filter(Boolean).join(' · ');
      else if(type==='schedule_published')detail=[data?.month?fmtM(data.month):'',data?.count?`${data.count} ${lang==='el'?'βάρδιες':lang==='de'?'Schichten':lang==='ru'?'смен':'shifts'}`:''].filter(Boolean).join(' · ');
      else if(String(type||'').startsWith('swap_'))detail=[names,when,jobLabel(data?.job||data?.role)].filter(Boolean).join(' · ');
      else if(type==='employee_job_changed')detail=[names,data?.oldJob||data?.newJob?`${jobLabel(data.oldJob)} → ${jobLabel(data.newJob)}`:''].filter(Boolean).join(' · ');
      else if(type==='availability_saved')detail=[names,data?.month?fmtM(data.month):''].filter(Boolean).join(' · ');
      else detail=[names,when,jobLabel(data?.job||data?.role),data?.month?fmtM(data.month):''].filter(Boolean).join(' · ');
      try{ const st=await sendPush(env,rec.sub,{title,body:detail||base,url,tag}); out.push(st);
        if(st>=400&&st<500&&st!==429)await writeSub(user.id,{sub:{endpoint:rec.sub.endpoint},deleted:true,at:Date.now()}).catch(()=>{});
      }catch{out.push('err');}
    }
    return out;
  };
}
function validSub(sub){try{return sub&&typeof sub.endpoint==='string'&&sub.endpoint.length<1000&&new URL(sub.endpoint).protocol==='https:'&&b64uDec(sub.keys.p256dh).length===65&&b64uDec(sub.keys.auth).length>=16;}catch{return false;}}
async function body(req){const t=await req.text();if(t.length>65536)throw Object.assign(new Error('too_large'),{code:'too_large',status:413});if(!t)return{};try{const b=JSON.parse(t);if(!b||typeof b!=='object'||Array.isArray(b))throw 0;return b;}catch{throw Object.assign(new Error('bad_json'),{code:'bad_json',status:400});}}
async function handle(req){
  const env=process.env, store=getStore(), core=createCore({store,env,notify:makeNotify(env)}), u=new URL(req.url), path=u.pathname;
  try{
    if(path==='/api/icon')return new Response(Uint8Array.from(atob(ICON_PNG_B64),c=>c.charCodeAt(0)),{headers:{'content-type':'image/png','cache-control':'public,max-age=86400'}});
    if(path==='/api/health'){await store.health();return json({ok:true,version:VERSION,service:'schichtklar',storage:'postgres',database:'ok'});}
    const token=req.headers.get('x-token')||u.searchParams.get('k')||'';
    core.rateLimit((req.headers.get('x-forwarded-for')||'ip')+':'+(await sha256(token)).slice(0,12));
    const actor=await core.auth(token);
    if(path==='/api/state'&&req.method==='GET')return json({ok:true,vapidPublicKey:env.VAPID_PUBLIC_KEY||'',state:await core.state(actor)});
    if(path==='/api/action'&&req.method==='POST'){const b=await body(req);return json({ok:true,result:await core.action(actor,b)});}
    if(path==='/api/subscribe'&&req.method==='POST'){
      if(actor.kind!=='user')return json({error:'forbidden'},403);
      const b=await body(req); if(!validSub(b.sub))return json({error:'bad_subscription'},400);
      await writeSub(actor.id,{sub:b.sub,lang:['de','el','ru','en'].includes(b.lang)?b.lang:actor.lang,at:Date.now()});
      return json({ok:true});
    }
    if(path==='/api/unsubscribe'&&req.method==='POST'){
      if(actor.kind!=='user')return json({error:'forbidden'},403);
      const b=await body(req); const endpoint=typeof b.endpoint==='string'?b.endpoint:'';
      let valid=false; try{valid=endpoint.length>0&&endpoint.length<1000&&new URL(endpoint).protocol==='https:';}catch{}
      if(!valid)return json({error:'bad_subscription'},400);
      await writeSub(actor.id,{sub:{endpoint},deleted:true,at:Date.now()});
      return json({ok:true});
    }
    if(path==='/api/test-push'&&req.method==='POST'){
      if(actor.kind!=='user')return json({error:'forbidden'},403);
      const notify=makeNotify(env); const push=await notify(actor,{type:'test',data:{},url:actor.role==='manager'?'/manager':'/employee',tag:'schichtklar-test'});
      return json({ok:true,push,pushOk:push.some(s=>s>=200&&s<300)});
    }
    return json({error:'not_found'},404);
  }catch(e){
    const status=e.status||(e.code==='conflict'?409:503);
    return json({error:e.code||'database_unavailable'},status);
  }
}
export const GET=handle; export const POST=handle;
