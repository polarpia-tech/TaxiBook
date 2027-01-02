'use strict';
const VERSION='v3.3';
const LANGS=['de','el','ru','en'];
const T={
el:{app:'ΒάρδιαΚαθαρά',pilot:'Πιλοτική έκδοση',loading:'Φόρτωση…',error:'Κάτι πήγε στραβά',retry:'Ξαναδοκίμασε',offline:'Χωρίς σύνδεση — βλέπεις τελευταία αποθηκευμένα στοιχεία',updated:'Ενημερώθηκε',back:'Πίσω',close:'Κλείσιμο',save:'Αποθήκευση',cancel:'Ακύρωση',copy:'Αντιγραφή',share:'Κοινοποίηση',copied:'Αντιγράφηκε',done:'Έγινε',more:'Άλλα',notifications:'Ειδοποιήσεις',language:'Γλώσσα',install:'Εγκατάσταση στην αρχική οθόνη',installHelp:'Android: μενού Chrome → Εγκατάσταση εφαρμογής. iPhone: Safari → Κοινή χρήση → Προσθήκη στην αφετηρία. Στο iPhone ειδοποιήσεις δουλεύουν μόνο από εγκατεστημένη εφαρμογή.',enableNotifications:'Ενεργοποίηση ειδοποιήσεων',testNotification:'Δοκιμή ειδοποίησης',notifOn:'Ειδοποιήσεις ενεργές',notifOff:'Ειδοποιήσεις κλειστές',notifDenied:'Ειδοποιήσεις μπλοκαρισμένες από κινητό',limits:'Πιλοτική έκδοση για λίγα μαγαζιά. Χωρίς μισθοδοσία, χτύπημα κάρτας ή νομική εγγύηση προγράμματος.',admin:'Διαχείριση Pavlos',shops:'Μαγαζιά',createShop:'Νέο μαγαζί',createTest:'Δημιουργία test μαγαζιού',managerLink:'Link προϊσταμένου',employeeLink:'Link υπαλλήλου',sendOnly:'Στείλε μόνο στον συγκεκριμένο άνθρωπο',noShops:'Δεν υπάρχει μαγαζί ακόμα',testShop:'TEST',deleteShop:'Διαγραφή μαγαζιού',confirmDelete:'Γράψε ακριβώς όνομα μαγαζιού για διαγραφή',setup:'Ρύθμιση μαγαζιού',setupHelp:'Βάλε όνομα μαγαζιού και όνομά σου. Μετά πρόσθεσε υπαλλήλους.',shopName:'Όνομα μαγαζιού',managerName:'Όνομα προϊσταμένου',weeklyLimit:'Μέγιστες ώρες εβδομάδας',deadlineDay:'Προθεσμία διαθεσιμότητας (μέρα μήνα)',start:'Ξεκίνα',confirmName:'Επιβεβαίωση ονόματος',yourName:'Το όνομά σου',welcome:'Καλώς ήρθες',today:'Σήμερα',schedule:'Πρόγραμμα',myShifts:'Οι βάρδιές μου',availability:'Διαθεσιμότητα',requests:'Αιτήματα',employees:'Υπάλληλοι',approvals:'Εγκρίσεις',nextShift:'Επόμενη βάρδια',noNextShift:'Δεν έχεις επόμενη δημοσιευμένη βάρδια',workDay:'Δουλεύω',restDay:'Ρεπό',draft:'Πρόχειρο',published:'Δημοσιευμένο',tapDay:'Πάτα μέρα για λεπτομέρειες',requestSwap:'Ζητώ αλλαγή',chooseColleague:'Διάλεξε συνάδελφο',eligible:'Μπορεί',notEligible:'Δεν μπορεί',reason:'Λόγος (προαιρετικό)',sendRequest:'Αποστολή αιτήματος',pending:'Εκκρεμεί',accept:'Δέχομαι',decline:'Δεν μπορώ',approve:'Εγκρίνω',reject:'Απορρίπτω',cancelRequest:'Ακύρωση αιτήματος',waitingColleague:'Περιμένει συνάδελφο',waitingManager:'Περιμένει προϊστάμενο',approved:'Εγκρίθηκε',rejected:'Απορρίφθηκε',declined:'Απορρίφθηκε από συνάδελφο',cancelled:'Ακυρώθηκε',incoming:'Σου ζητούν αλλαγή',outgoing:'Ζήτησες αλλαγή',noRequests:'Δεν υπάρχουν αιτήματα',pendingAlert:'Έχεις εκκρεμές αίτημα',availabilityHelp:'Πάτα μέρες επόμενου μήνα. Κάθε πάτημα αλλάζει επιλογή.',want:'Θέλω',can:'Μπορώ',preferNot:'Καλύτερα όχι',cannot:'Δεν μπορώ',deadline:'Προθεσμία',availabilityClosed:'Διαθεσιμότητα έκλεισε για αυτόν μήνα',saved:'Αποθηκεύτηκε',addEmployee:'Προσθήκη υπαλλήλου',employeeName:'Όνομα υπαλλήλου',job:'Δουλειά / ρόλος',phone:'Τηλέφωνο (προαιρετικό)',add:'Προσθήκη',newLink:'Νέο link',disable:'Απενεργοποίηση',enable:'Ενεργοποίηση',revoke:'Ανάκληση',disabled:'Ανενεργός',revoked:'Ανακλημένος',active:'Ενεργός',addShift:'Προσθήκη βάρδιας',employee:'Υπάλληλος',date:'Ημερομηνία',startTime:'Έναρξη',endTime:'Λήξη',note:'Σημείωση',publish:'Δημοσίευση',unpublish:'Απόσυρση',publishMonth:'Δημοσίευση μήνα',unpublishMonth:'Απόσυρση μήνα',copyWeek:'Αντιγραφή προηγούμενης εβδομάδας',delete:'Διαγραφή',teamWeek:'Ομάδα εβδομάδας',availabilitySummary:'Διαθεσιμότητα ομάδας',noAvailability:'Δεν δηλώθηκε ακόμα',exportJson:'Εξαγωγή JSON',exportCsv:'Εξαγωγή CSV',hours:'ώρες',beforeAfter:'Ώρες πριν → μετά',checks:'Έλεγχοι',sameJob:'Ίδια δουλειά',noOverlap:'Χωρίς επικάλυψη',rest:'Ξεκούραση 11 ωρών',weekly:'Όριο εβδομάδας',yes:'Ναι',no:'Όχι',gives:'Δίνει',takes:'Παίρνει',shift:'Βάρδια',role:'Ρόλος',manager:'Προϊστάμενος',employeeRole:'Υπάλληλος',unknownLink:'Link δεν ισχύει ή ανακλήθηκε',askNewLink:'Ζήτα νέο link από προϊστάμενο.',serverError:'Server δεν απάντησε. Δοκίμασε ξανά.',duplicate:'Αίτημα υπάρχει ήδη',conflict:'Άλλαξε κάτι ταυτόχρονα. Ανανέωσε.',overlap:'Υπάλληλος έχει ήδη βάρδια τότε',ineligible:'Συνάδελφος δεν μπορεί αυτή βάρδια',markRead:'Σήμανση ως διαβασμένα',noNotifications:'Δεν υπάρχουν ειδοποιήσεις',audit:'Ιστορικό αλλαγών',team:'Ομάδα',currentJob:'Τώρα',newJob:'Νέο πόστο',changeJob:'Αλλαγή πόστου',customJob:'Άλλο πόστο',saveChange:'Αποθήκευση αλλαγής',jobChanged:'Το πόστο άλλαξε',employeeDetails:'Υπάλληλος',kitchen:'Κουζίνα',service:'Service',bar:'Bar',cleaning:'Καθαρισμός',employee_job_changed:'Αλλαγή πόστου',employee_updated:'Στοιχεία ενημερώθηκαν',notifMissing:'Ειδοποιήσεις δεν είναι ενεργές σε αυτή συσκευή',notifEnableHere:'Ενεργοποίηση ειδοποιήσεων σε αυτή συσκευή',notifBlockedHelp:'Μπλοκαρισμένες: Ρυθμίσεις Android → Εφαρμογές → SchichtKlar/Chrome → Ειδοποιήσεις → Ενεργοποίηση. Έλεγξε και Μην ενοχλείτε/ένταση.',notifSound:'Ήχος ειδοποίησης μέσα εφαρμογή',notifMode:'Πώς να έρχονται ειδοποιήσεις σε αυτή συσκευή',notifModeApp:'Μόνο μέσα εφαρμογή',notifModeAppHelp:'Ήχος, banner και καμπανάκι μόνο όταν η εφαρμογή είναι ανοιχτή. Καμία κουρτίνα Android.',notifModeSystem:'Και στην κουρτίνα',notifModeSystemHelp:'Ειδοποίηση Android και όταν η εφαρμογή είναι κλειστή.',notifClosedHelp:'Με «Μόνο μέσα εφαρμογή», αν η εφαρμογή ή η οθόνη είναι κλειστή δεν θα ακουστεί τίποτα μέχρι να ανοίξει η εφαρμογή.',notifModeSaved:'Η επιλογή ειδοποιήσεων αποθηκεύτηκε',soundOn:'Ήχος ενεργός',soundOff:'Ήχος κλειστός',newNotification:'Νέα ειδοποίηση',notifDeviceNote:'Κάθε tablet/κινητό και κάθε ρόλος χρειάζεται δική του ενεργοποίηση.',search:'Αναζήτηση ονόματος',allJobs:'Όλα',showMore:'Περισσότερα',showing:'Εμφανίζονται',staffCount:'υπάλληλοι',ntShiftPublished:'Νέα βάρδια',nbShiftPublished:'Πρόγραμμα ενημερώθηκε',ntSchedulePublished:'Νέο πρόγραμμα',nbSchedulePublished:'Δημοσιεύτηκε πρόγραμμα',ntSwapRequest:'Αίτημα αλλαγής βάρδιας',nbSwapRequest:'Συνάδελφος ζητά αλλαγή',ntSwapAccepted:'Η αλλαγή έγινε δεκτή',nbSwapAccepted:'Περιμένει προϊστάμενο',ntSwapDeclined:'Η αλλαγή απορρίφθηκε',nbSwapDeclined:'Συνάδελφος δεν μπορεί',ntSwapManagerApproval:'Έγκριση αλλαγής',nbSwapManagerApproval:'Αλλαγή βάρδιας περιμένει έγκριση',ntSwapApproved:'Αλλαγή εγκρίθηκε',nbSwapApproved:'Πρόγραμμα ενημερώθηκε',ntSwapRejected:'Αλλαγή απορρίφθηκε',nbSwapRejected:'Πρόγραμμα μένει ίδιο',ntSwapCancelled:'Αλλαγή ακυρώθηκε',nbSwapCancelled:'Αίτημα ακυρώθηκε',ntEmployeeJobChanged:'Αλλαγή πόστου',nbEmployeeJobChanged:'Το πόστο άλλαξε',ntEmployeeUpdated:'Στοιχεία ενημερώθηκαν',nbEmployeeUpdated:'Τα στοιχεία ενημερώθηκαν',ntAvailabilitySaved:'Διαθεσιμότητα δηλώθηκε',nbAvailabilitySaved:'Υπάλληλος δήλωσε διαθεσιμότητα',ntTest:'SchichtKlar',nbTest:'Δοκιμή ειδοποίησης',ntGeneric:'Νέα ειδοποίηση',nbGeneric:'Άνοιξε την εφαρμογή για λεπτομέρειες',swapReasonDifferentJob:'Διαφορετικό πόστο',swapReasonOverlap:'Δουλεύει ήδη εκείνη μέρα/ώρες',swapReasonRest:'Δεν έχει 11 ώρες ξεκούραση',swapReasonWeekly:'Ξεπερνά το όριο εβδομάδας',swapReasonInactive:'Ανενεργός λογαριασμός',swapReasonRevoked:'Ανακλημένος λογαριασμός',live:'Ζωντανά',reconnecting:'Επανασύνδεση…',offlineShort:'Εκτός σύνδεσης',version:'Έκδοση'},
de:{app:'SchichtKlar',pilot:'Pilotversion',loading:'Laden…',error:'Etwas ist schiefgelaufen',retry:'Erneut versuchen',offline:'Offline — letzte gespeicherte Daten',updated:'Aktualisiert',back:'Zurück',close:'Schließen',save:'Speichern',cancel:'Abbrechen',copy:'Kopieren',share:'Teilen',copied:'Kopiert',done:'Erledigt',more:'Mehr',notifications:'Mitteilungen',language:'Sprache',install:'Zum Startbildschirm hinzufügen',installHelp:'Android: Chrome-Menü → App installieren. iPhone: Safari → Teilen → Zum Home-Bildschirm. Auf iPhone funktionieren Mitteilungen nur in installierter App.',enableNotifications:'Mitteilungen aktivieren',testNotification:'Mitteilung testen',notifOn:'Mitteilungen aktiv',notifOff:'Mitteilungen aus',notifDenied:'Mitteilungen vom Handy blockiert',limits:'Pilot für wenige Betriebe. Ohne Lohnabrechnung, Stempeluhr oder Rechtsgarantie.',admin:'Pavlos Verwaltung',shops:'Betriebe',createShop:'Neuer Betrieb',createTest:'Testbetrieb erstellen',managerLink:'Link für Leitung',employeeLink:'Link für Mitarbeiter',sendOnly:'Nur an diese Person senden',noShops:'Noch kein Betrieb',testShop:'TEST',deleteShop:'Betrieb löschen',confirmDelete:'Betriebsnamen genau eingeben',setup:'Betrieb einrichten',setupHelp:'Betriebsname und dein Name. Danach Mitarbeiter hinzufügen.',shopName:'Betriebsname',managerName:'Name der Leitung',weeklyLimit:'Max. Wochenstunden',deadlineDay:'Verfügbarkeitsfrist (Tag)',start:'Starten',confirmName:'Name bestätigen',yourName:'Dein Name',welcome:'Willkommen',today:'Heute',schedule:'Dienstplan',myShifts:'Meine Schichten',availability:'Verfügbarkeit',requests:'Anfragen',employees:'Mitarbeiter',approvals:'Genehmigungen',nextShift:'Nächste Schicht',noNextShift:'Keine nächste veröffentlichte Schicht',workDay:'Arbeit',restDay:'Frei',draft:'Entwurf',published:'Veröffentlicht',tapDay:'Tag antippen für Details',requestSwap:'Tausch anfragen',chooseColleague:'Kollegen wählen',eligible:'Kann',notEligible:'Kann nicht',reason:'Grund (optional)',sendRequest:'Anfrage senden',pending:'Offen',accept:'Annehmen',decline:'Kann nicht',approve:'Genehmigen',reject:'Ablehnen',cancelRequest:'Anfrage stornieren',waitingColleague:'Wartet auf Kollegen',waitingManager:'Wartet auf Leitung',approved:'Genehmigt',rejected:'Abgelehnt',declined:'Von Kollegen abgelehnt',cancelled:'Storniert',incoming:'Tausch für dich',outgoing:'Von dir angefragt',noRequests:'Keine Anfragen',pendingAlert:'Offene Anfrage',availabilityHelp:'Tage nächsten Monat antippen. Jeder Tipp ändert Auswahl.',want:'Möchte',can:'Kann',preferNot:'Lieber nicht',cannot:'Kann nicht',deadline:'Frist',availabilityClosed:'Verfügbarkeit geschlossen',saved:'Gespeichert',addEmployee:'Mitarbeiter hinzufügen',employeeName:'Name Mitarbeiter',job:'Aufgabe / Rolle',phone:'Telefon (optional)',add:'Hinzufügen',newLink:'Neuer Link',disable:'Deaktivieren',enable:'Aktivieren',revoke:'Widerrufen',disabled:'Inaktiv',revoked:'Widerrufen',active:'Aktiv',addShift:'Schicht hinzufügen',employee:'Mitarbeiter',date:'Datum',startTime:'Beginn',endTime:'Ende',note:'Notiz',publish:'Veröffentlichen',unpublish:'Zurücknehmen',publishMonth:'Monat veröffentlichen',unpublishMonth:'Monat zurücknehmen',copyWeek:'Vorwoche kopieren',delete:'Löschen',teamWeek:'Teamwoche',availabilitySummary:'Verfügbarkeit Team',noAvailability:'Noch nichts angegeben',exportJson:'JSON exportieren',exportCsv:'CSV exportieren',hours:'Stunden',beforeAfter:'Stunden vorher → nachher',checks:'Prüfungen',sameJob:'Gleiche Aufgabe',noOverlap:'Keine Überschneidung',rest:'11 Stunden Ruhe',weekly:'Wochenlimit',yes:'Ja',no:'Nein',gives:'Gibt ab',takes:'Übernimmt',shift:'Schicht',role:'Rolle',manager:'Leitung',employeeRole:'Mitarbeiter',unknownLink:'Link ungültig oder widerrufen',askNewLink:'Neuen Link von Leitung anfordern.',serverError:'Server antwortet nicht. Erneut versuchen.',duplicate:'Anfrage existiert bereits',conflict:'Gleichzeitig geändert. Aktualisieren.',overlap:'Mitarbeiter hat dann schon Schicht',ineligible:'Kollege kann diese Schicht nicht',markRead:'Als gelesen markieren',noNotifications:'Keine Mitteilungen',audit:'Änderungsverlauf',team:'Team',currentJob:'Aktuell',newJob:'Neue Aufgabe',changeJob:'Aufgabe ändern',customJob:'Andere Aufgabe',saveChange:'Änderung speichern',jobChanged:'Aufgabe geändert',employeeDetails:'Mitarbeiter',kitchen:'Küche',service:'Service',bar:'Bar',cleaning:'Reinigung',employee_job_changed:'Aufgabe geändert',employee_updated:'Daten aktualisiert',notifMissing:'Mitteilungen sind auf diesem Gerät nicht aktiv',notifEnableHere:'Mitteilungen auf diesem Gerät aktivieren',notifBlockedHelp:'Blockiert: Android-Einstellungen → Apps → SchichtKlar/Chrome → Mitteilungen → Aktivieren. Auch Nicht stören/Lautstärke prüfen.',notifSound:'Mitteilungston in der App',notifMode:'Wie Mitteilungen auf diesem Gerät ankommen',notifModeApp:'Nur in der App',notifModeAppHelp:'Ton, Banner und Glocke nur bei geöffneter App. Kein Android-Vorhang.',notifModeSystem:'Auch im Android-Vorhang',notifModeSystemHelp:'Android-Mitteilung auch bei geschlossener App.',notifClosedHelp:'Bei „Nur in der App“ ertönt bei geschlossener App oder ausgeschaltetem Bildschirm nichts, bis die App geöffnet wird.',notifModeSaved:'Mitteilungswahl gespeichert',soundOn:'Ton aktiv',soundOff:'Ton aus',newNotification:'Neue Mitteilung',notifDeviceNote:'Jedes Tablet/Handy und jede Rolle braucht eigene Aktivierung.',search:'Name suchen',allJobs:'Alle',showMore:'Mehr anzeigen',showing:'Angezeigt',staffCount:'Mitarbeiter',ntShiftPublished:'Neue Schicht',nbShiftPublished:'Dienstplan aktualisiert',ntSchedulePublished:'Neuer Dienstplan',nbSchedulePublished:'Dienstplan veröffentlicht',ntSwapRequest:'Schichttausch-Anfrage',nbSwapRequest:'Kollege fragt Tausch an',ntSwapAccepted:'Tausch angenommen',nbSwapAccepted:'Wartet auf Leitung',ntSwapDeclined:'Tausch abgelehnt',nbSwapDeclined:'Kollege kann nicht',ntSwapManagerApproval:'Tausch genehmigen',nbSwapManagerApproval:'Schichttausch wartet auf Genehmigung',ntSwapApproved:'Tausch genehmigt',nbSwapApproved:'Dienstplan aktualisiert',ntSwapRejected:'Tausch abgelehnt',nbSwapRejected:'Dienstplan bleibt gleich',ntSwapCancelled:'Tausch storniert',nbSwapCancelled:'Anfrage storniert',ntEmployeeJobChanged:'Aufgabe geändert',nbEmployeeJobChanged:'Neue Aufgabe gespeichert',ntEmployeeUpdated:'Daten aktualisiert',nbEmployeeUpdated:'Daten wurden aktualisiert',ntAvailabilitySaved:'Verfügbarkeit angegeben',nbAvailabilitySaved:'Mitarbeiter hat Verfügbarkeit angegeben',ntTest:'SchichtKlar',nbTest:'Testbenachrichtigung',ntGeneric:'Neue Mitteilung',nbGeneric:'App für Details öffnen',swapReasonDifferentJob:'Andere Aufgabe',swapReasonOverlap:'Arbeitet an diesem Tag zu dieser Zeit bereits',swapReasonRest:'Keine 11 Stunden Ruhe',swapReasonWeekly:'Wochenlimit würde überschritten',swapReasonInactive:'Konto inaktiv',swapReasonRevoked:'Konto widerrufen',live:'Live',reconnecting:'Verbindung wird wiederhergestellt…',offlineShort:'Offline',version:'Version'},
en:{app:'SchichtKlar',pilot:'Pilot version',loading:'Loading…',error:'Something went wrong',retry:'Try again',offline:'Offline — showing last saved data',updated:'Updated',back:'Back',close:'Close',save:'Save',cancel:'Cancel',copy:'Copy',share:'Share',copied:'Copied',done:'Done',more:'More',notifications:'Notifications',language:'Language',install:'Install on home screen',installHelp:'Android: Chrome menu → Install app. iPhone: Safari → Share → Add to Home Screen. On iPhone notifications work only from installed app.',enableNotifications:'Enable notifications',testNotification:'Test notification',notifOn:'Notifications on',notifOff:'Notifications off',notifDenied:'Notifications blocked by phone',limits:'Pilot for a few businesses. No payroll, clock-in, or legal schedule guarantee.',admin:'Pavlos admin',shops:'Businesses',createShop:'New business',createTest:'Create test business',managerLink:'Manager link',employeeLink:'Employee link',sendOnly:'Send only to this person',noShops:'No business yet',testShop:'TEST',deleteShop:'Delete business',confirmDelete:'Type business name exactly to delete',setup:'Set up business',setupHelp:'Business name and your name. Then add employees.',shopName:'Business name',managerName:'Manager name',weeklyLimit:'Maximum weekly hours',deadlineDay:'Availability deadline (day)',start:'Start',confirmName:'Confirm name',yourName:'Your name',welcome:'Welcome',today:'Today',schedule:'Schedule',myShifts:'My shifts',availability:'Availability',requests:'Requests',employees:'Employees',approvals:'Approvals',nextShift:'Next shift',noNextShift:'No next published shift',workDay:'Work',restDay:'Day off',draft:'Draft',published:'Published',tapDay:'Tap a day for details',requestSwap:'Request swap',chooseColleague:'Choose colleague',eligible:'Can',notEligible:'Cannot take',reason:'Reason (optional)',sendRequest:'Send request',pending:'Pending',accept:'Accept',decline:'Cannot',approve:'Approve',reject:'Reject',cancelRequest:'Cancel request',waitingColleague:'Waiting for colleague',waitingManager:'Waiting for manager',approved:'Approved',rejected:'Rejected',declined:'Declined by colleague',cancelled:'Cancelled',incoming:'Swap asked of you',outgoing:'You requested',noRequests:'No requests',pendingAlert:'You have a pending request',availabilityHelp:'Tap days next month. Each tap changes choice.',want:'Want',can:'Can',preferNot:'Prefer not',cannot:'Cannot',deadline:'Deadline',availabilityClosed:'Availability closed for this month',saved:'Saved',addEmployee:'Add employee',employeeName:'Employee name',job:'Job / role',phone:'Phone (optional)',add:'Add',newLink:'New link',disable:'Disable',enable:'Enable',revoke:'Revoke',disabled:'Disabled',revoked:'Revoked',active:'Active',addShift:'Add shift',employee:'Employee',date:'Date',startTime:'Start',endTime:'End',note:'Note',publish:'Publish',unpublish:'Unpublish',publishMonth:'Publish month',unpublishMonth:'Unpublish month',copyWeek:'Copy previous week',delete:'Delete',teamWeek:'Team week',availabilitySummary:'Team availability',noAvailability:'Nothing submitted yet',exportJson:'Export JSON',exportCsv:'Export CSV',hours:'hours',beforeAfter:'Hours before → after',checks:'Checks',sameJob:'Same job',noOverlap:'No overlap',rest:'11-hour rest',weekly:'Weekly limit',yes:'Yes',no:'No',gives:'Gives',takes:'Takes',shift:'Shift',role:'Role',manager:'Manager',employeeRole:'Employee',unknownLink:'Link invalid or revoked',askNewLink:'Ask manager for a new link.',serverError:'Server did not respond. Try again.',duplicate:'Request already exists',conflict:'Changed at same time. Refresh.',overlap:'Employee already has a shift then',ineligible:'Colleague cannot take this shift',markRead:'Mark read',noNotifications:'No notifications',audit:'Change history',team:'Team',currentJob:'Current',newJob:'New job',changeJob:'Change job',customJob:'Other job',saveChange:'Save change',jobChanged:'Job changed',employeeDetails:'Employee',kitchen:'Kitchen',service:'Service',bar:'Bar',cleaning:'Cleaning',employee_job_changed:'Job changed',employee_updated:'Details updated',notifMissing:'Notifications are not enabled on this device',notifEnableHere:'Enable notifications on this device',notifBlockedHelp:'Blocked: Android Settings → Apps → SchichtKlar/Chrome → Notifications → Enable. Also check Do Not Disturb/volume.',notifSound:'In-app notification sound',notifMode:'How notifications arrive on this device',notifModeApp:'Only inside the app',notifModeAppHelp:'Sound, banner and bell only while the app is open. No Android shade.',notifModeSystem:'Also in Android shade',notifModeSystemHelp:'Android notification even when the app is closed.',notifClosedHelp:'With “Only inside the app”, nothing sounds while the app or screen is closed until the app is opened.',notifModeSaved:'Notification choice saved',soundOn:'Sound on',soundOff:'Sound off',newNotification:'New notification',notifDeviceNote:'Each tablet/phone and each role needs its own activation.',search:'Search name',allJobs:'All',showMore:'Show more',showing:'Showing',staffCount:'staff',ntShiftPublished:'New shift',nbShiftPublished:'Schedule updated',ntSchedulePublished:'New schedule',nbSchedulePublished:'Schedule published',ntSwapRequest:'Shift swap request',nbSwapRequest:'A colleague asks to swap',ntSwapAccepted:'Swap accepted',nbSwapAccepted:'Waiting for manager',ntSwapDeclined:'Swap declined',nbSwapDeclined:'Colleague cannot take it',ntSwapManagerApproval:'Approve swap',nbSwapManagerApproval:'Shift swap waiting for approval',ntSwapApproved:'Swap approved',nbSwapApproved:'Schedule updated',ntSwapRejected:'Swap rejected',nbSwapRejected:'Schedule unchanged',ntSwapCancelled:'Swap cancelled',nbSwapCancelled:'Request cancelled',ntEmployeeJobChanged:'Job changed',nbEmployeeJobChanged:'New job saved',ntEmployeeUpdated:'Details updated',nbEmployeeUpdated:'Details were updated',ntAvailabilitySaved:'Availability submitted',nbAvailabilitySaved:'Employee submitted availability',ntTest:'SchichtKlar',nbTest:'Notification test',ntGeneric:'New notification',nbGeneric:'Open the app for details',swapReasonDifferentJob:'Different job',swapReasonOverlap:'Already works that day/time',swapReasonRest:'Less than 11 hours rest',swapReasonWeekly:'Would exceed weekly limit',swapReasonInactive:'Inactive account',swapReasonRevoked:'Revoked account',live:'Live',reconnecting:'Reconnecting…',offlineShort:'Offline',version:'Version'},
ru:{app:'SchichtKlar',pilot:'Пилотная версия',loading:'Загрузка…',error:'Что-то пошло не так',retry:'Повторить',offline:'Нет сети — последние сохранённые данные',updated:'Обновлено',back:'Назад',close:'Закрыть',save:'Сохранить',cancel:'Отмена',copy:'Копировать',share:'Поделиться',copied:'Скопировано',done:'Готово',more:'Ещё',notifications:'Уведомления',language:'Язык',install:'Установить на главный экран',installHelp:'Android: меню Chrome → Установить приложение. iPhone: Safari → Поделиться → На экран Домой. На iPhone уведомления только из установленного приложения.',enableNotifications:'Включить уведомления',testNotification:'Тест уведомления',notifOn:'Уведомления включены',notifOff:'Уведомления выключены',notifDenied:'Уведомления заблокированы телефоном',limits:'Пилот для немногих предприятий. Без зарплаты, учёта прихода и юридической гарантии.',admin:'Управление Павлоса',shops:'Предприятия',createShop:'Новое предприятие',createTest:'Создать тест',managerLink:'Ссылка руководителя',employeeLink:'Ссылка сотрудника',sendOnly:'Отправлять только этому человеку',noShops:'Предприятия пока нет',testShop:'ТЕСТ',deleteShop:'Удалить предприятие',confirmDelete:'Введите точное название для удаления',setup:'Настройка предприятия',setupHelp:'Название и ваше имя. Затем добавьте сотрудников.',shopName:'Название предприятия',managerName:'Имя руководителя',weeklyLimit:'Макс. часов в неделю',deadlineDay:'Срок доступности (день)',start:'Начать',confirmName:'Подтвердить имя',yourName:'Ваше имя',welcome:'Добро пожаловать',today:'Сегодня',schedule:'График',myShifts:'Мои смены',availability:'Доступность',requests:'Запросы',employees:'Сотрудники',approvals:'Одобрения',nextShift:'Следующая смена',noNextShift:'Нет следующей опубликованной смены',workDay:'Работа',restDay:'Выходной',draft:'Черновик',published:'Опубликовано',tapDay:'Нажмите день для деталей',requestSwap:'Запросить обмен',chooseColleague:'Выбрать коллегу',eligible:'Может',notEligible:'Не может',reason:'Причина (необязательно)',sendRequest:'Отправить запрос',pending:'Ожидает',accept:'Принять',decline:'Не могу',approve:'Одобрить',reject:'Отклонить',cancelRequest:'Отменить запрос',waitingColleague:'Ждёт коллегу',waitingManager:'Ждёт руководителя',approved:'Одобрено',rejected:'Отклонено',declined:'Коллега отклонил',cancelled:'Отменено',incoming:'Вас просят об обмене',outgoing:'Вы запросили',noRequests:'Запросов нет',pendingAlert:'Есть ожидающий запрос',availabilityHelp:'Нажимайте дни следующего месяца. Каждое нажатие меняет выбор.',want:'Хочу',can:'Могу',preferNot:'Лучше нет',cannot:'Не могу',deadline:'Срок',availabilityClosed:'Доступность закрыта',saved:'Сохранено',addEmployee:'Добавить сотрудника',employeeName:'Имя сотрудника',job:'Работа / роль',phone:'Телефон (необязательно)',add:'Добавить',newLink:'Новая ссылка',disable:'Отключить',enable:'Включить',revoke:'Отозвать',disabled:'Отключён',revoked:'Отозван',active:'Активен',addShift:'Добавить смену',employee:'Сотрудник',date:'Дата',startTime:'Начало',endTime:'Конец',note:'Примечание',publish:'Опубликовать',unpublish:'Снять публикацию',publishMonth:'Опубликовать месяц',unpublishMonth:'Снять месяц',copyWeek:'Копировать прошлую неделю',delete:'Удалить',teamWeek:'Неделя команды',availabilitySummary:'Доступность команды',noAvailability:'Пока ничего не указано',exportJson:'Экспорт JSON',exportCsv:'Экспорт CSV',hours:'часов',beforeAfter:'Часы до → после',checks:'Проверки',sameJob:'Та же работа',noOverlap:'Без пересечения',rest:'Отдых 11 часов',weekly:'Лимит недели',yes:'Да',no:'Нет',gives:'Отдаёт',takes:'Берёт',shift:'Смена',role:'Роль',manager:'Руководитель',employeeRole:'Сотрудник',unknownLink:'Ссылка недействительна или отозвана',askNewLink:'Попросите новую ссылку у руководителя.',serverError:'Сервер не ответил. Повторите.',duplicate:'Запрос уже существует',conflict:'Изменилось одновременно. Обновите.',overlap:'У сотрудника уже есть смена',ineligible:'Коллега не может взять смену',markRead:'Отметить прочитанными',noNotifications:'Уведомлений нет',audit:'История изменений',team:'Команда',currentJob:'Сейчас',newJob:'Новая должность',changeJob:'Изменить должность',customJob:'Другая должность',saveChange:'Сохранить изменение',jobChanged:'Должность изменена',employeeDetails:'Сотрудник',kitchen:'Кухня',service:'Service',bar:'Bar',cleaning:'Уборка',employee_job_changed:'Должность изменена',employee_updated:'Данные обновлены',notifMissing:'Уведомления не включены на этом устройстве',notifEnableHere:'Включить уведомления на этом устройстве',notifBlockedHelp:'Заблокировано: Настройки Android → Приложения → SchichtKlar/Chrome → Уведомления → Включить. Проверьте Не беспокоить/громкость.',notifSound:'Звук уведомления в приложении',notifMode:'Как уведомления приходят на это устройство',notifModeApp:'Только внутри приложения',notifModeAppHelp:'Звук, баннер и колокольчик только при открытом приложении. Без шторки Android.',notifModeSystem:'Также в шторке Android',notifModeSystemHelp:'Уведомление Android даже при закрытом приложении.',notifClosedHelp:'При режиме «Только внутри приложения» при закрытом приложении или экране звука не будет, пока приложение не откроют.',notifModeSaved:'Выбор уведомлений сохранён',soundOn:'Звук включён',soundOff:'Звук выключен',newNotification:'Новое уведомление',notifDeviceNote:'Каждый планшет/телефон и каждая роль требует отдельной активации.',search:'Поиск по имени',allJobs:'Все',showMore:'Показать ещё',showing:'Показано',staffCount:'сотрудников',ntShiftPublished:'Новая смена',nbShiftPublished:'График обновлён',ntSchedulePublished:'Новый график',nbSchedulePublished:'График опубликован',ntSwapRequest:'Запрос обмена смены',nbSwapRequest:'Коллега просит обмен',ntSwapAccepted:'Обмен принят',nbSwapAccepted:'Ждёт руководителя',ntSwapDeclined:'Обмен отклонён',nbSwapDeclined:'Коллега не может',ntSwapManagerApproval:'Одобрить обмен',nbSwapManagerApproval:'Обмен ждёт одобрения',ntSwapApproved:'Обмен одобрен',nbSwapApproved:'График обновлён',ntSwapRejected:'Обмен отклонён',nbSwapRejected:'График без изменений',ntSwapCancelled:'Обмен отменён',nbSwapCancelled:'Запрос отменён',ntEmployeeJobChanged:'Должность изменена',nbEmployeeJobChanged:'Новая должность сохранена',ntEmployeeUpdated:'Данные обновлены',nbEmployeeUpdated:'Данные были обновлены',ntAvailabilitySaved:'Доступность указана',nbAvailabilitySaved:'Сотрудник указал доступность',ntTest:'SchichtKlar',nbTest:'Тест уведомления',ntGeneric:'Новое уведомление',nbGeneric:'Откройте приложение для деталей',swapReasonDifferentJob:'Другая должность',swapReasonOverlap:'Уже работает в этот день/время',swapReasonRest:'Меньше 11 часов отдыха',swapReasonWeekly:'Превысит недельный лимит',swapReasonInactive:'Неактивный аккаунт',swapReasonRevoked:'Отозванный аккаунт',live:'В сети',reconnecting:'Переподключение…',offlineShort:'Нет сети',version:'Версия'}
};
let lang=localStorage.getItem('sk-lang')||'el'; if(!LANGS.includes(lang))lang='el';
const t=k=>(T[lang]&&T[lang][k])||T.el[k]||k;
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pathRole=location.pathname.includes('admin')?'admin':location.pathname.includes('manager')?'manager':'employee';
$('#manifest').href=`/manifest-${pathRole}.json`;
const params=new URLSearchParams(location.search);
let token=params.get('k')||localStorage.getItem('sk-token-'+pathRole)||'';
if(params.get('k')){localStorage.setItem('sk-token-'+pathRole,token); history.replaceState({app:true,root:true,screen:'home'},'',location.pathname+(params.get('screen')?`?screen=${encodeURIComponent(params.get('screen'))}${params.get('swap')?'&swap='+encodeURIComponent(params.get('swap')):''}`:''));}
let state=null,vapid='',staleAt=0,screen='home',screenParams={},monthCursor=monthOf(todayStr()),availMonth=nextMonth(monthOf(todayStr())),availDraft=null,weekCursor=weekStart(todayStr()),deferredInstall=null;
let navStack=[{screen:'home',params:{}}],sheetOpen=false,suppressPop=false,pushState='unknown',knownNotifIds=null,soundOn=localStorage.getItem('sk-sound')!=='0',audioCtx=null,pollTimer=null;
let notifMode=localStorage.getItem('sk-notif-mode-'+pathRole)==='system'?'system':'app',bannerQueue=[],activeBanner=null,bannerTimer=null,dismissedNotifIds=new Set(),notifModeSyncKey='',notifModeSyncPromise=null;
let lastServerOkAt=0,lastServerFailAt=0,liveTimer=null;
function liveStatus(now=Date.now()){if(!navigator.onLine)return'offline';if(lastServerOkAt&&lastServerFailAt<=lastServerOkAt&&now-lastServerOkAt<=45000)return'live';if(lastServerOkAt&&now-lastServerOkAt>120000)return'offline';return'reconnecting';}
function liveLabel(status=liveStatus()){return t(status==='live'?'live':status==='offline'?'offlineShort':'reconnecting');}
function updateLiveIndicator(){const el=document.querySelector('[data-live-status]');if(!el)return;const status=liveStatus();el.className='liveStatus '+status;el.innerHTML=`<span class="liveDot" aria-hidden="true"></span>${esc(liveLabel(status))}`;}
function markServerOk(){lastServerOkAt=Date.now();updateLiveIndicator();}
function markServerFail(){lastServerFailAt=Date.now();updateLiveIndicator();}
function todayStr(){const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;}
function monthOf(d){return d.slice(0,7);} function nextMonth(m){let[y,mo]=m.split('-').map(Number);return mo===12?`${y+1}-01`:`${y}-${String(mo+1).padStart(2,'0')}`;}
function prevMonth(m){let[y,mo]=m.split('-').map(Number);return mo===1?`${y-1}-12`:`${y}-${String(mo-1).padStart(2,'0')}`;}
function addDays(d,n){const x=new Date(d+'T12:00:00Z');x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10);}
function weekStart(d){const x=new Date(d+'T12:00:00Z');x.setUTCDate(x.getUTCDate()-((x.getUTCDay()+6)%7));return x.toISOString().slice(0,10);}
function fmtDate(d,opts={weekday:'short',day:'numeric',month:'short'}){return new Intl.DateTimeFormat(lang==='el'?'el-GR':lang==='de'?'de-DE':lang==='ru'?'ru-RU':'en-GB',{...opts,timeZone:'UTC'}).format(new Date(d+'T12:00:00Z'));}
function fmtMonth(m){return new Intl.DateTimeFormat(lang==='el'?'el-GR':lang==='de'?'de-DE':lang==='ru'?'ru-RU':'en-GB',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(m+'-01T12:00:00Z'));}
function toast(msg){const el=$('#toast');el.textContent=msg;el.classList.add('show');clearTimeout(toast._t);toast._t=setTimeout(()=>el.classList.remove('show'),2600); if(navigator.vibrate)navigator.vibrate(12);}
function unlockAudio(){try{audioCtx=audioCtx||new (window.AudioContext||window.webkitAudioContext)();if(audioCtx.state==='suspended')audioCtx.resume();}catch{}}
document.addEventListener('pointerdown',unlockAudio,{passive:true});
function playNotifSound(){if(!soundOn)return;unlockAudio();if(!audioCtx)return;try{const t0=audioCtx.currentTime;[880,1174].forEach((f,i)=>{const o=audioCtx.createOscillator(),g=audioCtx.createGain();o.type='sine';o.frequency.value=f;g.gain.setValueAtTime(.0001,t0+i*.16);g.gain.exponentialRampToValueAtTime(.22,t0+i*.16+.02);g.gain.exponentialRampToValueAtTime(.0001,t0+i*.16+.34);o.connect(g).connect(audioCtx.destination);o.start(t0+i*.16);o.stop(t0+i*.16+.36);});}catch{} if(navigator.vibrate)navigator.vibrate([180,80,180]);}
const NOTIF_TEXT={shift_published:['ntShiftPublished','nbShiftPublished'],schedule_published:['ntSchedulePublished','nbSchedulePublished'],swap_request:['ntSwapRequest','nbSwapRequest'],swap_accepted:['ntSwapAccepted','nbSwapAccepted'],swap_declined:['ntSwapDeclined','nbSwapDeclined'],swap_manager_approval:['ntSwapManagerApproval','nbSwapManagerApproval'],swap_approved:['ntSwapApproved','nbSwapApproved'],swap_rejected:['ntSwapRejected','nbSwapRejected'],swap_cancelled:['ntSwapCancelled','nbSwapCancelled'],employee_job_changed:['ntEmployeeJobChanged','nbEmployeeJobChanged'],employee_updated:['ntEmployeeUpdated','nbEmployeeUpdated'],availability_saved:['ntAvailabilitySaved','nbAvailabilitySaved'],test:['ntTest','nbTest']};
function notificationText(n){const d=n?.data||{},keys=NOTIF_TEXT[n?.type]||['ntGeneric','nbGeneric'];const names=d.fromName&&d.toName?`${d.fromName} → ${d.toName}`:(d.employeeName||d.fromName||d.toName||'');const when=[d.date?fmtDate(d.date):'',d.start&&d.end?`${d.start}–${d.end}`:''].filter(Boolean).join(' · ');const job=d.job||d.role||'';let detail='';if(n?.type==='shift_published')detail=[when,jobLabel(job)].filter(Boolean).join(' · ');else if(n?.type==='schedule_published')detail=[d.month?fmtMonth(d.month):'',d.count?`${d.count} ${t('shift')}`:''].filter(Boolean).join(' · ');else if(String(n?.type||'').startsWith('swap_'))detail=[names,when,jobLabel(job)].filter(Boolean).join(' · ');else if(n?.type==='employee_job_changed')detail=[names,d.oldJob||d.newJob?`${jobLabel(d.oldJob)} → ${jobLabel(d.newJob)}`:''].filter(Boolean).join(' · ');else if(n?.type==='availability_saved')detail=[names,d.month?fmtMonth(d.month):''].filter(Boolean).join(' · ');else detail=[names,when,jobLabel(job),d.month?fmtMonth(d.month):''].filter(Boolean).join(' · ');return{title:t(keys[0]),body:detail||t(keys[1])};}
function openNotification(n){try{const u=new URL(n?.url||'',location.origin),wanted=u.searchParams.get('screen');if(wanted&&['requests','schedule','employees','availability','more'].includes(wanted)){navigate(wanted,{swap:u.searchParams.get('swap')||''});return;}if(n?.type==='shift_published'||n?.type==='schedule_published'||n?.type==='swap_approved'){navigate('home');return;}}catch{}notificationsSheet();}
function notifBannerHtml(){
  if(!activeBanner)return '';
  const text=notificationText(activeBanner);
  return `<div class="notifBanner" role="alert"><button class="notifBannerMain" type="button" data-notif-open aria-label="${esc(text.title)}"><span>🔔</span><span><b>${esc(text.title)}</b><small>${esc(text.body)}</small></span><span>›</span></button><button class="notifBannerClose" type="button" data-notif-close aria-label="${esc(t('close'))}">×</button></div>`;
}
function activateNextBanner(){
  if(activeBanner||!bannerQueue.length||sheetOpen||['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName))return;
  activeBanner=bannerQueue.shift();
  playNotifSound();
  clearTimeout(bannerTimer);
  bannerTimer=setTimeout(()=>dismissActiveBanner(false),6000);
}
function enqueueNotifications(list){
  let added=false;
  for(const n of list||[]){
    if(!n?.id||dismissedNotifIds.has(n.id)||activeBanner?.id===n.id||bannerQueue.some(x=>x.id===n.id))continue;
    bannerQueue.push(n);added=true;
  }
  if(added)activateNextBanner();
  return added;
}
function dismissActiveBanner(open=false){
  if(!activeBanner)return;
  const current=activeBanner;
  dismissedNotifIds.add(current.id);
  activeBanner=null;
  clearTimeout(bannerTimer);bannerTimer=null;
  activateNextBanner();
  if(open)openNotification(current);
  else if(state&&!sheetOpen)render();
}
async function currentPushSubscription(){
  if(!('serviceWorker' in navigator)||!('PushManager' in window))return null;
  try{const reg=await navigator.serviceWorker.ready;return await reg.pushManager.getSubscription();}catch{return null;}
}
async function syncNotificationMode(){
  if(!state||state.role==='admin')return true;
  const key=(state.me?.id||pathRole)+':'+notifMode;
  if(notifModeSyncKey===key&&notifModeSyncPromise)return notifModeSyncPromise;
  notifModeSyncKey=key;
  notifModeSyncPromise=(async()=>{
    try{
      const sub=await currentPushSubscription();
      if(notifMode==='app'){
        pushState='app';
        if(sub?.endpoint)await api('/api/unsubscribe',{method:'POST',body:JSON.stringify({endpoint:sub.endpoint})});
        return true;
      }
      if(!('serviceWorker' in navigator)||!('PushManager' in window)||!('Notification' in window))pushState='unsupported';
      else if(Notification.permission==='denied')pushState='blocked';
      else if(Notification.permission!=='granted'||!sub)pushState='missing';
      else{
        await api('/api/subscribe',{method:'POST',body:JSON.stringify({sub:sub.toJSON(),lang})});
        pushState='enabled';
      }
      return true;
    }catch{
      notifModeSyncKey='';
      if(notifMode==='app')pushState='app';
      return false;
    }
  })();
  return notifModeSyncPromise;
}
async function refreshPushState(renderAfter=false){
  await syncNotificationMode();
  if(renderAfter&&state&&!sheetOpen)render();
  return pushState;
}
function pushStatusHtml(){
  const system=notifMode==='system',blocked=system&&pushState==='blocked',enabled=system&&pushState==='enabled';
  const status=!system?'🔔 '+esc(t('notifModeApp')):enabled?'✅ '+esc(t('notifOn')):blocked?'⛔ '+esc(t('notifDenied')):'🔔 '+esc(t('notifMissing'));
  return `<div class="pushStatus ${enabled||!system?'ok':blocked?'bad':'warn'}"><b>${status}</b>
  <p class="muted"><b>${esc(t('notifMode'))}</b></p>
  <div class="notifModeChoices">
    <button class="notifModeChoice ${!system?'selected':''}" type="button" data-action="notifModeApp" aria-pressed="${!system}"><b>${esc(t('notifModeApp'))}</b><small>${esc(t('notifModeAppHelp'))}</small></button>
    <button class="notifModeChoice ${system?'selected':''}" type="button" data-action="notifModeSystem" aria-pressed="${system}"><b>${esc(t('notifModeSystem'))}</b><small>${esc(t('notifModeSystemHelp'))}</small></button>
  </div>
  <p class="muted">${esc(t('notifClosedHelp'))}</p><p class="muted">${esc(t('notifDeviceNote'))}</p>${blocked?`<p class="muted">${esc(t('notifBlockedHelp'))}</p>`:''}
  <div class="btnRow"><button class="btn secondary" data-action="testNotification">${esc(t('testNotification'))}</button><button class="btn secondary" data-action="toggleSound">${soundOn?'🔊 '+esc(t('soundOn')):'🔇 '+esc(t('soundOff'))} · ${esc(t('notifSound'))}</button></div></div>`;
}
async function api(path,opts={}){
  const r=await fetch(path,{...opts,headers:{'content-type':'application/json','x-token':token,...(opts.headers||{})}});
  const data=await r.json().catch(()=>({}));
  if(!r.ok)throw Object.assign(new Error(data.error||'server'),{code:data.error,status:r.status});
  return data;
}
async function loadState(keepScreen=true){
  try{
    const data=await api('/api/state'); state=data.state; vapid=data.vapidPublicKey||vapid; staleAt=0; markServerOk();
    localStorage.setItem('sk-cache-'+pathRole,JSON.stringify({state,vapid,at:Date.now()}));
    if(knownNotifIds===null)knownNotifIds=new Set((state.notifications||[]).map(n=>n.id));
    if(state.me?.lang&&LANGS.includes(state.me.lang)&&!localStorage.getItem('sk-lang-chosen')){lang=state.me.lang;localStorage.setItem('sk-lang',lang);}
    refreshPushState(false);
  }catch(e){ markServerFail();
    const cached=JSON.parse(localStorage.getItem('sk-cache-'+pathRole)||'null');
    if(cached&&e.status!==401&&e.status!==403){state=cached.state;vapid=cached.vapid||'';staleAt=cached.at;}
    else throw e;
  }
  render();
}
async function pollNotifications(){
  if(!state||document.visibilityState!=='visible')return;
  try{const data=await api('/api/state');const fresh=data.state;const news=state.role==='admin'?[]:(fresh.notifications||[]).filter(n=>knownNotifIds&&!knownNotifIds.has(n.id));
    (fresh.notifications||[]).forEach(n=>knownNotifIds.add(n.id));
    if(news.length)enqueueNotifications([...news].reverse());
    const editing=sheetOpen||['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName);
    state=fresh;vapid=data.vapidPublicKey||vapid;staleAt=0;markServerOk();localStorage.setItem('sk-cache-'+pathRole,JSON.stringify({state,vapid,at:Date.now()}));
    if(!editing)render();else updateLiveIndicator();
  }catch{markServerFail();}
}
async function doAction(action,payload={},btn){
  if(btn){btn.disabled=true;btn.dataset.old=btn.textContent;btn.textContent='…';}
  try{
    const result=await api('/api/action',{method:'POST',body:JSON.stringify({action,...payload,idempotencyKey:crypto.randomUUID?crypto.randomUUID():String(Date.now()+Math.random())})});
    await loadState(); return result.result;
  }catch(e){
    const msg=e.code==='duplicate_swap'?t('duplicate'):e.code==='conflict'||e.code==='request_in_progress'?t('conflict'):e.code==='shift_overlap'?t('overlap'):e.code==='colleague_ineligible'?t('ineligible'):t('serverError');
    toast(msg); if(btn){btn.disabled=false;btn.textContent=btn.dataset.old||'';} throw e;
  }
}
function navigate(next,params={},replace=false){
  if(next===screen&&!replace&&!Object.keys(params).length)return;
  screen=next;screenParams=params;
  const entry={screen,params};
  if(replace){navStack[navStack.length-1]=entry;history.replaceState({app:true,depth:navStack.length,...entry},'',location.pathname);}
  else{navStack.push(entry);history.pushState({app:true,depth:navStack.length,...entry},'',location.pathname);}
  render();window.scrollTo({top:0,behavior:'smooth'});
}
function goBack(){
  if(sheetOpen){history.back();return;}
  if(navStack.length>1)history.back(); else if(screen!=='home')navigate('home',{},true);
}
window.addEventListener('popstate',e=>{
  if(suppressPop){suppressPop=false;return;}
  if(sheetOpen){closeSheet(false);return;}
  const st=e.state;
  if(st&&st.app&&st.screen){
    const depth=st.depth||1; navStack=navStack.slice(0,Math.max(1,depth));
    if(!navStack.length||navStack[navStack.length-1].screen!==st.screen)navStack.push({screen:st.screen,params:st.params||{}});
    screen=st.screen;screenParams=st.params||{};render();
  }else if(navStack.length>1){
    navStack.pop();const cur=navStack[navStack.length-1];screen=cur.screen;screenParams=cur.params||{};render();
    history.pushState({app:true,depth:navStack.length,...cur},'',location.pathname);
  }
});
function openSheet(html,pushHistory=true){
  sheetOpen=true;
  $('#sheetRoot').innerHTML=`<div class="sheetBackdrop" data-close="1"><section class="sheet" role="dialog" aria-modal="true"><div class="sheetHead"><button class="backBtn" data-action="sheetBack" aria-label="${esc(t('back'))}">‹ ${esc(t('back'))}</button><div class="grow">${html.head||''}</div><button class="iconBtn" data-action="sheetClose" aria-label="${esc(t('close'))}">×</button></div>${html.body||''}</section></div>`;
  if(pushHistory)history.pushState({app:true,sheet:true,depth:navStack.length,screen,params:screenParams},'',location.pathname);
  const first=$('#sheetRoot input,#sheetRoot select,#sheetRoot textarea,#sheetRoot button:not(.backBtn)'); if(first&&innerWidth>700)first.focus();
}
function closeSheet(pop=true){
  if(!sheetOpen)return; sheetOpen=false;$('#sheetRoot').innerHTML='';
  if(pop)history.back();
  setTimeout(()=>{activateNextBanner();if(activeBanner)render();},30);
}
document.addEventListener('click',e=>{if(e.target.classList?.contains('sheetBackdrop'))closeSheet(true);});
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredInstall=e;});
if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{});

