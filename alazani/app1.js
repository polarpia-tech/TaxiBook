"use strict";
/* ---------- reservation engine (EL / DE) ---------- */
var DAYS = [
  {key:"mon", el:"Δευτέρα", de:"Montag", article:"την", open:17, close:23, words:["δευτέρα","δευτερα","montag"]},
  {key:"tue", el:"Τρίτη", de:"Dienstag", article:"την", open:null, close:null, words:["τρίτη","τριτη","dienstag"]},
  {key:"wed", el:"Τετάρτη", de:"Mittwoch", article:"την", open:17, close:23, words:["τετάρτη","τεταρτη","mittwoch"]},
  {key:"thu", el:"Πέμπτη", de:"Donnerstag", article:"την", open:17, close:23, words:["πέμπτη","πεμπτη","donnerstag"]},
  {key:"fri", el:"Παρασκευή", de:"Freitag", article:"την", open:17, close:23, words:["παρασκευή","παρασκευη","freitag"]},
  {key:"sat", el:"Σάββατο", de:"Samstag", article:"το", open:17, close:23, words:["σάββατο","σαββατο","samstag","sonnabend"]},
  {key:"sun", el:"Κυριακή", de:"Sonntag", article:"την", open:14, close:23, words:["κυριακή","κυριακη","sonntag"]}
];
var DAY_BY_KEY = {};
DAYS.forEach(function(d){ DAY_BY_KEY[d.key] = d; });
var DOW_KEYS = ["sun","mon","tue","wed","thu","fri","sat"];
var NUMWORDS = {"ένα":1,"ένας":1,"μία":1,"μια":1,"δυο":2,"δύο":2,"τρία":3,"τρείς":3,"τρεις":3,
  "τέσσερα":4,"τέσσερις":4,"πέντε":5,"έξι":6,"εφτά":7,"επτά":7,"οχτώ":8,"οκτώ":8,"εννιά":9,
  "εννέα":9,"δέκα":10,"έντεκα":11,"δώδεκα":12,
  "ein":1,"eine":1,"eins":1,"zwei":2,"drei":3,"vier":4,"fünf":5,"funf":5,"sechs":6,"sieben":7,
  "acht":8,"neun":9,"zehn":10,"elf":11,"zwölf":12,"zwolf":12};

/* Pending half-bookings are per channel AND per customer, so two
   customers on the same channel never share one conversation state.
   Hooks for other files:
     window.currentCustomerChannel / window.currentCustomerId  (set before
       calling engineReply, or pass {channel, customerId} as 2nd argument)
     window.clearPendingBooking(channel, customerId)
     window.noteRejectedReservation(reservation)  (called by app0) */
var pending = null;
var pendingByChannel = {};
var _pendingCtx = {channel: "WhatsApp", customerId: null};
function customerCtx(opts){
  opts = opts || {};
  return {
    channel: opts.channel || window.currentCustomerChannel || "WhatsApp",
    customerId: opts.customerId !== undefined ? opts.customerId
      : (window.currentCustomerId !== undefined ? window.currentCustomerId : null)
  };
}
function pendingKey(ctx){ return ctx.channel + "|" + (ctx.customerId || "default"); }
function channelPending(opts){
  _pendingCtx = customerCtx(opts);
  var key = pendingKey(_pendingCtx);
  if (!(key in pendingByChannel)) pendingByChannel[key] = null;
  pending = pendingByChannel[key];
  return _pendingCtx;
}
function savePending(){
  pendingByChannel[pendingKey(_pendingCtx)] = pending;
}
function clearPendingBooking(channel, customerId){
  var ctx = {channel: channel || _pendingCtx.channel,
    customerId: customerId !== undefined ? customerId : _pendingCtx.customerId};
  delete pendingByChannel[pendingKey(ctx)];
  if (pendingKey(ctx) === pendingKey(_pendingCtx)) pending = null;
}
window.clearPendingBooking = clearPendingBooking;
window.clearHalfBooking = clearPendingBooking;
window.getPendingBooking = function(channel, customerId){
  return pendingByChannel[pendingKey({channel: channel || "WhatsApp", customerId: customerId})] || null;
};

/* Takeover is for ONE customer. Hooks for app2 (owner screen):
     window.setTakeoverCustomer(channel, customerId) / clearTakeoverCustomer()
   …or set OA.takeoverChannel + OA.takeoverCustomerId (or
   OA.takeoverCustomers = ["WhatsApp|customer-id", …]).
   Legacy OA.takeover === true with no target means the demo WhatsApp
   customer only — SMS / Email / call customers are NOT blocked. */
var _takeoverTarget = null;
window.setTakeoverCustomer = function(channel, customerId){
  _takeoverTarget = channel ? {channel: channel, customerId: customerId || null} : null;
  return _takeoverTarget;
};
window.clearTakeoverCustomer = function(){ _takeoverTarget = null; };
function takeoverTarget(){
  if (_takeoverTarget) return _takeoverTarget;
  if (window.AlazaniTakeoverTarget) return window.AlazaniTakeoverTarget;
  var oa = window.OA || null;
  if (oa && (oa.takeoverChannel || oa.takeoverCustomerId))
    return {channel: oa.takeoverChannel || "WhatsApp", customerId: oa.takeoverCustomerId || null};
  return null;
}
function takeoverMatches(ctx){
  var oa = window.OA || null;
  if (oa && Array.isArray(oa.takeoverCustomers) && oa.takeoverCustomers.length) {
    return oa.takeoverCustomers.some(function(entry){
      if (typeof entry === "string")
        return entry === ctx.channel + "|" + (ctx.customerId || "default") ||
               entry === ctx.channel;
      return entry && entry.channel === ctx.channel &&
        (!entry.customerId || entry.customerId === ctx.customerId);
    });
  }
  var target = takeoverTarget();
  if (target) return target.channel === ctx.channel &&
    (!target.customerId || target.customerId === ctx.customerId);
  var st = window.OAState && window.OAState.takeover;
  if (st && st.active && st.channel === ctx.channel &&
      (!ctx.customerId || ctx.customerId === st.customer)) return true;
  if (oa && oa.takeover) return ctx.channel === "WhatsApp" && !ctx.customerId;
  return false;
}
window.isTakeoverFor = function(channel, customerId){
  return takeoverMatches({channel: channel || "WhatsApp", customerId: customerId || null});
};

function freshPending(lang){
  return {day: null, dateIso: null, explicitDate: null, time: null, persons: null,
    name: null, notes: [], room: null, lang: lang || "el", awaiting: null,
    proposed: null, rejectedFrom: null, handoff: null,
    existingAction: null, existingId: null, existingPatch: null, existingCandidates: null};
}
function isGreek(t){ return /[Ͱ-Ͽ]/.test(t); }
function detectLang(text, p){
  /* v64: secretary replies follow the saved customer language;
     RU/EN replies are generated from the Greek source and localized
     by i18n.js, DE uses the native German texts. */
  if (window.AlazaniI18n) return window.AlazaniI18n.getLang("customer") === "de" ? "de" : "el";
  var low = text.toLowerCase();
  var deHits = (low.match(/\b(ich|wir|möchte|moechte|reservierung|reservieren|tisch|personen|für|fuer|und|bitte|danke|uhr|samstag|sonntag|montag|dienstag|mittwoch|donnerstag|freitag|ja|nein|aber|auf den namen|guten|hallo|haben sie|gibt es|beschwerde|rechnung|verloren|stornieren|ändern|aendern|heute|morgen)\b/g) || []).length;
  var elHits = (low.match(/(κράτηση|κρατηση|θέλω|θελω|άτομα|ατομα|για|στις|όνομα|ονομα|ναι|όχι|οχι|αλλά|αλλα|ευχαριστώ|ευχαριστω|καλησπέρα|καλημερα|σαββατο|σάββατο|κυριακή|δευτέρα|τρίτη|τετάρτη|πέμπτη|παρασκευή|παράπονο|παραπονο|τιμολόγιο|τιμολογιο|ακύρωση|ακυρωση|αλλαγή|αλλαγη|ξέχασα|ξεχασα)/g) || []).length;
  if (deHits > elHits && deHits > 0) return "de";
  if (elHits > 0 || isGreek(text)) return "el";
  if (p && p.lang) return p.lang; /* short answers / names keep the language */
  return deHits ? "de" : "el";
}
function greetingWord(lang){
  var h = new Date().getHours();
  return lang === "de" ? (h < 11 ? "Guten Morgen" : h < 18 ? "Guten Tag" : "Guten Abend")
    : (h < 12 ? "Καλημέρα" : "Καλησπέρα");
}
function dayName(d, lang){ return lang === "de" ? d.de : d.el; }
function dayArticle(d){ return d.article || "την"; }
function dateLabelDe(iso){
  var d = window.AlazaniDates.parseIsoDate(iso);
  if (!d) return String(iso || "");
  var today = new Date(); today.setHours(12, 0, 0, 0);
  var diff = Math.round((d - today) / 86400000);
  var names = ["Sonntag","Montag","Dienstag","Mittwoch","Donnerstag","Freitag","Samstag"];
  var base = names[d.getDay()] + " " + d.getDate() + "." + (d.getMonth() + 1) + ".";
  return diff === 0 ? "heute, " + base : diff === 1 ? "morgen, " + base : base;
}
function pendingDateLabel(p, lang){
  if (!p.dateIso) return dayName(p.day, lang);
  return lang === "de" ? dateLabelDe(p.dateIso) : dateLabel(p.dateIso);
}
function fmtTime(tm){ return ("0" + tm.h).slice(-2) + ":" + ("0" + tm.min).slice(-2); }
function roomOfPending(p){
  if (p.room) return p.room;
  if (p.notes.some(function(n){ return /Lounge/.test(n); })) return "lounge";
  if (p.notes.some(function(n){ return /Βεράντα|Terrasse/.test(n); })) return "terrace";
  return "main";
}

/* ---------- date parsing with real calendar validation ---------- */
function validIso(y, m, d){
  var iso = y + "-" + ("0" + m).slice(-2) + "-" + ("0" + d).slice(-2);
  return window.AlazaniDates.parseIsoDate(iso) ? iso : null;
}
/* Returns {iso, invalid, raw, past, hasYear} or null.
   31/02 and 29/02/2026 are invalid (never rolled into March);
   "19.30 Uhr" is a time, never a date. */
