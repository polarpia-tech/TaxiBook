# Bavarian Auto — Mantra demo v42

- **Version:** v42
- **Live demo:** https://polarpia-tech.github.io/TaxiBook/mantra/?v=42
- **Type:** static, phone-first Progressive Web App (PWA), tablet-responsive
- **Languages:** Greek, German, Russian and English
- **Service-worker cache:** `mantra-v42`

## v42 change

Urgent scroll fix: on Pavlos's phone every tap/button/input worked but vertical finger-swipe scrolling did not move the page on any screen. Root cause: `main` was styled `overflow-y:auto` with `overscroll-behavior:contain`, yet it grows to the full content height (body is only `min-height:100dvh`), so every touch swipe was trapped inside a non-scrolling `main` and never chained to the page. `main` is no longer a scroll container — the page itself scrolls on all screens (cars, lots, alerts, more/packages/settings, forms), the filter chips still scroll horizontally, the sticky search panel and floating capsule stay, and the footer at the end is reachable. Car-detail/status sheets keep their own internal scroll with overscroll containment. JS scroll save/restore now uses the window scroll position (tab changes go to top, back within the same tab keeps position). Verified with real CDP touch-swipe emulation at phone and tablet sizes.

## v41 change

Status placement corrected: the status label/badge at the top of the car card/detail was removed (the top keeps only the location/row indication «Μάντρα … · Σειρά X» and tag badges; the row changes automatically via BLE, so there is no row button). Status is now a separate button below, near «Πουλήθηκε»: gold «Μετακίνηση» full width, then «Έξοδος για δοκιμή» beside «Κατάσταση: <current> ⌄», then «Πουλήθηκε» full width below. Tapping the status button (owner/employee; seller sees it disabled, read-only) opens the bottom sheet «Κατάσταση» with Διαθέσιμο · Κρατημένο · Συνεργείο · Δοκιμή, the current one marked ✓; tapping an option selects it directly and updates the card, list, filters and history (with actor), while tapping outside, Android back or Escape closes the sheet with no change.

The whole app is now visually adapted to tablets in portrait and landscape (breakpoints ≥700px, ≥1024px, ≥1280px), without changing the phone appearance or functions: content is centered with a sensible max-width instead of stretching, car cards form a 2-column grid (3 columns only from 1280px), lot/gate cards sit side by side, the search panel and filter chips fit without clipping, notifications/packages/settings/forms use the width in two columns where appropriate, the car detail sheet is centered at max 720px and the status sheet at max 560px, the PIN card is centered at a sensible size, and the floating bottom capsule is centered at max 560px. No horizontal scrolling or clipped content on tablet; touch targets and text stay readable without becoming oversized.

iPhone Safari compatibility: `viewport-fit=cover` with safe-area insets for the header, floating capsule, sheets and lock screen; `100vh`/`100svh`/`100dvh` fallbacks so the Safari toolbar does not clip the bottom; all inputs/selects are at least 16px so iOS does not auto-zoom on focus; `-webkit-text-size-adjust` and tap-highlight handling; Apple web-app meta tags and touch icon; install guidance in Άλλα (Android Chrome menu → Install app; iPhone Safari Share → Add to Home Screen, noting iPhone push only works from the installed app) in DE/EL/RU/EN. WebAuthn (Face ID / fingerprint) falls back cleanly to the PIN keypad on cancel/failure/unsupported, and vibration is only used where supported. Face ID, real push delivery and the install flow itself still need a real iPhone to verify.

Back navigation: every internal screen has a clearly visible in-app «‹ Πίσω» control (DE/EL/RU/EN, 44px touch target) at the top — car detail, status sheet, new-car form, Μάντρες, Ειδοποιήσεις and Άλλα (packages/settings) — plus ✕ on sheets, returning to the previous screen/tab without exiting. Android back and iOS Safari edge-swipe/back use the same history stack: they close the status sheet first, then the detail/form, then go to the previous tab, exiting only from the home (Αυτοκίνητα) or locked screen. The in-app control is the primary way back in the installed iPhone PWA, which has no browser back button. The home screen itself has no back button, to avoid clutter.

All other Mantra functions, languages, PIN/fingerprint flow, Android back behaviour, floating bottom capsule, scrolling version footer, shadow/no-border sticky search panel, filter chips (Όλες · Έξω + status), lot cards and search behaviour remain unchanged.
