
"use strict";
/* ---------- reservation engine (EL / DE) ---------- */
var DAYS = [
  {key:"mon", el:"Δευτέρα", de:"Montag", open:17, close:23, words:["δευτέρα","δευτερα","montag"]},
  {key:"tue", el:"Τρίτη", de:"Dienstag", open:null, close:null, words:["τρίτη","τριτη","dienstag"]},
  {key:"wed", el:"Τετάρτη", de:"Mittwoch", open:17, close:23, words:["τετάρτη","τεταρτη","mittwoch"]},
  {key:"thu", el:"Πέμπτη", de:"Donnerstag", open:17, close:23, words:["πέμπτη","πεμπτη","donnerstag"]},
  {key:"fri", el:"Παρασκευή", de:"Freitag", open:17, close:23, words:["παρασκευή","παρασκευη","freitag"]},
  {key:"sat", el:"Σάββατο", de:"Samstag", open:17, close:23, words:["σάββατο","σαββατο","samstag","sonnabend"]},
  {key:"sun", el:"Κυριακή", de:"Sonntag", open:14, close:23, words:["κυριακή","κυριακη","sonntag"]}
];
var NUMWORDS = {"ένα":1,"ένας":1,"μία":1,"δυο":2,"δύο":2,"τρία":3,"τρείς":3,"τέσσερα":4,"τέσσερις":4,
  "πέντε":5,"έξι":6,"εφτά":7,"επτά":7,"οχτώ":8,"οκτώ":8,"εννιά":9,"εννέα":9,"δέκα":10,"έντεκα":11,"δώδεκα":12,
  "eins":1,"zwei":2,"drei":3,"vier":4,"fünf":5,"sechs":6,"sieben":7,"acht":8,"neun":9,"zehn":10,"elf":11,"zwölf":12};