var MONTH_NAMES = {
  "ιανουαρίου":1,"ιανουαριου":1,"ιανουάριο":1,"φεβρουαρίου":2,"φεβρουαριου":2,"φεβρουάριο":2,
  "μαρτίου":3,"μαρτιου":3,"μάρτιο":3,"απριλίου":4,"απριλιου":4,"απρίλιο":4,
  "μαΐου":5,"μαιου":5,"μάιο":5,"ιουνίου":6,"ιουνιου":6,"ιούνιο":6,
  "ιουλίου":7,"ιουλιου":7,"ιούλιο":7,"αυγούστου":8,"αυγουστου":8,"αύγουστο":8,
  "σεπτεμβρίου":9,"σεπτεμβριου":9,"σεπτέμβριο":9,"οκτωβρίου":10,"οκτωβριου":10,"οκτώβριο":10,
  "νοεμβρίου":11,"νοεμβριου":11,"νοέμβριο":11,"δεκεμβρίου":12,"δεκεμβριου":12,"δεκέμβριο":12,
  "januar":1,"februar":2,"märz":3,"maerz":3,"april":4,"mai":5,"juni":6,"juli":7,
  "august":8,"september":9,"oktober":10,"november":11,"dezember":12
};
function parseExplicitDateDetailed(t){
  var monthM = t.toLowerCase().match(/(\d{1,2})\.?\s*(?:η|ης)?\s+([a-zäöüßά-ώ]+)(?:\s+(\d{4}))?/);
  if (monthM && MONTH_NAMES[monthM[2]]) {
    var mYear = monthM[3] ? +monthM[3] : new Date().getFullYear();
    var mIso = validIso(mYear, MONTH_NAMES[monthM[2]], +monthM[1]);
    return mIso ? {iso: mIso, raw: monthM[0], hasYear: !!monthM[3], past: mIso < window.AlazaniDates.today}
      : {invalid: true, raw: monthM[0], hasYear: !!monthM[3]};
  }
  var isoM = t.match(/\b(\d{4})-(\d{1,2})-(\d{1,2})\b/);
  if (isoM) {
    var iso1 = validIso(+isoM[1], +isoM[2], +isoM[3]);
    return iso1 ? {iso: iso1, raw: isoM[0], hasYear: true, past: iso1 < window.AlazaniDates.today}
      : {invalid: true, raw: isoM[0], hasYear: true};
  }
  var re = /(\d{1,2})([\/.])(\d{1,2})(?:[\/.](\d{2,4}))?/g, m;
  while ((m = re.exec(t)) !== null) {
    var before = t.slice(Math.max(0, m.index - 12), m.index).toLowerCase();
    var after = t.slice(m.index + m[0].length, m.index + m[0].length + 8).toLowerCase();
    var day = +m[1], month = +m[3], sep = m[2];
    /* German time "19.30 Uhr" / "um 19.30" / bare "19.30" (minutes > 12) */
    if (sep === "." && !m[4] && day <= 23 && month <= 59 &&
        (/^\s*uhr/.test(after) || /\b(um|στις|στη|ώρα|ωρα)\s*$/.test(before) || month > 12)) {
      continue;
    }
    if (sep === "." && !m[4] && day <= 23 && month > 12 && month <= 59) continue;
    var year = m[4] ? +m[4] : new Date().getFullYear();
    if (year < 100) year += 2000;
    var iso = validIso(year, month, day);
    if (!iso) return {invalid: true, raw: m[0], hasYear: !!m[4]};
    return {iso: iso, raw: m[0], hasYear: !!m[4], past: iso < window.AlazaniDates.today};
  }
  return null;
}
function parseExplicitDate(t){
  var d = parseExplicitDateDetailed(t);
  return d && !d.invalid ? d.iso : null;
}
function dateForDay(dayObj, explicit){
  if (explicit && window.AlazaniDates.parseIsoDate(explicit)) return explicit;
  var now = new Date(); now.setHours(12, 0, 0, 0);
  var add = (DOW_KEYS.indexOf(dayObj.key) - now.getDay() + 7) % 7;
  return window.AlazaniDates.addDaysIso(window.AlazaniDates.today, add);
}
function dayObjForIso(iso){
  var d = window.AlazaniDates.parseIsoDate(iso);
  return d ? DAY_BY_KEY[DOW_KEYS[d.getDay()]] : null;
}
/* {day, dateIso, explicit, invalidDate, pastDate, hasYear} or null.
   An explicit date wins over a weekday word that disagrees with it. */
function parseDayDetailed(t){
  var low = t.toLowerCase();
  var explicit = parseExplicitDateDetailed(t);
  if (explicit && explicit.invalid)
    return {day: null, dateIso: null, invalidDate: explicit.raw, hasYear: explicit.hasYear};
  if (explicit) {
    return {day: dayObjForIso(explicit.iso), dateIso: explicit.iso, explicit: explicit.iso,
      pastDate: explicit.past ? explicit.iso : null, hasYear: explicit.hasYear};
  }
  var today = new Date().getDay();
  function rel(add){
    var iso = window.AlazaniDates.addDaysIso(window.AlazaniDates.today, add);
    return {day: DAY_BY_KEY[DOW_KEYS[(today + add) % 7]], dateIso: iso, explicit: null};
  }
  if (/μεθαύριο|μεθαυριο|übermorgen|ubermorgen/.test(low)) return rel(2);
  var hasWeekday = DAYS.some(function(d){ return d.words.some(function(w){ return low.indexOf(w) !== -1; }); });
  if (/heute\s+morgen/.test(low) && !hasWeekday) return rel(0); /* heute Morgen = today morning */
  if (/guten\s+morgen/.test(low) && !hasWeekday && !/αύριο|αυριο/.test(low)) return rel(0); /* greeting, not tomorrow */
  if ((/αύριο|αυριο/.test(low) || (/\bmorgen\b/.test(low) && !/guten\s+morgen|heute\s+morgen/.test(low))) && !hasWeekday) return rel(1);
  if (/σήμερα|σημερα|απόψε|αποψε|\bheute\b/.test(low)) return rel(0);
  for (var i = 0; i < DAYS.length; i++)
    for (var j = 0; j < DAYS[i].words.length; j++)
      if (low.indexOf(DAYS[i].words[j]) !== -1)
        return {day: DAYS[i], dateIso: dateForDay(DAYS[i]), explicit: null};
  return null;
}
function parseDay(t){
  var d = parseDayDetailed(t);
  return d && !d.invalidDate ? d.day : null;
}

/* ---------- time parsing with validation ---------- */
var HOUR_WORDS = {"μία":1,"μια":1,"δύο":2,"δυο":2,"τρεις":3,"τρείς":3,"τέσσερις":4,"πέντε":5,
  "έξι":6,"εφτά":7,"επτά":7,"οχτώ":8,"οκτώ":8,"εννιά":9,"εννέα":9,"δέκα":10,"έντεκα":11,"δώδεκα":12,
  "eins":1,"zwei":2,"drei":3,"vier":4,"fünf":5,"sechs":6,"sieben":7,"acht":8,"neun":9,"zehn":10,"elf":11,"zwölf":12};
function eveningHour(h){ return h < 12 ? h + 12 : h; }
/* {h,min} | {invalid:true,raw} | null. 19:75 / 25:00 are invalid;
   19.30 Uhr is 19:30; 12.01 without Uhr is a date, not 12:01. */
function parseTimeDetailed(t){
  /* Universal parser (app0): 6:30 and 18:30, εξίμισι, halb sieben… */
  return window.AlazaniTime.parse(t, {context: "restaurant"});
}
function parseTime(t){
  var tm = parseTimeDetailed(t);
  return tm && !tm.invalid && !tm.ambiguous ? {h: tm.h, min: tm.min} : null;
}

/* ---------- persons / name ---------- */
function parsePersons(t){
  var zu = t.toLowerCase().match(/\bzu\s+(zweit|dritt|viert|fünft|funft|sechst|siebt|acht|neunt|zehnt)\b/);
  if (zu) return {zweit:2,dritt:3,viert:4,"fünft":5,funft:5,sechst:6,siebt:7,acht:8,neunt:9,zehnt:10}[zu[1]];
  var m = t.match(/(\d{1,3})\s*(άτομα|ατόμων|ατομα|personen|leute|gäste|gaeste|personenanzahl)/i);
  if (m) return +m[1];
  m = t.toLowerCase().match(/(?:για|für|fuer|είμαστε|ειμαστε|wir sind|tisch für|τραπέζι για)\s+(\d{1,3})(?![\d\/.:])/);
  if (m) return +m[1];
  var low = " " + t.toLowerCase() + " ";
  if (/(άτομ|ατομ|personen|leute|gäste|για|für|fuer|είμαστε|wir sind)/.test(low)) {
    var words = Object.keys(NUMWORDS).sort(function(a, b){ return b.length - a.length; });
    for (var i = 0; i < words.length; i++) {
      if (low.indexOf(" " + words[i] + " ") !== -1 ||
          low.indexOf(" " + words[i] + ",") !== -1) return NUMWORDS[words[i]];
    }
  }
  return null;
}
var NAME_STOP = /\s+(για|für|fuer|στις|στη|um|ώρα|ωρα|άτομα|ατομα|personen|σήμερα|αύριο|μεθαύριο|heute|morgen|δευτέρα|τρίτη|τετάρτη|πέμπτη|παρασκευή|σάββατο|κυριακή|montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag|και θέλω|und ich|με αλλεργία|mit allergie)(?=\s|$|[,.!;:]).*$/i;
function cleanName(raw){
  if (!raw) return null;
  var name = String(raw).replace(NAME_STOP, "")
    .replace(/[\d]+[:.\/][\d:.\/]*/g, " ")
    .replace(/[,.!;:]+$/g, "").replace(/\s+/g, " ").trim();
  name = name.replace(/^(ο|η|το|der|die|das|herr|frau|κύριος|κυρία)\s+/i, function(m0){
    return /^(herr|frau|κύριος|κυρία)/i.test(m0) ? m0 : "";
  }).trim();
  if (!name || name.length < 2) return null;
  if (/^(ναι|όχι|οχι|ja|nein|ok|εντάξει|ενταξει)$/i.test(name)) return null;
  if (/\?/.test(name)) return null;
  var words = name.split(" ");
  if (words.length > 4) name = words.slice(0, 4).join(" ");
  if (!/[a-zA-Zά-ώΆ-ΏäöüÄÖÜß\u0400-\u04ff]/.test(name)) return null; /* v64: RU names */
  return name;
}
function parseName(t){
  var m = t.match(/(?:στο όνομα|στο ονομα|όνομα|ονομα|auf den namen|name ist|mein name ist|ich heiße|ich heisse|name)\s*:?\s+([^\n,.!;?]+)/i);
  if (m) return cleanName(m[1]);
  return null;
}
function plausibleBareName(t){
  var s = t.trim().replace(/[.!]+$/, "");
  if (!s || s.length > 40 || /\d/.test(s) || /\?/.test(s)) return null;
  if (parseDay(s) || parseTime(s) || parsePersons(s)) return null;
  if (/(κράτηση|κρατηση|reservierung|θέλω|θελω|möchte|άτομα|personen|ωράρι|öffnungs|μενού|speisekarte)/i.test(s)) return null;
  if (s.split(/\s+/).length > 4) return null;
  return cleanName(s);
}

