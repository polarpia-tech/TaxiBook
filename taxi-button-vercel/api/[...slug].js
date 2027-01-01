// Taxi Button v8 — Vercel Functions + private Vercel Blob + Web Push (VAPID, RFC 8291)
// Storage: immutable version objects under tb2/ (no shared-JSON overwrite), fail-closed reads.
// Secrets: DRIVER_TOKEN, SHOP_TOKEN, VAPID_PUBLIC_KEY, VAPID_PRIVATE_JWK, VAPID_SUBJECT
import { put, get, list, del } from '@vercel/blob';
import { waitUntil } from '@vercel/functions';

const enc = new TextEncoder();
const VERSION = 'v8';
const ICON_PNG_B64 = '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';
const DEFAULT_CFG = { driverAvailable: true };
const ACTIVE = ['pending', 'accepted', 'arrived'];
const TRANSITIONS = {
  accept:  { role: 'driver', from: ['pending'],            to: 'accepted' },
  decline: { role: 'driver', from: ['pending'],            to: 'declined' },
  arrived: { role: 'driver', from: ['accepted'],           to: 'arrived' },
  done:    { role: 'driver', from: ['arrived'],            to: 'done' },
  cancel:  { role: 'customer',   from: ['pending', 'accepted'], to: 'cancelled' },
  seen:    { role: 'driver', from: ['pending'],            to: 'pending' },
};
const PUSH_T = {
  el: { want: '🚖 Θέλω ταξί!', repeat: '🚖 Ξανά: θέλω ταξί!', persons: 'άτομα', luggage: 'βαλίτσες',
        accepted: '🚖 Ο οδηγός έρχεται', acceptedB: (m) => `Ο οδηγός έρχεται σε ${m} λεπτά`,
        arrived: '🚖 Ο οδηγός έφτασε!', arrivedB: 'Το ταξί έφτασε στο σημείο παραλαβής',
        declined: '🚖 Ο οδηγός δεν μπορεί', declinedB: 'Ο οδηγός δεν μπορεί τώρα. Πάρε τηλέφωνο.',
        expired: '🚖 Η κλήση έληξε', expiredB: 'Ο οδηγός δεν απάντησε. Πάρε τηλέφωνο.',
        test: '🚖 Taxi Button', testB: 'Δοκιμή ειδοποίησης' },
  de: { want: '🚖 Taxi bitte!', repeat: '🚖 Nochmal: Taxi bitte!', persons: 'Personen', luggage: 'Gepäck',
        accepted: '🚖 Fahrer kommt', acceptedB: (m) => `Fahrer kommt in ${m} Min.`,
        arrived: '🚖 Fahrer ist da!', arrivedB: 'Das Taxi ist am Abholpunkt',
        declined: '🚖 Fahrer kann nicht', declinedB: 'Fahrer kann gerade nicht. Bitte anrufen.',
        expired: '🚖 Ruf abgelaufen', expiredB: 'Fahrer hat nicht geantwortet. Bitte anrufen.',
        test: '🚖 Taxi Button', testB: 'Test-Benachrichtigung' },
  en: { want: '🚖 I need a taxi!', repeat: '🚖 Again: I need a taxi!', persons: 'passengers', luggage: 'luggage',
        accepted: '🚖 Driver coming', acceptedB: (m) => `Driver arriving in ${m} min`,
        arrived: '🚖 Driver arrived!', arrivedB: 'The taxi is at the pickup point',
        declined: '🚖 Driver cannot', declinedB: 'Driver cannot now. Please call.',
        expired: '🚖 Request expired', expiredB: 'Driver did not answer. Please call.',
        test: '🚖 Taxi Button', testB: 'Test notification' },
  ru: { want: '🚖 Нужно такси!', repeat: '🚖 Ещё раз: нужно такси!', persons: 'пассажиры', luggage: 'багаж',
        accepted: '🚖 Водитель едет', acceptedB: (m) => `Водитель приедет через ${m} мин`,
        arrived: '🚖 Водитель приехал!', arrivedB: 'Такси у места посадки',
        declined: '🚖 Водитель не может', declinedB: 'Водитель не может сейчас. Позвоните.',
        expired: '🚖 Вызов истёк', expiredB: 'Водитель не ответил. Позвоните.',
        test: '🚖 Taxi Button', testB: 'Тест уведомления' },
};
const pt = (lang) => PUSH_T[lang] || PUSH_T.el;

