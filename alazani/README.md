# Alazani AI Secretary — complete demo code v78

This archive contains the complete current source of the Alazani restaurant AI-secretary demo, prepared for review in ChatGPT.

- **Version:** v78
- **Live demo:** https://polarpia-tech.github.io/TaxiBook/alazani/?v=78
- **Type:** static, phone-first Progressive Web App (PWA)
- **Technologies:** HTML, CSS and vanilla JavaScript; no build step and no package installation
- **Languages in the demo:** Greek, German, English and Russian
- **Copyright shown in the app:** © 2026 Pavlos Michailidis Bacarrat

## Run locally

Serve this folder with any static web server, then open `index.html` through that server. A server is preferable to opening the file directly because the service worker and PWA manifest require an HTTP(S) origin.

Example:

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000/`.

## Structure

- `index.html` — application markup and screens
- `style1.css`, `style2.css` — application styling
- `theme.css` — v75 forest/charcoal/ivory/muted-gold theme overlay
- `app0.js` through `app9.js` — application logic, split across sequentially loaded scripts
- `modules.js`, `modules.css` — v76 owner modules (waitlist, guarantee, regulars, birthdays, quiet-hours offer, events/catering, phone AI, Google reviews, evening forecast, fridge photo, supplier price comparison, shift swap, staff instructions, feedback-before-review, takeaway without commission, owner voice command), grouped under Άλλα → Όλες οι ενότητες, all simulated with approval-before-send
- `i18n.js` — Greek/German/English/Russian translation data and language handling
- `feast.js` — embedded feast/image asset used by the demo
- `manifest.webmanifest` — PWA installation metadata
- `sw.js` — service worker and offline cache (`alazani-v78`)
- `icon.svg` — application icon
- `README.md` — this file

The page also loads the Manrope and Literata fonts from Google Fonts when online; all application code and local assets are included in this ZIP.

## What the demo includes

- Owner flow opening directly on today's reservations, with pending approvals first and a moderate summary card with a small occupancy ring and hourly mini bars from the demo reservation data
- Four owner bottom tabs in a floating capsule: Reservations · Approvals · Orders · More; the secretary remains available from the Reservations screen
- Owner mode uses one full-page document scroll: global header, screen top content, actions and live/simulation status are all in normal flow; only the four-tab capsule is fixed, with bottom clearance for the last content and forms
- Main reservation list shows the first five entries; when more exist, a full-width “View all · +X” button below them opens a full-screen sheet with day chips, name search and the same reservation actions
- Reservation day views and reservation actions
- Customer-side simulated WhatsApp, call, SMS and email flows
- Supplier orders, order history and simulated invoice checking
- Owner secretary/voice-oriented demo interactions where browser support permits
- PIN/fingerprint-oriented demo access flow, sound alerts and Android back-button handling
- Four-language interface

## Demo limits — important

This is a **front-end demo**, not the production system:

- There is no backend, database, user-account system or multi-device synchronisation.
- Demo data is stored locally in the browser (`localStorage`) on the device being used.
- WhatsApp, telephone, SMS, email, supplier-portal and invoice/OCR behaviour is simulated; no real messages or calls are sent.
- The conversational behaviour in this archive is rule-based demo logic, not a connected production AI service.
- Real closed-app push notifications, real channel integrations, secure accounts, GDPR/AV-contract handling and production data protection require a separate backend and provider integrations.
- The demo PIN/access flow is for presentation only and must not be treated as production security.

## Secrets and personal data

No API keys, access tokens, passwords, private keys or other credentials are included in this archive. The source does contain the restaurant's public/demo contact details and sample reservation/business data used by the presentation.

- v75 live/open status beside Restaurant Alazani Valley; simulation details open upward; summary occupancy ring/hourly bars stay on the first owner screen and full charts are under Άλλα → Γραφήματα.

- v76: all 16 owner modules in one version under Άλλα → Όλες οι ενότητες (Φέρνει πελάτες / Γλιτώνει λεφτά / Γλιτώνει χρόνο), small home summary strip, DE/EL/RU/EN, localStorage demo state, nothing really sent or paid.

- v77: simulation bar only on Reservations/Approvals, details expand in flow (never covering a reservation card) with a light outline and no glow underneath; login keypad keys have a visible shadow and press feedback is shadow/sink only with no colour change; login copyright dimmer.

- v78: simulation field/panel/bar has no green fill on Reservations or Approvals (page background, light outline kept); approvals gold divider sits below the information card(s); login keys are flat with no shadow and press dark gold; new/edit supplier opens as a brand-new full window with visible back, Android back/Escape close, and save/cancel return to the suppliers list.