var pending = null; // current channel pending
var pendingByChannel={};
function channelPending(){
  var ch=window.currentCustomerChannel||"WhatsApp";
  if(!pendingByChannel[ch])pendingByChannel[ch]=null;
  pending=pendingByChannel[ch];return ch;
}
function savePending(){pendingByChannel[window.currentCustomerChannel||"WhatsApp"]=pending;}
function dateForDay(dayObj,explicit){
  var now=new Date();now.setHours(12,0,0,0);
  if(explicit){var d=new Date(explicit+"T12:00:00");if(d<now)d.setFullYear(d.getFullYear()+1);return window.AlazaniDates.isoDate(d);}
  var map={sun:0,mon:1,tue:2,wed:3,thu:4,fri:5,sat:6};
  var add=(map[dayObj.key]-now.getDay()+7)%7;
  var d2=new Date(now);d2.setDate(d2.getDate()+add);return window.AlazaniDates.isoDate(d2);
}
function parseExplicitDate(t){
  var m=t.match(/(\d{1,2})[\/.](\d{1,2})(?:[\/.](\d{2,4}))?/);
  if(!m||/:/.test(t.slice(Math.max(0,m.index-1),m.index+6)))return null;
  var y=m[3]?+m[3]:new Date().getFullYear();if(y<100)y+=2000;
  return y+"-"+("0"+(+m[2])).slice(-2)+"-"+("0"+(+m[1])).slice(-2);
}
function greetingWord(lang){
  var h=new Date().getHours();
  return lang==="de"?(h<11?"Guten Morgen":h<18?"Guten Tag":"Guten Abend"):(h<12?"Καλημέρα":h<18?"Καλησπέρα":"Καλησπέρα");
}
function freshPending(lang){ return {day:null,time:null,persons:null,name:null,notes:[],lang:lang,awaiting:null}; }
function isGreek(t){ return /[Ͱ-Ͽ]/.test(t); }
function dayName(d, lang){ return lang === "de" ? d.de : d.el; }
function parseDay(t){
  var low = t.toLowerCase();
  for (var i = 0; i < DAYS.length; i++)
    for (var j = 0; j < DAYS[i].words.length; j++)
      if (low.indexOf(DAYS[i].words[j]) !== -1) return DAYS[i];
  var today = new Date().getDay(); // 0 Sun
  var map = ["sun","mon","tue","wed","thu","fri","sat"];
  if (/σήμερα|σημερα|heute/.test(low)) return DAYS.filter(function(d){return d.key===map[today];})[0];
  if (/μεθαύριο|μεθαυριο|übermorgen|ubermorgen/.test(low)) return DAYS.filter(function(d){return d.key===map[(today+2)%7];})[0];
  if (/αύριο|αυριο|morgen/.test(low)) return DAYS.filter(function(d){return d.key===map[(today+1)%7];})[0];
  var ex=parseExplicitDate(t);if(ex)return DAYS.filter(function(d){return d.key===map[new Date(ex+"T12:00:00").getDay()];})[0];
  return null;
}
function parseTime(t){
  var m = t.match(/(\d{1,2})[:.](\d{2})/);
  if (m) return {h:+m[1], min:+m[2]};
  m = t.toLowerCase().match(/(?:στις|στη|ώρα|ωρα|um)\s*(\d{1,2})(?!\d)/);
  if (m) { var h = +m[1]; if (h < 12) h += 12; return {h:h, min:0}; }
  return null;
}
function fmtTime(tm){ return ("0"+tm.h).slice(-2) + ":" + ("0"+tm.min).slice(-2); }
function parsePersons(t){
  var m = t.match(/(\d{1,2})\s*(άτομα|ατόμων|ατομα|personen|leute|gäste|gaeste)/i);
  if (m) return +m[1];
  m = t.toLowerCase().match(/(?:για|für|fuer)\s+(\d{1,2})(?!\d)/);
  if (m) return +m[1];
  var low = " " + t.toLowerCase() + " ";
  for (var w in NUMWORDS) {
    if (low.indexOf(" " + w + " ") !== -1 && /(άτομ|ατομ|personen|leute|gäste|για|für)/.test(low)) return NUMWORDS[w];
  }
  return null;
}
function parseName(t){
  var m = t.match(/(?:στο όνομα|στο ονομα|όνομα|ονομα|auf den namen|name ist|ich heiße|ich heisse)\s+([^\d,.!]+)/i);
  if (m) return m[1].trim().replace(/\s+/g, " ");
  return null;
}
var T = {
  el:{
    greet:"Καλησπέρα και καλώς ήρθατε στο Alazani Valley! Είμαι ο AI γραμματέας του εστιατορίου. Για ποια μέρα θέλετε κράτηση;",
    askDay:"Για ποια μέρα θέλετε την κράτηση; (Δευτέρα και Τετάρτη–Σάββατο 17:00–23:00, Κυριακή 14:00–23:00, Τρίτη κλειστά)",
    askTime:function(d){ return "Τι ώρα την " + d + ";"; },
    askPersons:"Για πόσα άτομα;",
    askName:"Σε ποιο όνομα να κλείσω την κράτηση;",
    tuesday:"Την Τρίτη είμαστε κλειστά. Κλειστή εκδήλωση Τρίτη γίνεται μόνο κατόπιν συνεννόησης με την ιδιοκτήτρια. Θέλετε να σας κλείσω για Τετάρτη, ίδια ώρα;",
    tooEarly:function(d,o){ return "Την " + d + " ανοίγουμε στις " + o + ":00. Να σας κλείσω στις " + o + ":00 ή αργότερα;"; },
    tooLate:"Αυτή την ώρα η κουζίνα μας έχει κλείσει (κλείνουμε 23:00). Θέλετε νωρίτερα, π.χ. 20:00 ή 21:00;",
    summary:function(p){ return "Να επιβεβαιώσω: " + (p.dateIso?dateLabel(p.dateIso):p.day.el) + " στις " + fmtTime(p.time) + ", " + p.persons +
      " άτομα, στο όνομα " + p.name + (p.notes.length ? " (" + p.notes.join(", ") + ")" : "") + ". Σωστά;"; },
    booked:function(p){ return "Έγινε! Η κράτησή σας για " + (p.dateIso?dateLabel(p.dateIso):p.day.el) + " στις " + fmtTime(p.time) + " (" + p.persons +
      " άτομα, " + p.name + ") επιβεβαιώθηκε. Σας περιμένουμε στη Schmellerstraße 17. Καλή όρεξη!"; },
    group:function(p){ return "Για ομάδα " + p.persons + " ατόμων χρειάζεται έγκριση της ιδιοκτήτριας. Έστειλα την αίτησή σας (" +
      (p.dateIso?dateLabel(p.dateIso):p.day.el) + " " + fmtTime(p.time) + ", " + p.name + ") και θα σας επιβεβαιώσουμε σύντομα. Ευχαριστούμε!"; },
    allergy:"Το σημείωσα και το έστειλα στην κουζίνα σαν σημαντική σημείωση. ",
    hours:"Ωράρια: Δευτέρα και Τετάρτη–Σάββατο 17:00–23:00, Κυριακή 14:00–23:00. Τρίτη κλειστά. Στις αργίες καλέστε μας στο 0176 7018 7478. Θέλετε να κλείσω κράτηση;",
    address:"Είμαστε Schmellerstraße 17, 80337 München, κοντά Theresienwiese και Goetheplatz. U-Bahn Goetheplatz U3/U6, λίγα λεπτά περπάτημα. Parking γύρω είναι δύσκολο. Τηλέφωνο 0176 7018 7478, email kontakt@alazani-restaurant.de. Θέλετε να κλείσω κράτηση;",
    menu:"Κλασικά μας: Adjaruli Chatschapuri, Chinkali, Mtsvadi από σχάρα, Phali, Badridschani και Tabaka. Έχουμε παιδικό μενού και γεωργιανά κρασιά. Ενδεικτικά από επίσημο μενού 28/12/2026: Adjaruli 19,50 €, Chinkali 13,50 € — τιμές μπορεί να αλλάξουν. Θέλετε κράτηση;",
    rooms:"Κύρια αίθουσα έως 62 άτομα, private Lounge 26 για γιορτές/οικογενειακά/εταιρικά, καλοκαίρι και βεράντα. Για ομάδες φτιάχνουμε μενού μοιράσματος, vegetarian/vegan και αλλεργίες κατόπιν συνεννόησης. Θέλετε να στείλω αίτημα για έγκριση ιδιοκτήτριας;",
    veg:"Έχουμε πολλά vegetarian/vegan: Phali, Badridschani με καρύδι, Lobio και Chatschapuri. Αλλεργιογόνα υπάρχουν στο ψηφιακό μενού· πείτε μας αλλεργία και τη σημειώνω στην κουζίνα. Θέλετε κράτηση;",
    wine:"Σερβίρουμε γεωργιανά κρασιά από Καχετία, μεταξύ άλλων Rkatsiteli Qvevri σε πήλινο αμφορέα, Borjomi και γεωργιανές λεμονάδες. Θέλετε κράτηση;",
    fallback:"Μπορώ να σας βοηθήσω με κράτηση, ωράρια και πληροφορίες για τα πιάτα μας. Π.χ. γράψτε: «Κράτηση Σάββατο 19:30 για 4 άτομα»."
  },
  de:{
    greet:"Guten Abend und willkommen im Alazani Valley! Ich bin der AI-Sekretär des Restaurants. Für welchen Tag möchten Sie reservieren?",
    askDay:"Für welchen Tag möchten Sie reservieren? (Montag und Mittwoch–Samstag 17:00–23:00, Sonntag 14:00–23:00, Dienstag geschlossen)",
    askTime:function(d){ return "Um wie viel Uhr am " + d + "?"; },
    askPersons:"Für wie viele Personen?",
    askName:"Auf welchen Namen darf ich reservieren?",
    tuesday:"Am Dienstag haben wir geschlossen. Eine geschlossene Veranstaltung am Dienstag geht nur nach Absprache mit der Inhaberin. Darf ich für Mittwoch zur gleichen Zeit reservieren?",
    tooEarly:function(d,o){ return "Am " + d + " öffnen wir um " + o + ":00 Uhr. Soll ich für " + o + ":00 Uhr oder später reservieren?"; },
    tooLate:"Um diese Zeit ist unsere Küche geschlossen (wir schließen um 23:00). Geht es früher, z. B. 20:00 oder 21:00 Uhr?",
    summary:function(p){ return "Ich fasse zusammen: " + p.day.de + " um " + fmtTime(p.time) + " Uhr, " + p.persons +
      " Personen, auf den Namen " + p.name + (p.notes.length ? " (" + p.notes.join(", ") + ")" : "") + ". Ist das richtig?"; },
    booked:function(p){ return "Erledigt! Ihre Reservierung für " + p.day.de + " um " + fmtTime(p.time) + " Uhr (" + p.persons +
      " Personen, " + p.name + ") ist bestätigt. Wir freuen uns auf Sie in der Schmellerstraße 17!"; },
    group:function(p){ return "Für eine Gruppe von " + p.persons + " Personen braucht es die Bestätigung der Inhaberin. " +
      "Ich habe Ihre Anfrage (" + p.day.de + " " + fmtTime(p.time) + " Uhr, " + p.name + ") weitergeleitet und wir melden uns in Kürze. Vielen Dank!"; },
    allergy:"Ich habe es notiert und als wichtigen Hinweis an die Küche geschickt. ",
    hours:"Öffnungszeiten: Montag und Mittwoch–Samstag 17:00–23:00, Sonntag 14:00–23:00. Dienstag geschlossen. An Feiertagen bitte kurz anrufen: 0176 7018 7478. Möchten Sie reservieren?",
    address:"Sie finden uns in der Schmellerstraße 17, 80337 München, nahe Theresienwiese und Goetheplatz. U-Bahn Goetheplatz U3/U6, wenige Gehminuten. Parkplätze sind knapp. Telefon 0176 7018 7478, E-Mail kontakt@alazani-restaurant.de. Möchten Sie reservieren?",
    menu:"Unsere Klassiker: Adjaruli Chatschapuri, Chinkali, Mtsvadi vom Grill, Phali, Badridschani und Tabaka. Es gibt ein Kindermenü und georgische Weine. Beispielpreise aus der offiziellen Karte vom 28.12.2026: Adjaruli 19,50 €, Chinkali 13,50 € — Preise können sich ändern. Möchten Sie reservieren?",
    rooms:"Hauptraum bis 62 Gäste, private Lounge für 26 Gäste für Feiern/Familie/Firmen, im Sommer auch Terrasse. Für Gruppen stellen wir Menüs zum Teilen zusammen, vegetarisch/vegan und Allergien nach Absprache. Soll ich eine Anfrage an die Inhaberin schicken?",
    veg:"Wir haben viele vegetarische/vegane Gerichte: Phali, Badridschani mit Walnuss, Lobio und Chatschapuri. Allergene stehen in der digitalen Karte; nennen Sie uns Allergien, ich notiere sie für die Küche. Möchten Sie reservieren?",
    wine:"Wir servieren georgische Weine aus Kachetien, u. a. Rkatsiteli Qvevri aus Tonamphoren, Borjomi und georgische Limonaden. Möchten Sie reservieren?",
    fallback:"Ich helfe gern bei Reservierung, Öffnungszeiten und Fragen zu unseren Gerichten. Schreiben Sie z. B.: „Reservierung Samstag 19:30 für 4 Personen“."
  }
};
function yesNo(t){
  var low = " " + t.toLowerCase().trim() + " ";
  if (/(^|\s)(ναι|σωστά|σωστα|εντάξει|ενταξει|οκ|ok|ja|genau|richtig|gerne|bitte)(\s|[.!]|$)/.test(low)) return "yes";
  if (/(^|\s)(όχι|οχι|nein)(\s|[.!]|$)/.test(low)) return "no";
  return null;
}
function nextQuestion(p){
  var t = T[p.lang];
  if (!p.day) { p.awaiting = "day"; return t.askDay; }
  if (!p.time) { p.awaiting = "time"; return t.askTime(dayName(p.day, p.lang)); }
  if (!p.persons) { p.awaiting = "persons"; return t.askPersons; }
  if (!p.name) { p.awaiting = "name"; return t.askName; }
  p.awaiting = "confirm";
  return t.summary(p);
}
function finishBooking(p){
  var iso=p.dateIso||dateForDay(p.day,p.explicitDate);
  var room=p.notes.some(function(n){return /Lounge/.test(n);})?"lounge":p.notes.some(function(n){return /Βεράντα|Terrasse/.test(n);})?"terrace":"main";
  var cap=room==="lounge"?26:room==="terrace"?40:62;
  if (typeof occAt === "function" && occAt(occMins(fmtTime(p.time)), 120, room, iso).total + p.persons > cap) {
    p.time = null; p.awaiting = "time";savePending();
    return p.lang === "de" ? "Zu dieser Zeit ist dieser Bereich voll. Welche andere Uhrzeit passt Ihnen?" : "Εκείνη την ώρα αυτός ο χώρος είναι γεμάτος. Ποια άλλη ώρα σας βολεύει;";
  }
  var group = p.persons >= 9;
  var hasAllergy = p.notes.some(function(n){ return /λλεργ|llerg/.test(n); });
  addReservation({
    date: iso, room: room,
    day: p.day.el, time: fmtTime(p.time), name: p.name, persons: p.persons,
    note: p.notes.join(", "), channel: window.currentCustomerChannel || "WhatsApp", status: group ? "wait" : (hasAllergy ? "imp" : "ok"),
    important: hasAllergy
  });
  var reply = group ? T[p.lang].group(p) : T[p.lang].booked(p);
  pending = null;savePending();
  return reply;
}
function engineReply(text){
  var lang = isGreek(text) ? "el" : "de";
  var low = text.toLowerCase();
  channelPending();
  if(typeof OA!=="undefined"&&OA.paused){
    if(typeof notify==="function")notify("Μήνυμα πελάτη ενώ ο γραμματέας είναι σε παύση: «"+text+"»",true);
    return lang==="de"?"Vielen Dank! Im Moment bestätigen wir nur telefonisch. Die Inhaberin wurde informiert und meldet sich gleich.":"Ευχαριστούμε! Αυτή τη στιγμή επιβεβαιώνουμε μόνο τηλεφωνικά. Η ιδιοκτήτρια ενημερώθηκε και θα σας απαντήσει αμέσως.";
  }
  if(typeof OA!=="undefined"&&OA.takeover){
    if(typeof notify==="function")notify("Μήνυμα πελάτη στη συνομιλία που πήρε η ιδιοκτήτρια: «"+text+"»",true);
    return lang==="de"?"Vielen Dank! Die Inhaberin antwortet Ihnen persönlich in Kürze.":"Ευχαριστούμε! Η ιδιοκτήτρια θα σας απαντήσει η ίδια σε λίγο.";
  }
  if (!pending) pending = freshPending(lang);
  var p = pending;
  p.lang = lang;
  var t = T[lang];

  /* pending confirmations first */
  if (p.awaiting === "tuesday") {
    if (yesNo(text) === "yes") {
      p.day = DAYS[2]; p.awaiting = null;
      return nextQuestion(p);
    }
    if (yesNo(text) === "no") { p.day = null; p.awaiting = null; return t.askDay; }
  }
  if (p.awaiting === "confirm") {
    if (yesNo(text) === "yes") return finishBooking(p);
    if (yesNo(text) === "no") { pending = freshPending(lang); return t.askDay; }
  }

  /* FAQ intents (only when not mid-booking details) */
  var hasBookingData = parseDay(text) || parseTime(text) || parsePersons(text);
  if (!hasBookingData) {
    if (/ωράρι|ωραρι|ανοιχτ|κλειστ|öffnungs|offnungs|geöffnet|geoffnet|geschlossen/.test(low)) return t.hours;
    if (/διεύθυνση|διευθυνση|πού είστε|που ειστε|adresse|wo sind|wo ist|u-bahn|ubahn|μετρό|μετρο|parking|πάρκινγκ|παρκινγκ|parkplatz|τηλέφωνο|τηλεφωνο|telefon|email|e-mail/.test(low)) return t.address;
    if (/lounge|αίθουσα|αιθουσα|βεράντα|βεραντα|terrasse|γιορτή|γιορτη|feier|ομάδα|ομαδα|gruppe|εταιρικό|εταιρικο|firmenfeier|χώρος|χωρος|raum/.test(low)) return t.rooms;
    if (/chatschapuri|χατσαπούρι|χατσαπουρι|chinkali|χινκάλι|χινκαλι|mtsvadi|phali|badridschani|tabaka|μενού|μενου|speisekarte|πιάτα|πιατα|gerichte|essen|παιδικό|παιδικο|kindermenü|kindermenu|τιμή|τιμη|preis/.test(low)) return t.menu;
    if (/χορτοφαγ|vegetarisch|vegan/.test(low)) return t.veg;
    if (/κρασί|κρασι|wein|qvevri/.test(low)) return t.wine;
    if (/^(γεια|καλησπέρα|καλησπερα|καλημέρα|καλημερα|hallo|guten)/.test(low) && !p.day && !p.time)
      return t.greet;
  }

  /* collect booking fields */
  var d = parseDay(text); if (d) {p.day = d;p.explicitDate=parseExplicitDate(text);
    if(/μεθαύριο|μεθαυριο|übermorgen|ubermorgen/.test(low)){var dd=new Date();dd.setDate(dd.getDate()+2);p.dateIso=window.AlazaniDates.isoDate(dd);}
    else if(/αύριο|αυριο|morgen/.test(low)){var dd2=new Date();dd2.setDate(dd2.getDate()+1);p.dateIso=window.AlazaniDates.isoDate(dd2);}
    else if(/σήμερα|σημερα|heute|απόψε|αποψε/.test(low))p.dateIso=window.AlazaniDates.today;
    else p.dateIso=dateForDay(d,p.explicitDate);
  }
  var tm = parseTime(text); if (tm) p.time = tm;
  var persons = parsePersons(text);
  if (persons) p.persons = persons;
  else if (p.awaiting === "persons") {
    var bare = text.match(/(\d{1,2})/);
    if (bare) p.persons = +bare[1];
    else for (var w in NUMWORDS) if (low.indexOf(w) !== -1) { p.persons = NUMWORDS[w]; break; }
  }
  var nm = parseName(text);
  if (nm) p.name = nm;
  else if (p.awaiting === "name" && text.trim().length > 1 && !parseDay(text) && !parseTime(text))
    p.name = text.trim().replace(/[.!]+$/, "");

  var allergyNote = null;
  if (/αλλεργ|allerg|γλουτέν|γλουτεν|gluten|ξηροί καρποί|ξηροι καρποι|nüsse|nusse/.test(low)) {
    allergyNote = lang === "de" ? "Allergie-Hinweis" : "Σημείωση αλλεργίας";
    if (p.notes.indexOf(allergyNote) === -1) p.notes.push(allergyNote);
  }
  if (/παιδικό κάθισμα|παιδικο καθισμα|kinderstuhl/.test(low)) {
    var kn = lang === "de" ? "Kinderstuhl" : "Παιδικό κάθισμα";
    if (p.notes.indexOf(kn) === -1) p.notes.push(kn);
  }
  if (/γιορτή|γιορτη|γενέθλια|γενεθλια|feier|geburtstag|familienfest/.test(low)) {
    var fn = lang === "de" ? "Familienfeier" : "Οικογενειακή γιορτή";
    if (p.notes.indexOf(fn) === -1) p.notes.push(fn);
  }

  var extraNotes = [
    [/lounge|ιδιωτικό|ιδιωτικο/, lang === "de" ? "Lounge" : "Lounge"],
    [/κύρια αίθουσα|κυρια αιθουσα|hauptraum/, lang === "de" ? "Hauptraum" : "Κύρια αίθουσα"],
    [/βεράντα|βεραντα|terrasse/, lang === "de" ? "Terrasse" : "Βεράντα"],
    [/μενού μοιράσματος|μενου μοιρασματος|menü zum teilen|menu zum teilen|sharing/, lang === "de" ? "Menü zum Teilen" : "Μενού μοιράσματος"],
    [/vegan|βίγκαν|βιγκαν/, "Vegan"],
    [/vegetarian|χορτοφαγ|vegetarisch/, lang === "de" ? "Vegetarisch" : "Χορτοφαγικό"],
    [/παιδικό μενού|παιδικο μενου|kindermenü|kindermenu/, lang === "de" ? "Kindermenü" : "Παιδικό μενού"],
    [/γενέθλια|γενεθλια|geburtstag/, lang === "de" ? "Geburtstag" : "Γενέθλια"],
    [/εταιρικό|εταιρικο|firmenfeier|business/, lang === "de" ? "Firmenfeier" : "Εταιρική εκδήλωση"]
  ];
  extraNotes.forEach(function(pair){ if (pair[0].test(low) && p.notes.indexOf(pair[1]) === -1) p.notes.push(pair[1]); });

  if(p.day&&p.dateIso&&typeof OA!=="undefined"&&OA.closed[p.dateIso]){
    var cd=(typeof OA_CLOSED_DAYS!=="undefined"?OA_CLOSED_DAYS:[]).filter(function(x){return x.id===p.dateIso;})[0];
    p.day=null;p.dateIso=null;p.awaiting="day";savePending();
    return lang==="de"?"An diesem Tag haben wir geschlossen"+(cd?" ("+cd.why+")":"")+". Welcher andere Tag passt Ihnen?":"Εκείνη την ημέρα είμαστε κλειστά"+(cd?" ("+cd.why+")":"")+". Ποια άλλη μέρα σας βολεύει;";
  }
  if(p.day&&p.time&&p.dateIso===window.AlazaniDates.today){
    var nowD=new Date(),req=p.time.h*60+p.time.min,nowM=nowD.getHours()*60+nowD.getMinutes();
    if(req<=nowM){p.time=null;p.awaiting="time";savePending();return lang==="de"?"Diese Uhrzeit ist heute schon vorbei. Welche spätere Uhrzeit passt Ihnen?":"Αυτή η ώρα σήμερα πέρασε. Ποια μεταγενέστερη ώρα σας βολεύει;";}
    if(typeof OA!=="undefined"&&OA.appliedHour&&req>(OA.appliedHour-1)*60){var ah=OA.appliedHour;p.time=null;p.awaiting="time";savePending();return lang==="de"?"Heute schließen wir früher, um "+ah+":00 Uhr. Letzte Reservierung "+(ah-1)+":00 Uhr. Passt Ihnen das?":"Σήμερα κλείνουμε νωρίτερα, στις "+ah+":00. Τελευταία κράτηση "+(ah-1)+":00. Σας βολεύει;";}
  }
  if (p.day && p.day.key === "tue") { p.awaiting = "tuesday"; savePending(); return t.tuesday; }
  if (p.day && p.time) {
    if (p.time.h < p.day.open) { var o = p.day.open, dn = dayName(p.day, lang); p.time = null; p.awaiting = "time"; return t.tooEarly(dn, o); }
    if (p.time.h >= 22 && (p.time.h > 22 || p.time.min > 30)) { p.time = null; p.awaiting = "time"; return t.tooLate; }
  }

  if (!p.day && !p.time && !p.persons && !p.name && !allergyNote) {savePending();return t.fallback;}
  var q = nextQuestion(p);savePending();
  return (allergyNote ? t.allergy : "") + q;
}