/* ---------- texts ---------- */
var T = {
  el:{
    greet:function(){ return greetingWord("el") + " και καλώς ήρθατε στο Alazani Valley! Είμαι ο AI γραμματέας του εστιατορίου. Για ποια μέρα θέλετε κράτηση;"; },
    askDay:"Για ποια μέρα θέλετε την κράτηση; (Δευτέρα και Τετάρτη–Σάββατο 17:00–23:00, Κυριακή 14:00–23:00, Τρίτη κλειστά)",
    askTime:function(p){ return "Τι ώρα " + dayArticle(p.day) + " " + p.day.el +
      (p.dateIso ? " (" + dateLabel(p.dateIso) + ")" : "") + ";"; },
    askPersons:"Για πόσα άτομα;",
    askName:"Σε ποιο όνομα να κλείσω την κράτηση;",
    tuesday:function(p, wedIso){ return "Την Τρίτη (" + dateLabel(p.dateIso) + ") είμαστε κλειστά. " +
      "Κλειστή εκδήλωση Τρίτη γίνεται μόνο κατόπιν συνεννόησης με την ιδιοκτήτρια. " +
      "Θέλετε να σας κλείσω για Τετάρτη (" + dateLabel(wedIso) + ")" +
      (p.time ? " στις " + fmtTime(p.time) : "") + ";"; },
    tooEarly:function(p, openMin){ return dayArticle(p.day).replace(/^τ/, "Τ") + " " + p.day.el +
      " ανοίγουμε στις " + occFmt(openMin) + ". Να σας κλείσω στις " + occFmt(openMin) + " ή αργότερα;"; },
    tooLate:"Αυτή την ώρα η κουζίνα μας έχει κλείσει (κλείνουμε 23:00). Τελευταία κράτηση 22:00. Να σας κλείσω στις 22:00 ή νωρίτερα, π.χ. 20:00 ή 21:00;",
    earlyClosing:function(hour, lastMin){ return "Σήμερα κλείνουμε νωρίτερα, στις " + (String(hour).indexOf(":")>-1?hour:hour+":00") +
      ". Τελευταία κράτηση " + occFmt(lastMin) + ". Σας βολεύει;"; },
    invalidDate:function(raw){ return "Η ημερομηνία «" + raw + "» δεν υπάρχει. Ποια μέρα σας βολεύει; Π.χ. «Σάββατο» ή «14/02»."; },
    invalidTime:function(raw){ return "Η ώρα «" + raw + "» δεν υπάρχει. Τι ώρα σας βολεύει; Π.χ. 19:30."; },
    ambiguousTime:function(raw, options){ return "Για να μην κάνω λάθος: εννοείτε " + options[0] + " ή " + options[1] + ";"; },
    pastDate:function(iso){ return "Η " + dateLabel(iso) + " πέρασε ήδη. Ποια επόμενη μέρα σας βολεύει;"; },
    pastDateNextYear:function(iso, nextIso){ return "Η " + dateLabel(iso) + " πέρασε φέτος. Εννοείτε " +
      dateLabel(nextIso) + " " + nextIso.slice(0, 4) + ";"; },
    pastTime:"Αυτή η ώρα σήμερα πέρασε. Ποια μεταγενέστερη ώρα σας βολεύει;",
    pastTimeNextWeek:function(nextIso, time){ return "Αυτή η ώρα σήμερα πέρασε. Να το βάλω για " +
      dateLabel(nextIso) + " στις " + time + ", ή θέλετε σήμερα αργότερα;"; },
    closedDate:function(p, reason){ return dateLabel(p.dateIso) + " είμαστε κλειστά" +
      (reason && reason !== "κλειστά" ? " (" + reason + ")" : "") + ". Ποια άλλη μέρα σας βολεύει;"; },
    full:function(room){ return "Εκείνη την ώρα " + (room === "lounge" ? "το Lounge" : room === "terrace" ? "η βεράντα" : "η κύρια αίθουσα") +
      " είναι γεμάτη για κράτηση 2 ωρών. Ποια άλλη ώρα σας βολεύει;"; },
    roomTooSmall:function(p, cap){ return "Το " + (roomOfPending(p) === "lounge" ? "Lounge" : "χώρος") +
      " χωράει έως " + cap + " άτομα. Να σας κλείσω στην κύρια αίθουσα (62 άτομα) ίδια μέρα και ώρα;"; },
    tooMany:function(n){ return "Για " + personsLabel(n) + " η κύρια αίθουσα (62 άτομα) δεν φτάνει. " +
      "Για κλειστή εκδήλωση καλέστε μας στο 0176 7018 7478. Ή θέλετε κράτηση για λιγότερα άτομα;"; },
    correctionAsk:"Τι να αλλάξω; Πείτε μου μέρα, ώρα, άτομα ή όνομα — τα υπόλοιπα μένουν ίδια.",
    cancelled:"Εντάξει, ακύρωσα αυτή την αίτηση. Όποτε θέλετε, γράψτε μου για νέα κράτηση.",
    summary:function(p){ return "Να επιβεβαιώσω: " + pendingDateLabel(p, "el") + " στις " + fmtTime(p.time) +
      ", " + personsLabel(p.persons) + ", στο όνομα " + p.name +
      (roomOfPending(p) !== "main" ? ", " + (roomOfPending(p) === "lounge" ? "Lounge" : "βεράντα") : "") +
      (p.notes.length ? " (" + p.notes.join(", ") + ")" : "") + ". Σωστά;"; },
    booked:function(p){ return "Έγινε! Η κράτησή σας για " + pendingDateLabel(p, "el") + " στις " + fmtTime(p.time) +
      " (" + personsLabel(p.persons) + ", " + p.name + ") επιβεβαιώθηκε. Σας περιμένουμε στη Schmellerstraße 17. Καλή όρεξη!"; },
    group:function(p){ return "Για ομάδα " + personsLabel(p.persons) + " χρειάζεται έγκριση της ιδιοκτήτριας. " +
      "Έστειλα την αίτησή σας (" + pendingDateLabel(p, "el") + " " + fmtTime(p.time) + ", " + p.name +
      ") και θα σας επιβεβαιώσουμε σύντομα. Ευχαριστούμε!"; },
    allergy:"Το σημείωσα στην κράτηση σαν σημαντική σημείωση για την κουζίνα — θα περάσει μαζί με την επιβεβαιωμένη κράτηση. ",
    hours:"Ωράρια: Δευτέρα και Τετάρτη–Σάββατο 17:00–23:00, Κυριακή 14:00–23:00. Τρίτη κλειστά. Στις αργίες καλέστε μας στο 0176 7018 7478. Θέλετε να κλείσω κράτηση;",
    address:"Είμαστε Schmellerstraße 17, 80337 München, κοντά Theresienwiese και Goetheplatz. U-Bahn Goetheplatz U3/U6, λίγα λεπτά περπάτημα. Parking γύρω είναι δύσκολο. Τηλέφωνο 0176 7018 7478, email kontakt@alazani-restaurant.de. Θέλετε να κλείσω κράτηση;",
    menu:"Κλασικά μας: Adjaruli Chatschapuri, Chinkali, Mtsvadi από σχάρα, Phali, Badridschani και Tabaka. Έχουμε παιδικό μενού και γεωργιανά κρασιά. Ενδεικτικά από επίσημο μενού 28/12/2026: Adjaruli 19,50 €, Chinkali 13,50 € — τιμές μπορεί να αλλάξουν. Θέλετε κράτηση;",
    rooms:"Κύρια αίθουσα έως 62 άτομα, private Lounge 26 για γιορτές/οικογενειακά/εταιρικά, καλοκαίρι και βεράντα. Για ομάδες φτιάχνουμε μενού μοιράσματος, vegetarian/vegan και αλλεργίες κατόπιν συνεννόησης. Θέλετε να στείλω αίτημα για έγκριση ιδιοκτήτριας;",
    veg:"Έχουμε πολλά vegetarian/vegan: Phali, Badridschani με καρύδι, Lobio και Chatschapuri. Αλλεργιογόνα υπάρχουν στο ψηφιακό μενού· πείτε μας αλλεργία και τη σημειώνω στην κράτηση για την κουζίνα. Θέλετε κράτηση;",
    wine:"Σερβίρουμε γεωργιανά κρασιά από Καχετία, μεταξύ άλλων Rkatsiteli Qvevri σε πήλινο αμφορέα, Borjomi και γεωργιανές λεμονάδες. Θέλετε κράτηση;",
    fallback:"Μπορώ να σας βοηθήσω με κράτηση, ωράρια και πληροφορίες για τα πιάτα μας. Π.χ. γράψτε: «Κράτηση Σάββατο 19:30 για 4 άτομα»."
  },
  de:{
    greet:function(){ return greetingWord("de") + " und willkommen im Alazani Valley! Ich bin der AI-Sekretär des Restaurants. Für welchen Tag möchten Sie reservieren?"; },
    askDay:"Für welchen Tag möchten Sie reservieren? (Montag und Mittwoch–Samstag 17:00–23:00, Sonntag 14:00–23:00, Dienstag geschlossen)",
    askTime:function(p){ return "Um wie viel Uhr am " + p.day.de +
      (p.dateIso ? " (" + dateLabelDe(p.dateIso) + ")" : "") + "?"; },
    askPersons:"Für wie viele Personen?",
    askName:"Auf welchen Namen darf ich reservieren?",
    tuesday:function(p, wedIso){ return "Am Dienstag (" + dateLabelDe(p.dateIso) + ") haben wir geschlossen. " +
      "Eine geschlossene Veranstaltung am Dienstag geht nur nach Absprache mit der Inhaberin. " +
      "Darf ich für Mittwoch (" + dateLabelDe(wedIso) + ")" +
      (p.time ? " um " + fmtTime(p.time) + " Uhr" : "") + " reservieren?"; },
    tooEarly:function(p, openMin){ return "Am " + p.day.de + " öffnen wir um " + occFmt(openMin) +
      " Uhr. Soll ich für " + occFmt(openMin) + " Uhr oder später reservieren?"; },
    tooLate:"Um diese Zeit ist unsere Küche geschlossen (wir schließen um 23:00). Letzte Reservierung 22:00 Uhr. Soll ich für 22:00 Uhr oder früher reservieren, z. B. 20:00 oder 21:00 Uhr?",
    earlyClosing:function(hour, lastMin){ return "Heute schließen wir früher, um " + (String(hour).indexOf(":")>-1?hour:hour+":00") +
      " Uhr. Letzte Reservierung " + occFmt(lastMin) + " Uhr. Passt Ihnen das?"; },
    invalidDate:function(raw){ return "Das Datum „" + raw + "“ gibt es nicht. Welcher Tag passt Ihnen? Z. B. „Samstag“ oder „14.02.“."; },
    invalidTime:function(raw){ return "Die Uhrzeit „" + raw + "“ gibt es nicht. Um wie viel Uhr passt es Ihnen? Z. B. 19.30 Uhr."; },
    ambiguousTime:function(raw, options){ return "Damit ich mich nicht irre: meinen Sie " + options[0] + " oder " + options[1] + " Uhr?"; },
    pastDate:function(iso){ return "Der " + dateLabelDe(iso) + " ist schon vorbei. Welcher kommende Tag passt Ihnen?"; },
    pastDateNextYear:function(iso, nextIso){ return "Der " + dateLabelDe(iso) + " ist dieses Jahr schon vorbei. Meinen Sie den " +
      dateLabelDe(nextIso) + " " + nextIso.slice(0, 4) + "?"; },
    pastTime:"Diese Uhrzeit ist heute schon vorbei. Welche spätere Uhrzeit passt Ihnen?",
    pastTimeNextWeek:function(nextIso, time){ return "Diese Uhrzeit ist heute schon vorbei. Soll ich für " +
      dateLabelDe(nextIso) + " um " + time + " Uhr reservieren, oder heute später?"; },
    closedDate:function(p, reason){ return "Am " + dateLabelDe(p.dateIso) + " haben wir geschlossen" +
      (reason && reason !== "κλειστά" ? " (" + reason + ")" : "") + ". Welcher andere Tag passt Ihnen?"; },
    full:function(room){ return "Zu dieser Zeit ist " + (room === "lounge" ? "die Lounge" : room === "terrace" ? "die Terrasse" : "der Hauptraum") +
      " für eine 2-stündige Reservierung voll. Welche andere Uhrzeit passt Ihnen?"; },
    roomTooSmall:function(p, cap){ return "Dieser Bereich fasst bis zu " + cap +
      " Personen. Soll ich stattdessen im Hauptraum (62 Personen) zur gleichen Zeit reservieren?"; },
    tooMany:function(n){ return "Für " + personsLabel(n, "de") + " reicht der Hauptraum (62 Personen) nicht. " +
      "Für eine geschlossene Veranstaltung rufen Sie uns bitte an: 0176 7018 7478. Oder möchten Sie für weniger Personen reservieren?"; },
    correctionAsk:"Was soll ich ändern? Sagen Sie mir Tag, Uhrzeit, Personen oder Name — der Rest bleibt gleich.",
    cancelled:"In Ordnung, ich habe diese Anfrage storniert. Schreiben Sie mir gern jederzeit für eine neue Reservierung.",
    summary:function(p){ return "Ich fasse zusammen: " + pendingDateLabel(p, "de") + " um " + fmtTime(p.time) +
      " Uhr, " + personsLabel(p.persons, "de") + ", auf den Namen " + p.name +
      (roomOfPending(p) !== "main" ? ", " + (roomOfPending(p) === "lounge" ? "Lounge" : "Terrasse") : "") +
      (p.notes.length ? " (" + p.notes.join(", ") + ")" : "") + ". Ist das richtig?"; },
    booked:function(p){ return "Erledigt! Ihre Reservierung für " + pendingDateLabel(p, "de") + " um " + fmtTime(p.time) +
      " Uhr (" + personsLabel(p.persons, "de") + ", " + p.name + ") ist bestätigt. Wir freuen uns auf Sie in der Schmellerstraße 17!"; },
    group:function(p){ return "Für eine Gruppe von " + personsLabel(p.persons, "de") +
      " braucht es die Bestätigung der Inhaberin. Ich habe Ihre Anfrage (" + pendingDateLabel(p, "de") +
      " " + fmtTime(p.time) + " Uhr, " + p.name + ") weitergeleitet und wir melden uns in Kürze. Vielen Dank!"; },
    allergy:"Ich habe es als wichtigen Hinweis in der Reservierung notiert — er geht mit der bestätigten Reservierung an die Küche. ",
    hours:"Öffnungszeiten: Montag und Mittwoch–Samstag 17:00–23:00, Sonntag 14:00–23:00. Dienstag geschlossen. An Feiertagen bitte kurz anrufen: 0176 7018 7478. Möchten Sie reservieren?",
    address:"Sie finden uns in der Schmellerstraße 17, 80337 München, nahe Theresienwiese und Goetheplatz. U-Bahn Goetheplatz U3/U6, wenige Gehminuten. Parkplätze sind knapp. Telefon 0176 7018 7478, E-Mail kontakt@alazani-restaurant.de. Möchten Sie reservieren?",
    menu:"Unsere Klassiker: Adjaruli Chatschapuri, Chinkali, Mtsvadi vom Grill, Phali, Badridschani und Tabaka. Es gibt ein Kindermenü und georgische Weine. Beispielpreise aus der offiziellen Karte vom 28.12.2026: Adjaruli 19,50 €, Chinkali 13,50 € — Preise können sich ändern. Möchten Sie reservieren?",
    rooms:"Hauptraum bis 62 Gäste, private Lounge für 26 Gäste für Feiern/Familie/Firmen, im Sommer auch Terrasse. Für Gruppen stellen wir Menüs zum Teilen zusammen, vegetarisch/vegan und Allergien nach Absprache. Soll ich eine Anfrage an die Inhaberin schicken?",
    veg:"Wir haben viele vegetarische/vegane Gerichte: Phali, Badridschani mit Walnuss, Lobio und Chatschapuri. Allergene stehen in der digitalen Karte; nennen Sie uns Allergien, ich notiere sie in der Reservierung für die Küche. Möchten Sie reservieren?",
    wine:"Wir servieren georgische Weine aus Kachetien, u. a. Rkatsiteli Qvevri aus Tonamphoren, Borjomi und georgische Limonaden. Möchten Sie reservieren?",
    fallback:"Ich helfe gern bei Reservierung, Öffnungszeiten und Fragen zu unseren Gerichten. Schreiben Sie z. B.: „Reservierung Samstag 19.30 Uhr für 4 Personen“."
  }
};
function yesNo(t){
  var low = " " + t.toLowerCase().trim() + " ";
  if (/(^|\s)(όχι|οχι|nein)(\s|[.!]|$)/.test(low)) return "no"; /* "Nein, bitte…" is never yes */
  if (/(^|\s)(ναι|σωστά|σωστα|εντάξει|ενταξει|οκ|ok|ja|genau|richtig|gerne|passt)(\s|[.!]|$)/.test(low)) return "yes";
  return null;
}
function hasCorrectionMarker(t){ return /(αλλά|αλλα|όμως|ομως|\baber\b|\bjedoch\b|αντί|αντι|stattdessen)/i.test(t); }
function isCancelRequest(t){
  return /(ακύρωσ|ακυρώσ|ακυρωσ|ακύρωση|ακυρωση|δεν θέλω πια|stornier|absagen|doch nicht mehr|reservierung.*löschen|buchung.*löschen)/i.test(t);
}
function isChangeRequest(t){
  return /(αλλάξ|αλλαξ|αλλαγή κράτησης|αλλαγη κρατησης|μεταφέρ|μεταφερ|verschieben|reservierung.*ändern|buchung.*ändern|termin.*ändern|umbuchen)/i.test(t);
}
function handoffKind(t){
  var low = t.toLowerCase();
  if (/(παράπονο|παραπονο|δυσαρεστημ|κακό φαγητό|κακο φαγητο|κακή εξυπηρέτηση|κακη εξυπηρετηση|beschwerde|unzufrieden|schlechtes essen|schlechter service|reklamation)/.test(low))
    return "complaint";
  if (/(ξέχασα|ξεχασα|ξεχάσαμε|ξεχασαμε|έχασα|εχασα|αφήσαμε|αφησαμε|verloren|liegen gelassen|liegen lassen|vergessen.*(tasche|jacke|handy|schlüssel|geldbeutel|portemonnaie))/.test(low))
    return "lost";
  if (/(τιμολόγιο|τιμολογιο|απόδειξη|αποδειξη|rechnung|quittung)/.test(low) &&
      /(λάθος|λαθος|ερώτηση|ερωτηση|frage|falsch|χρειάζομαι|χρειαζομαι|brauche|korrig|διορθ)/.test(low))
    return "invoice";
  return null;
}
function nextQuestion(p){
  var t = T[p.lang];
  if (!p.day || !p.dateIso) { p.awaiting = "day"; return t.askDay; }
  if (!p.time) { p.awaiting = "time"; return t.askTime(p); }
  if (!p.persons) { p.awaiting = "persons"; return t.askPersons; }
  if (!p.name) { p.awaiting = "name"; return t.askName; }
  p.awaiting = "confirm";
  return t.summary(p);
}

