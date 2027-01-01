# Taxi Button v2

Own Vercel server + Web Push. Driver link: /driver?k=<DRIVER_TOKEN> · Shop link: /shop?k=<SHOP_TOKEN>

Storage: immutable version objects in private Vercel Blob (tb2/). Repeat push at 60s via delayed background check + poll trigger (Hobby cron is daily only; daily cron cleans expired requests).