/* ---------- free chat wiring ---------- */
var busy = false;
function handleUserText(text, speakBack){
  if (!text.trim() || busy) return Promise.resolve();
  busy = true;
  addMsg("me", text);
  var reply = engineReply(text);
  return aiSay(reply).then(function(){
    busy = false;
    if (speakBack) speak(reply);
    return reply;
  });
}
$("composer").addEventListener("submit", function(e){
  e.preventDefault();
  var v = inputEl.value; inputEl.value = "";
  handleUserText(v, false);
});
document.querySelectorAll("#chips .chip").forEach(function(chip){
  chip.addEventListener("click", function(){ handleUserText(chip.textContent, false); });
});
$("resetBtn").addEventListener("click", function(){
  if(window.resetAllConversations)window.resetAllConversations();else{chatEl.innerHTML="";pending=null;pendingByChannel={};greet();}
});
function greet(){
  addMsg("ai", greetingWord("el")+"! Είμαι ο AI γραμματέας του Alazani Valley. Γράψε μου σαν πελάτης — ελληνικά ή γερμανικά. / "+greetingWord("de")+"! Schreiben Sie mir gern auf Deutsch.");
}

/* ---------- scripted scenes ---------- */
var sceneRunning = false;
function playScene(lines, done){
  if (sceneRunning) return;
  sceneRunning = true;
  document.querySelectorAll(".scene").forEach(function(b){ b.disabled = true; });
  var i = 0;
  function step(){
    if (i >= lines.length) {
      sceneRunning = false;
      document.querySelectorAll(".scene").forEach(function(b){ b.disabled = false; });
      if (done) done();
      return;
    }
    var line = lines[i++];
    if (line[0] === "me") { addMsg("me", line[1]); setTimeout(step, 950); }
    else if (line[0] === "sys") { addMsg("sys", line[1]); setTimeout(step, 950); }
    else aiSay(line[1], 1050).then(function(){ setTimeout(step, 350); });
  }
  step();
}
var SCENES = {
  whatsapp: {
    lines: [
      ["sys", "WhatsApp · Σάββατο 11:20 — το μαγαζί ανοίγει 17:00"],
      ["me", "Hallo! Wir möchten gern am Samstag um 19:00 Uhr einen Tisch für 4 Personen reservieren. Geht das?"],
      ["ai", "Guten Tag und willkommen im Alazani Valley! Ja, Samstag 19:00 Uhr für 4 Personen geht. Auf welchen Namen darf ich reservieren?"],
      ["me", "Auf den Namen Weber. Und wir brauchen bitte einen Kinderstuhl."],
      ["ai", "Sehr gern: Samstag 19:00 Uhr, 4 Personen, Familie Weber, mit Kinderstuhl. Ist das richtig?"],
      ["me", "Ja, genau."],
      ["ai", "Erledigt! Ihre Reservierung ist bestätigt. Wir freuen uns auf Sie in der Schmellerstraße 17!"]
    ],
    done: function(){
      addReservation({day:"Σάββατο", time:"19:00", name:"Familie Weber", persons:4, note:"Παιδικό κάθισμα (WhatsApp)", status:"ok"});
    }
  },
  tuesday: {
    lines: [
      ["sys", "Κλήση · Τρίτη 18:40 — το μαγαζί είναι κλειστό"],
      ["ai", "Καλησπέρα, Alazani Valley. Είμαι ο AI γραμματέας του εστιατορίου. Πώς μπορώ να βοηθήσω;"],
      ["me", "Καλησπέρα, θέλω ένα τραπέζι για απόψε, για δύο άτομα, κατά τις οχτώ."],
      ["ai", "Σήμερα Τρίτη είμαστε κλειστά. Θέλετε να σας κλείσω για αύριο Τετάρτη στις 20:00, για δύο άτομα;"],
      ["me", "Ναι, εντάξει. Στο όνομα Νικολάου."],
      ["ai", "Έγινε! Τετάρτη 20:00, δύο άτομα, στο όνομα Νικολάου. Σας περιμένουμε στη Schmellerstraße 17!"]
    ],
    done: function(){
      addReservation({day:"Τετάρτη", time:"20:00", name:"Νικολάου", persons:2, note:"Από κλήση Τρίτης (κλειστά)", status:"ok"});
    }
  },
  group: {
    lines: [
      ["sys", "WhatsApp · Πέμπτη 10:05 — το μαγαζί ανοίγει 17:00"],
      ["me", "Καλημέρα! Θέλουμε να κάνουμε οικογενειακή γιορτή το Σάββατο στις 19:30, θα είμαστε 14 άτομα. Γίνεται;"],
      ["ai", "Καλημέρα και χρόνια πολλά! Για ομάδα 14 ατόμων χρειάζεται έγκριση της ιδιοκτήτριας. Σε ποιο όνομα να στείλω την αίτηση;"],
      ["me", "Στο όνομα Παπαδοπούλου."],
      ["ai", "Έστειλα την αίτησή σας: Σάββατο 19:30, 14 άτομα, οικογενειακή γιορτή. Θα σας επιβεβαιώσουμε σύντομα. Ευχαριστούμε!"],
      ["sys", "Δες την εφαρμογή ιδιοκτήτριας, καρτέλα «Εγκρίσεις»: η αίτηση περιμένει έγκριση"]
    ],
    done: function(){
      addReservation({day:"Σάββατο", time:"19:30", name:"Παπαδοπούλου", persons:14, note:"Οικογενειακή γιορτή", status:"wait", important:false});
      if (window.openOwnerScreen) window.openOwnerScreen("approvals");
    }
  }
};
document.querySelectorAll(".scene").forEach(function(btn){
  btn.addEventListener("click", function(){
    var s = SCENES[btn.getAttribute("data-scene")];
    if (s) playScene(s.lines, s.done);
  });
});