const b64u = (buf) => { const b = new Uint8Array(buf); let s = ''; for (const c of b) s += String.fromCharCode(c); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const b64uDec = (s) => { s = String(s).replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; const bin = atob(s); const b = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i); return b; };
const json = (o, st = 200) => new Response(JSON.stringify(o), { status: st, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
const now = () => Date.now();
const uid = () => b64u(crypto.getRandomValues(new Uint8Array(9)));
const pad = (n, w = 13) => String(n).padStart(w, '0');
async function sha(s) { return b64u(await crypto.subtle.digest('SHA-256', enc.encode(s))).slice(0, 32); }
async function shaFull(s) { return b64u(await crypto.subtle.digest('SHA-256', enc.encode(s))); }
const randomToken = () => b64u(crypto.getRandomValues(new Uint8Array(32)));
function safeEq(a, b) { a = String(a || ''); b = String(b || ''); if (!a || a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; }
const clean = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, n);

// ---------- Blob immutable-object storage (fail-closed) ----------
async function blobList(prefix) {
  const out = []; let cursor;
  do {
    const r = await list({ prefix, cursor, limit: 1000 }); // throws on failure -> caller 503
    out.push(...r.blobs); cursor = r.hasMore ? r.cursor : undefined;
  } while (cursor);
  return out;
}
async function blobRead(pathname) {
  const f = await get(pathname, { access: 'private' });
  if (!f || !f.stream) throw new Error('blob_missing:' + pathname);
  return JSON.parse(await new Response(f.stream).text());
}
async function blobWrite(pathname, value, { overwrite = false } = {}) {
  return put(pathname, JSON.stringify(value), {
    access: 'private', addRandomSuffix: false, allowOverwrite: overwrite,
    contentType: 'application/json', cacheControlMaxAge: 0,
  });
}
async function legacyRead(key) {
  try {
    const f = await get('kv/' + key + '.json', { access: 'private' });
    if (!f || !f.stream) return null;
    const t = await new Response(f.stream).text();
    return t ? JSON.parse(t) : null;
  } catch { return null; } // legacy only; tb2 is source of truth once present
}

async function readConfig() {
  const blobs = await blobList('tb2/config/');
  if (blobs.length) {
    blobs.sort((a, b) => a.pathname.localeCompare(b.pathname));
    const c = await blobRead(blobs[blobs.length - 1].pathname); return { driverAvailable: c.driverAvailable !== false };
  }
  const legacy = await legacyRead('config');
  return { driverAvailable: !(legacy && legacy.driverAvailable === false) };
}
async function writeConfig(cfg) {
  await blobWrite(`tb2/config/${pad(now())}-${uid()}.json`, cfg);
  return cfg;
}

async function readSubs(role) {
  const blobs = await blobList(`tb2/subs/${role}/`);
  blobs.sort((a, b) => a.pathname.localeCompare(b.pathname)); // versioned paths: latest wins
  const byEndpoint = new Map();
  for (const b of blobs) {
    const rec = await blobRead(b.pathname);
    if (rec && rec.sub && rec.sub.endpoint) byEndpoint.set(rec.sub.endpoint, rec.deleted ? null : rec);
  }
  if (role === 'driver' || role === 'customer-legacy') {
    const legacy = await legacyRead('subs');
    if (Array.isArray(legacy)) for (const sub of legacy) {
      if (sub && sub.endpoint && !byEndpoint.has(sub.endpoint)) byEndpoint.set(sub.endpoint, { sub, lang: 'el', updatedAt: 0 });
    }
    if (role === 'customer-legacy') { // previous shop subscriptions belong only to legacy invite
      const old = await blobList('tb2/subs/shop/'); old.sort((a,b)=>a.pathname.localeCompare(b.pathname));
      for (const b of old) { const rec = await blobRead(b.pathname); if (rec && rec.sub && rec.sub.endpoint && !byEndpoint.has(rec.sub.endpoint)) byEndpoint.set(rec.sub.endpoint, rec.deleted ? null : rec); }
    }
  }
  return [...byEndpoint.values()].filter(Boolean).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0)).slice(0, 8);
}
async function writeSub(role, rec) {
  const h = await sha(rec.sub.endpoint);
  await blobWrite(`tb2/subs/${role}/${h}/${pad(now())}-${uid()}.json`, rec);
}
async function deleteSub(role, endpoint) {
  const h = await sha(endpoint);
  await blobWrite(`tb2/subs/${role}/${h}/${pad(now())}-${uid()}.json`, { sub: { endpoint }, deleted: true, updatedAt: now() });
}

async function readRequests() {
  const blobs = await blobList('tb2/req/');
  if (!blobs.length) {
    const legacy = await legacyRead('requests');
    if (Array.isArray(legacy)) return legacy.filter(r => r && r.id).map(r => normalizeRequest({ version: 0, ...r }));
    return [];
  }
  const byId = new Map();
  for (const b of blobs) {
    const m = b.pathname.match(/^tb2\/req\/([^/]+)\/(\d+)-/);
    if (!m) continue;
    const [, id, ver] = m; const v = parseInt(ver, 10);
    const cur = byId.get(id);
    if (!cur || v > cur.version) byId.set(id, { version: v, pathname: b.pathname });
  }
  const reqs = [];
  for (const { pathname } of byId.values()) reqs.push(normalizeRequest(await blobRead(pathname)));
  return reqs.sort((a, b) => b.createdAt - a.createdAt).slice(0, 100);
}