function unread(){return (state?.notifications||[]).filter(n=>!n.read).length;}
function pendingCount(){
  if(!state)return 0;
  if(state.role==='manager')return (state.swaps||[]).filter(s=>s.status==='accepted_pending_manager').length;
  if(state.role==='employee')return (state.swaps||[]).filter(s=>s.toId===state.me.id&&s.status==='pending_colleague').length;
  return 0;
}
function header(){
  const title=state?.role==='admin'?t('admin'):(state?.shop?.name||t('app'));
  const sub=state?.role==='admin'?'SchichtKlar · '+VERSION:`${state?.me?.name||''} · ${state?.role==='manager'?t('manager'):t('employeeRole')} · ${VERSION}`;
  const live=liveStatus();
  return `<header class="top"><div class="brand"><img src="/api/icon" alt=""><div class="grow"><h1>${esc(title)}</h1><p>${esc(sub)}</p><div class="liveStatus ${live}" data-live-status role="status"><span class="liveDot" aria-hidden="true"></span>${esc(liveLabel(live))}</div></div></div>
  ${state?.role!=='admin'?`<button class="iconBtn" data-action="notifications" aria-label="${esc(t('notifications'))}">🔔${unread()?`<span class="badge">${unread()}</span>`:''}</button>`:''}${state?.role==='manager'?`<button class="iconBtn" data-nav="more" aria-label="${esc(t('more'))}">⚙️</button>`:''}</header>
  ${staleAt?`<div class="alert stale"><b>${esc(t('offline'))}</b><div class="small">${esc(t('updated'))}: ${new Date(staleAt).toLocaleString()}</div></div>`:''}${notifBannerHtml()}${state?.role!=='admin'&&notifMode==='system'&&pushState!=='enabled'&&pushState!=='unknown'?`<div class="alert pushAlert"><h3>🔔 ${esc(t('notifMissing'))}</h3><button class="btn gold mt" data-action="notifModeSystem">${esc(t('notifEnableHere'))}</button></div>`:''}`;
}
function capsule(){
  if(!state||state.role==='admin')return '';
  const tabs=state.role==='manager'
    ?[['home','🏠',t('today')],['requests','✅',t('approvals')],['schedule','🗓️',t('schedule')],['employees','👥',t('team')]]
    :[['home','🗓️',t('myShifts')],['availability','✋',t('availability')],['requests','🔁',t('requests')],['more','•••',t('more')]];
  return `<nav class="capsule" aria-label="Main">${tabs.map(([id,ico,label])=>`<button class="${screen===id?'active':''}" data-nav="${id}"><span class="ico">${ico}</span><span class="navLabel">${esc(label)}</span>${id==='requests'&&pendingCount()?`<span class="badge">${pendingCount()}</span>`:''}</button>`).join('')}</nav>`;
}
function employeeById(id){return (state.employees||[]).find(e=>e.id===id)||(state.allUsers||[]).find(e=>e.id===id)||{name:'—',job:''};}
function jobLabel(job){const k=String(job||'').trim().toLowerCase();return {kitchen:t('kitchen'),service:t('service'),bar:t('bar'),cleaning:t('cleaning')}[k]||job||'';}
function normSearch(v){return String(v||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');}
function filterEmployees(list,query='',job=''){const q=normSearch(query);return list.filter(u=>(!job||u.job===job)&&(!q||normSearch(u.name+' '+u.job+' '+(u.phone||'')).includes(q))).sort((a,b)=>(a.job||'').localeCompare(b.job||'')||a.name.localeCompare(b.name));}
function shiftById(id){return (state.shifts||[]).find(s=>s.id===id);}
function shiftHours(s){let a=Date.parse(`${s.date}T${s.start}:00Z`),b=Date.parse(`${s.date}T${s.end}:00Z`);if(b<=a)b+=86400000;return (b-a)/3600000;}
function compactTimeRange(start,end){const trim=v=>String(v||'').replace(/:00$/,'').replace(/^0(?=\d:)/,'');return `${trim(start)}–${trim(end)}`;}
function calendar(month,shifts,mode='employee'){
  const [y,m]=month.split('-').map(Number); const first=new Date(Date.UTC(y,m-1,1)); const startOffset=(first.getUTCDay()+6)%7;
  const start=addDays(month+'-01',-startOffset); const today=todayStr();
  const weekdays=[0,1,2,3,4,5,6].map(i=>new Intl.DateTimeFormat(lang==='el'?'el-GR':lang==='de'?'de-DE':lang==='ru'?'ru-RU':'en-GB',{weekday:'short',timeZone:'UTC'}).format(new Date(Date.UTC(2027,0,4+i))));
  let cells='';
  for(let i=0;i<42;i++){
    const date=addDays(start,i), inMonth=date.startsWith(month), dayShifts=shifts.filter(s=>s.date===date);
    const work=dayShifts.some(s=>s.status==='published'), draft=dayShifts.some(s=>s.status==='draft');
    const label=dayShifts[0]?compactTimeRange(dayShifts[0].start,dayShifts[0].end):'';
    cells+=`<button class="day ${inMonth?'':'outside'} ${work?'work':draft?'draft':''} ${date===today?'today':''}" data-day="${date}" aria-label="${esc(fmtDate(date))} ${work?esc(t('workDay')):esc(t('restDay'))}"><span class="num">${Number(date.slice(8))}</span>${label?`<span class="time ${label.length>5?'longTime':''}">${esc(label)}</span>`:''}${dayShifts.length>1?'<span class="dot"></span>':''}</button>`;
  }
  return `<section class="card calendarCard"><div class="calHead"><button class="navBtn" data-month="-1" aria-label="‹">‹</button><h2>${esc(fmtMonth(month))}</h2><button class="navBtn" data-month="1" aria-label="›">›</button></div>
  <div class="weekdays">${weekdays.map(d=>`<div>${esc(d)}</div>`).join('')}</div><div class="calGrid">${cells}</div>
  <div class="legend"><span><i class="swatch" style="background:var(--green)"></i>${esc(t('workDay'))}</span><span><i class="swatch" style="background:rgba(255,255,255,.16)"></i>${esc(t('restDay'))}</span>${mode==='manager'?`<span><i class="swatch" style="background:var(--gold)"></i>${esc(t('draft'))}</span>`:''}</div></section>`;
}
function requestStatus(s){
  return {pending_colleague:t('waitingColleague'),accepted_pending_manager:t('waitingManager'),approved:t('approved'),rejected:t('rejected'),declined:t('declined'),cancelled:t('cancelled')}[s.status]||s.status;
}
function requestCard(s){
  const shift=shiftById(s.shiftId)||{}, from=employeeById(s.fromId), to=employeeById(s.toId);
  const incoming=state.role==='employee'&&s.toId===state.me.id;
  const outgoing=state.role==='employee'&&s.fromId===state.me.id;
  let actions='';
  if(incoming&&s.status==='pending_colleague')actions=`<div class="btnRow"><button class="btn" data-swap-decision="accept" data-id="${s.id}">${esc(t('accept'))}</button><button class="btn danger" data-swap-decision="decline" data-id="${s.id}">${esc(t('decline'))}</button></div>`;
  if(outgoing&&['pending_colleague','accepted_pending_manager'].includes(s.status))actions=`<button class="btn secondary mt" data-swap-decision="cancel" data-id="${s.id}">${esc(t('cancelRequest'))}</button>`;
  if(state.role==='manager'&&s.status==='accepted_pending_manager'){
    const before=(state.shifts||[]).filter(x=>x.employeeId===s.toId&&x.status==='published'&&weekStart(x.date)===weekStart(shift.date)).reduce((a,x)=>a+shiftHours(x),0);
    const after=before+(shift.id?shiftHours(shift):0);
    actions=`<div class="checkLine"><span>✓</span><span>${esc(t('beforeAfter'))}: <b>${before.toFixed(1)} → ${after.toFixed(1)} ${esc(t('hours'))}</b></span></div>
    <div class="checkLine"><span>✓</span><span>${esc(t('sameJob'))} · ${esc(t('noOverlap'))} · ${esc(t('rest'))} · ${esc(t('weekly'))}</span></div>
    <div class="btnRow"><button class="btn" data-swap-decision="approve" data-id="${s.id}">${esc(t('approve'))}</button><button class="btn danger" data-swap-decision="reject" data-id="${s.id}">${esc(t('reject'))}</button></div>`;
  }
  return `<article class="requestCard" data-search="${esc(normSearch(from.name+' '+to.name+' '+(shift.date||'')+' '+requestStatus(s)))}" id="swap-${s.id}"><div class="row between"><h3>${incoming?esc(t('incoming')):outgoing?esc(t('outgoing')):esc(t('requestSwap'))}</h3><span class="pill ${s.status.includes('pending')?'gold':s.status==='approved'?'':'red'}">${esc(requestStatus(s))}</span></div>
  <p class="muted">${esc(fmtDate(shift.date||todayStr()))} · ${esc(shift.start||'')}–${esc(shift.end||'')} ${shift.role?'· '+esc(shift.role):''}<br>${esc(t('gives'))}: <b>${esc(from.name)}</b> → ${esc(t('takes'))}: <b>${esc(to.name)}</b>${s.reason?`<br>“${esc(s.reason)}”`:''}</p>${actions}</article>`;
}
function renderAdmin(){
  const shops=state.shops||[];
  return `${header()}<section class="hero"><div class="eyebrow">${esc(t('pilot'))} · ${VERSION}</div><h2>${esc(t('shops'))}</h2><p>${esc(t('limits'))}</p></section>
  <div class="grid2"><button class="btn" data-action="createShop">＋ ${esc(t('createShop'))}</button><button class="btn gold" data-action="seedTest">🧪 ${esc(t('createTest'))}</button></div>
  <section class="card mt"><h2>${esc(t('shops'))}</h2>${shops.length?shops.map(s=>`<article class="personCard"><div class="row between"><div><h3>${esc(s.name||'—')} ${s.test?`<span class="pill gold">${esc(t('testShop'))}</span>`:''}</h3><div class="muted">${esc(s.manager?.name||'')} · ${s.employees} ${esc(t('employees'))}</div></div><button class="btn danger smallBtn" style="width:auto" data-delete-shop="${s.id}" data-name="${esc(s.name||'DELETE')}">${esc(t('delete'))}</button></div></article>`).join(''):`<div class="empty"><div class="big">🏪</div>${esc(t('noShops'))}</div>`}</section>
  ${languageCard()}`;
}
function languageCard(){
  return `<section class="card"><h3>${esc(t('language'))}</h3><div class="langRow">${LANGS.map(l=>`<button class="${lang===l?'active':''}" data-lang="${l}">${l.toUpperCase()}</button>`).join('')}</div></section>`;
}
function setupScreen(){
  if(state.role==='manager'&&(!state.shop.setupDone||!state.me.name)){
    return `${header()}<section class="hero"><div class="eyebrow">SchichtKlar · ${VERSION}</div><h2>${esc(t('setup'))}</h2><p>${esc(t('setupHelp'))}</p></section>
    <section class="card"><label>${esc(t('shopName'))}</label><input id="shopName" autocomplete="organization" placeholder="Café …">
    <label>${esc(t('managerName'))}</label><input id="managerName" autocomplete="name">
    <div class="grid2"><div><label>${esc(t('weeklyLimit'))}</label><input id="weeklyLimit" type="number" min="20" max="60" value="48"></div>
    <div><label>${esc(t('deadlineDay'))}</label><input id="deadlineDay" type="number" min="1" max="28" value="15"></div></div>
    <button class="btn mt" data-action="setupManager">${esc(t('start'))} →</button></section>${languageCard()}`;
  }
  if(state.role==='employee'&&!state.me.confirmed){
    return `${header()}<section class="hero"><div class="eyebrow">${esc(state.shop.name||'SchichtKlar')}</div><h2>${esc(t('welcome'))}, ${esc(state.me.name)}</h2><p>${esc(t('confirmName'))}</p></section>
    <section class="card"><label>${esc(t('yourName'))}</label><input id="confirmName" value="${esc(state.me.name)}" autocomplete="name">
    <button class="btn mt" data-action="confirmEmployee">${esc(t('start'))} →</button></section>${languageCard()}`;
  }
  return '';
}
function employeeHome(){
  const today=todayStr(), mine=(state.shifts||[]).slice().sort((a,b)=>(a.date+a.start).localeCompare(b.date+b.start));
  const next=mine.find(s=>s.date>=today);
  const pending=pendingCount();
  return `${header()}
  ${pending?`<div class="alert"><h3>🔁 ${esc(t('pendingAlert'))}</h3><button class="btn gold mt" data-nav="requests">${esc(t('requests'))} →</button></div>`:''}
  <div class="nextLine" style="margin-bottom:11px"><span class="nextIcon">⏭️</span><span class="nextMain"><small>${esc(t('nextShift'))}</small><strong>${next?esc(fmtDate(next.date)):esc(t('noNextShift'))}</strong></span>${next?`<span class="nextMeta"><strong>${esc(next.start)}–${esc(next.end)}</strong>${next.role?`<small>${esc(jobLabel(next.role))}</small>`:''}</span>`:''}</div>
  <div class="employeeGrid"><div>${calendar(monthCursor,mine,'employee')}<p class="muted small" style="text-align:center">${esc(t('tapDay'))}</p></div>
  <aside><section class="card"><h3>${esc(t('myShifts'))}</h3>${mine.filter(s=>s.date>=today).slice(0,5).map(s=>`<article class="shiftCard"><h3>${esc(fmtDate(s.date))}</h3><div class="muted">${esc(s.start)}–${esc(s.end)} ${s.role?'· '+esc(s.role):''}</div><button class="btn secondary smallBtn mt" data-day="${s.date}">${esc(t('requestSwap'))}</button></article>`).join('')||`<div class="empty">${esc(t('noNextShift'))}</div>`}</section></aside></div>
  ${capsule()}`;
}
function availabilityScreen(){
  const existing=(state.availability||[]).find(a=>a.month===availMonth);
  if(!availDraft||availDraft.month!==availMonth)availDraft={month:availMonth,days:{...(existing?.days||{})}};
  const [y,m]=availMonth.split('-').map(Number), first=new Date(Date.UTC(y,m-1,1)), offset=(first.getUTCDay()+6)%7, start=addDays(availMonth+'-01',-offset);
  const weekdays=[0,1,2,3,4,5,6].map(i=>new Intl.DateTimeFormat(lang==='el'?'el-GR':lang==='de'?'de-DE':lang==='ru'?'ru-RU':'en-GB',{weekday:'short',timeZone:'UTC'}).format(new Date(Date.UTC(2027,0,4+i))));
  let cells='';
  for(let i=0;i<42;i++){const date=addDays(start,i),st=availDraft.days[date]||'';
    cells+=`<button class="day availDay ${date.startsWith(availMonth)?'':'outside'} ${st}" data-avail-day="${date}"><span class="num">${Number(date.slice(8))}</span>${st?`<span class="time">${esc(t(st==='prefer_not'?'preferNot':st))}</span>`:''}</button>`;}
  const deadline=`${monthOf(todayStr())}-${String(state.shop.availabilityDeadlineDay||15).padStart(2,'0')}`;
  return `${header()}<section class="hero"><div class="eyebrow">${esc(t('availability'))}</div><h2>${esc(fmtMonth(availMonth))}</h2><p>${esc(t('availabilityHelp'))}<br>${esc(t('deadline'))}: ${esc(fmtDate(deadline))}</p></section>
  <section class="card calendarCard"><div class="weekdays">${weekdays.map(d=>`<div>${esc(d)}</div>`).join('')}</div><div class="calGrid">${cells}</div>
  <div class="legend"><span><i class="swatch" style="background:var(--green)"></i>${esc(t('want'))}</span><span><i class="swatch" style="background:var(--blue)"></i>${esc(t('can'))}</span><span><i class="swatch" style="background:var(--gold)"></i>${esc(t('preferNot'))}</span><span><i class="swatch" style="background:var(--red)"></i>${esc(t('cannot'))}</span></div>
  <button class="btn mt" data-action="saveAvailability">${esc(t('save'))}</button></section>${capsule()}`;
}
function requestsScreen(){
  const swaps=(state.swaps||[]).slice().sort((a,b)=>b.createdAt-a.createdAt);
  return `${header()}<section class="hero"><div class="eyebrow">${esc(t('requests'))}</div><h2>${pendingCount()?pendingCount()+' '+esc(t('pending')):esc(t('requests'))}</h2></section>
  <section class="card">${state.role==='manager'&&swaps.length>5?`<input class="listSearch" data-filter-target=".requestCard" placeholder="🔎 ${esc(t('search'))}">`:''}${swaps.length?swaps.map(requestCard).join(''):`<div class="empty"><div class="big">🔁</div>${esc(t('noRequests'))}</div>`}</section>${capsule()}`;
}
function managerHome(){
  const today=todayStr(), todayShifts=(state.shifts||[]).filter(s=>s.date===today&&s.status!=='deleted').sort((a,b)=>a.start.localeCompare(b.start));
  const approvals=(state.swaps||[]).filter(s=>s.status==='accepted_pending_manager');
  return `${header()}<section class="hero"><div class="eyebrow">${esc(fmtDate(today,{weekday:'long',day:'numeric',month:'long'}))}</div><h2>${esc(state.shop.name)}</h2><p>${todayShifts.length} ${esc(t('shift'))} · ${approvals.length} ${esc(t('approvals'))}</p></section>
  <div class="managerGrid"><div>
  ${approvals.length?`<section class="card"><h2>✅ ${esc(t('approvals'))}</h2>${approvals.map(requestCard).join('')}</section>`:''}
  <section class="card"><div class="row between"><h2>${esc(t('today'))}</h2><button class="btn smallBtn" style="width:auto" data-action="addShift">＋ ${esc(t('addShift'))}</button></div>
  ${todayShifts.length?todayShifts.map(s=>`<article class="shiftCard"><div class="row"><div class="avatar">${esc(employeeById(s.employeeId).name.slice(0,1))}</div><div class="grow"><h3>${esc(employeeById(s.employeeId).name)}</h3><div class="muted">${esc(s.start)}–${esc(s.end)} · ${esc(jobLabel(s.role||employeeById(s.employeeId).job||''))}</div></div><span class="pill ${s.status==='draft'?'gold':''}">${esc(t(s.status))}</span></div></article>`).join(''):`<div class="empty">${esc(t('noNextShift'))}</div>`}</section>
  </div><aside>${calendar(monthCursor,state.shifts||[],'manager')}<button class="btn" data-nav="schedule">${esc(t('schedule'))} →</button></aside></div>${capsule()}`;
}
function matrix(){
  const days=[0,1,2,3,4,5,6].map(i=>addDays(weekCursor,i));
  return `<div class="scaleTools"><input class="listSearch" data-filter-target=".matrix tbody tr" placeholder="🔎 ${esc(t('search'))}"><div class="jobFilterChips"><button class="filterChip selected" data-row-job="">${esc(t('allJobs'))}</button>${[...new Set((state.employees||[]).map(e=>e.job).filter(Boolean))].map(j=>`<button class="filterChip" data-row-job="${esc(j)}">${esc(jobLabel(j))}</button>`).join('')}</div></div><div class="row between mb"><button class="navBtn" data-week="-7">‹</button><h3>${esc(fmtDate(days[0]))} – ${esc(fmtDate(days[6]))}</h3><button class="navBtn" data-week="7">›</button></div>
  <div class="matrixWrap"><table class="matrix"><thead><tr><th>${esc(t('employee'))}</th>${days.map(d=>`<th>${esc(fmtDate(d))}</th>`).join('')}</tr></thead><tbody>
  ${filterEmployees(state.employees||[]).map(e=>`<tr data-job="${esc(e.job||'')}" data-search="${esc(normSearch(e.name+' '+e.job))}"><td>${esc(e.name)}<div class="muted small">${esc(jobLabel(e.job||''))}</div></td>${days.map(d=>`<td>${(state.shifts||[]).filter(s=>s.employeeId===e.id&&s.date===d&&s.status!=='deleted').map(s=>`<span class="cellShift ${s.status==='draft'?'draft':''}">${esc(s.start)}–${esc(s.end)}</span>`).join('')||'<span class="muted">—</span>'}</td>`).join('')}</tr>`).join('')}
  </tbody></table></div>`;
}
function managerSchedule(){
  const monthShifts=(state.shifts||[]).filter(s=>s.date.startsWith(monthCursor)&&s.status!=='deleted').sort((a,b)=>(a.date+a.start).localeCompare(b.date+b.start));
  const avail=(state.availability||[]).filter(a=>a.month===nextMonth(monthOf(todayStr())));
  return `${header()}<section class="hero"><div class="eyebrow">${esc(t('schedule'))}</div><h2>${esc(fmtMonth(monthCursor))}</h2><p>${monthShifts.filter(s=>s.status==='published').length} ${esc(t('published'))} · ${monthShifts.filter(s=>s.status==='draft').length} ${esc(t('draft'))}</p></section>
  <div class="grid2 mb"><button class="btn" data-action="addShift">＋ ${esc(t('addShift'))}</button><button class="btn secondary" data-action="copyWeek">${esc(t('copyWeek'))}</button>
  <button class="btn gold" data-action="publishMonth">${esc(t('publishMonth'))}</button><button class="btn secondary" data-action="unpublishMonth">${esc(t('unpublishMonth'))}</button></div>
  <div class="managerGrid"><div>${calendar(monthCursor,state.shifts||[],'manager')}
  <section class="card"><h2>${esc(t('teamWeek'))}</h2>${matrix()}</section></div>
  <aside><section class="card"><h2>${esc(fmtMonth(monthCursor))}</h2>${monthShifts.slice(0,30).map(s=>`<article class="shiftCard"><div class="row between"><div><h3>${esc(employeeById(s.employeeId).name)}</h3><div class="muted">${esc(fmtDate(s.date))} · ${esc(s.start)}–${esc(s.end)}</div></div><span class="pill ${s.status==='draft'?'gold':''}">${esc(t(s.status))}</span></div>
  <div class="btnRow"><button class="btn secondary smallBtn" data-shift-mode="${s.status==='draft'?'publish':'draft'}" data-id="${s.id}">${esc(s.status==='draft'?t('publish'):t('unpublish'))}</button><button class="btn danger smallBtn" data-shift-mode="delete" data-id="${s.id}">${esc(t('delete'))}</button></div></article>`).join('')||`<div class="empty">${esc(t('noNextShift'))}</div>`}</section>
  <section class="card"><h2>${esc(t('availabilitySummary'))}</h2><p class="muted">${esc(fmtMonth(nextMonth(monthOf(todayStr()))))}</p>${avail.length?avail.map(a=>{const c={want:0,can:0,prefer_not:0,cannot:0};Object.values(a.days||{}).forEach(v=>c[v]++);return `<article class="personCard"><h3>${esc(employeeById(a.userId).name)}</h3><div class="muted">🟢 ${c.want} · 🔵 ${c.can} · 🟠 ${c.prefer_not} · 🔴 ${c.cannot}</div></article>`;}).join(''):`<div class="empty">${esc(t('noAvailability'))}</div>`}</section></aside></div>${capsule()}`;
}
function employeesScreen(){
  const list=filterEmployees((state.allUsers||[]).filter(u=>u.role==='employee'));
  const jobs=[...new Set(list.map(u=>u.job).filter(Boolean))];
  return `${header()}<section class="hero"><div class="eyebrow">${esc(t('team'))}</div><h2>${(state.employees||[]).length} ${esc(t('staffCount'))}</h2><p>${esc(t('changeJob'))}</p></section>
  <button class="btn mb" data-action="addEmployee">＋ ${esc(t('addEmployee'))}</button>
  <section class="card"><div class="scaleTools"><input class="listSearch" data-filter-target=".teamCard" placeholder="🔎 ${esc(t('search'))}">
  <div class="jobFilterChips"><button class="filterChip selected" data-team-job="">${esc(t('allJobs'))} · ${list.length}</button>${jobs.map(j=>`<button class="filterChip" data-team-job="${esc(j)}">${esc(jobLabel(j))} · ${list.filter(u=>u.job===j).length}</button>`).join('')}</div>
  <div class="muted small">${esc(t('showing'))}: <b id="teamShowing">${Math.min(15,list.length)}</b> / ${list.length}</div></div>
  ${list.map((u,i)=>`<article class="personCard teamCard ${i>=15?'teamExtra hiddenCard':''}" data-job="${esc(u.job||'')}" data-search="${esc(normSearch(u.name+' '+u.job+' '+(u.phone||'')))}">
  <button class="teamMain" data-edit-employee="${u.id}" aria-label="${esc(t('changeJob'))} ${esc(u.name)}"><span class="avatar">${esc(u.name.slice(0,1))}</span><span class="grow"><strong>${esc(u.name)}</strong><span class="muted block">${esc(jobLabel(u.job||''))}${u.phone?' · '+esc(u.phone):''}</span><span class="changeHint">${esc(t('changeJob'))}</span></span><span class="pill ${u.status==='active'?'':u.status==='disabled'?'gold':'red'}">${esc(t(u.status))}</span><span class="chevron">›</span></button>
  <div class="grid3 mt"><button class="btn secondary smallBtn" data-employee-link="regenerate" data-id="${u.id}">${esc(t('newLink'))}</button>
  <button class="btn secondary smallBtn" data-employee-link="${u.status==='active'?'disable':'enable'}" data-id="${u.id}">${esc(u.status==='active'?t('disable'):t('enable'))}</button>
  <button class="btn danger smallBtn" data-employee-link="revoke" data-id="${u.id}">${esc(t('revoke'))}</button></div></article>`).join('')||`<div class="empty">${esc(t('noAvailability'))}</div>`}
  ${list.length>15?`<button class="btn secondary mt" data-action="showMoreTeam">${esc(t('showMore'))} (${list.length-15})</button>`:''}</section>${capsule()}`;
}
function moreScreen(){
  const notifState='Notification' in window?Notification.permission:'unsupported';
  return `${header()}<section class="hero"><div class="eyebrow">${esc(t('more'))}</div><h2>${esc(state.me.name||state.shop.name)}</h2><p>${esc(state.shop.name)} · ${VERSION}</p></section>
  ${languageCard()}
  <section class="card"><h3>🔔 ${esc(t('notifications'))}</h3>${pushStatusHtml()}</section>
  <section class="card"><h3>📲 ${esc(t('install'))}</h3><p class="muted">${esc(t('installHelp'))}</p><button class="btn secondary" data-action="install">${esc(t('install'))}</button></section>
  ${state.role==='manager'?`<section class="card"><h3>⬇️ Export</h3><div class="btnRow"><button class="btn secondary" data-export="json">${esc(t('exportJson'))}</button><button class="btn secondary" data-export="csv">${esc(t('exportCsv'))}</button></div>
  <button class="btn danger mt" data-delete-shop="${state.shop.id}" data-name="${esc(state.shop.name)}">${esc(t('deleteShop'))}</button></section>
  <section class="card"><h3>${esc(t('audit'))}</h3>${(state.audit||[]).slice(0,12).map(a=>`<div class="checkLine"><span>•</span><span>${new Date(a.at).toLocaleString()} · ${esc(a.type)}</span></div>`).join('')}</section>`:''}
  <section class="card"><p class="muted">${esc(t('limits'))}</p><p class="muted">${esc(t('version'))}: ${VERSION}</p></section>${capsule()}`;
}
function render(){
  document.documentElement.lang=lang;
  if(!state)return;
  activateNextBanner();
  const setup=setupScreen(); if(setup){$('#app').innerHTML=setup;return;}
  let html='';
  if(state.role==='admin')html=renderAdmin();
  else if(state.role==='manager')html=screen==='schedule'?managerSchedule():screen==='employees'?employeesScreen():screen==='more'?moreScreen():screen==='requests'?requestsScreen():managerHome();
  else html=screen==='availability'?availabilityScreen():screen==='requests'?requestsScreen():screen==='more'?moreScreen():employeeHome();
  $('#app').innerHTML=html;
  if(screenParams.swap){const el=document.getElementById('swap-'+screenParams.swap);if(el)setTimeout(()=>el.scrollIntoView({behavior:'smooth',block:'center'}),80);}
}

function linkSheet(title,path){
  const url=new URL(path,location.origin).href;
  openSheet({head:`<h2>${esc(title)}</h2>`,body:`<p class="muted">${esc(t('sendOnly'))}</p><div class="linkBox">${esc(url)}</div>
  <div class="btnRow"><button class="btn" data-copy="${esc(url)}">${esc(t('copy'))}</button><button class="btn gold" data-share="${esc(url)}">${esc(t('share'))}</button></div>`});
}
function daySheet(date){
  const shifts=(state.shifts||[]).filter(s=>s.date===date&&(state.role==='manager'?s.status!=='deleted':s.status==='published'));
  openSheet({head:`<h2>${esc(fmtDate(date,{weekday:'long',day:'numeric',month:'long'}))}</h2>`,body:shifts.length?shifts.map(s=>`<article class="shiftCard"><h3>${state.role==='manager'?esc(employeeById(s.employeeId).name):esc(t('workDay'))}</h3>
  <p class="muted">${esc(s.start)}–${esc(s.end)} ${s.role?'· '+esc(s.role):''} ${s.note?'<br>'+esc(s.note):''}</p>
  ${state.role==='employee'&&s.employeeId===state.me.id&&date>=todayStr()?`<button class="btn mt" data-request-swap="${s.id}">🔁 ${esc(t('requestSwap'))}</button>`:''}
  ${state.role==='manager'?`<div class="btnRow"><button class="btn secondary smallBtn" data-shift-mode="${s.status==='draft'?'publish':'draft'}" data-id="${s.id}">${esc(s.status==='draft'?t('publish'):t('unpublish'))}</button><button class="btn danger smallBtn" data-shift-mode="delete" data-id="${s.id}">${esc(t('delete'))}</button></div>`:''}</article>`).join('')
  :`<div class="empty"><div class="big">🌙</div>${esc(t('restDay'))}</div>${state.role==='manager'?`<button class="btn" data-action="addShift" data-date="${date}">＋ ${esc(t('addShift'))}</button>`:''}`});
}
function eligibilityReason(x,shift){if(x.eligible)return '';const c=x.checks||{},reasons=[];if(x.user.status==='revoked')reasons.push(t('swapReasonRevoked'));else if(x.user.status!=='active'||c.active===false)reasons.push(t('swapReasonInactive'));if(c.sameJob===false)reasons.push(`${t('swapReasonDifferentJob')}: ${jobLabel(x.user.job||'—')} ≠ ${jobLabel(shift.role||state.me.job||'—')}`);if(c.noOverlap===false)reasons.push(`${t('swapReasonOverlap')}: ${fmtDate(shift.date)} · ${shift.start}–${shift.end}`);else if(c.rest===false)reasons.push(t('swapReasonRest'));if(c.weekly===false)reasons.push(`${t('swapReasonWeekly')}: ${x.weeklyAfter.toFixed(1)} / ${state.shop.weeklyLimit||48} ${t('hours')}`);return reasons.join(' · ')||t('notEligible');}
function swapSheet(shiftId){
  const shift=shiftById(shiftId), list=[...(state.eligible?.[shiftId]||[])].sort((a,b)=>Number(b.eligible)-Number(a.eligible)||a.user.name.localeCompare(b.user.name));
  openSheet({head:`<h2>🔁 ${esc(t('requestSwap'))}</h2>`,body:`<p class="muted">${esc(fmtDate(shift.date))} · ${esc(shift.start)}–${esc(shift.end)}</p>
  <label>${esc(t('chooseColleague'))}</label>${list.length>8?`<input class="listSearch" data-filter-target="[data-colleague]" placeholder="🔎 ${esc(t('search'))}">`:''}<div class="stack">${list.map(x=>{const reason=eligibilityReason(x,shift);return `<button class="personCard colleagueCard ${x.eligible?'isEligible':'isIneligible'}" data-colleague="${x.user.id}" data-search="${esc(normSearch(x.user.name+' '+x.user.job+' '+reason))}" ${x.eligible?'':'disabled'}><span class="avatar colleagueAvatar">${esc(x.user.name.slice(0,1))}</span><span class="colleagueMain"><strong>${esc(x.user.name)}</strong><small>${esc(jobLabel(x.user.job||''))} · ${x.weeklyBefore.toFixed(1)} → ${x.weeklyAfter.toFixed(1)} ${esc(t('hours'))}</small></span><span class="colleagueStatus ${x.eligible?'ok':'bad'}">${x.eligible?'✓ '+esc(t('eligible')):esc(reason)}</span></button>`;}).join('')}</div>
  <label>${esc(t('reason'))}</label><textarea id="swapReason"></textarea><input type="hidden" id="swapTo"><button class="btn mt" id="sendSwap" disabled>${esc(t('sendRequest'))}</button>`});
  $$('[data-colleague]').forEach(b=>b.onclick=()=>{$$('[data-colleague]').forEach(x=>x.classList.remove('selected'));b.classList.add('selected');$('#swapTo').value=b.dataset.colleague;$('#sendSwap').disabled=false;});
  $('#sendSwap').onclick=async e=>{try{await doAction('requestSwap',{shiftId,toId:$('#swapTo').value,reason:$('#swapReason').value},e.currentTarget);closeSheet(false);history.back();navigate('requests');toast(t('done'));}catch{}};
}
function editEmployeeSheet(id){
  const u=(state.allUsers||[]).find(x=>x.id===id); if(!u)return;
  const jobs=['Kitchen','Service','Bar','Cleaning'];
  let selected=jobs.find(j=>j.toLowerCase()===String(u.job||'').trim().toLowerCase())||'__custom';
  openSheet({head:`<h2>${esc(t('employeeDetails'))}</h2>`,body:`<section class="editHero"><div class="avatar bigAvatar">${esc(u.name.slice(0,1))}</div><div><h3>${esc(u.name)}</h3><div class="muted">${esc(t('currentJob'))}: <b>${esc(jobLabel(u.job||''))}</b></div></div></section>
  <label>${esc(t('employeeName'))}</label><input id="editEmpName" value="${esc(u.name)}" autocomplete="name">
  <label>${esc(t('phone'))}</label><input id="editEmpPhone" value="${esc(u.phone||'')}" inputmode="tel">
  <label>${esc(t('newJob'))}</label><div class="jobChips">${jobs.map(j=>`<button type="button" class="jobChip ${selected===j?'selected':''}" data-job-chip="${j}" aria-pressed="${selected===j}">${esc(jobLabel(j))}</button>`).join('')}
  <button type="button" class="jobChip ${selected==='__custom'?'selected':''}" data-job-chip="__custom" aria-pressed="${selected==='__custom'}">${esc(t('customJob'))}</button></div>
  <div id="customJobWrap" style="display:${selected==='__custom'?'block':'none'}"><label>${esc(t('customJob'))}</label><input id="editEmpCustomJob" value="${selected==='__custom'?esc(u.job||''):''}" placeholder="${esc(t('customJob'))}"></div>
  <button class="btn gold mt saveChangeBtn" id="saveEmployeeEdit">${esc(t('saveChange'))}</button>`});
  $$('[data-job-chip]').forEach(b=>b.onclick=()=>{selected=b.dataset.jobChip;$$('[data-job-chip]').forEach(x=>{const on=x.dataset.jobChip===selected;x.classList.toggle('selected',on);x.setAttribute('aria-pressed',on);});$('#customJobWrap').style.display=selected==='__custom'?'block':'none';if(selected==='__custom')$('#editEmpCustomJob').focus();});
  $('#saveEmployeeEdit').onclick=async e=>{try{const job=selected==='__custom'?$('#editEmpCustomJob').value:selected;const r=await doAction('updateEmployee',{employeeId:u.id,name:$('#editEmpName').value,phone:$('#editEmpPhone').value,job},e.currentTarget);closeSheet(false);history.back();toast(r.unchanged?t('saved'):t('jobChanged'));}catch{}};
}
function addEmployeeSheet(){
  openSheet({head:`<h2>＋ ${esc(t('addEmployee'))}</h2>`,body:`<label>${esc(t('employeeName'))}</label><input id="empName" autocomplete="name">
  <label>${esc(t('job'))}</label><input id="empJob" placeholder="Service / Kitchen">
  <label>${esc(t('phone'))}</label><input id="empPhone" inputmode="tel">
  <button class="btn mt" id="saveEmployee">${esc(t('add'))}</button>`});
  $('#saveEmployee').onclick=async e=>{try{const r=await doAction('addEmployee',{name:$('#empName').value,job:$('#empJob').value,phone:$('#empPhone').value},e.currentTarget);closeSheet(false);history.back();linkSheet(t('employeeLink')+' · '+r.employee.name,r.employeePath);}catch{}};
}
function addShiftSheet(date=todayStr()){
  openSheet({head:`<h2>＋ ${esc(t('addShift'))}</h2>`,body:`<label>${esc(t('employee'))}</label><select id="shiftEmployee">${(state.employees||[]).map(e=>`<option value="${e.id}">${esc(e.name)}${e.job?' · '+esc(jobLabel(e.job)):''}</option>`).join('')}</select>
  <label>${esc(t('date'))}</label><input id="shiftDate" type="date" value="${date}">
  <div class="grid2"><div><label>${esc(t('startTime'))}</label><input id="shiftStart" type="time" value="08:00"></div><div><label>${esc(t('endTime'))}</label><input id="shiftEnd" type="time" value="16:00"></div></div>
  <label>${esc(t('role'))}</label><input id="shiftRole"><label>${esc(t('note'))}</label><input id="shiftNote">
  <label>${esc(t('published'))} / ${esc(t('draft'))}</label><select id="shiftStatus"><option value="published">${esc(t('published'))}</option><option value="draft">${esc(t('draft'))}</option></select>
  <button class="btn mt" id="saveShift">${esc(t('save'))}</button>`});
  $('#saveShift').onclick=async e=>{try{await doAction('addShift',{employeeId:$('#shiftEmployee').value,date:$('#shiftDate').value,start:$('#shiftStart').value,end:$('#shiftEnd').value,role:$('#shiftRole').value,note:$('#shiftNote').value,status:$('#shiftStatus').value},e.currentTarget);closeSheet(false);history.back();toast(t('saved'));}catch{}};
}
function notificationsSheet(pushHistory=true){
  const list=state.notifications||[];
  openSheet({head:`<h2>🔔 ${esc(t('notifications'))}</h2>`,body:`${pushStatusHtml()}${list.length?list.map(n=>{const text=notificationText(n);return `<article class="personCard"><div class="row between"><h3>${esc(text.title)}</h3>${n.read?'':'<span class="pill gold">●</span>'}</div><div>${esc(text.body)}</div><div class="muted small">${new Date(n.createdAt).toLocaleString()}</div></article>`;}).join(''):`<div class="empty">${esc(t('noNotifications'))}</div>`}
  ${list.some(n=>!n.read)?`<button class="btn mt" data-action="markRead">${esc(t('markRead'))}</button>`:''}`},pushHistory);
}
async function enablePush(){
  notifMode='system';localStorage.setItem('sk-notif-mode-'+pathRole,'system');notifModeSyncKey='';
  if(!('serviceWorker' in navigator)||!('PushManager' in window)||!('Notification' in window)){pushState='unsupported';toast(t('installHelp'));render();if(sheetOpen)notificationsSheet(false);return false;}
  const perm=await Notification.requestPermission(); if(perm!=='granted'){pushState=perm==='denied'?'blocked':'missing';toast(t('notifDenied'));render();if(sheetOpen)notificationsSheet(false);return false;}
  const reg=await navigator.serviceWorker.ready;
  const key=Uint8Array.from(atob(vapid.replace(/-/g,'+').replace(/_/g,'/')+'='.repeat((4-vapid.length%4)%4)),c=>c.charCodeAt(0));
  let sub=await reg.pushManager.getSubscription();
  if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key});
  await api('/api/subscribe',{method:'POST',body:JSON.stringify({sub:sub.toJSON(),lang})});
  pushState='enabled';notifModeSyncKey=(state?.me?.id||pathRole)+':system';playNotifSound();toast(t('notifModeSaved'));render();if(sheetOpen)notificationsSheet(false);return true;
}
async function setNotifModeApp(){
  notifMode='app';localStorage.setItem('sk-notif-mode-'+pathRole,'app');notifModeSyncKey='';pushState='app';
  const ok=await syncNotificationMode();
  if(!ok){
    const sub=await currentPushSubscription();
    if(sub)await sub.unsubscribe().catch(()=>{});
  }
  toast(t('notifModeSaved'));render();if(sheetOpen)notificationsSheet(false);
}
document.addEventListener('input',e=>{
  const input=e.target.closest('[data-filter-target]');if(!input)return;const q=normSearch(input.value);
  $$(input.dataset.filterTarget).forEach(el=>{const jobOk=!el.dataset.job||!document.querySelector('[data-team-job].selected')||!document.querySelector('[data-team-job].selected').dataset.teamJob||el.dataset.job===document.querySelector('[data-team-job].selected').dataset.teamJob;
    const rowJob=document.querySelector('[data-row-job].selected')?.dataset.rowJob||'';const rowOk=!el.dataset.job||!rowJob||el.dataset.job===rowJob;
    el.classList.toggle('hiddenCard',!(jobOk&&rowOk&&(!q||(el.dataset.search||'').includes(q))));});
  const showing=document.getElementById('teamShowing');if(showing)showing.textContent=$$('.teamCard:not(.hiddenCard)').length;
});
document.addEventListener('click',async e=>{
  const bannerClose=e.target.closest('[data-notif-close]');if(bannerClose){e.preventDefault();e.stopPropagation();dismissActiveBanner(false);return;}
  const bannerOpen=e.target.closest('[data-notif-open]');if(bannerOpen){e.preventDefault();e.stopPropagation();dismissActiveBanner(true);return;}
  const teamJob=e.target.closest('[data-team-job]');if(teamJob){$$('[data-team-job]').forEach(x=>x.classList.toggle('selected',x===teamJob));const q=normSearch(document.querySelector('[data-filter-target=".teamCard"]')?.value||'');$$('.teamCard').forEach(el=>el.classList.toggle('hiddenCard',!!((teamJob.dataset.teamJob&&el.dataset.job!==teamJob.dataset.teamJob)||(q&&!el.dataset.search.includes(q)))));const sh=document.getElementById('teamShowing');if(sh)sh.textContent=$$('.teamCard:not(.hiddenCard)').length;return;}
  const rowJob=e.target.closest('[data-row-job]');if(rowJob){$$('[data-row-job]').forEach(x=>x.classList.toggle('selected',x===rowJob));$$('.matrix tbody tr').forEach(el=>el.classList.toggle('hiddenCard',!!(rowJob.dataset.rowJob&&el.dataset.job!==rowJob.dataset.rowJob)));return;}
  const nav=e.target.closest('[data-nav]'); if(nav){navigate(nav.dataset.nav);return;}
  const langBtn=e.target.closest('[data-lang]'); if(langBtn){lang=langBtn.dataset.lang;localStorage.setItem('sk-lang',lang);localStorage.setItem('sk-lang-chosen','1');render();if(state?.role!=='admin')doAction('setLanguage',{lang}).catch(()=>{});return;}
  const monthBtn=e.target.closest('[data-month]'); if(monthBtn){monthCursor=monthBtn.dataset.month==='1'?nextMonth(monthCursor):prevMonth(monthCursor);render();return;}
  const weekBtn=e.target.closest('[data-week]'); if(weekBtn){weekCursor=addDays(weekCursor,Number(weekBtn.dataset.week));render();return;}
  const day=e.target.closest('[data-day]'); if(day){daySheet(day.dataset.day);return;}
  const availDay=e.target.closest('[data-avail-day]'); if(availDay&&availDay.dataset.availDay.startsWith(availMonth)){
    const order=['','want','can','prefer_not','cannot'],cur=availDraft.days[availDay.dataset.availDay]||'',next=order[(order.indexOf(cur)+1)%order.length];
    if(next)availDraft.days[availDay.dataset.availDay]=next;else delete availDraft.days[availDay.dataset.availDay];render();return;}
  const swapBtn=e.target.closest('[data-request-swap]'); if(swapBtn){closeSheet(false);history.back();setTimeout(()=>swapSheet(swapBtn.dataset.requestSwap),30);return;}
  const decision=e.target.closest('[data-swap-decision]'); if(decision){try{await doAction('swapDecision',{swapId:decision.dataset.id,decision:decision.dataset.swapDecision},decision);toast(t('done'));}catch{}return;}
  const shiftMode=e.target.closest('[data-shift-mode]'); if(shiftMode){try{await doAction('updateShift',{shiftId:shiftMode.dataset.id,mode:shiftMode.dataset.shiftMode},shiftMode);if(sheetOpen){closeSheet(false);history.back();}toast(t('done'));}catch{}return;}
  const editEmp=e.target.closest('[data-edit-employee]'); if(editEmp){editEmployeeSheet(editEmp.dataset.editEmployee);return;}
  const empLink=e.target.closest('[data-employee-link]'); if(empLink){try{const r=await doAction('employeeLink',{employeeId:empLink.dataset.id,mode:empLink.dataset.employeeLink},empLink);if(r.employeePath)linkSheet(t('employeeLink')+' · '+r.employee.name,r.employeePath);else toast(t('done'));}catch{}return;}
  const copy=e.target.closest('[data-copy]'); if(copy){await navigator.clipboard.writeText(copy.dataset.copy).catch(()=>{});toast(t('copied'));return;}
  const share=e.target.closest('[data-share]'); if(share){if(navigator.share)await navigator.share({title:'SchichtKlar',url:share.dataset.share}).catch(()=>{});else{await navigator.clipboard.writeText(share.dataset.share).catch(()=>{});toast(t('copied'));}return;}
  const exp=e.target.closest('[data-export]'); if(exp){try{const r=await doAction('exportShop',{format:exp.dataset.export},exp);const blob=new Blob([r.content],{type:r.format==='csv'?'text/csv':'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`schichtklar-${state.shop.name||'shop'}.${r.format}`;a.click();URL.revokeObjectURL(a.href);}catch{}return;}
  const del=e.target.closest('[data-delete-shop]'); if(del){
    openSheet({head:`<h2>${esc(t('deleteShop'))}</h2>`,body:`<p class="muted">${esc(t('confirmDelete'))}</p><input id="deleteConfirm" placeholder="${esc(del.dataset.name)}"><button class="btn danger mt" id="confirmDelete">${esc(t('delete'))}</button>`});
    $('#confirmDelete').onclick=async ev=>{try{await doAction('deleteShop',{shopId:del.dataset.deleteShop,confirmName:$('#deleteConfirm').value},ev.currentTarget);closeSheet(false);history.back();if(state.role!=='admin')location.reload();toast(t('done'));}catch{toast(t('error'));}};return;}
  const btn=e.target.closest('[data-action]'); if(!btn)return; const a=btn.dataset.action;
  try{
    if(a==='sheetBack'||a==='sheetClose')closeSheet(true);
    else if(a==='notifications')notificationsSheet();
    else if(a==='markRead'){await doAction('markNotificationsRead',{},btn);closeSheet(false);history.back();}
    else if(a==='createShop'){const r=await doAction('createShop',{},btn);linkSheet(t('managerLink'),r.managerPath);}
    else if(a==='seedTest'){const r=await doAction('seedTest',{},btn);openSheet({head:`<h2>🧪 ${esc(r.shop.name)}</h2>`,body:`<p class="muted">${esc(t('sendOnly'))}</p><button class="btn" data-copy="${esc(new URL(r.managerPath,location.origin).href)}">${esc(t('managerLink'))} · ${esc(t('copy'))}</button>${r.employees.map(x=>`<button class="btn secondary mt" data-copy="${esc(new URL(x.path,location.origin).href)}">${esc(t('employeeLink'))} · ${esc(x.name)}</button>`).join('')}`});}
    else if(a==='setupManager')await doAction('setupManager',{shopName:$('#shopName').value,managerName:$('#managerName').value,weeklyLimit:$('#weeklyLimit').value,availabilityDeadlineDay:$('#deadlineDay').value,lang},btn);
    else if(a==='confirmEmployee')await doAction('confirmEmployee',{name:$('#confirmName').value,lang},btn);
    else if(a==='showMoreTeam'){$$('.teamExtra').forEach(el=>el.classList.remove('hiddenCard','teamExtra'));btn.remove();const sh=document.getElementById('teamShowing');if(sh)sh.textContent=$$('.teamCard:not(.hiddenCard)').length;}
    else if(a==='addEmployee')addEmployeeSheet();
    else if(a==='addShift')addShiftSheet(btn.dataset.date||todayStr());
    else if(a==='publishMonth'){await doAction('publishMonth',{month:monthCursor},btn);toast(t('done'));}
    else if(a==='unpublishMonth'){await doAction('unpublishMonth',{month:monthCursor},btn);toast(t('done'));}
    else if(a==='copyWeek'){const r=await doAction('copyPreviousWeek',{weekStart:weekCursor},btn);toast(`${r.count} ${t('done')}`);}
    else if(a==='saveAvailability'){await doAction('saveAvailability',{month:availMonth,days:availDraft.days},btn);toast(t('saved'));}
    else if(a==='toggleSound'){soundOn=!soundOn;localStorage.setItem('sk-sound',soundOn?'1':'0');if(soundOn)playNotifSound();render();if(sheetOpen)notificationsSheet(false);}
    else if(a==='enableNotifications'||a==='notifModeSystem')await enablePush();
    else if(a==='notifModeApp')await setNotifModeApp();
    else if(a==='testNotification'){
      if(notifMode==='app'){
        if(sheetOpen){closeSheet(false);history.back();}
        setTimeout(()=>{enqueueNotifications([{id:'test-'+Date.now(),type:'test',data:{},url:state.role==='manager'?'/manager':'/employee',createdAt:Date.now()}]);render();},30);
      }else if(await enablePush()){
        const r=await api('/api/test-push',{method:'POST',body:'{}'});toast(r.pushOk?t('done'):t('notifOff'));
      }
    }
    else if(a==='install'){if(deferredInstall){deferredInstall.prompt();await deferredInstall.userChoice;deferredInstall=null;}else toast(t('installHelp'));}
  }catch{}
});
async function init(){
  history.replaceState({app:true,root:true,depth:1,screen:'home',params:{}},'',location.pathname);
  const wanted=params.get('screen');
  try{await loadState();}
  catch(e){
    $('#app').innerHTML=`<section class="hero"><div class="eyebrow">SchichtKlar · ${VERSION}</div><h2>${esc(t('unknownLink'))}</h2><p>${esc(t('askNewLink'))}</p></section><section class="card errorBox"><button class="btn" onclick="location.reload()">${esc(t('retry'))}</button></section>${languageCard()}`;
    return;
  }
  await refreshPushState(true);
  if(wanted&&['requests','schedule','employees','availability','more'].includes(wanted))navigate(wanted,{swap:params.get('swap')||''});
  clearInterval(pollTimer);pollTimer=setInterval(pollNotifications,15000);clearInterval(liveTimer);liveTimer=setInterval(updateLiveIndicator,5000);
}
window.addEventListener('offline',updateLiveIndicator);
window.addEventListener('online',()=>{updateLiveIndicator();pollNotifications();});
document.addEventListener('visibilitychange',()=>{updateLiveIndicator();if(document.visibilityState==='visible')pollNotifications();});
init();