/* ---------- field collection ---------- */
function parseNotes(text, lang){
  var low = text.toLowerCase(), notes = [], allergy = false;
  function add(note){ if (notes.indexOf(note) === -1) notes.push(note); }
  if (/αλλεργ|allerg|γλουτέν|γλουτεν|gluten|ξηροί καρποί|ξηροι καρποι|nüsse|nusse|φιστίκ|erdnuss/.test(low)) {
    allergy = true;
    var detail = null;
    var dm = text.match(/(?:αλλεργία|αλλεργια|allergie|allergisch)\s+(?:σε|στα|στην|στο|gegen|auf)\s+([^,.!;]+)/i);
    if (dm) detail = dm[1].trim().replace(/\s+(για|für|fuer|στις|um)\s+.*$/i, "").slice(0, 60);
    if (!detail) {
      var known = ["φιστίκια","ξηροί καρποί","ξηροι καρποι","γλουτένη","γλουτενη","γαλακτοκομικά","αυγό","αυγο","σόγια","σογια","οστρακοειδή",
        "erdnüsse","erdnusse","nüsse","nusse","gluten","milch","ei","soja","schalentiere"];
      for (var ki = 0; ki < known.length; ki++)
        if (low.indexOf(known[ki]) !== -1) { detail = known[ki]; break; }
    }
    add(detail
      ? (lang === "de" ? "Allergie: " : "Αλλεργία: ") + detail
      : (lang === "de" ? "Allergie-Hinweis" : "Σημείωση αλλεργίας"));
  }
  if (/τιμολόγιο|τιμολογιο|rechnung/.test(low))
    add(lang === "de" ? "Rechnung gewünscht" : "Ζητήθηκε τιμολόγιο");
  var pairs = [
    [/παιδικό κάθισμα|παιδικο καθισμα|kinderstuhl/, lang === "de" ? "Kinderstuhl" : "Παιδικό κάθισμα"],
    [/lounge|ιδιωτικό|ιδιωτικο/, "Lounge"],
    [/κύρια αίθουσα|κυρια αιθουσα|hauptraum/, lang === "de" ? "Hauptraum" : "Κύρια αίθουσα"],
    [/βεράντα|βεραντα|terrasse/, lang === "de" ? "Terrasse" : "Βεράντα"],
    [/μενού μοιράσματος|μενου μοιρασματος|menü zum teilen|menu zum teilen|sharing/, lang === "de" ? "Menü zum Teilen" : "Μενού μοιράσματος"],
    [/vegan|βίγκαν|βιγκαν/, "Vegan"],
    [/vegetarian|χορτοφαγ|vegetarisch/, lang === "de" ? "Vegetarisch" : "Χορτοφαγικό"],
    [/παιδικό μενού|παιδικο μενου|kindermenü|kindermenu/, lang === "de" ? "Kindermenü" : "Παιδικό μενού"],
    [/γενέθλια|γενεθλια|geburtstag/, lang === "de" ? "Geburtstag" : "Γενέθλια"],
    [/οικογενειακή γιορτή|οικογενειακη γιορτη|familienfest|familienfeier/, lang === "de" ? "Familienfeier" : "Οικογενειακή γιορτή"],
    [/εταιρικό|εταιρικο|firmenfeier|business/, lang === "de" ? "Firmenfeier" : "Εταιρική εκδήλωση"],
    [/ήσυχο τραπέζι|ησυχο τραπεζι|ruhiger tisch/, lang === "de" ? "Ruhiger Tisch" : "Ήσυχο τραπέζι"]
  ];
  pairs.forEach(function(pair){ if (pair[0].test(low)) add(pair[1]); });
  return {notes: notes, allergy: allergy};
}
function parseFields(text, p){
  var low = text.toLowerCase();
  var fields = {dayInfo: parseDayDetailed(text), timeInfo: parseTimeDetailed(text),
    persons: parsePersons(text), name: parseName(text), room: null,
    notes: parseNotes(text, p.lang).notes, allergy: parseNotes(text, p.lang).allergy};
  if (/lounge|ιδιωτικό|ιδιωτικο/.test(low)) fields.room = "lounge";
  else if (/βεράντα|βεραντα|terrasse/.test(low)) fields.room = "terrace";
  else if (/κύρια αίθουσα|κυρια αιθουσα|hauptraum/.test(low)) fields.room = "main";
  if (!fields.persons && p.awaiting === "persons") {
    var bare = text.match(/\b(\d{1,3})\b/);
    if (bare && !fields.dayInfo && !fields.timeInfo) fields.persons = +bare[1];
    else {
      var words = Object.keys(NUMWORDS).sort(function(a, b){ return b.length - a.length; });
      for (var i = 0; i < words.length; i++)
        if (low.indexOf(words[i]) !== -1) { fields.persons = NUMWORDS[words[i]]; break; }
    }
  }
  if (!fields.timeInfo && p.awaiting === "time") {
    fields.timeInfo = window.AlazaniTime.parse(text,
      {context: "restaurant", allowBareHour: true});
  }
  if (!fields.name && p.awaiting === "name") fields.name = plausibleBareName(text);
  return fields;
}
function applyFields(p, fields, opts){
  opts = opts || {};
  var changed = [];
  if (fields.dayInfo && !fields.dayInfo.invalidDate && !fields.dayInfo.pastDate && !opts.skipDay) {
    if (p.dateIso !== fields.dayInfo.dateIso) changed.push("day");
    p.day = fields.dayInfo.day;
    p.dateIso = fields.dayInfo.dateIso;
    p.explicitDate = fields.dayInfo.explicit || null;
  }
  if (fields.timeInfo && !fields.timeInfo.invalid && !fields.timeInfo.ambiguous) {
    var tm = {h: fields.timeInfo.h, min: fields.timeInfo.min};
    if (!p.time || fmtTime(p.time) !== fmtTime(tm)) changed.push("time");
    p.time = tm;
  }
  if (fields.persons) {
    if (p.persons !== fields.persons) changed.push("persons");
    p.persons = fields.persons;
  }
  if (fields.name) {
    if (p.name !== fields.name) changed.push("name");
    p.name = fields.name;
  }
  if (fields.room) {
    if (p.room !== fields.room) changed.push("room");
    p.room = fields.room;
    if (fields.room === "main")
      p.notes = p.notes.filter(function(n){ return n !== "Lounge" && n !== "Βεράντα" && n !== "Terrasse"; });
  }
  (fields.notes || []).forEach(function(n){
    if (p.notes.indexOf(n) === -1) p.notes.push(n);
  });
  return changed;
}
function hasAnyField(p){ return !!(p.day || p.time || p.persons || p.name || p.notes.length); }

