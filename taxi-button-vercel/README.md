# Taxi Button — Vercel (real Web Push)

Deploy: Vercel project `taxi-button` -> Settings -> Git -> connect `polarpia-tech/TaxiBook`, Root Directory `taxi-button-vercel`, Framework Preset Other.
Storage: create private Blob store and connect it to the project (sets BLOB_READ_WRITE_TOKEN).
Env vars (Production): DRIVER_TOKEN, SHOP_TOKEN, VAPID_PUBLIC_KEY, VAPID_PRIVATE_JWK, VAPID_SUBJECT.
Then Deploy. Driver link: /driver?k=<DRIVER_TOKEN>  Shop link: /shop?k=<SHOP_TOKEN>