/* ---------- voice call ---------- */
var callLang = "el-GR", recog = null, callActive = false, speaking = false;
function setMode(call){
  $("tabChat").classList.toggle("on", !call);
  $("tabCall").classList.toggle("on", call);
  $("callbox").classList.toggle("open", call);
  $("headSub").textContent = call ? "Τηλεφωνική δοκιμή · προσομοίωση κλήσης" : "AI γραμματέας · απαντάει αμέσως";
  if (!call) stopCall();
}
$("tabChat").addEventListener("click", function(){ setMode(false); });
$("tabCall").addEventListener("click", function(){ setMode(true); });
$("navCall").addEventListener("click", function(){ setMode(true); });
$("langEl").addEventListener("click", function(){ setLang("el-GR"); });
$("langDe").addEventListener("click", function(){ setLang("de-DE"); });
function setLang(l){
  callLang = l;
  $("langEl").classList.toggle("on", l === "el-GR");
  $("langDe").classList.toggle("on", l === "de-DE");
}
function speak(text){
  if (!("speechSynthesis" in window)) { listenAgain(); return; }
  speaking = true;
  $("callStatus").innerHTML = lic("volume") + " Ο γραμματέας μιλάει…";
  var u = new SpeechSynthesisUtterance(text);
  u.lang = isGreek(text) ? "el-GR" : "de-DE";
  u.rate = 1.0;
  var voices = window.speechSynthesis.getVoices();
  var v = voices.filter(function(x){ return x.lang && x.lang.indexOf(u.lang.slice(0,2)) === 0; })[0];
  if (v) u.voice = v;
  u.onend = u.onerror = function(){ speaking = false; listenAgain(); };
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(u);
}
function listenAgain(){
  if (!callActive || speaking) return;
  startListening();
}
function startListening(){
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) return;
  try {
    recog = new SR();
    recog.lang = callLang;
    recog.interimResults = false;
    recog.maxAlternatives = 1;
    recog.onresult = function(e){
      var text = e.results[0][0].transcript;
      $("callStatus").textContent = "Σε άκουσα: «" + text + "»";
      handleUserText(text, true);
    };
    recog.onerror = function(e){
      if (!callActive) return;
      if (e.error === "not-allowed" || e.error === "service-not-allowed") {
        $("callStatus").textContent = "Δεν δόθηκε άδεια μικροφώνου. Δώσε άδεια από τον browser και πάτα ξανά.";
        stopCall();
      } else if (e.error === "no-speech") {
        $("callStatus").textContent = "Δεν άκουσα κάτι — μίλα ξανά…";
        setTimeout(listenAgain, 400);
      }
    };
    recog.onend = function(){
      if (callActive && !speaking && !busy) setTimeout(listenAgain, 350);
    };
    recog.start();
    $("callStatus").innerHTML = lic("headphones") + " Ακούω… μίλα σαν πελάτης";
  } catch(err) { /* already running */ }
}
function stopCall(){
  callActive = false;
  $("micBtn").classList.remove("live");
  $("micBtn").innerHTML = lic("mic");
  if (recog) { try { recog.stop(); } catch(e){} recog = null; }
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  speaking = false;
  $("callStatus").textContent = "Πάτα το μικρόφωνο και μίλα σαν πελάτης";
}
$("micBtn").addEventListener("click", function(){
  if (callActive) { stopCall(); return; }
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) {
    $("callStatus").textContent = "Αυτός ο browser δεν υποστηρίζει αναγνώριση φωνής. Δοκίμασε Chrome στο κινητό ή γράψε στο chat.";
    return;
  }
  callActive = true;
  this.classList.add("live");
  this.innerHTML = lic("stop");
  var hello = callLang === "de-DE"
    ? "Guten Abend, Alazani Valley. Ich bin der AI-Sekretär des Restaurants. Wie kann ich helfen?"
    : "Καλησπέρα, Alazani Valley. Είμαι ο AI γραμματέας του εστιατορίου. Πώς μπορώ να βοηθήσω;";
  addMsg("ai", hello);
  speak(hello);
});

greet();