/* ---------- FAQ: questions answered, booking state preserved ---------- */
function faqKeys(text){
  var low = text.toLowerCase(), keys = [];
  if (/ωράρι|ωραρι|ανοιχτ|κλειστ|τι ώρα ανοίγ|τι ωρα ανοιγ|öffnungs|offnungs|geöffnet|geoffnet|geschlossen|wann.*offen/.test(low)) keys.push("hours");
  if (/διεύθυνση|διευθυνση|πού είστε|που ειστε|adresse|wo sind|wo ist|u-bahn|ubahn|μετρό|μετρο|parking|πάρκινγκ|παρκινγκ|parkplatz|τηλέφωνο|τηλεφωνο|telefon|email|e-mail/.test(low)) keys.push("address");
  if (/lounge|αίθουσα|αιθουσα|βεράντα|βεραντα|terrasse|χώρος|χωρος|\braum\b|private/.test(low)) keys.push("rooms");
  if (/χορτοφαγ|vegetarisch|vegan|βίγκαν/.test(low)) keys.push("veg");
  if (/κρασί|κρασι|\bwein\b|qvevri/.test(low)) keys.push("wine");
  if (/chatschapuri|χατσαπούρι|χατσαπουρι|chinkali|χινκάλι|χινκαλι|mtsvadi|phali|badridschani|tabaka|μενού|μενου|speisekarte|πιάτα|πιατα|gerichte|παιδικό μενού|kindermenü|τιμή|τιμη|preis|τι έχετε να φάμε/.test(low)) keys.push("menu");
  return keys;
}
function isQuestionText(text){
  return /\?/.test(text) ||
    /(έχετε|εχετε|υπάρχει|υπαρχει|haben sie|gibt es|τι |πώς |πως |πού |που |πότε |ποτε |was |wie |wo |wann |ανοιχτά|geöffnet)/i.test(text);
}
function faqAnswer(keys, lang){
  var t = T[lang];
  return keys.map(function(k){ return t[k]; }).join(" ");
}