function normalizeRequest(r) {
  if (!r || typeof r !== 'object') return r;
  const pickup = r.pickup && typeof r.pickup === 'object' ? r.pickup : { kind: 'fixed', address: r.shopAddress || '', entrance: '' };
  return { ...r, customerId: r.customerId || 'legacy', customerType: r.customerType || 'shop',
    customerName: r.customerName || r.shopName || '', customerPhone: r.customerPhone || '', pickup,
    shopName: undefined, shopAddress: undefined };
}
// ---------- customers / invites / profiles ----------
async function readCustomers() {
  const blobs = await blobList('tb2/customers/');
  const byId = new Map();
  for (const b of blobs) {
    const m = b.pathname.match(/^tb2\/customers\/([^/]+)\/(\d+)-/); if (!m) continue;
    const cur = byId.get(m[1]), v = parseInt(m[2], 10);
    if (!cur || v > cur.version) byId.set(m[1], { version: v, pathname: b.pathname });
  }
  const out = [];
  for (const { pathname } of byId.values()) out.push(await blobRead(pathname));
  return out.sort((a,b)=>(a.createdAt||0)-(b.createdAt||0));
}
async function readCustomer(id) { return (await readCustomers()).find(c => c.id === id) || null; }
async function writeCustomerVersion(c) {
  const v = (c.version || 0) + 1, next = { ...c, version: v, updatedAt: now() };
  const claimPath = `tb2/customer-claim/${c.id}-${pad(v,6)}.json`;
  try { await blobWrite(claimPath, { id:c.id, version:v, at:now() }, { overwrite:false }); }
  catch { const e = new Error('conflict'); e.code='conflict'; throw e; }
  await blobWrite(`tb2/customers/${c.id}/${pad(v,6)}-${pad(now())}-${uid()}.json`, next);
  return next;
}
async function writeTokenIndex(tokenHash, id) { await blobWrite(`tb2/customer-token/${tokenHash}.json`, { id, at: now() }, { overwrite:true }); }
function publicCustomer(c, reqs) {
  if (!c) return null;
  const mine = (reqs || []).filter(r => r.customerId === c.id);
  return { id:c.id, type:c.profile?.type || c.presetType || 'any', presetType:c.presetType || 'any',
    profile:c.profile || null, disabled:!!c.disabled, revoked:!!c.revoked, legacy:!!c.legacy,
    createdAt:c.createdAt, updatedAt:c.updatedAt, lastCallAt:mine[0]?.createdAt || null,
    activeRequestId:mine.find(r=>ACTIVE.includes(r.status))?.id || null };
}
async function customerAuth(req, env) {
  const token = tokenOf(req); if (!token || safeEq(token, env.DRIVER_TOKEN || '')) return null;
  const hash = await shaFull(token);
  let indexed = null;
  try { indexed = await blobRead(`tb2/customer-token/${hash}.json`); } catch {}
  if (indexed?.id) {
    const c = await readCustomer(indexed.id);
    if (c && safeEq(c.tokenHash, hash)) return c;
    return null;
  }
  // Fallback scan also covers an index write interrupted after customer creation.
  const found = (await readCustomers()).find(c => safeEq(c.tokenHash, hash));
  if (found) return found;
  if (env.SHOP_TOKEN && safeEq(token, env.SHOP_TOKEN)) {
    const legacy = await readCustomer('legacy');
    if (legacy) return null; // after setup/regenerate/revoke, stored hash is authoritative
    return { id:'legacy', presetType:'any', profile:null, disabled:false, revoked:false, legacy:true,
      tokenHash:hash, version:0, createdAt:0, updatedAt:0, virtualLegacy:true };
  }
  return null;
}
async function virtualLegacy(env) {
  if (!env.SHOP_TOKEN || await readCustomer('legacy')) return null;
  return { id:'legacy', presetType:'any', profile:null, disabled:false, revoked:false, legacy:true,
    tokenHash:await shaFull(env.SHOP_TOKEN), version:0, createdAt:0, updatedAt:0, virtualLegacy:true };
}
function validPhone(v) { return /^[+()0-9][+()0-9 .-]{4,24}$/.test(v); }
function validateProfile(b, presetType) {
  const type = b.type === 'private' ? 'private' : b.type === 'shop' ? 'shop' : '';
  if (!type) return { error:'bad_profile' };
  if (presetType && presetType !== 'any' && type !== presetType) return { error:'bad_profile' };
  const name = clean(b.name, 80), phone = clean(b.phone, 30);
  if (name.length < 2 || !validPhone(phone)) return { error:'bad_profile' };
  if (type === 'shop') {
    const address = clean(b.address, 180), entrance = clean(b.entrance, 120);
    if (address.length < 5) return { error:'bad_profile' };
    return { profile:{ type, name, phone, address, entrance, home:'', work:'' } };
  }
  return { profile:{ type, name, phone, address:'', entrance:'', home:clean(b.home,180), work:clean(b.work,180) } };
}
function validatePickup(customer, b) {
  const p = customer.profile;
  if (p.type === 'shop') return { pickup:{ kind:'fixed', address:p.address, entrance:p.entrance || '', lat:null, lng:null, accuracy:null } };
  if (b.confirmed !== true) return { error:'pickup_not_confirmed' };
  const raw = b.pickup && typeof b.pickup === 'object' ? b.pickup : {};
  const kind = ['gps','manual','home','work'].includes(raw.kind) ? raw.kind : '';
  if (!kind) return { error:'bad_pickup' };
  if (kind === 'home' || kind === 'work') {
    const address = clean(p[kind],180); if (!address) return { error:'bad_pickup' };
    return { pickup:{ kind, address, entrance:clean(raw.entrance,120), lat:null, lng:null, accuracy:null } };
  }
  if (kind === 'manual') {
    const address = clean(raw.address,180); if (address.length < 5) return { error:'bad_pickup' };
    return { pickup:{ kind, address, entrance:clean(raw.entrance,120), lat:null, lng:null, accuracy:null } };
  }
  const lat = Number(raw.lat), lng = Number(raw.lng), accuracy = Number(raw.accuracy);
  if (!Number.isFinite(lat) || lat < -90 || lat > 90 || !Number.isFinite(lng) || lng < -180 || lng > 180 ||
      !Number.isFinite(accuracy) || accuracy < 0 || accuracy > 10000) return { error:'bad_pickup' };
  return { pickup:{ kind, address:clean(raw.address,220), entrance:clean(raw.entrance,120), lat, lng, accuracy:Math.round(accuracy) } };
}
const pickupText = (r) => [r.pickup?.address || (r.pickup?.lat != null ? `${r.pickup.lat.toFixed(5)}, ${r.pickup.lng.toFixed(5)}` : ''),
  r.pickup?.accuracy != null ? `±${r.pickup.accuracy}m` : '', r.pickup?.entrance].filter(Boolean).join(' · ');

