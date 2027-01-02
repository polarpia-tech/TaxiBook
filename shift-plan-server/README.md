# SchichtKlar / ΒάρδιαΚαθαρά — server pilot v1

Real pilot for a few small businesses. Separate invite link per manager/employee; no role switching.
Employee opens on current-month calendar. Availability before publication; published-shift swap with
colleague acceptance and manager approval. DE/EL/RU/EN, phone/tablet PWA, Web Push.

Architecture: plain modular JS (no heavy framework), Vercel Functions, private Vercel Blob immutable
versioned records with claim objects for concurrent transitions, hashed invite tokens, audit log,
idempotency keys, security headers/CSP, offline-readable cached state with stale indicator.

Env: ADMIN_TOKEN, VAPID_PUBLIC_KEY, VAPID_PRIVATE_JWK, VAPID_SUBJECT, Blob store variables.
Limits: pilot storage is Blob event/version records, not a transactional SQL database; suitable for
few shops, migrate to Postgres before scale. No payroll, clock-in, or legal compliance guarantee.