/* ---------- final slot gate (closed / hours / past / capacity) ---------- */
function slotGate(p){
  var t = T[p.lang];
  if (p.day && p.dateIso && p.day.key === "tue") {
    var wedIso = window.AlazaniDates.addDaysIso(p.dateIso, 1);
    p.awaiting = "tuesday";
    p.proposed = {dateIso: wedIso, dayKey: "wed"};
    return t.tuesday(p, wedIso);
  }
  if (p.dateIso && window.AlazaniRules && window.AlazaniRules.isClosedDate(p.dateIso)) {
    var reason = window.AlazaniRules.closedReason(p.dateIso);
    var msg = t.closedDate(p, reason);
    p.day = null; p.dateIso = null; p.explicitDate = null; p.awaiting = "day";
    return msg;
  }
  if (p.persons && p.persons > 62 && roomOfPending(p) === "main") {
    var n = p.persons; p.persons = null; p.awaiting = "persons";
    return t.tooMany(n);
  }
  if (p.persons && roomOfPending(p) !== "main") {
    var cap = window.AlazaniCapacity.roomCapacity(roomOfPending(p));
    if (cap != null && p.persons > cap) { /* terrace cap is null (unknown): owner approval, never a fake limit */
      p.awaiting = "roomChoice";
      p.proposed = {room: "main"};
      return t.roomTooSmall(p, cap);
    }
  }
  if (p.dateIso && p.time && window.validateReservationSlot) {
    var check = window.validateReservationSlot({dateIso: p.dateIso, time: fmtTime(p.time),
      persons: p.persons || 1, room: roomOfPending(p)});
    if (!check.ok) {
      if (check.code === "too-early") {
        p.awaiting = "earlyChoice";
        p.proposed = {time: {h: Math.floor(check.hours.openMin / 60), min: check.hours.openMin % 60}};
        return t.tooEarly(p, check.hours.openMin);
      }
      if (check.code === "too-late" || check.code === "early-closing") {
        p.awaiting = "lateChoice";
        p.proposed = {time: {h: Math.floor(check.hours.lastSeatingMin / 60),
          min: check.hours.lastSeatingMin % 60}};
        return check.code === "early-closing"
          ? t.earlyClosing(occFmt(check.hours.closeMin), check.hours.lastSeatingMin)
          : t.tooLate;
      }
      if (check.code === "past-time") {
        var nextIso = window.AlazaniDates.addDaysIso(p.dateIso, 7);
        p.awaiting = "pastTimeChoice";
        p.proposed = {dateIso: nextIso, dayKey: p.day ? p.day.key : null, time: p.time};
        return t.pastTimeNextWeek(nextIso, fmtTime(p.time));
      }
      if (check.code === "past-date") {
        var pastIso = p.dateIso;
        p.day = null; p.dateIso = null; p.awaiting = "day";
        return t.pastDate(pastIso);
      }
      if (check.code === "full" || check.code === "over-capacity") {
        var room = roomOfPending(p);
        p.time = null; p.awaiting = "time";
        return t.full(room);
      }
      if (check.code === "closed-date" || check.code === "tuesday-closed") {
        var cmsg = t.closedDate(p, check.reason);
        p.day = null; p.dateIso = null; p.awaiting = "day";
        return cmsg;
      }
    }
  }
  return null;
}
function finishBooking(p, ctx){
  var gate = slotGate(p);
  if (gate) { savePending(); return gate; }
  var check = window.validateReservationSlot({dateIso: p.dateIso, time: fmtTime(p.time),
    persons: p.persons, room: roomOfPending(p)});
  if (!check.ok) { savePending(); return p.lang === "de" ? check.messageDe : check.messageEl; }
  var group = p.persons >= 9;
  var hasAllergy = p.notes.some(function(n){ return /λλεργ|llerg/.test(n); });
  var dupName = String(p.name || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  var duplicate = (typeof reservations !== "undefined" ? reservations : []).filter(function(r){
    return r.date === p.dateIso && r.time === fmtTime(p.time) && r.persons === p.persons &&
      r.room === roomOfPending(p) && ["ok","imp","wait"].indexOf(r.status) !== -1 &&
      String(r.name || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "") === dupName &&
      ((ctx && ctx.customerId && r.customerId === ctx.customerId) ||
       (ctx && r.channel === ctx.channel) || !ctx);
  })[0];
  if (duplicate) {
    pending = null; savePending();
    return p.lang === "de"
      ? "Diese Reservierung haben wir schon: " + pendingDateLabel(p, "de") + " um " + fmtTime(p.time) +
        " Uhr, " + personsLabel(p.persons, "de") + ", " + p.name +
        (duplicate.status === "wait" ? ". Sie wartet noch auf die Bestätigung der Inhaberin." : ". Sie ist bestätigt.")
      : "Αυτή την κράτηση την έχουμε ήδη: " + pendingDateLabel(p, "el") + " στις " + fmtTime(p.time) +
        ", " + personsLabel(p.persons) + ", " + p.name +
        (duplicate.status === "wait" ? ". Περιμένει ακόμα έγκριση της ιδιοκτήτριας." : ". Είναι επιβεβαιωμένη.");
  }
  addReservation({
    date: p.dateIso, room: roomOfPending(p), day: p.day.el, time: fmtTime(p.time),
    name: p.name, persons: p.persons, note: p.notes.join(", "),
    channel: (ctx && ctx.channel) || window.currentCustomerChannel || "WhatsApp",
    customerId: ctx ? ctx.customerId : null, lang: p.lang,
    status: group ? "wait" : (hasAllergy ? "imp" : "ok"), important: hasAllergy
  });
  var reply = group ? T[p.lang].group(p) : T[p.lang].booked(p);
  if (hasAllergy) {
    var allergyNote = p.notes.filter(function(n){ return /λλεργ|llerg/.test(n); }).join(", ");
    reply += group
      ? (p.lang === "de" ? " Die Allergie (" + allergyNote + ") sieht die Inhaberin mit der Anfrage."
                         : " Την αλλεργία (" + allergyNote + ") θα τη δει η ιδιοκτήτρια μαζί με την αίτηση.")
      : (p.lang === "de" ? " Die Allergie (" + allergyNote + ") ist in der Reservierung für die Küche notiert."
                         : " Η αλλεργία (" + allergyNote + ") σημειώθηκε στην κράτηση για την κουζίνα.");
  }
  pending = null;
  savePending();
  return reply;
}
/* After a rejection the customer can correct with just a new day/time;
   name, persons and notes are kept for that one customer. */
window.noteRejectedReservation = function(r){
  if (!r) return;
  var ctx = {channel: r.channel || "WhatsApp", customerId: r.customerId || null};
  var p = freshPending(r.lang || "el");
  p.name = r.name; p.persons = r.persons; p.room = r.room || null;
  p.notes = r.note ? r.note.split(/,\s*/).filter(Boolean) : [];
  p.awaiting = "correction";
  p.rejectedFrom = r.id || null;
  pendingByChannel[pendingKey(ctx)] = p;
  if (pendingKey(ctx) === pendingKey(_pendingCtx)) pending = p;
};

/* ---------- engine ----------
   engineReply(text, {channel, customerId, subject})
   Email: app7 may pass subject separately OR combined as
   "Θέμα: …\n…" / "Betreff: …\n…" — subject content is parsed for
   booking fields either way. */
function combineSubject(text, opts){
  var combined = text;
  if (opts && opts.subject) combined = opts.subject + "\n" + text;
  return combined.replace(/^\s*(θέμα|θεμα|betreff|subject|re)\s*:\s*/gim, "");
}
function engineReply(rawText, opts){
  opts = opts || {};
  var text = combineSubject(String(rawText || ""), opts).trim();
  if (window.AlazaniI18n) text = window.AlazaniI18n.normalizeInput(text);
  var ctx = channelPending(opts);
  var lang0 = detectLang(text, pending);
  var oa = window.OA || null;
  if ((oa && oa.paused) || (window.OAState && window.OAState.paused)) {
    if (typeof notify === "function")
      notify("Μήνυμα πελάτη ενώ ο γραμματέας είναι σε παύση: «" + text + "»", true);
    return lang0 === "de"
      ? "Vielen Dank! Im Moment bestätigen wir nur telefonisch. Die Inhaberin wurde informiert und meldet sich gleich."
      : "Ευχαριστούμε! Αυτή τη στιγμή επιβεβαιώνουμε μόνο τηλεφωνικά. Η ιδιοκτήτρια ενημερώθηκε και θα σας απαντήσει αμέσως.";
  }
  if (takeoverMatches(ctx)) {
    if (typeof notify === "function")
      notify("Μήνυμα πελάτη στη συνομιλία που πήρε η ιδιοκτήτρια: «" + text + "»", true);
    return lang0 === "de"
      ? "Vielen Dank! Die Inhaberin antwortet Ihnen persönlich in Kürze."
      : "Ευχαριστούμε! Η ιδιοκτήτρια θα σας απαντήσει η ίδια σε λίγο.";
  }
  if (!pending) pending = freshPending(lang0);
  var p = pending;
  if (!(p.awaiting === "name" && plausibleBareName(text))) p.lang = lang0;
  var t = T[p.lang];
  var fields = parseFields(text, p);
  var yn = yesNo(text);
  var correction = hasCorrectionMarker(text);
  var fieldChange = !!(fields.dayInfo && !fields.dayInfo.invalidDate ||
    fields.timeInfo && !fields.timeInfo.invalid && !fields.timeInfo.ambiguous || fields.persons || fields.name || fields.room);

  function proceed(prefix){
    var gate = slotGate(p);
    if (gate) { savePending(); return (prefix || "") + gate; }
    var q = nextQuestion(p);
    savePending();
    return (prefix || "") + q;
  }
  function applyAndProceed(prefix){
    applyFields(p, fields);
    p.proposed = null;
    return proceed(prefix);
  }


  /* --- human handoff: complaint / lost item / invoice question ---
     Owner gets an important alert; the secretary does not improvise an
     answer and does not turn it into a booking. */
  function handoffReply(kind){
    var labels = {complaint:"παράπονο πελάτη", lost:"απωλεσθέν αντικείμενο", invoice:"ερώτηση για τιμολόγιο/απόδειξη"};
    if (typeof notify === "function")
      notify("Χρειάζεται η ιδιοκτήτρια (" + labels[kind] + ", " + ctx.channel + "): «" + text + "»", true);
    p.handoff = kind;
    savePending();
    return p.lang === "de"
      ? "Vielen Dank für Ihre Nachricht. Das gebe ich direkt an die Inhaberin weiter — sie meldet sich persönlich bei Ihnen. Für Eiliges erreichen Sie uns unter 0176 7018 7478."
      : "Ευχαριστούμε για το μήνυμα. Το προωθώ κατευθείαν στην ιδιοκτήτρια — θα σας απαντήσει η ίδια προσωπικά. Για κάτι επείγον καλέστε μας στο 0176 7018 7478.";
  }
  var hk = handoffKind(text);
  if (hk) return handoffReply(hk);
  if (p.handoff && !isCancelRequest(text) && !isChangeRequest(text)) {
    var newBookingIntent = /(κράτηση|κρατηση|reservierung|reservieren|τραπέζι|tisch)/i.test(text) &&
      (fields.dayInfo || fields.timeInfo || fields.persons);
    if (!newBookingIntent) {
      if (typeof notify === "function")
        notify("Νέο μήνυμα πελάτη που περιμένει την ιδιοκτήτρια (" + ctx.channel + "): «" + text + "»", true);
      savePending();
      return p.lang === "de"
        ? "Ihre Nachricht ist bei der Inhaberin — sie antwortet Ihnen persönlich in Kürze."
        : "Το μήνυμά σας είναι στην ιδιοκτήτρια — θα σας απαντήσει η ίδια σε λίγο.";
    }
    p.handoff = null;
  }

  /* --- existing booking: cancel / change, never a new booking --- */
  function foldName(x){
    return String(x || "").toLowerCase().normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ").trim();
  }
  function existingLine(r){
    return p.lang === "de"
      ? dateLabelDe(r.date) + " um " + r.time + " Uhr, " + personsLabel(r.persons, "de") + ", " + r.name
      : dateLabel(r.date) + " στις " + r.time + ", " + personsLabel(r.persons) + ", " + r.name;
  }
  function existingCandidates(action){
    var pool = (typeof reservations !== "undefined" ? reservations : []).filter(function(r){
      return ["ok","imp","wait"].indexOf(r.status) !== -1;
    });
    if (ctx.customerId) {
      var byCustomer = pool.filter(function(r){ return r.customerId === ctx.customerId; });
      if (byCustomer.length) pool = byCustomer;
    }
    var nameGuess = fields.name || p.name;
    var byName = [];
    if (nameGuess) byName = pool.filter(function(r){
      return foldName(r.name).indexOf(foldName(nameGuess)) !== -1 ||
             foldName(nameGuess).indexOf(foldName(r.name)) !== -1;
    });
    if (!byName.length) {
      var foldedText = foldName(text);
      byName = pool.filter(function(r){
        return foldName(r.name).length >= 3 && foldedText.indexOf(foldName(r.name)) !== -1;
      });
    }
    if (byName.length) pool = byName;
    else if (!ctx.customerId && ctx.channel) {
      var byChannel = pool.filter(function(r){ return r.channel === ctx.channel; });
      if (byChannel.length && byChannel.length < pool.length) pool = byChannel;
    }
    if (action === "cancel") {
      if (fields.dayInfo && fields.dayInfo.dateIso)
        pool = pool.filter(function(r){ return r.date === fields.dayInfo.dateIso; });
      if (fields.timeInfo && !fields.timeInfo.invalid && !fields.timeInfo.ambiguous)
        pool = pool.filter(function(r){ return r.time === fmtTime(fields.timeInfo); });
    }
    return pool.sort(function(a, b){
      return a.date < b.date ? -1 : a.date > b.date ? 1 : (a.time < b.time ? -1 : 1);
    });
  }
  function patchFromFields(r){
    var patch = {};
    if (fields.dayInfo && fields.dayInfo.dateIso && fields.dayInfo.dateIso !== r.date)
      patch.date = fields.dayInfo.dateIso;
    if (fields.timeInfo && !fields.timeInfo.invalid && !fields.timeInfo.ambiguous &&
        fmtTime(fields.timeInfo) !== r.time)
      patch.time = fmtTime(fields.timeInfo);
    if (fields.persons && fields.persons !== r.persons) patch.persons = fields.persons;
    if (fields.room && fields.room !== r.room) patch.room = fields.room;
    if (fields.name && foldName(fields.name) !== foldName(r.name)) patch.name = fields.name;
    var extraNotes = (fields.notes || []).filter(function(n){
      return (r.note || "").indexOf(n) === -1;
    });
    if (extraNotes.length)
      patch.note = [r.note].concat(extraNotes).filter(Boolean).join(", ");
    return patch;
  }
  function startExisting(action, r){
    p.existingAction = action;
    p.existingId = r.id;
    p.existingCandidates = null;
    if (action === "cancel") {
      p.awaiting = "existingCancelConfirm";
      savePending();
      return p.lang === "de"
        ? "Soll ich diese Reservierung stornieren: " + existingLine(r) + "? Ja oder Nein?"
        : "Να ακυρώσω αυτή την κράτηση: " + existingLine(r) + "; Ναι ή όχι;";
    }
    var patch = patchFromFields(r);
    if (Object.keys(patch).length) {
      p.existingPatch = patch;
      p.awaiting = "existingChangeConfirm";
      savePending();
      var merged = {date: patch.date || r.date, time: patch.time || r.time,
        persons: patch.persons || r.persons, name: patch.name || r.name};
      return p.lang === "de"
        ? "Soll ich die Reservierung ändern auf: " + existingLine(merged) + "? Ja oder Nein?"
        : "Να αλλάξω την κράτηση σε: " + existingLine(merged) + "; Ναι ή όχι;";
    }
    p.awaiting = "existingChange";
    savePending();
    return p.lang === "de"
      ? "Gern. Ihre Reservierung ist: " + existingLine(r) + ". Was soll ich ändern — Tag, Uhrzeit oder Personen?"
      : "Βεβαίως. Η κράτησή σας είναι: " + existingLine(r) + ". Τι να αλλάξω — μέρα, ώρα ή άτομα;";
  }
  function findExistingById(id){
    return (typeof reservations !== "undefined" ? reservations : [])
      .filter(function(r){ return r.id === id; })[0] || null;
  }
  if (p.awaiting === "existingCancelConfirm" || p.awaiting === "existingChangeConfirm" ||
      p.awaiting === "existingChange" || p.awaiting === "existingPick" ||
      p.awaiting === "existingLookup") {
    var target = findExistingById(p.existingId);
    if (p.awaiting === "existingPick") {
      var pickNum = text.match(/\b(\d{1,2})\b/);
      var candIds = p.existingCandidates || [];
      var picked = null;
      if (pickNum && candIds[+pickNum[1] - 1]) picked = findExistingById(candIds[+pickNum[1] - 1]);
      if (!picked) {
        var matches = existingCandidates(p.existingAction).filter(function(r){
          return candIds.indexOf(r.id) !== -1;
        });
        if (matches.length === 1) picked = matches[0];
      }
      if (picked) return startExisting(p.existingAction, picked);
      savePending();
      return p.lang === "de" ? "Welche Reservierung meinen Sie? Schreiben Sie bitte die Nummer."
                             : "Ποια κράτηση εννοείτε; Γράψτε μου τον αριθμό.";
    }
    if (p.awaiting === "existingLookup") {
      var found = existingCandidates(p.existingAction);
      if (found.length === 1) return startExisting(p.existingAction, found[0]);
      if (found.length > 1) {
        p.existingCandidates = found.map(function(r){ return r.id; });
        p.awaiting = "existingPick";
        savePending();
        return (p.lang === "de" ? "Welche Reservierung?\n" : "Ποια κράτηση;\n") +
          found.map(function(r, i){ return (i + 1) + ". " + existingLine(r); }).join("\n");
      }
      savePending();
      return p.lang === "de"
        ? "Ich finde sie noch nicht. Schreiben Sie mir bitte Name, Tag und Uhrzeit der Reservierung."
        : "Δεν τη βρίσκω ακόμα. Γράψτε μου όνομα, μέρα και ώρα της κράτησης.";
    }
    if (!target) {
      p.awaiting = null; p.existingId = null; p.existingAction = null;
      savePending();
      return p.lang === "de"
        ? "Diese Reservierung finde ich nicht mehr. Schreiben Sie mir Name, Tag und Uhrzeit, dann schaue ich noch einmal."
        : "Αυτή την κράτηση δεν τη βρίσκω πια. Γράψτε μου όνομα, μέρα και ώρα να ξανακοιτάξω.";
    }
    if (p.awaiting === "existingChange") {
      if (fields.dayInfo && fields.dayInfo.invalidDate) { savePending(); return t.invalidDate(fields.dayInfo.invalidDate); }
      if (fields.timeInfo && fields.timeInfo.invalid) { savePending(); return t.invalidTime(fields.timeInfo.raw); }
      if (fields.dayInfo && fields.dayInfo.pastDate) { savePending(); return t.pastDate(fields.dayInfo.pastDate); }
      var newPatch = patchFromFields(target);
      if (!Object.keys(newPatch).length) {
        savePending();
        return p.lang === "de" ? "Was genau soll ich ändern — Tag, Uhrzeit oder Personen?"
                               : "Τι ακριβώς να αλλάξω — μέρα, ώρα ή άτομα;";
      }
      return startExisting("change", target);
    }
    if (yn === "yes" && !correction) {
      if (p.awaiting === "existingCancelConfirm") {
        var cancelled = cancelReservation(target.id, {notifyCustomer: false});
        pending = null; savePending();
        return cancelled.ok
          ? (p.lang === "de" ? "Erledigt, storniert: " + existingLine(target) + ". Schreiben Sie mir gern für einen neuen Termin."
                             : "Έγινε, ακυρώθηκε: " + existingLine(target) + ". Γράψτε μου όποτε θέλετε για νέα κράτηση.")
          : (p.lang === "de" ? "Die Stornierung ging nicht durch. Die Inhaberin wurde informiert."
                             : "Η ακύρωση δεν πέρασε. Η ιδιοκτήτρια ενημερώθηκε.");
      }
      var updated = updateReservation(target.id, p.existingPatch || {}, {notifyCustomer: false});
      if (!updated.ok) {
        p.awaiting = "existingChange";
        savePending();
        return (p.lang === "de" ? updated.check.messageDe : updated.check.messageEl) +
          (p.lang === "de" ? " Was soll ich stattdessen ändern?" : " Τι να αλλάξω αντί γι' αυτό;");
      }
      var changedLine = existingLine(updated.reservation);
      var needsApproval = updated.reservation.status === "wait";
      pending = null; savePending();
      return p.lang === "de"
        ? "Erledigt, geändert: " + changedLine + (needsApproval ? ". Für die Gruppe bestätigt die Inhaberin in Kürze." : ".")
        : "Έγινε, άλλαξε: " + changedLine + (needsApproval ? ". Για την ομάδα θα επιβεβαιώσει η ιδιοκτήτρια σύντομα." : ".");
    }
    if (yn === "no" && !fieldChange) {
      var keptLine = existingLine(target);
      pending = null; savePending();
      return p.lang === "de" ? "In Ordnung, die Reservierung bleibt: " + keptLine + "."
                             : "Εντάξει, η κράτηση μένει όπως είναι: " + keptLine + ".";
    }
    if (fieldChange) {
      p.awaiting = "existingChange";
      return startExisting("change", target);
    }
    savePending();
    return p.lang === "de" ? "Ja oder Nein?" : "Ναι ή όχι;";
  }
  var existingActionWanted = isCancelRequest(text) ? "cancel"
    : isChangeRequest(text) ? "change" : null;
  if (existingActionWanted &&
      !(p.awaiting === "confirm" && !fields.name && !fields.dayInfo && !fields.timeInfo)) {
    if (existingActionWanted === "change" && p.awaiting === "confirm" && fieldChange)
      return applyAndProceed(); /* correcting the half-booking, not an existing one */
    var candidates = existingCandidates(existingActionWanted);
    if (candidates.length === 1) return startExisting(existingActionWanted, candidates[0]);
    if (candidates.length > 1) {
      p.existingAction = existingActionWanted;
      p.existingCandidates = candidates.map(function(r){ return r.id; });
      p.awaiting = "existingPick";
      savePending();
      return (p.lang === "de" ? "Welche Reservierung?\n" : "Ποια κράτηση;\n") +
        candidates.map(function(r, i){ return (i + 1) + ". " + existingLine(r); }).join("\n");
    }
    if (!(existingActionWanted === "cancel" && (p.awaiting || hasAnyField(p)))) {
      p.existingAction = existingActionWanted;
      p.awaiting = "existingLookup";
      savePending();
      return p.lang === "de"
        ? "Gern — damit ich die richtige Reservierung finde: Auf welchen Namen, welchen Tag und um wie viel Uhr ist sie?"
        : "Βεβαίως — για να βρω τη σωστή κράτηση: σε ποιο όνομα, ποια μέρα και τι ώρα είναι;";
    }
  }

  if (isCancelRequest(text) && (p.awaiting || hasAnyField(p))) {
    if (typeof notify === "function" && (p.name || p.dateIso))
      notify("Ο πελάτης ακύρωσε την αίτηση: " + (p.name || "") + " " +
        (p.dateIso ? dateLabel(p.dateIso) : "") + " " + (p.time ? fmtTime(p.time) : ""), true);
    pending = null; savePending();
    return t.cancelled;
  }

  /* Invalid/past correction values are handled below and must never
     fall through to a "yes" that books the uncorrected version. */
  var hasInvalidField = (fields.dayInfo && (fields.dayInfo.invalidDate || fields.dayInfo.pastDate)) ||
    (fields.timeInfo && (fields.timeInfo.invalid || fields.timeInfo.ambiguous));
  /* --- pending choices: yes / no / yes-but-correction --- */
  if (p.awaiting === "tuesday") {
    if (fieldChange && (correction || yn || !fields.dayInfo)) {
      /* "Ναι, αλλά στις 20:00" keeps the Wednesday shift + new time;
         an explicit other day replaces it. */
      if (!fields.dayInfo && p.proposed) {
        p.dateIso = p.proposed.dateIso; p.day = DAY_BY_KEY[p.proposed.dayKey];
      }
      return applyAndProceed();
    }
    if (yn === "yes" && !hasInvalidField && p.proposed) {
      /* Shift BOTH the weekday and the calendar date to Wednesday. */
      p.dateIso = p.proposed.dateIso;
      p.day = DAY_BY_KEY[p.proposed.dayKey];
      p.explicitDate = null;
      p.proposed = null;
      return proceed();
    }
    if (yn === "no") {
      p.day = null; p.dateIso = null; p.proposed = null; p.awaiting = "day";
      savePending();
      return t.askDay;
    }
  }
  if (p.awaiting === "pastDate") {
    if (yn === "yes" && !hasInvalidField && p.proposed) {
      p.dateIso = p.proposed.dateIso;
      p.day = dayObjForIso(p.dateIso);
      p.proposed = null;
      return applyAndProceed();
    }
    if (yn === "no" && !fieldChange) {
      p.day = null; p.dateIso = null; p.proposed = null; p.awaiting = "day";
      savePending();
      return t.askDay;
    }
    if (fieldChange) return applyAndProceed();
  }
  if (p.awaiting === "earlyChoice" || p.awaiting === "lateChoice") {
    if (fields.timeInfo && !fields.timeInfo.invalid) return applyAndProceed();
    if (yn === "yes" && !hasInvalidField && p.proposed) {
      p.time = p.proposed.time; p.proposed = null;
      return applyAndProceed();
    }
    if (yn === "no") {
      p.time = null; p.proposed = null; p.awaiting = "time";
      savePending();
      return t.askTime(p);
    }
  }
  if (p.awaiting === "pastTimeChoice") {
    if (/(επόμενη|επομενη|nächste|naechste|next)/i.test(text) ||
        (yn === "yes" && !fields.timeInfo)) {
      if (p.proposed) {
        p.dateIso = p.proposed.dateIso;
        if (p.proposed.dayKey) p.day = DAY_BY_KEY[p.proposed.dayKey];
        p.proposed = null;
      }
      return applyAndProceed();
    }
    if (fields.timeInfo && !fields.timeInfo.invalid) return applyAndProceed();
    if (yn === "no") {
      p.time = null; p.proposed = null; p.awaiting = "time";
      savePending();
      return t.pastTime;
    }
  }
  if (p.awaiting === "roomChoice") {
    if (yn === "yes" && !hasInvalidField) {
      p.room = "main";
      p.notes = p.notes.filter(function(n){ return n !== "Lounge" && n !== "Βεράντα" && n !== "Terrasse"; });
      if (p.notes.indexOf(p.lang === "de" ? "Hauptraum" : "Κύρια αίθουσα") === -1)
        p.notes.push(p.lang === "de" ? "Hauptraum" : "Κύρια αίθουσα");
      p.proposed = null;
      return applyAndProceed();
    }
    if (yn === "no" && !fieldChange) {
      p.persons = null; p.proposed = null; p.awaiting = "persons";
      savePending();
      return t.askPersons;
    }
    if (fieldChange) return applyAndProceed();
  }
  if (p.awaiting === "confirm") {
    if (fieldChange && (correction || yn || fields.dayInfo || fields.timeInfo || fields.persons || fields.name)) {
      /* "Ναι, αλλά…" / "Όχι, στις 20:00" / a bare correction: apply it
         and re-confirm — never book the uncorrected version. */
      return applyAndProceed();
    }
    if (yn === "yes" && !correction && !hasInvalidField) return finishBooking(p, ctx);
    if (yn === "no") {
      p.awaiting = "correction";
      savePending();
      return t.correctionAsk;
    }
    var confirmFaq = faqKeys(text);
    if (confirmFaq.length && isQuestionText(text)) {
      savePending();
      return faqAnswer(confirmFaq, p.lang) + " " + t.summary(p);
    }
  }
  if (p.awaiting === "correction" && fieldChange) return applyAndProceed();

  /* --- invalid / past explicit values: ask, keep everything else --- */
  if (fields.dayInfo && fields.dayInfo.invalidDate) {
    applyFields(p, fields, {skipDay: true});
    p.awaiting = "day";
    savePending();
    return t.invalidDate(fields.dayInfo.invalidDate);
  }
  if (fields.timeInfo && fields.timeInfo.invalid) {
    var keepTime = p.time;
    applyFields(p, fields);
    p.time = keepTime;
    p.awaiting = "time";
    savePending();
    return t.invalidTime(fields.timeInfo.raw);
  }
  if (fields.timeInfo && fields.timeInfo.ambiguous) {
    var keepAmbTime = p.time;
    applyFields(p, fields);
    p.time = keepAmbTime;
    p.awaiting = "time";
    savePending();
    return t.ambiguousTime(fields.timeInfo.raw, fields.timeInfo.options);
  }
  if (fields.dayInfo && fields.dayInfo.pastDate) {
    applyFields(p, fields, {skipDay: true});
    if (!fields.dayInfo.hasYear) {
      var nextYearIso = (+fields.dayInfo.pastDate.slice(0, 4) + 1) + fields.dayInfo.pastDate.slice(4);
      if (window.AlazaniDates.parseIsoDate(nextYearIso)) {
        p.awaiting = "pastDate";
        p.proposed = {dateIso: nextYearIso};
        savePending();
        return t.pastDateNextYear(fields.dayInfo.pastDate, nextYearIso);
      }
    }
    p.awaiting = "day";
    savePending();
    return t.pastDate(fields.dayInfo.pastDate);
  }

  /* --- FAQ questions (incl. chips) without losing a half booking --- */
  var keys = faqKeys(text);
  var strongBooking = !!(fields.persons || fields.room ||
    (fields.dayInfo && !fields.dayInfo.invalidDate && /(θέλω|θελω|κράτηση|κρατηση|reservierung|möchte|moechte)/i.test(text)) ||
    (fields.timeInfo && !fields.timeInfo.invalid && !fields.timeInfo.ambiguous) ||
    (/(κράτηση|κρατηση|reservierung|reservieren|τραπέζι|tisch)/i.test(text) && fields.dayInfo));
  if (keys.length && (isQuestionText(text) || !strongBooking) && !strongBooking) {
    var answer = faqAnswer(keys, p.lang);
    if (hasAnyField(p) && p.awaiting !== "confirm") answer += " " + nextQuestion(p);
    savePending();
    return answer;
  }
  if (/^(γεια|καλησπέρα|καλησπερα|καλημέρα|καλημερα|hallo|guten)/i.test(text.trim()) &&
      !fieldChange && !hasAnyField(p)) {
    savePending();
    return t.greet();
  }

  /* --- collect booking fields --- */
  var changed = applyFields(p, fields);
  if (!changed.length && !fields.allergy && !hasAnyField(p)) {
    savePending();
    return t.fallback;
  }
  if (!changed.length && hasAnyField(p) && yn === null && !fields.allergy) {
    /* Unrecognised follow-up mid-booking: repeat the current question
       instead of a generic fallback that loses the thread. */
    var repeat = nextQuestion(p);
    savePending();
    return repeat;
  }
  return proceed(fields.allergy ? t.allergy : "");
}
window.resetCustomerEngineState = function(){
  pending = null;
  pendingByChannel = {};
  if (window.clearComposerQueue) window.clearComposerQueue();
  if (typeof endCustomerCall === "function") endCustomerCall("reset");
};
window.AlazaniEngine = {
  reply: engineReply, parseDay: parseDay, parseDayDetailed: parseDayDetailed,
  parseTime: parseTime, parseTimeDetailed: parseTimeDetailed,
  parsePersons: parsePersons, parseName: parseName,
  parseExplicitDate: parseExplicitDate,
  clearPendingBooking: clearPendingBooking,
  noteRejectedReservation: window.noteRejectedReservation,
  setTakeoverCustomer: window.setTakeoverCustomer,
  clearTakeoverCustomer: window.clearTakeoverCustomer,
  isTakeoverFor: window.isTakeoverFor
};

/* ---------- free chat wiring: FIFO queue, nothing dropped ---------- */
var busy = false;
var composerQueue = [];
function processComposerQueue(){
  if (busy || !composerQueue.length) return;
  var item = composerQueue.shift();
  busy = true;
  var reply;
  if (item.speakBack) window._legacyCallBookingFinal = false;
  try { reply = engineReply(item.text, item.opts); }
  catch(e){ reply = T.el.fallback; }
  if (item.speakBack && window._legacyCallBookingFinal) {
    reply += /[\u0370-\u03ff]/.test(reply) ? " Ευχαριστούμε πολύ. Γεια σας!" : " Vielen Dank. Auf Wiederhören!";
  }
  /* Follow the customer's language for the next voice recognition. */
  if (item.speakBack) setLang(isGreek(reply) ? "el-GR" : "de-DE", {keepCall: true});
  aiSay(reply).then(function(){
    busy = false;
    if (item.speakBack && callActive) speak(reply);
    item.resolve(reply);
    processComposerQueue();
    if (callActive && !speaking) listenAgain();
  });
}
function handleUserText(text, speakBack, opts){
  if (!text || !String(text).trim()) return Promise.resolve(null);
  addMsg("me", text);
  return new Promise(function(resolve){
    composerQueue.push({text: String(text), speakBack: !!speakBack, opts: opts, resolve: resolve});
    processComposerQueue();
  });
}
window.clearComposerQueue = function(){
  var dropped = composerQueue.splice(0);
  dropped.forEach(function(item){ item.resolve(null); });
  return dropped.length;
};
window.composerQueueLength = function(){ return composerQueue.length + (busy ? 1 : 0); };
if ($("composer")) $("composer").addEventListener("submit", function(e){
  e.preventDefault();
  var v = inputEl.value;
  inputEl.value = "";
  handleUserText(v, false);
});
document.querySelectorAll("#chips .chip").forEach(function(chip){
  chip.addEventListener("click", function(){ handleUserText(chip.textContent.trim(), false); });
});
if ($("resetBtn")) $("resetBtn").addEventListener("click", function(){
  window.clearComposerQueue();
  endCustomerCall("reset");
  if (window.resetAllConversations) window.resetAllConversations();
  else { chatEl.innerHTML = ""; pending = null; pendingByChannel = {}; greet(); }
});
function greet(){
  addMsg("ai", greetingWord("el") + "! Είμαι ο AI γραμματέας του Alazani Valley. Γράψε μου σαν πελάτης — ελληνικά ή γερμανικά. / " +
    greetingWord("de") + "! Schreiben Sie mir gern auf Deutsch.");
}

/* ---------- voice call ----------
   Hooks other files must call (app7 channel switch, app3 mode switch):
     window.onCustomerChannelChange(channel, customerId)
     window.onAppModeChange(mode)          // "owner" | "customer" | "call"
     window.endCustomerCall(reason)        // ends call + clears half booking
   Existing channel/mode buttons are also bound here as a safety net. */
var callLang = "el-GR", recog = null, callActive = false, speaking = false;
var _recogRestarts = 0, _recogStartedAt = 0, _speakTimer = null;
window.addEventListener("alazani:reservation-added", function(e){
  var r = e && e.detail && e.detail.reservation;
  if (callActive && r && r.channel === "Κλήση") window._legacyCallBookingFinal = true;
});
function setMode(call){
  if ($("tabChat")) $("tabChat").classList.toggle("on", !call);
  if ($("tabCall")) $("tabCall").classList.toggle("on", call);
  if ($("callbox")) $("callbox").classList.toggle("open", call);
  if ($("headSub")) $("headSub").textContent = call
    ? "Τηλεφωνική δοκιμή · προσομοίωση κλήσης" : "AI γραμματέας · απαντάει αμέσως";
  if (!call) stopCall({clearHalf: true, reason: "chat-mode"});
}
if ($("tabChat")) $("tabChat").addEventListener("click", function(){ setMode(false); });
if ($("tabCall")) $("tabCall").addEventListener("click", function(){ setMode(true); });
if ($("navCall")) $("navCall").addEventListener("click", function(){ setMode(true); });
if ($("langEl")) $("langEl").addEventListener("click", function(){ setLang("el-GR"); });
if ($("langDe")) $("langDe").addEventListener("click", function(){ setLang("de-DE"); });
function setLang(l, opts){
  opts = opts || {};
  var changed = callLang !== l;
  callLang = l;
  if ($("langEl")) $("langEl").classList.toggle("on", l === "el-GR");
  if ($("langDe")) $("langDe").classList.toggle("on", l === "de-DE");
  document.querySelectorAll("[data-call-lang]").forEach(function(b){
    b.classList.toggle("on", b.getAttribute("data-call-lang") === l);
  });
  if (changed && callActive && !opts.keepCall) {
    /* Language switch mid-call: restart recognition in the new language. */
    if (recog) { try { recog.abort(); } catch(e){} recog = null; }
    if (speaking && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      speaking = false;
      clearTimeout(_speakTimer);
    }
    if ($("callStatus")) $("callStatus").textContent = l === "de-DE"
      ? "Ich höre auf Deutsch…" : "Ακούω στα ελληνικά…";
    _recogRestarts = 0;
    setTimeout(listenAgain, 250);
  }
}
window.setCallLanguage = setLang;
function speak(text){
  if (!callActive) return;
  if (!("speechSynthesis" in window)) { listenAgain(); return; }
  speaking = true;
  if ($("callStatus")) $("callStatus").innerHTML = lic("volume") + " Ο γραμματέας μιλάει…";
  var u = new SpeechSynthesisUtterance(text);
  u.lang = isGreek(text) ? "el-GR" : "de-DE";
  u.rate = 1.0;
  var voices = window.speechSynthesis.getVoices();
  var v = voices.filter(function(x){ return x.lang && x.lang.indexOf(u.lang.slice(0, 2)) === 0; })[0];
  if (v) u.voice = v;
  var done = false;
  function finish(){
    if (done) return;
    done = true;
    clearTimeout(_speakTimer);
    speaking = false;
    if (window._legacyCallBookingFinal) {
      window._legacyCallBookingFinal = false;
      setTimeout(function(){ stopCall({clearHalf: true, reason: "booking-complete"}); }, 800);
      return;
    }
    listenAgain();
  }
  u.onend = finish;
  u.onerror = finish;
  /* Some browsers never fire onend; recover by estimated duration. */
  clearTimeout(_speakTimer);
  _speakTimer = setTimeout(finish, Math.min(20000, 1500 + text.length * 75));
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(u);
}
function listenAgain(){
  if (!callActive || speaking || busy) return;
  startListening();
}
function startListening(){
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR || recog) return;
  try {
    recog = new SR();
    recog.lang = callLang;
    recog.interimResults = false;
    recog.maxAlternatives = 1;
    _recogStartedAt = Date.now();
    recog.onresult = function(e){
      _recogRestarts = 0;
      var text = e.results[0][0].transcript;
      if ($("callStatus")) $("callStatus").textContent = "Σε άκουσα: «" + text + "»";
      handleUserText(text, true, {channel: "Κλήση"});
    };
    recog.onerror = function(e){
      recog = null;
      if (!callActive) return;
      if (e.error === "not-allowed" || e.error === "service-not-allowed") {
        stopCall({clearHalf: true, reason: "mic-denied",
          status: "Δεν δόθηκε άδεια μικροφώνου. Δώσε άδεια από τον browser και πάτα ξανά, ή γράψε στο chat."});
      } else if (e.error === "no-speech" || e.error === "network" || e.error === "aborted") {
        _recogRestarts++;
        if (_recogRestarts <= 3) {
          if ($("callStatus")) $("callStatus").textContent = e.error === "no-speech"
            ? "Δεν άκουσα κάτι — μίλα ξανά…" : "Η αναγνώριση κόπηκε — ξαναπροσπαθώ…";
          setTimeout(listenAgain, 500);
        } else {
          if ($("callStatus")) $("callStatus").textContent =
            "Δεν άκουσα σωστά. Πάτα το μικρόφωνο για να ξαναρχίσεις ή γράψε στο chat.";
          stopCall({clearHalf: false, reason: "recognition-failed",
            status: "Δεν άκουσα σωστά. Πάτα το μικρόφωνο για να ξαναρχίσεις ή γράψε στο chat."});
        }
      }
    };
    recog.onend = function(){
      var wasRecog = recog;
      recog = null;
      if (!callActive || speaking || busy) return;
      if (Date.now() - _recogStartedAt < 300) _recogRestarts++;
      if (_recogRestarts > 4) {
        if ($("callStatus")) $("callStatus").textContent =
          "Η αναγνώριση σταμάτησε. Πάτα το μικρόφωνο για να ξαναρχίσεις.";
        return;
      }
      setTimeout(listenAgain, 350);
    };
    recog.start();
    if ($("callStatus")) $("callStatus").innerHTML = lic("headphones") + " Ακούω… μίλα σαν πελάτης";
  } catch(err) { recog = null; }
}
function stopCall(opts){
  opts = opts || {};
  var wasActive = callActive;
  callActive = false;
  speaking = false;
  window._legacyCallBookingFinal = false;
  clearTimeout(_speakTimer);
  if ($("micBtn")) {
    $("micBtn").classList.remove("live");
    $("micBtn").innerHTML = lic("mic");
    $("micBtn").setAttribute("aria-label", "Έναρξη φωνητικής κλήσης");
  }
  if (recog) { try { recog.abort(); } catch(e){} recog = null; }
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  if ($("callStatus")) $("callStatus").textContent = opts.status ||
    "Πάτα το μικρόφωνο και μίλα σαν πελάτης";
  if (opts.clearHalf !== false) {
    /* A half-finished call booking never leaks into the next call.
       Cleared even if this file's call flag was not the active one
       (the channel call panel lives in app7). */
    clearPendingBooking("Κλήση", window.currentCustomerId);
  }
  if (wasActive) emitAlazani("alazani:call-ended", {reason: opts.reason || "manual"});
}
window.stopCustomerCall = stopCall;
function endCustomerCall(reason){
  stopCall({clearHalf: true, reason: reason || "ended"});
  if (window.endChannelCall) window.endChannelCall(reason);
}
window.endCustomerCall = endCustomerCall;
window.onCustomerChannelChange = function(channel, customerId){
  if (channel !== "Κλήση") endCustomerCall("channel-change");
  window.currentCustomerChannel = channel;
  if (customerId !== undefined) window.currentCustomerId = customerId;
};
window.onAppModeChange = function(mode){
  if (mode !== "call") endCustomerCall("mode-change");
};
/* Safety net on the existing buttons, in case app3/app7 do not call
   the hooks above yet. */