// Claim-then-write: exactly one concurrent transition per version wins.
async function writeRequestVersion(req) {
  const v = (req.version || 0) + 1;
  const next = { ...req, version: v, updatedAt: now() };
  const claimPath = `tb2/claim/${req.id}-${pad(v, 6)}.json`;
  try {
    await blobWrite(claimPath, { id: req.id, version: v, at: now() }, { overwrite: false });
  } catch {
    const err = new Error('conflict'); err.code = 'conflict'; throw err;
  }
  await blobWrite(`tb2/req/${req.id}/${pad(v, 6)}-${pad(now())}-${uid()}.json`, next);
  return next;
}

// ---------- Web Push ----------
async function vapidJWT(env, endpoint) {
  const aud = new URL(endpoint).origin;
  const head = b64u(enc.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const body = b64u(enc.encode(JSON.stringify({ aud, exp: Math.floor(now() / 1000) + 12 * 3600, sub: env.VAPID_SUBJECT || 'mailto:polarpia@gmail.com' })));
  const key = await crypto.subtle.importKey('jwk', JSON.parse(env.VAPID_PRIVATE_JWK), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, enc.encode(head + '.' + body));
  return head + '.' + body + '.' + b64u(sig);
}
async function hkdf(salt, ikm, info, len) {
  const key = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, key, len * 8));
}
async function encryptPayload(sub, plaintext) {
  const uaPub = b64uDec(sub.keys.p256dh), auth = b64uDec(sub.keys.auth);
  const eph = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const ephPub = new Uint8Array(await crypto.subtle.exportKey('raw', eph.publicKey));
  const uaKey = await crypto.subtle.importKey('raw', uaPub, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: uaKey }, eph.privateKey, 256));
  const keyInfo = new Uint8Array([...enc.encode('WebPush: info\0'), ...uaPub, ...ephPub]);
  const ikm = await hkdf(auth, shared, keyInfo, 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(salt, ikm, enc.encode('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdf(salt, ikm, enc.encode('Content-Encoding: nonce\0'), 12);
  const aesKey = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const padded = new Uint8Array([...enc.encode(plaintext), 2]);
  const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, aesKey, padded));
  const rs = 4096;
  const header = new Uint8Array(16 + 4 + 1 + ephPub.length);
  header.set(salt, 0);
  header[16] = (rs >>> 24) & 255; header[17] = (rs >>> 16) & 255; header[18] = (rs >>> 8) & 255; header[19] = rs & 255;
  header[20] = ephPub.length; header.set(ephPub, 21);
  return new Uint8Array([...header, ...cipher]);
}
async function sendPush(env, sub, payloadObj) {
  const jwt = await vapidJWT(env, sub.endpoint);
  const body = await encryptPayload(sub, JSON.stringify(payloadObj));
  const r = await fetch(sub.endpoint, { method: 'POST', headers: {
    'content-encoding': 'aes128gcm', 'content-type': 'application/octet-stream',
    'ttl': '300', 'urgency': 'high',
    'authorization': `vapid t=${jwt}, k=${env.VAPID_PUBLIC_KEY}`,
  }, body });
  return r.status;
}
// payloadFor(lang) -> {title, body, url, tag}
async function notifyRole(env, role, payloadFor) {
  const subs = await readSubs(role);
  const results = [];
  for (const rec of subs) {
    try {
      const st = await sendPush(env, rec.sub, payloadFor(rec.lang || 'el'));
      results.push(st);
      if (st >= 400 && st < 500 && st !== 429) await deleteSub(role, rec.sub.endpoint).catch(() => {});
    } catch (e) { results.push('err'); }
  }
  return results;
}
const notifyCustomer = (env, id, payloadFor) => notifyRole(env, 'customer-' + id, payloadFor);
const pushOk = (results) => results.some(s => typeof s === 'number' && s >= 200 && s < 300);

