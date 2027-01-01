// Taxi Button — Cloudflare Worker: PWA + API + real Web Push (VAPID, RFC 8291)
// Storage: private Vercel Blob (kv/*.json), env BLOB_READ_WRITE_TOKEN via connected store
// Secrets: DRIVER_TOKEN, SHOP_TOKEN, VAPID_PUBLIC_KEY (base64url uncompressed P-256),
//          VAPID_PRIVATE_JWK (JSON JWK), VAPID_SUBJECT (mailto:...)
const enc = new TextEncoder();
const b64u = (buf) => { const b = new Uint8Array(buf); let s=''; for (const c of b) s+=String.fromCharCode(c); return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''); };
const b64uDec = (s) => { s=s.replace(/-/g,'+').replace(/_/g,'/'); while(s.length%4)s+='='; const bin=atob(s); const b=new Uint8Array(bin.length); for(let i=0;i<bin.length;i++)b[i]=bin.charCodeAt(i); return b; };
const json = (o, st=200) => new Response(JSON.stringify(o), {status:st, headers:{'content-type':'application/json','cache-control':'no-store'}});
const now = () => Date.now();
const uid = () => b64u(crypto.getRandomValues(new Uint8Array(9)));

import { put, get } from '@vercel/blob';
async function kvGet(env,k,d){ try{ const f=await get('kv/'+k+'.json',{access:'private'}); if(!f||!f.stream) return d; const t=await new Response(f.stream).text(); return t?JSON.parse(t):d; }catch{ return d; } }
async function kvPut(env,k,v){ await put('kv/'+k+'.json', JSON.stringify(v), {access:'private',addRandomSuffix:false,allowOverwrite:true,contentType:'application/json',cacheControlMaxAge:60}); }

function auth(req, env, role){
  const u=new URL(req.url);
  const t=req.headers.get('x-token')||u.searchParams.get('k')||'';
  const want = role==='driver'?env.DRIVER_TOKEN:env.SHOP_TOKEN;
  return !!want && t===want;
}

// ---------- Web Push ----------
async function vapidJWT(env, endpoint){
  const aud=new URL(endpoint).origin;
  const head=b64u(enc.encode(JSON.stringify({typ:'JWT',alg:'ES256'})));
  const body=b64u(enc.encode(JSON.stringify({aud, exp:Math.floor(now()/1000)+12*3600, sub:env.VAPID_SUBJECT||'mailto:polarpia@gmail.com'})));
  const key=await crypto.subtle.importKey('jwk', JSON.parse(env.VAPID_PRIVATE_JWK), {name:'ECDSA',namedCurve:'P-256'}, false, ['sign']);
  const sig=await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'}, key, enc.encode(head+'.'+body));
  return head+'.'+body+'.'+b64u(sig);
}
async function hkdf(salt, ikm, info, len){
  const key=await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({name:'HKDF',hash:'SHA-256',salt,info}, key, len*8));
}
async function encryptPayload(sub, plaintext){
  // RFC 8291 aes128gcm
  const uaPub=b64uDec(sub.keys.p256dh), auth=b64uDec(sub.keys.auth);
  const eph=await crypto.subtle.generateKey({name:'ECDH',namedCurve:'P-256'}, true, ['deriveBits']);
  const ephPub=new Uint8Array(await crypto.subtle.exportKey('raw', eph.publicKey));
  const uaKey=await crypto.subtle.importKey('raw', uaPub, {name:'ECDH',namedCurve:'P-256'}, false, []);
  const shared=new Uint8Array(await crypto.subtle.deriveBits({name:'ECDH',public:uaKey}, eph.privateKey, 256));
  const keyInfo=new Uint8Array([...enc.encode('WebPush: info\0'), ...uaPub, ...ephPub]);
  const ikm=await hkdf(auth, shared, keyInfo, 32);
  const salt=crypto.getRandomValues(new Uint8Array(16));
  const cek=await hkdf(salt, ikm, enc.encode('Content-Encoding: aes128gcm\0'), 16);
  const nonce=await hkdf(salt, ikm, enc.encode('Content-Encoding: nonce\0'), 12);
  const aesKey=await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const padded=new Uint8Array([...enc.encode(plaintext), 2]); // delimiter, no extra padding
  const cipher=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv:nonce}, aesKey, padded));
  const rs=4096;
  const header=new Uint8Array(16+4+1+ephPub.length);
  header.set(salt,0);
  header[16]=(rs>>>24)&255; header[17]=(rs>>>16)&255; header[18]=(rs>>>8)&255; header[19]=rs&255;
  header[20]=ephPub.length; header.set(ephPub,21);
  return new Uint8Array([...header, ...cipher]);
}
async function sendPush(env, sub, payloadObj){
  const jwt=await vapidJWT(env, sub.endpoint);
  const body=await encryptPayload(sub, JSON.stringify(payloadObj));
  const r=await fetch(sub.endpoint, {method:'POST', headers:{
    'content-encoding':'aes128gcm','content-type':'application/octet-stream',
    'ttl':'300','urgency':'high',
    'authorization':`vapid t=${jwt}, k=${env.VAPID_PUBLIC_KEY}`
  }, body});
  return r.status;
}
async function notifyDriver(env, payload){
  const subs=await kvGet(env,'subs',[]);
  const results=[]; const keep=[];
  for(const s of subs){
    try{ const st=await sendPush(env,s,payload); results.push(st); if(st!==404&&st!==410) keep.push(s); }
    catch(e){ results.push('err:'+e.message); keep.push(s); }
  }
  if(keep.length!==subs.length) await kvPut(env,'subs',keep);
  return results;
}

