# Bavarian Auto — Mantra demo v40

- **Version:** v40
- **Live demo:** https://polarpia-tech.github.io/TaxiBook/mantra/?v=40
- **Type:** static, phone-first Progressive Web App (PWA)
- **Languages:** Greek, German, Russian and English
- **Service-worker cache:** `mantra-v40`

## v40 change

The «BLE: αλλαγή σειράς» button was removed completely from the car card/detail, with no row simulation added elsewhere: the row changes automatically via BLE, so only the indication remains («Μάντρα … · Σειρά X» plus the BLE confirmation). The large cycling «Κατάσταση: … ↻» button was also removed. Status is now a clearly visible label/badge on the card (icon + name + ⌄, at least as readable as the location/tag badges); tapping it (owner/employee; seller is read-only and gets no sheet) opens a bottom sheet «Κατάσταση» with Διαθέσιμο · Κρατημένο · Συνεργείο · Δοκιμή, the current one marked ✓. Tapping an option selects it directly and updates the card, list, filters and history (with actor); tapping outside, Android back or Escape closes the sheet with no change. The remaining actions «Έξοδος για δοκιμή» and «Πουλήθηκε» sit side by side, equal width, under the gold «Μετακίνηση» button. Label and sheet are fully translated DE/EL/RU/EN.

All other Mantra functions, languages, PIN/fingerprint flow, Android back behaviour, floating bottom capsule, scrolling version footer, shadow/no-border sticky search panel, filter chips (Όλες · Έξω + status), lot cards and search behaviour remain unchanged.
