# SchichtKlar / ΒάρδιαΚαθαρά — server pilot v3.2

Real pilot for a few small businesses. Separate invite link per manager/employee; no role switching.
Employee opens on current-month calendar. Availability before publication; published-shift swap with
colleague acceptance and manager approval. DE/EL/RU/EN, phone/tablet PWA. Notifications default to in-app only per device/role;
Android shade Web Push is an explicit per-device choice.

Architecture: plain modular JS (no heavy framework), Vercel Functions, Neon Postgres
(`schichtklar_records`, path primary key + prefix index) with atomic unique claim/version
transactions, hashed invite tokens, audit log, idempotency keys, security headers/CSP,
offline-readable cached state with stale indicator. Database errors return visible 5xx;
they are never converted into empty shops or unauthorized links. `/api/health` checks Postgres.

Env: DATABASE_URL, ADMIN_TOKEN, VAPID_PUBLIC_KEY, VAPID_PRIVATE_JWK, VAPID_SUBJECT.
Limits: pilot record model in Postgres, suitable for few shops; normalize tables before
large scale. No payroll, clock-in, or legal compliance guarantee.