document.querySelectorAll("[data-channel]").forEach(function(b){
  b.addEventListener("click", function(){
    if (b.getAttribute("data-channel") !== "Κλήση") endCustomerCall("channel-change");
  });
});
["modeOwner", "modePres"].forEach(function(id){
  if ($(id)) $(id).addEventListener("click", function(){ endCustomerCall("mode-change"); });
});
if ($("micBtn")) $("micBtn").addEventListener("click", function(){
  if (callActive) { stopCall({clearHalf: true, reason: "manual"}); return; }
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) {
    if ($("callStatus")) $("callStatus").textContent =
      "Αυτός ο browser δεν υποστηρίζει αναγνώριση φωνής. Δοκίμασε Chrome στο κινητό ή γράψε στο chat.";
    return;
  }
  callActive = true;
  _recogRestarts = 0;
  clearPendingBooking("Κλήση", window.currentCustomerId);
  this.classList.add("live");
  this.innerHTML = lic("stop");
  this.setAttribute("aria-label", "Τερματισμός κλήσης");
  var hello = callLang === "de-DE"
    ? greetingWord("de") + ", Alazani Valley. Ich bin der AI-Sekretär des Restaurants. Wie kann ich helfen?"
    : greetingWord("el") + ", Alazani Valley. Είμαι ο AI γραμματέας του εστιατορίου. Πώς μπορώ να βοηθήσω;";
  addMsg("ai", hello);
  speak(hello);
});

greet();