// ---------- auth / limits / body ----------
function tokenOf(req) { const u = new URL(req.url); return req.headers.get('x-token') || u.searchParams.get('k') || ''; }
function auth(req, env, role) {
  const want = role === 'driver' ? env.DRIVER_TOKEN : env.SHOP_TOKEN;
  return !!want && safeEq(tokenOf(req), want);
}
const rateBuckets = new Map(); // best-effort per-instance limit
function rateLimited(key, limit, windowMs) {
  const t = now(); const arr = (rateBuckets.get(key) || []).filter(x => t - x < windowMs);
  arr.push(t); rateBuckets.set(key, arr);
  if (rateBuckets.size > 500) rateBuckets.clear();
  return arr.length > limit;
}
async function readBody(req) {
  const text = await req.text();
  if (text.length > 16384) { const e = new Error('too_large'); e.code = 'too_large'; throw e; }
  if (!text) return {};
  try { const b = JSON.parse(text); if (!b || typeof b !== 'object' || Array.isArray(b)) throw 0; return b; }
  catch { const e = new Error('bad_json'); e.code = 'bad_json'; throw e; }
}
function validSub(sub) {
  try {
    if (!sub || typeof sub.endpoint !== 'string' || sub.endpoint.length > 1000) return false;
    if (new URL(sub.endpoint).protocol !== 'https:') return false;
    if (!sub.keys) return false;
    if (b64uDec(sub.keys.p256dh).length !== 65) return false;
    if (b64uDec(sub.keys.auth).length < 16) return false;
    if (sub.expirationTime && sub.expirationTime < now()) return false;
    return true;
  } catch { return false; }
}

// ---------- request lifecycle helpers ----------
async function expireIfNeeded(env, reqs) {
  let out = reqs;
  for (const active of reqs.filter(r => r.status === 'pending' && now() - r.createdAt > 5 * 60 * 1000)) {
    try {
      const expired = await writeRequestVersion({ ...active, status: 'expired' });
      await notifyCustomer(env, expired.customerId, (lang) => ({ title: pt(lang).expired, body: pt(lang).expiredB, url: '/shop', tag: 'taxi-' + expired.id }));
      out = out.map(r => r.id === expired.id ? expired : r);
    } catch (e) { if (e.code !== 'conflict') throw e; out = await readRequests(); }
  }
  return out;
}
async function repeatIfDue(env, reqs) {
  let out = reqs;
  for (const active of reqs.filter(r => r.status === 'pending' && !r.repeatSentAt && now() - r.createdAt >= 60000)) {
    try {
      const updated = await writeRequestVersion({ ...active, repeatSentAt: now() });
      await notifyRole(env, 'driver', (lang) => ({ title: pt(lang).repeat,
        body: [(updated.customerType==='shop'?'🏪':'👤')+' '+updated.customerName, pickupText(updated)].filter(Boolean).join(' · '),
        url: '/driver', tag: 'taxi-' + updated.id, requestId: updated.id }));
      out = out.map(r => r.id === updated.id ? updated : r);
    } catch (e) { if (e.code !== 'conflict') throw e; out = await readRequests(); }
  }
  return out;
}
function scheduleRepeat(env, id) {
  // Hobby cron cannot run per-minute; delayed background check + poll-triggered repeat.
  try {
    waitUntil((async () => {
      await new Promise(r => setTimeout(r, 62000));
      const reqs = await expireIfNeeded(env, await readRequests());
      await repeatIfDue(env, reqs);
    })().catch(() => {}));
  } catch { /* poll trigger remains */ }
}

