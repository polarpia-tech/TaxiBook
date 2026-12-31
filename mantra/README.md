# Bavarian Auto — Mantra demo v39

- **Version:** v39
- **Live demo:** https://polarpia-tech.github.io/TaxiBook/mantra/?v=39
- **Type:** static, phone-first Progressive Web App (PWA)
- **Languages:** Greek, German, Russian and English
- **Service-worker cache:** `mantra-v39`

## v39 change

The duplicate lot filter chips («Μάντρα Moosach» / «Μάντρα Trudering») were removed from the horizontal chip row inside the search panel, because the Moosach/Trudering lot cards directly below already filter when tapped. The chip row now keeps only Όλες · Έξω plus the status filters. The active lot card is highlighted with a gold outline, Όλες is not shown selected while a lot filter is active, tapping the active lot card again or Όλες returns to all cars (Όλες also clears the status filter), and search Enter still clears hiding filters and goes to the match.

All other Mantra functions, languages, PIN/fingerprint flow, Android back behaviour, floating bottom capsule, scrolling version footer, shadow/no-border sticky search panel and search behaviour (stable input while typing, Enter closes the keyboard and scrolls to the first match) remain unchanged.