// ---------- API ----------
async function api(req, env, path){
  const method=req.method;
  if(path==='/api/config' && method==='GET'){
    const role = auth(req,env,'driver')?'driver':auth(req,env,'shop')?'shop':null;
    if(!role) return json({error:'unauthorized'},401);
    const cfg=await kvGet(env,'config',{shopName:'Μαγαζί φίλου',shopAddress:'',driverAvailable:true});
    return json({role, cfg, vapidPublicKey: env.VAPID_PUBLIC_KEY});
  }
  if(path==='/api/config' && method==='POST'){
    if(!auth(req,env,'driver')) return json({error:'unauthorized'},401);
    const b=await req.json().catch(()=>({}));
    const cfg=await kvGet(env,'config',{shopName:'Μαγαζί φίλου',shopAddress:'',driverAvailable:true});
    if(typeof b.shopName==='string') cfg.shopName=b.shopName.slice(0,80);
    if(typeof b.shopAddress==='string') cfg.shopAddress=b.shopAddress.slice(0,160);
    if(typeof b.driverAvailable==='boolean') cfg.driverAvailable=b.driverAvailable;
    await kvPut(env,'config',cfg); return json({ok:true,cfg});
  }
  if(path==='/api/subscribe' && method==='POST'){
    if(!auth(req,env,'driver')) return json({error:'unauthorized'},401);
    const sub=await req.json().catch(()=>null);
    if(!sub||!sub.endpoint||!sub.keys||!sub.keys.p256dh||!sub.keys.auth) return json({error:'bad subscription'},400);
    let subs=await kvGet(env,'subs',[]);
    subs=subs.filter(s=>s.endpoint!==sub.endpoint); subs.push(sub); subs=subs.slice(-5);
    await kvPut(env,'subs',subs); return json({ok:true,count:subs.length});
  }
  if(path==='/api/test-push' && method==='POST'){
    if(!auth(req,env,'driver')) return json({error:'unauthorized'},401);
    const results=await notifyDriver(env,{title:'🚖 Taxi Button',body:'Δοκιμή ειδοποίησης / Test notification',url:'/driver',tag:'test'});
    return json({ok:true,results});
  }
  if(path==='/api/request' && method==='POST'){
    if(!auth(req,env,'shop')) return json({error:'unauthorized'},401);
    const cfg=await kvGet(env,'config',{shopName:'Μαγαζί φίλου',shopAddress:'',driverAvailable:true});
    let reqs=await kvGet(env,'requests',[]);
    const active=reqs.find(r=>['pending','accepted'].includes(r.status));
    if(active) return json({ok:true,request:active,duplicate:true});
    const last=reqs[0];
    if(last && now()-last.createdAt<30000 && ['cancelled','declined'].includes(last.status))
      return json({error:'rate_limited',retryAfter:30},429);
    const b=await req.json().catch(()=>({}));
    const r={id:uid(),status:'pending',createdAt:now(),updatedAt:now(),
      shopName:cfg.shopName,shopAddress:cfg.shopAddress,
      passengers:Math.min(8,Math.max(1,parseInt(b.passengers)||1)),
      luggage:!!b.luggage,
      destination:String(b.destination||'').slice(0,120),
      note:String(b.note||'').slice(0,200), eta:null};
    reqs=[r,...reqs].slice(0,50); await kvPut(env,'requests',reqs);
    const body=[r.shopName, r.shopAddress, r.passengers+' άτομα', r.luggage?'βαλίτσες':'', r.destination?('→ '+r.destination):'', r.note].filter(Boolean).join(' · ');
    const results=await notifyDriver(env,{title:'🚖 Θέλω ταξί!',body,url:'/driver',tag:'taxi-'+r.id,requestId:r.id});
    return json({ok:true,request:r,push:results});
  }
  if(path==='/api/status' && method==='GET'){
    if(!auth(req,env,'shop')&&!auth(req,env,'driver')) return json({error:'unauthorized'},401);
    const reqs=await kvGet(env,'requests',[]);
    const cfg=await kvGet(env,'config',{shopName:'Μαγαζί φίλου',shopAddress:'',driverAvailable:true});
    return json({request:reqs[0]||null, history:reqs.slice(0,10), cfg});
  }
  if(path==='/api/action' && method==='POST'){
    const b=await req.json().catch(()=>({}));
    const isDriver=auth(req,env,'driver'), isShop=auth(req,env,'shop');
    if(!isDriver&&!isShop) return json({error:'unauthorized'},401);
    let reqs=await kvGet(env,'requests',[]);
    const r=reqs.find(x=>x.id===b.id)||reqs[0];
    if(!r) return json({error:'no request'},404);
    if(b.action==='cancel'&&isShop) r.status='cancelled';
    else if(b.action==='accept'&&isDriver){ r.status='accepted'; r.eta=[5,10,15].includes(b.eta)?b.eta:10; }
    else if(b.action==='decline'&&isDriver) r.status='declined';
    else if(b.action==='arrived'&&isDriver) r.status='arrived';
    else if(b.action==='done'&&isDriver) r.status='done';
    else return json({error:'bad action'},400);
    r.updatedAt=now(); await kvPut(env,'requests',reqs);
    return json({ok:true,request:r});
  }
  return json({error:'not found'},404);
}


const env = process.env;
async function handle(req){
  const u=new URL(req.url);
  return api(req, env, u.pathname);
}
export const GET = handle;
export const POST = handle;