async function api(req, env, path) {
  const method = req.method;
  const ip = req.headers.get('x-forwarded-for') || 'unknown';

  if (path === '/api/icon' && method === 'GET') {
    return new Response(b64uDec(ICON_PNG_B64.replace(/\+/g,'-').replace(/\//g,'_')), { headers: { 'content-type': 'image/png', 'cache-control': 'public, max-age=86400' } });
  }
  if (path === '/api/cron' && method === 'GET') {
    const secretOk = env.CRON_SECRET && req.headers.get('authorization') === 'Bearer ' + env.CRON_SECRET;
    if (!secretOk && !auth(req, env, 'driver')) return json({ error: 'unauthorized' }, 401);
    let reqs = await expireIfNeeded(env, await readRequests());
    reqs = await repeatIfDue(env, reqs);
    return json({ ok: true, version: VERSION });
  }

  const isDriver = auth(req, env, 'driver');
  const customer = isDriver ? null : await customerAuth(req, env);
  const role = isDriver ? 'driver' : customer ? 'customer' : null;

  if (path === '/api/config' && method === 'GET') {
    if (!role) return json({ error: 'unauthorized' }, 401);
    return json({ role, cfg: await readConfig(), customer: publicCustomer(customer), vapidPublicKey: env.VAPID_PUBLIC_KEY, version: VERSION });
  }
  if (path === '/api/config' && method === 'POST') {
    if (!isDriver) return json({ error: 'unauthorized' }, 401);
    const b = await readBody(req); const cfg = await readConfig();
    if (typeof b.driverAvailable === 'boolean') cfg.driverAvailable = b.driverAvailable;
    await writeConfig(cfg); return json({ ok: true, cfg });
  }

  if (path === '/api/profile' && method === 'POST') {
    if (!customer) return json({ error: 'unauthorized' }, 401);
    if (customer.disabled || customer.revoked) return json({ error: 'customer_disabled' }, 403);
    if (rateLimited('profile:' + customer.id, 20, 60000)) return json({ error: 'rate_limited', retryAfter: 60 }, 429);
    const b = await readBody(req);
    const checked = validateProfile(b, customer.profile ? 'any' : customer.presetType);
    if (checked.error) return json({ error: checked.error }, 400);
    let saved;
    try {
      const base = customer.virtualLegacy ? { ...customer, virtualLegacy: undefined, createdAt: now() } : customer;
      saved = await writeCustomerVersion({ ...base, profile: checked.profile });
      await writeTokenIndex(saved.tokenHash, saved.id);
    } catch (e) { if (e.code === 'conflict') return json({ error: 'conflict' }, 409); throw e; }
    return json({ ok: true, customer: publicCustomer(saved) });
  }

  if (path === '/api/customers' && method === 'POST') {
    if (!isDriver) return json({ error: 'unauthorized' }, 401);
    if (rateLimited('admin:' + ip, 30, 60000)) return json({ error: 'rate_limited', retryAfter: 60 }, 429);
    const b = await readBody(req);
    if (b.action === 'create') {
      const presetType = ['shop','private','any'].includes(b.type) ? b.type : 'any';
      const token = randomToken(), tokenHash = await shaFull(token);
      const c = await writeCustomerVersion({ id: uid() + uid(), presetType, profile:null, disabled:false, revoked:false,
        legacy:false, tokenHash, version:0, createdAt:now(), updatedAt:now() });
      await writeTokenIndex(tokenHash, c.id);
      return json({ ok:true, customer:publicCustomer(c), invitePath:'/shop?k=' + encodeURIComponent(token) });
    }
    let target = await readCustomer(clean(b.id, 80)); if (!target && clean(b.id,80) === 'legacy') target = await virtualLegacy(env);
    if (!target) return json({ error:'not_found' }, 404);
    try {
      if (b.action === 'disable' || b.action === 'enable') {
        const saved = await writeCustomerVersion({ ...target, disabled:b.action === 'disable', revoked:b.action === 'enable' ? false : target.revoked });
        return json({ ok:true, customer:publicCustomer(saved) });
      }
      if (b.action === 'regenerate') {
        const token = randomToken(), tokenHash = await shaFull(token);
        const saved = await writeCustomerVersion({ ...target, tokenHash, disabled:false, revoked:false });
        await writeTokenIndex(tokenHash, saved.id);
        return json({ ok:true, customer:publicCustomer(saved), invitePath:'/shop?k=' + encodeURIComponent(token) });
      }
      if (b.action === 'revoke') {
        const saved = await writeCustomerVersion({ ...target, tokenHash:await shaFull(randomToken()), disabled:true, revoked:true });
        return json({ ok:true, customer:publicCustomer(saved) });
      }
    } catch (e) { if (e.code === 'conflict') return json({ error:'conflict' }, 409); throw e; }
    return json({ error:'bad_action' }, 400);
  }

  if (path === '/api/reverse' && method === 'GET') {
    if (!customer || customer.disabled || customer.revoked) return json({ error:'unauthorized' }, 401);
    if (rateLimited('reverse:' + customer.id, 10, 60000)) return json({ error:'rate_limited', retryAfter:60 }, 429);
    const u = new URL(req.url), lat = Number(u.searchParams.get('lat')), lng = Number(u.searchParams.get('lng'));
    const lang = ['el','de','en','ru'].includes(u.searchParams.get('lang')) ? u.searchParams.get('lang') : 'el';
    if (!Number.isFinite(lat) || lat < -90 || lat > 90 || !Number.isFinite(lng) || lng < -180 || lng > 180)
      return json({ error:'bad_coordinates' }, 400);
    try {
      const ctl = new AbortController(); const timer = setTimeout(() => ctl.abort(), 2500);
      const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`,
        { headers:{ 'accept-language':lang, 'user-agent':'TaxiButton/8 (private taxi pickup confirmation)' }, signal:ctl.signal });
      clearTimeout(timer);
      if (!r.ok) return json({ ok:true, address:'' });
      const d = await r.json();
      return json({ ok:true, address:clean(d && d.display_name, 220) });
    } catch { return json({ ok:true, address:'' }); }
  }

  if (path === '/api/subscribe' && method === 'POST') {
    if (!role) return json({ error: 'unauthorized' }, 401);
    if (customer && (customer.disabled || customer.revoked)) return json({ error:'customer_disabled' }, 403);
    const subKey = isDriver ? 'driver' : 'customer-' + customer.id;
    if (rateLimited('sub:' + subKey, 20, 60000)) return json({ error: 'rate_limited', retryAfter: 60 }, 429);
    const b = await readBody(req); const sub = b.subscription || b;
    if (!validSub(sub)) return json({ error: 'bad subscription' }, 400);
    const lang = ['el', 'de', 'en', 'ru'].includes(b.lang) ? b.lang : 'el';
    await writeSub(subKey, { sub: { endpoint: sub.endpoint, expirationTime: sub.expirationTime || null, keys: sub.keys }, lang, updatedAt: now() });
    return json({ ok: true, role, count: (await readSubs(subKey)).length });
  }

  if (path === '/api/test-push' && method === 'POST') {
    if (!role) return json({ error: 'unauthorized' }, 401);
    const subKey = isDriver ? 'driver' : 'customer-' + customer.id;
    if (rateLimited('test:' + subKey, 5, 60000)) return json({ error: 'rate_limited', retryAfter: 60 }, 429);
    const results = await notifyRole(env, subKey, (lang) => ({ title: pt(lang).test, body: pt(lang).testB,
      url: isDriver ? '/driver' : '/shop', tag: 'test' }));
    return json({ ok: pushOk(results), results, devices: results.length });
  }

  if (path === '/api/request' && method === 'POST') {
    if (!customer) return json({ error: 'unauthorized' }, 401);
    if (customer.disabled || customer.revoked) return json({ error:'customer_disabled' }, 403);
    if (!customer.profile) return json({ error:'profile_required' }, 409);
    if (rateLimited('req:' + customer.id + ':' + ip, 20, 60000)) return json({ error: 'rate_limited', retryAfter: 60 }, 429);
    const b = await readBody(req); const cfg = await readConfig();
    if (cfg.driverAvailable === false) return json({ error: 'driver_unavailable' }, 409);
    const checked = validatePickup(customer, b);
    if (checked.error) return json({ error:checked.error }, 400);
    let reqs = await expireIfNeeded(env, await readRequests());
    const mine = reqs.filter(r => r.customerId === customer.id);
    const active = mine.find(r => ACTIVE.includes(r.status));
    if (active) return json({ ok: true, request: active, duplicate: true });
    const last = mine[0];
    if (last && ['cancelled', 'declined', 'expired'].includes(last.status)) {
      const wait = 30000 - (now() - (last.updatedAt || last.createdAt));
      if (wait > 0) return json({ error: 'rate_limited', retryAfter: Math.ceil(wait / 1000) }, 429);
    }
    if (last && last.status === 'done') {
      const wait = 5000 - (now() - (last.updatedAt || last.createdAt));
      if (wait > 0) return json({ error: 'rate_limited', retryAfter: Math.ceil(wait / 1000) }, 429);
    }
    const claimGen = last ? last.id : 'first';
    try { await blobWrite(`tb2/active-claim/${customer.id}-${claimGen}.json`, { customerId:customer.id, at:now() }, { overwrite:false }); }
    catch {
      const again = (await readRequests()).filter(r => r.customerId === customer.id);
      const dup = again.find(r => ACTIVE.includes(r.status));
      if (dup) return json({ ok:true, request:dup, duplicate:true });
      return json({ error:'conflict' }, 409);
    }
    const plus = b.passengersPlus === true || b.passengers === '4+';
    const r0 = { id: uid(), status: 'pending', version: 0, createdAt: now(), updatedAt: now(),
      customerId:customer.id, customerType:customer.profile.type, customerName:customer.profile.name,
      customerPhone:customer.profile.phone, pickup:checked.pickup,
      passengers: plus ? 8 : Math.min(8, Math.max(1, parseInt(b.passengers, 10) || 1)),
      passengersPlus: plus, luggage: !!b.luggage,
      destination: clean(b.destination, 120), note: clean(b.note, 200), eta: null, seenAt: null, repeatSentAt: null };
    const r = await writeRequestVersion(r0);
    const results = await notifyRole(env, 'driver', (lang) => ({
      title: pt(lang).want,
      body: [(r.customerType==='shop'?'🏪':'👤')+' '+r.customerName, pickupText(r),
             (r.passengersPlus ? '4+' : r.passengers) + ' ' + pt(lang).persons,
             r.luggage ? pt(lang).luggage : '', r.destination ? '→ ' + r.destination : '', r.note].filter(Boolean).join(' · '),
      url: '/driver', tag: 'taxi-' + r.id, requestId: r.id }));
    scheduleRepeat(env, r.id);
    return json({ ok: true, request: r, push: results, pushOk: pushOk(results) });
  }

  if (path === '/api/status' && method === 'GET') {
    if (!role) return json({ error: 'unauthorized' }, 401);
    let reqs = await expireIfNeeded(env, await readRequests());
    reqs = await repeatIfDue(env, reqs);
    const cfg = await readConfig();
    if (isDriver) {
      const activeRequests = reqs.filter(r => ACTIVE.includes(r.status))
        .sort((a,b)=>((a.status==='pending'?0:1)-(b.status==='pending'?0:1)) || a.createdAt-b.createdAt);
      const storedCustomers = await readCustomers(); const legacy = await virtualLegacy(env);
      const customers = [...storedCustomers, ...(legacy ? [legacy] : [])].map(c => publicCustomer(c, reqs));
      return json({ role, request:activeRequests[0] || reqs[0] || null, active:activeRequests[0] || null,
        activeRequests, history:reqs.slice(0,20), customers, cfg, version:VERSION, serverNow:now() });
    }
    const mine = reqs.filter(r => r.customerId === customer.id);
    const active = mine.find(r => ACTIVE.includes(r.status)) || null;
    return json({ role, customer:publicCustomer(customer, reqs), request:active || mine[0] || null, active,
      activeRequests:active ? [active] : [], history:mine.slice(0,10), cfg, version:VERSION, serverNow:now() });
  }

  if (path === '/api/action' && method === 'POST') {
    if (!role) return json({ error: 'unauthorized' }, 401);
    if (rateLimited('act:' + (isDriver ? 'driver' : customer.id), 60, 60000)) return json({ error: 'rate_limited', retryAfter: 60 }, 429);
    const b = await readBody(req); const rule = TRANSITIONS[b.action];
    if (!rule) return json({ error: 'bad action' }, 400);
    if (rule.role !== role) return json({ error: 'forbidden' }, 403);
    if (!b.id || typeof b.id !== 'string') return json({ error: 'missing id' }, 400);
    let reqs = await expireIfNeeded(env, await readRequests());
    const r = reqs.find(x => x.id === b.id);
    if (!r || (!isDriver && r.customerId !== customer.id)) return json({ error: 'not found' }, 404);
    if (!rule.from.includes(r.status)) return json({ error: 'invalid_transition', status: r.status }, 409);
    const next = { ...r, status: rule.to };
    if (b.action === 'accept') { next.eta = [5, 10, 15].includes(b.eta) ? b.eta : 10; next.acceptedAt = now(); }
    if (b.action === 'seen') { if (r.seenAt) return json({ ok: true, request: r, duplicate: true }); next.seenAt = now(); }
    let saved;
    try { saved = await writeRequestVersion(next); }
    catch (e) { if (e.code === 'conflict') return json({ error: 'conflict' }, 409); throw e; }
    let push = null;
    if (b.action === 'accept') push = await notifyCustomer(env, saved.customerId, (lang) => ({ title: pt(lang).accepted, body: pt(lang).acceptedB(saved.eta), url: '/shop', tag: 'taxi-' + saved.id }));
    else if (b.action === 'arrived') push = await notifyCustomer(env, saved.customerId, (lang) => ({ title: pt(lang).arrived, body: pt(lang).arrivedB, url: '/shop', tag: 'taxi-' + saved.id }));
    else if (b.action === 'decline') push = await notifyCustomer(env, saved.customerId, (lang) => ({ title: pt(lang).declined, body: pt(lang).declinedB, url: '/shop', tag: 'taxi-' + saved.id }));
    return json({ ok: true, request: saved, push, pushOk: push ? pushOk(push) : null });
  }

  return json({ error: 'not found' }, 404);
}

const env = process.env;
async function handle(req) {
  const u = new URL(req.url);
  try { return await api(req, env, u.pathname); }
  catch (e) {
    if (e.code === 'bad_json') return json({ error: 'bad_json' }, 400);
    if (e.code === 'too_large') return json({ error: 'too_large' }, 413);
    return json({ error: 'storage_unavailable' }, 503); // fail closed, never fake empty state
  }
}
export const GET = handle;
export const POST = handle;
