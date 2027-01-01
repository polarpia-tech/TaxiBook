# Taxi Button v8

Own Vercel server + Web Push. Driver link: `/driver?k=<DRIVER_TOKEN>`.

The driver creates a unique invite link for each customer in **More / Settings → Customers / invites**. Each invite is for a shop, a private person, or lets the customer choose. Invite tokens are stored only as SHA-256 hashes. The old `/shop?k=<SHOP_TOKEN>` link remains a legacy customer invite and asks for profile setup on first use.

Shops save a fixed pickup address. Private customers confirm current GPS, a manual address, or a saved home/work point before each request; location is not tracked continuously. Multiple customers can wait in the driver queue at the same time.

Storage: immutable version objects in private Vercel Blob (`tb2/`). Repeat push at 60s via delayed background check + poll trigger (Hobby cron is daily only; daily cron cleans expired requests).
