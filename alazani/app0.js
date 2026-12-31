"use strict";
var $ = function(id){ return document.getElementById(id); };
function lic(n){ return '<svg class="lic" aria-hidden="true"><use href="#i-' + n + '"></use></svg>'; }
var chatEl = $("chat"), inputEl = $("input");

/* ---------- persistence (demo state survives reload) ----------
   Keys other files may clear on presentation reset:
     alazaniDemoReservationsV1, alazaniDemoNotificationsV1,
     alazaniDemoSoundOnV1, alazaniDemoUndoV1
   …or simply call window.resetAlazaniDemoState(). A ?reset=1 URL
   (the existing presentation-reset route) also clears them here. */
var LS_RES = "alazaniDemoReservationsV1";
var LS_NOTIF = "alazaniDemoNotificationsV1";
var LS_SOUND = "alazaniDemoSoundOnV1";
var LS_UNDO = "alazaniDemoUndoV1";
function lsGet(key){ try { return localStorage.getItem(key); } catch(e){ return null; } }
function lsSet(key, val){
  try { localStorage.setItem(key, val); return true; }
  catch(e){
    /* Quota / private mode: never throw into booking flow. Signal once
       per key so the owner layer can warn; in-memory state stays valid. */
    if (!window._alazaniStorageError) {
      window._alazaniStorageError = key;
      try { window.dispatchEvent(new CustomEvent("alazani:storage-error", {detail:{key:key}})); } catch(e2){}
    }
    return false;
  }
}
function lsDel(key){ try { localStorage.removeItem(key); } catch(e){} }
function lsJson(key, fallback){
  var raw = lsGet(key);
  if (!raw) return fallback;
  try { var v = JSON.parse(raw); return v == null ? fallback : v; } catch(e){ return fallback; }
}
try {
  if (/[?&]reset=1(?:&|$)/.test(location.search)) {
    var internal=false;try{internal=sessionStorage.getItem("alazaniResetConfirmed")==="1";sessionStorage.removeItem("alazaniResetConfirmed");}catch(e){}
    if(internal||confirm("Επαναφορά παρουσίασης; Θα καθαρίσουν τα demo δεδομένα αυτής της συσκευής.")){
      [LS_RES, LS_NOTIF, LS_SOUND, LS_UNDO, "alazaniDemoInvoicePhoto",
       "alazaniOAStateV1", "alazaniClosedDates", "alazaniAppliedHour"].forEach(lsDel);
    }
  }
} catch(e){}
function emitAlazani(name, detail){
  try { window.dispatchEvent(new CustomEvent(name, {detail: detail})); } catch(e){}
}

/* ---------- sound ---------- */
/* One bounded alert engine for every notification point. Sound is ON at
   every app open (Pavlos's rule); the chosen tone/volume/repeats persist.
   Browsers still require one user gesture before audio can start, so the
   first tap/key anywhere unlocks it automatically. */
var LS_SOUND_CHOICE = "alazaniDemoSoundChoiceV1";
var LS_SOUND_VOLUME = "alazaniDemoSoundVolumeV1";
var LS_SOUND_REPEATS = "alazaniDemoSoundRepeatsV1";
var SOUND_CHOICES = ["bell", "beep", "phone", "soft", "strong"];
var audioCtx = null;
var soundOn = true;
var soundChoice = SOUND_CHOICES.indexOf(lsGet(LS_SOUND_CHOICE)) > -1 ? lsGet(LS_SOUND_CHOICE) : "bell";
var soundVolume = Math.min(100, Math.max(20, parseInt(lsGet(LS_SOUND_VOLUME), 10) || 80));
var soundRepeats = [1,2,3,5].indexOf(parseInt(lsGet(LS_SOUND_REPEATS), 10)) > -1
  ? parseInt(lsGet(LS_SOUND_REPEATS), 10) : 3;
var alertTimer = null, alertStopTimer = null, alertNodes = [];
var alertTestPlaying = false, alertActive = false, alertGeneration = 0;
var pendingAlert = null;
lsSet(LS_SOUND, "1");
function ensureAudio(){
  if (!audioCtx) { try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch(e){} }
  if (audioCtx && audioCtx.state === "suspended") {
    try {
      var pr = audioCtx.resume();
      if (pr && pr.then) pr.then(function(){
        if (pendingAlert && soundOn) { var p = pendingAlert; pendingAlert = null; chime(p.important, p.opts); }
      }).catch(function(){});
    } catch(e){}
  }
  return audioCtx;
}
function syncSoundSettings(){
  document.querySelectorAll("[data-sound-choice]").forEach(function(b){
    var on = b.getAttribute("data-sound-choice") === soundChoice;
    b.classList.toggle("on", on);
    b.setAttribute("aria-checked", on ? "true" : "false");
  });
  var vol = $("soundVolume"); if (vol) vol.value = String(soundVolume);
  var volOut = $("soundVolumeValue"); if (volOut) volOut.textContent = soundVolume + "%";
  var rep = $("soundRepeats"); if (rep) rep.value = String(soundRepeats);
  var silence = $("silenceAlertBtn");
  if (silence) {
    silence.disabled = !alertActive;
    silence.textContent = alertActive ? "Σίγαση ειδοποίησης" : "Καμία ειδοποίηση τώρα";
  }
}
function applySoundButton(){
  var b = $("soundBtn"); if (!b) return;
  b.classList.toggle("on", soundOn);
  b.setAttribute("aria-pressed", soundOn ? "true" : "false");
  b.title = soundOn ? "Ήχος ειδοποιήσεων: ενεργός" : "Ήχος ειδοποιήσεων: κλειστός για αυτή τη συνεδρία";
  var w = b.querySelector(".sound-word"); if (w) w.textContent = soundOn ? "Ήχος ✓" : "Ήχος";
  syncSoundSettings();
}
function setNotificationSound(on, opts){
  opts = opts || {};
  soundOn = !!on;
  lsSet(LS_SOUND, soundOn ? "1" : "0");
  applySoundButton();
  if (soundOn) { ensureAudio(); if (opts.preview !== false) chime(false); }
  else { pendingAlert = null; stopApprovalAlert("sound-off"); }
  emitAlazani("alazani:sound-changed", {soundOn: soundOn});
  return soundOn;
}
window.setNotificationSound = setNotificationSound;
window.isNotificationSoundOn = function(){ return soundOn; };
window.AlazaniSoundSettings = function(){
  return {on: soundOn, choice: soundChoice, volume: soundVolume,
          repeats: soundRepeats, active: alertActive, testing: alertTestPlaying};
};
if ($("soundBtn")) $("soundBtn").addEventListener("click", function(){
  /* While an alert rings, the top button is the silence button first;
     it does not switch sound off for the next booking. */
  if (alertActive) { stopApprovalAlert("silence"); return; }
  setNotificationSound(!soundOn);
});
applySoundButton();
var unlockAudio = function(){
  ensureAudio();
  document.removeEventListener("pointerdown", unlockAudio);
  document.removeEventListener("keydown", unlockAudio);
};
document.addEventListener("pointerdown", unlockAudio);
document.addEventListener("keydown", unlockAudio);
function updateTestSoundButton(){
  var b = $("testSoundBtn"); if (!b) return;
  b.setAttribute("data-testing", alertTestPlaying ? "true" : "false");
  var sm = b.querySelector("small");
  if (sm) sm.textContent = alertTestPlaying
    ? "Δοκιμή ήχου σε εξέλιξη — πάτα ξανά για διακοπή"
    : "Ήχος ενεργός — πάτα για δοκιμή";
  syncSoundSettings();
}
function stopApprovalAlert(){
  alertGeneration++;
  if (alertTimer) { clearTimeout(alertTimer); alertTimer = null; }
  if (alertStopTimer) { clearTimeout(alertStopTimer); alertStopTimer = null; }
  alertNodes.forEach(function(n){ try { n.stop(); } catch(e){} try { n.disconnect(); } catch(e){} });
  alertNodes = [];
  alertActive = false;
  if (navigator.vibrate) { try { navigator.vibrate(0); } catch(e){} }
  if (alertTestPlaying) alertTestPlaying = false;
  updateTestSoundButton();
}
window.stopApprovalAlert = stopApprovalAlert;
window.silenceAlert = stopApprovalAlert;
window.isAlertSoundTesting = function(){ return alertTestPlaying; };
window.isAlertSoundActive = function(){ return alertActive; };
function alertTone(freq, start, dur, gainVal, type){
  var o = audioCtx.createOscillator(), g = audioCtx.createGain(),
      comp = audioCtx.createDynamicsCompressor();
  o.type = type || "sine"; o.frequency.value = freq;
  var peak = Math.max(0.0001, gainVal * (soundVolume / 100));
  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(peak, start + 0.03);
  g.gain.setValueAtTime(peak, Math.max(start + 0.03, start + dur - 0.08));
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  o.connect(g); g.connect(comp); comp.connect(audioCtx.destination);
  o.start(start); o.stop(start + dur + 0.05); alertNodes.push(o);
}
/* [frequency, offset seconds, duration, gain, oscillator type] */
var SOUND_PATTERNS = {
  bell:   [[880,0,.55,.42,"sine"],[1318,.02,.48,.20,"sine"],[1174,.38,.55,.38,"sine"],[1760,.40,.42,.16,"sine"]],
  beep:   [[880,0,.16,.38,"square"],[880,.24,.16,.38,"square"],[1174,.48,.22,.38,"square"]],
  phone:  [[440,0,.18,.34,"sine"],[480,0,.18,.34,"sine"],[440,.28,.18,.34,"sine"],[480,.28,.18,.34,"sine"],[440,.56,.24,.34,"sine"],[480,.56,.24,.34,"sine"]],
  soft:   [[523,0,.42,.20,"sine"],[659,.34,.48,.18,"sine"]],
  strong: [[784,0,.28,.58,"sawtooth"],[1046,.30,.28,.58,"sawtooth"],[1318,.60,.42,.62,"square"]]
};
function playAlert(important){
  if (!soundOn || !audioCtx) return 0;
  var pattern = SOUND_PATTERNS[soundChoice] || SOUND_PATTERNS.bell;
  var t = audioCtx.currentTime + 0.02, end = 0;
  pattern.forEach(function(n){
    alertTone(n[0], t + n[1], n[2], n[3] * (important ? 1 : 0.82), n[4]);
    end = Math.max(end, n[1] + n[2]);
  });
  if (navigator.vibrate) navigator.vibrate(important ? [180,80,180] : [140]);
  return Math.round(end * 1000);
}
/* Bounded everywhere: normal = once, important = chosen repeats (max 5),
   then it stops by itself. A new alert replaces the old one; timers and
   oscillators can never overlap or loop forever. */
function chime(important, opts){
  opts = opts || {};
  if (!soundOn) return false;
  ensureAudio();
  if (!audioCtx) return false;
  if (audioCtx.state === "suspended") {
    pendingAlert = {important: !!important, opts: opts};
    return true;
  }
  stopApprovalAlert();
  var generation = alertGeneration;
  var repeats = important
    ? Math.min(5, Math.max(1, opts.repeats != null ? opts.repeats : soundRepeats))
    : 1;
  alertActive = true;
  alertTestPlaying = !!opts.test;
  updateTestSoundButton();
  var playsLeft = repeats;
  function playOnce(){
    if (generation !== alertGeneration || !soundOn) return;
    var duration = playAlert(important);
    playsLeft--;
    if (playsLeft > 0) {
      alertTimer = setTimeout(playOnce, Math.max(900, duration + 450));
    } else {
      alertStopTimer = setTimeout(function(){
        if (generation === alertGeneration) stopApprovalAlert();
      }, duration + 120);
    }
  }
  playOnce();
  return true;
}
window.testAlertSound = function(){
  if (alertTestPlaying) { stopApprovalAlert(); return false; }
  ensureAudio();
  if (!soundOn) setNotificationSound(true, {preview: false});
  return chime(true, {repeats: 1, test: true});
};
window.previewAlertSound = function(choice){
  if (SOUND_CHOICES.indexOf(choice) === -1) return false;
  soundChoice = choice;
  lsSet(LS_SOUND_CHOICE, choice);
  if (!soundOn) setNotificationSound(true, {preview: false});
  syncSoundSettings();
  return chime(true, {repeats: 1, test: true});
};
document.querySelectorAll("[data-sound-choice]").forEach(function(b){
  b.addEventListener("click", function(){ window.previewAlertSound(b.getAttribute("data-sound-choice")); });
});
if ($("soundVolume")) $("soundVolume").addEventListener("input", function(){
  soundVolume = Math.min(100, Math.max(20, parseInt(this.value, 10) || 80));
  lsSet(LS_SOUND_VOLUME, String(soundVolume));
  syncSoundSettings();
});
if ($("soundVolume")) $("soundVolume").addEventListener("change", function(){
  if (!soundOn) setNotificationSound(true, {preview: false});
  chime(true, {repeats: 1, test: true});
});
if ($("soundRepeats")) $("soundRepeats").addEventListener("change", function(){
  soundRepeats = [1,2,3,5].indexOf(parseInt(this.value, 10)) > -1 ? parseInt(this.value, 10) : 3;
  lsSet(LS_SOUND_REPEATS, String(soundRepeats));
  syncSoundSettings();
});
if ($("silenceAlertBtn")) $("silenceAlertBtn").addEventListener("click", function(){
  stopApprovalAlert("silence");
});
syncSoundSettings();

/* ---------- dates ---------- */
function isoDate(d){ return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
var WEEKDAYS_EL = ["Κυριακή","Δευτέρα","Τρίτη","Τετάρτη","Πέμπτη","Παρασκευή","Σάββατο"];
function parseIsoDate(iso){
  var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ""));
  if (!m) return null;
  var d = new Date(+m[1], +m[2] - 1, +m[3], 12, 0, 0, 0);
  if (d.getFullYear() !== +m[1] || d.getMonth() !== +m[2] - 1 || d.getDate() !== +m[3]) return null;
  return d;
}
function addDaysIso(iso, days){
  var d = parseIsoDate(iso) || new Date();
  d.setDate(d.getDate() + days);
  return isoDate(d);
}
function dateLabel(iso){
  var d = parseIsoDate(iso);
  if (!d) return String(iso || "");
  var today = new Date(); today.setHours(12, 0, 0, 0);
  var diff = Math.round((d - today) / 86400000);
  var base = WEEKDAYS_EL[d.getDay()] + " " + d.getDate() + "/" + (d.getMonth() + 1);
  return diff === 0 ? "Σήμερα · " + base : diff === 1 ? "Αύριο · " + base : base;
}
var TODAY_ISO = isoDate(new Date());
window.AlazaniDates = {isoDate: isoDate, dateLabel: dateLabel, today: TODAY_ISO,
  parseIsoDate: parseIsoDate, addDaysIso: addDaysIso};
function personsLabel(n, lang){
  n = +n;
  if (lang === "de") return n + (n === 1 ? " Person" : " Personen");
  return n + (n === 1 ? " άτομο" : " άτομα");
}
window.personsLabel = personsLabel;
/* ---------- universal time expressions (logic only, display unchanged) ----------
   One parser for customer channels, owner secretary, manual-via-secretary,
   closing hours and supplier delivery. Understands 18:30 and 6:30 alike,
   6.30 / 6,30, εξίμισι, επτά και τέταρτο, εννέα παρά τέταρτο, Greek and
   German number words, halb sieben, viertel nach/vor, zwanzig Uhr dreißig,
   19.30 Uhr, and πρωί/μεσημέρι/απόγευμα/βράδυ qualifiers. Context decides
   a bare 12-hour value: restaurant/close = evening, delivery = morning
   6–11 / afternoon 12–4, with 4–5 delivery (and 12 closing) ambiguous. */
var AlazaniTime = (function(){
  function norm(s){
    return String(s || "").toLowerCase().normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "").replace(/ß/g, "ss");
  }
  var EL_H = {μια:1,ενα:1,δυο:2,τρεις:3,τρια:3,τεσσερις:4,τεσσερα:4,πεντε:5,εξι:6,
    επτα:7,εφτα:7,οκτω:8,οχτω:8,εννια:9,εννεα:9,δεκα:10,εντεκα:11,δωδεκα:12,
    δεκατρεις:13,δεκατρια:13,δεκατεσσερις:14,δεκατεσσερα:14,δεκαπεντε:15,
    δεκαεξι:16,δεκαεπτα:17,δεκαεφτα:17,δεκαοκτω:18,δεκαοχτω:18,δεκαεννια:19,
    δεκαεννεα:19,εικοσι:20};
  var DE_H = {eins:1,ein:1,eine:1,zwei:2,drei:3,vier:4,funf:5,sechs:6,sieben:7,
    acht:8,neun:9,zehn:10,elf:11,zwolf:12,dreizehn:13,vierzehn:14,funfzehn:15,
    sechzehn:16,siebzehn:17,achtzehn:18,neunzehn:19,zwanzig:20};
  var EL_M = {πεντε:5,δεκα:10,τεταρτο:15,εικοσι:20,μισι:30,μιση:30,τριαντα:30,
    σαραντα:40,πενηντα:50};
  var DE_M = {funf:5,zehn:10,viertel:15,zwanzig:20,halb:30,dreissig:30,
    vierzig:40,funfzig:50};
  /* compound minute/hour words: είκοσι πέντε, einundzwanzig, dreiundzwanzig */
  function wordNum(w, lang){
    if (lang === "el") {
      if (EL_H[w] != null) return EL_H[w];
      var m = w.match(/^εικοσι\s+(μια|ενα|δυο|τρεις|τρια)$/);
      if (m) return 20 + EL_H[m[1]];
      return null;
    }
    if (DE_H[w] != null) return DE_H[w];
    var d = w.match(/^(ein|zwei|drei)undzwanzig$/);
    if (d) return 20 + DE_H[d[1] === "ein" ? "eins" : d[1]];
    return null;
  }
  function minuteWord(s, lang){
    s = s.trim();
    if (/^\d{1,2}$/.test(s)) return +s;
    var map = lang === "el" ? EL_M : DE_M;
    if (map[s] != null) return map[s];
    var parts = s.split(/\s+/);
    if (parts.length === 2 && map[parts[0]] != null) {
      var tail = wordNum(parts[1], lang);
      if (tail != null && tail < 10) return map[parts[0]] + tail;
    }
    if (lang === "de") {
      var c = s.match(/^(ein|zwei|drei|vier|funf|sechs|sieben|acht|neun)und(dreissig|vierzig|funfzig)$/);
      if (c) return DE_M[c[2]] + wordNum(c[1], "de");
    }
    return null;
  }
  var EL_HOUR_RE = "(?:εικοσι\\s+(?:μια|ενα|δυο|τρεις|τρια)|μια|ενα|δυο|τρεις|τρια|τεσσερις|τεσσερα|πεντε|εξι|επτα|εφτα|οκτω|οχτω|εννια|εννεα|δεκα|εντεκα|δωδεκα|δεκατρεις|δεκατρια|δεκατεσσερις|δεκατεσσερα|δεκαπεντε|δεκαεξι|δεκαεπτα|δεκαεφτα|δεκαοκτω|δεκαοχτω|δεκαεννια|δεκαεννεα|εικοσι)";
  var DE_HOUR_RE = "(?:(?:ein|zwei|drei)undzwanzig|eins|ein|eine|zwei|drei|vier|funf|sechs|sieben|acht|neun|zehn|elf|zwolf|dreizehn|vierzehn|funfzehn|sechzehn|siebzehn|achtzehn|neunzehn|zwanzig)";
  var EL_MIN_RE = "(?:\\d{1,2}|τεταρτο|μισι|μιση|(?:εικοσι|τριαντα|σαραντα|πενηντα)(?:\\s+(?:πεντε|εξι|επτα|εφτα|οκτω|οχτω|εννια|εννεα))?|πεντε|δεκα)";
  var DE_MIN_RE = "(?:\\d{1,2}|viertel|halb|(?:ein|zwei|drei|vier|funf|sechs|sieben|acht|neun)und(?:dreissig|vierzig|funfzig)|dreissig|vierzig|funfzig|zwanzig|zehn|funf)";
  var PERIODS = [
    ["morning", /(?:^|\s)(πρωι|morgens|vormittags|am)(?![α-ωa-z])/],
    ["midday", /(?:^|\s)(μεσημερι|mittags|mittag)(?![α-ωa-z])/],
    ["afternoon", /(?:^|\s)(απογευμα|nachmittags|nachmittag)(?![α-ωa-z])/],
    ["evening", /(?:^|\s)(βραδυ|αποψε|abends|abend|pm)(?![α-ωa-z])/],
    ["night", /(?:^|\s)(νυχτα|nachts|nacht)(?![α-ωa-z])/]
  ];
  function periodNear(text, index, len){
    var win = text.slice(Math.max(0, index - 28), index + len + 28);
    for (var i = 0; i < PERIODS.length; i++)
      if (PERIODS[i][1].test(win)) return PERIODS[i][0];
    return null;
  }
  function fmt(h, min){ return ("0" + h).slice(-2) + ":" + ("0" + min).slice(-2); }
  function resolve(h, min, period, context, raw){
    if (h > 23 || min > 59) return {invalid: true, raw: raw};
    if (h > 12 || h === 0 || period === "explicit24")
      return {h: h, min: min, raw: raw, text: fmt(h, min)}; /* 0:30 is 00:30, never 12:30 */
    if (period === "morning") { var mh = h === 12 ? 0 : h; return {h: mh, min: min, raw: raw, text: fmt(mh, min)}; } /* 12 το πρωί / 12 Uhr morgens = 00:xx */
    if (period === "midday") { var dh = h === 12 ? 12 : h + 12; return {h: dh, min: min, raw: raw, text: fmt(dh, min)}; }
    if (period === "afternoon" || period === "evening") {
      var eh = h === 12 ? (period === "evening" ? 0 : 12) : h + 12; /* 12 το βράδυ = 00:xx, 12 το απόγευμα = 12:xx */
      if (eh > 23) return {invalid: true, raw: raw};
      return {h: eh, min: min, raw: raw, text: fmt(eh, min)};
    }
    if (period === "night") {
      var nh = h === 12 ? 0 : (h <= 5 ? h : h + 12);
      return {h: nh, min: min, raw: raw, text: fmt(nh, min)};
    }
    if (context === "delivery") {
      if (h >= 6 && h <= 11) return {h: h, min: min, raw: raw, text: fmt(h, min)};
      if (h === 12 || h <= 3) { var ah = h === 12 ? 12 : h + 12; return {h: ah, min: min, raw: raw, text: fmt(ah, min)}; }
      /* 4–5 delivery: early morning or afternoon — ask, never guess */
      return {ambiguous: true, raw: raw, options: [fmt(h, min), fmt(h + 12, min)]};
    }
    if (context === "close" && h === 12)
      return {ambiguous: true, raw: raw, options: ["12:00", "00:00"]};
    /* restaurant / close / secretary: bare 1–11 is afternoon/evening */
    var rh = h === 12 ? 12 : h + 12;
    return {h: rh, min: min, raw: raw, text: fmt(rh, min)};
  }
  function parse(text, opts){
    opts = opts || {};
    var context = opts.context || "restaurant";
    var rawText = String(text || "");
    var t = " " + norm(rawText).replace(/\s+/g, " ") + " ";
    var m;
    function done(h, min, match, periodOverride){
      var period = periodOverride !== undefined ? periodOverride
        : periodNear(t, match.index, match[0].length);
      return resolve(h, min, period, context, match[0].trim());
    }
    /* German: fünf vor/nach halb acht, viertel nach/vor, halb sieben,
       fünf/zehn/zwanzig nach/vor acht */
    m = t.match(new RegExp("\\b(funf|zehn|zwanzig|viertel)\\s+(nach|vor)\\s+halb\\s+(" + DE_HOUR_RE + ")(?![a-z])"));
    if (m) {
      var base = wordNum(m[3], "de") - 1, delta = minuteWord(m[1], "de");
      var total = base * 60 + 30 + (m[2] === "nach" ? delta : -delta);
      return done(Math.floor(total / 60), total % 60, m);
    }
    m = t.match(new RegExp("\\bhalb\\s+(" + DE_HOUR_RE + ")(?![a-z])"));
    if (m) return done(wordNum(m[1], "de") - 1, 30, m);
    m = t.match(new RegExp("\\b(viertel|funf|zehn|zwanzig)\\s+(nach|vor)\\s+(" + DE_HOUR_RE + ")(?![a-z])"));
    if (m) {
      var tot2 = wordNum(m[3], "de") * 60 + (m[2] === "nach" ? minuteWord(m[1], "de") : -minuteWord(m[1], "de"));
      return done(Math.floor(tot2 / 60), ((tot2 % 60) + 60) % 60, m);
    }
    /* Greek -μισι compounds, accented or not: εξίμισι, οκτώμισι, δυόμισι… */
    m = t.match(/(?:^|\s)(μιαμισι|δυομισι|τρεισημισι|τεσσεραμισι|πεντεμισι|εξιμισι|επταμισι|εφταμισι|οκτωμισι|οχτωμισι|εννιαμισι|δεκαμισι|εντεκαμισι|δωδεκαμισι)(?![α-ω])/);
    if (m) {
      var half = {μιαμισι:1,δυομισι:2,τρεισημισι:3,τεσσεραμισι:4,πεντεμισι:5,εξιμισι:6,
        επταμισι:7,εφταμισι:7,οκτωμισι:8,οχτωμισι:8,εννιαμισι:9,δεκαμισι:10,
        εντεκαμισι:11,δωδεκαμισι:12}[m[1]];
      return done(half, 30, m);
    }
    /* Greek: εννέα παρά τέταρτο / επτά και τέταρτο / έξι και μισή /
       οκτώ και είκοσι πέντε / 9 παρά 5 / 7 και 20 */
    m = t.match(new RegExp("(?:^|\\s)(" + EL_HOUR_RE + "|\\d{1,2})\\s+(παρα|και)\\s+(" + EL_MIN_RE + ")(?![α-ω0-9])"));
    if (m && (!/^\d+$/.test(m[1]) || m[2] === "παρα" ||
        /(?:στις|στη|ωρα|κατα τις)\s*$/.test(t.slice(0, m.index + 1)))) { /* bare "9 παρά 5" = 20:55 restaurant time */
      var gh = /^\d+$/.test(m[1]) ? +m[1] : wordNum(m[1], "el");
      var gm = minuteWord(m[3], "el");
      if (gh != null && gm != null) {
        if (gm > 59) return {invalid: true, raw: m[0].trim()};
        var gt = gh * 60 + (m[2] === "παρα" ? -gm : gm);
        return done(Math.floor(gt / 60), ((gt % 60) + 60) % 60, m);
      }
    }
    /* German/Greek number-word clock: zwanzig Uhr dreißig, sechs Uhr dreißig,
       ώρα έξι και τριάντα handled above; στις έξι, um sieben */
    m = t.match(new RegExp("\\b(" + DE_HOUR_RE + ")\\s+uhr(?:\\s+(" + DE_MIN_RE + "))?(?![a-z0-9])"));
    if (m) {
      var dh2 = wordNum(m[1], "de"), dm2 = m[2] ? minuteWord(m[2], "de") : 0;
      if (dm2 == null || dm2 > 59) return {invalid: true, raw: m[0].trim()};
      return done(dh2, dm2, m, dh2 > 12 ? "explicit24" : undefined);
    }
    /* Numeric h:mm / h.mm / h,mm. Colon is always a time; dot/comma needs
       a time marker, Uhr/period, delivery context, or minutes > 12, and
       never a following unit (6,30 κιλά is a quantity) or year (date). */
    var re = /(\d{1,2})([:.,])(\d{2})(?!\d)/g;
    while ((m = re.exec(t)) !== null) {
      var before = t.slice(Math.max(0, m.index - 24), m.index);
      var after = t.slice(m.index + m[0].length, m.index + m[0].length + 16);
      if (/^[\/.]\d{2,4}/.test(after)) continue;
      if (/^\s*(κιλα|κιλο|kg|kilo|κιβωτ|τεμαχ|μπουκαλ|ευρω|€|ατομα|personen)/.test(after)) continue;
      var marker = /(?:στις|στη|ωρα|κατα τις|um|παραδοση|lieferung)\s*$/.test(before) ||
        /^\s*(uhr|πρωι|μεσημερι|απογευμα|βραδυ|morgens|mittags|nachmittags|abends|am|pm)(?![α-ωa-z])/.test(after);
      if (m[2] !== ":" && !marker && +m[3] <= 12 && context !== "delivery") continue;
      if (m[2] !== ":" && !marker && +m[1] > 23) continue; /* 31.02 bad date */
      var nh2 = +m[1], nm2 = +m[3];
      if (nh2 > 23 || nm2 > 59) return {invalid: true, raw: m[0]};
      return done(nh2, nm2, m, nh2 > 12 ? "explicit24" : undefined);
    }
    /* Bare hour with marker/period/Uhr: στις 6, ώρα 18, um 7, 6 Uhr,
       στις έξι, um sieben, έξι το βράδυ, 6 το απόγευμα */
    m = t.match(new RegExp("(?:στις|στη|ωρα|κατα τις|um)\\s+(\\d{1,2}|" + EL_HOUR_RE + "|" + DE_HOUR_RE + ")(?:\\s+(uhr))?(?![α-ωa-z0-9])"));
    if (!m) m = t.match(new RegExp("(?:^|\\s)(\\d{1,2}|" + EL_HOUR_RE + "|" + DE_HOUR_RE + ")\\s+(?:uhr|το\\s+(?:πρωι|μεσημερι|απογευμα|βραδυ)|(?:πρωι|μεσημερι|απογευμα|βραδυ|morgens|mittags|nachmittags|abends))(?![α-ωa-z])"));
    if (m) {
      var bh = /^\d+$/.test(m[1]) ? +m[1] : (wordNum(m[1], "el") != null ? wordNum(m[1], "el") : wordNum(m[1], "de"));
      if (bh == null || bh > 23) return {invalid: true, raw: m[0].trim()};
      return done(bh, 0, m, bh > 12 ? "explicit24" : undefined);
    }
    if (opts.allowBareHour) {
      m = t.trim().match(/^(\d{1,2})$/);
      if (m) {
        if (+m[1] > 23) return {invalid: true, raw: m[0]};
        return done(+m[1], 0, {index: 0, 0: m[0]}, +m[1] > 12 ? "explicit24" : undefined);
      }
    }
    return null;
  }
  return {parse: parse, norm: norm, fmt: fmt};
})();
window.AlazaniTime = AlazaniTime;


/* ---------- reservations: normalise, seed, persist ---------- */
var ROOM_CAPS = {main: 62, lounge: 26, terrace: null}; /* terrace capacity unconfirmed: never invent a number */
var ROOM_LABELS = {main: "Κύρια αίθουσα", lounge: "Lounge", terrace: "Βεράντα"};
var STAY_MINUTES = 120; /* every booking holds its seats for 2 hours */
var _resSeq = 0;
function roomKeyOf(room){
  var s = String(room || "main").toLowerCase();
  if (/lounge/.test(s)) return "lounge";
  if (/terrace|βεράντα|βεραντα/.test(s)) return "terrace";
  return "main";
}
function statusKeyOf(status){
  var s = String(status || "ok").toLowerCase();
  if (s === "wait" || s === "pending") return "wait";
  if (s === "imp" || s === "important") return "imp";
  if (s === "cancelled" || s === "canceled" || s === "cancel") return "cancelled";
  if (s === "noshow" || s === "no-show" || s === "no_show") return "noshow";
  if (s === "rejected") return "rejected";
  return "ok";
}
function isActiveStatus(status){ return ["ok","imp","wait"].indexOf(statusKeyOf(status)) !== -1; }
function isConfirmedStatus(status){ return ["ok","imp"].indexOf(statusKeyOf(status)) !== -1; }
function dateFromDayLabel(day){
  var s = String(day || "").trim();
  if (!s || /^σήμερα/i.test(s)) return TODAY_ISO;
  if (/^αύριο/i.test(s)) return addDaysIso(TODAY_ISO, 1);
  if (/^μεθαύριο/i.test(s)) return addDaysIso(TODAY_ISO, 2);
  var idx = WEEKDAYS_EL.indexOf(s);
  if (idx === -1) return TODAY_ISO;
  var now = new Date(); now.setHours(12, 0, 0, 0);
  var add = (idx - now.getDay() + 7) % 7;
  return addDaysIso(TODAY_ISO, add);
}
function normalizeReservation(r){
  if (!r || typeof r !== "object") return r;
  if (!r.id) r.id = "res-" + Date.now().toString(36) + "-" + (++_resSeq) + "-" +
    Math.floor(Math.random() * 1e6).toString(36);
  if (!parseIsoDate(r.date)) r.date = dateFromDayLabel(r.day);
  var d = parseIsoDate(r.date);
  r.day = r.date === TODAY_ISO ? "Σήμερα" : WEEKDAYS_EL[d.getDay()];
  r.room = roomKeyOf(r.room || r.note);
  r.status = statusKeyOf(r.status);
  r.persons = Math.max(0, parseInt(r.persons, 10) || 0);
  var tm = /^(\d{1,2}):(\d{2})$/.exec(String(r.time || ""));
  if (tm) r.time = ("0" + (+tm[1])).slice(-2) + ":" + tm[2];
  r.name = String(r.name || "Κράτηση");
  r.note = String(r.note || "");
  r.important = !!(r.important || r.status === "imp");
  return r;
}
function seedReservations(){
  return [
    {id:"seed-1", seed:true, date:TODAY_ISO, time:"18:00", name:"Familie Schneider", persons:2, room:"main", note:"", status:"ok"},
    {id:"seed-2", seed:true, date:TODAY_ISO, time:"19:00", name:"Γ. Παπαδόπουλος", persons:4, room:"main", note:"", status:"ok"},
    {id:"seed-3", seed:true, date:TODAY_ISO, time:"20:00", name:"M. Hoffmann", persons:6, room:"main", note:"Αλλεργία: ξηροί καρποί", status:"imp", important:true},
    {id:"seed-4", seed:true, date:TODAY_ISO, time:"19:30", name:"Οικογένεια Γεωργίου", persons:12, room:"lounge", note:"Lounge · γενέθλια · μενού μοιράσματος και τούρτα", status:"wait"},
    {id:"seed-5", seed:true, date:TODAY_ISO, time:"20:30", name:"K. Wagner", persons:2, room:"main", note:"Ήσυχο τραπέζι", status:"ok"}
  ].map(normalizeReservation);
}
function loadReservations(){
  var stored = lsJson(LS_RES, null);
  var list = Array.isArray(stored) ? stored
    : (stored && Array.isArray(stored.reservations) ? stored.reservations : null);
  if (!list) return seedReservations();
  var seenIds = {};
  list = list.filter(function(r){
    if (!r || typeof r !== "object" || Array.isArray(r)) return false;
    var tm = /^(\d{1,2}):(\d{2})$/.exec(String(r.time || ""));
    if (!tm || +tm[1] > 23 || +tm[2] > 59) return false; /* corrupt row: drop, never crash occupancy */
    if (!(parseInt(r.persons, 10) >= 1)) return false;
    if (r.id && seenIds[r.id]) delete r.id; /* duplicate id: regenerate in normalize */
    if (r.id) seenIds[r.id] = true;
    return true;
  });
  list.forEach(function(r){
    /* Demo seed rows always belong to "today"; real entries keep dates. */
    if (r.seed && parseIsoDate(r.date) && r.date < TODAY_ISO) r.date = TODAY_ISO;
    normalizeReservation(r);
  });
  return list;
}
var reservations = loadReservations();
function persistReservations(){
  reservations.forEach(normalizeReservation);
  var clean = reservations.map(function(r){
    var copy = {};
    Object.keys(r).forEach(function(k){ if (k.charAt(0) !== "_") copy[k] = r[k]; });
    return copy;
  });
  var payload = JSON.stringify({version: 1, savedAt: new Date().toISOString(), reservations: clean});
  if (!lsSet(LS_RES, payload)) {
    /* Quota: free the (rebuildable) notification log and retry once.
       Reservations themselves are never silently trimmed. */
    lsDel(LS_NOTIF);
    lsSet(LS_RES, payload);
  }
}
window.persistReservations = persistReservations;

/* ---------- owner state hooks: closed dates / early closing ----------
   Read, in merge order (later wins for a reason string):
     1. localStorage "alazaniClosedDates"  ({"2026-12-31":"αργία"} or ["2026-12-31"])
        localStorage "alazaniAppliedHour"  ({"date":"2026-12-28","hour":21})
     2. window.AlazaniClosedDates / window.AlazaniAppliedHour (same shapes)
     3. window.OA.closed / window.OA.appliedHour  (app2 owner state;
        OA is a top-level var there, so it is window.OA once app2 loads)
   Tuesdays are always closed. Other files should set OA.closed[iso] /
   OA.appliedHour as today, or call AlazaniRules.setClosedDate /
   setAppliedHour, which also persist to the localStorage keys above. */
function ownerState(){
  if (window.OA) return window.OA;
  try { if (typeof OA !== "undefined") return OA; } catch(e){}
  return null;
}
function closedMap(){
  var map = {};
  function merge(src){
    if (!src) return;
    if (Array.isArray(src)) src.forEach(function(iso){ if (iso && parseIsoDate(iso)) map[iso] = true; });
    else if (typeof src === "object") Object.keys(src).forEach(function(iso){
      if (src[iso] && parseIsoDate(iso)) map[iso] = src[iso];
    });
  }
  merge(lsJson("alazaniClosedDates", null));
  merge(window.AlazaniClosedDates);
  if (window.OAState && Array.isArray(window.OAState.closedDates))
    window.OAState.closedDates.forEach(function(x){
      if (x && x.date) map[x.date] = x.reason || true;
    });
  var oa = ownerState();
  if (oa) merge(oa.closed);
  return map;
}
function closedReason(iso){
  var d = parseIsoDate(iso);
  if (!d) return null;
  if (d.getDay() === 2) return "Τρίτη κλειστά";
  var v = closedMap()[iso];
  if (!v) return null;
  if (typeof v === "string") return v;
  if (v && typeof v === "object" && v.why) return v.why;
  try {
    if (typeof OA_CLOSED_DAYS !== "undefined") {
      var hit = OA_CLOSED_DAYS.filter(function(x){ return x.id === iso; })[0];
      if (hit) return hit.why;
    }
  } catch(e){}
  return "κλειστά";
}
function isClosedDate(iso){ return !!closedReason(iso); }
function appliedCloseMinutes(iso){
  if (iso !== TODAY_ISO) return null; /* early closing applies to today only */
  var oa = ownerState();
  var minuteCandidates = [oa && oa.appliedMinutes];
  if (window.OAState && window.OAState.hours && window.OAState.hours.date === iso)
    minuteCandidates.push(window.OAState.hours.closeMinutes);
  var stored = lsJson("alazaniAppliedHour", null);
  if (stored && typeof stored === "object" && (!stored.date || stored.date === iso))
    minuteCandidates.push(stored.closeMinutes);
  for (var i = 0; i < minuteCandidates.length; i++) {
    var mins = parseInt(minuteCandidates[i], 10);
    if (mins >= 12 * 60 && mins <= 23 * 60) return mins;
  }
  var hourCandidates = [oa && oa.appliedHour, window.AlazaniAppliedHour];
  if (stored && typeof stored === "object") {
    if (!stored.date || stored.date === iso) hourCandidates.push(stored.hour);
  } else if (stored != null) hourCandidates.push(stored);
  for (var j = 0; j < hourCandidates.length; j++) {
    var h = parseInt(hourCandidates[j], 10);
    if (h >= 12 && h <= 23) return h * 60;
  }
  return null;
}
function appliedCloseHour(iso){
  var mins = appliedCloseMinutes(iso);
  return mins == null ? null : Math.floor(mins / 60);
}
function openingHours(iso){
  var d = parseIsoDate(iso);
  if (!d) return {closed: true, reason: "invalid-date", openMin: null, closeMin: null, lastSeatingMin: null};
  var reason = closedReason(iso);
  var openMin = d.getDay() === 0 ? 14 * 60 : 17 * 60;
  var closeMin = 23 * 60, lastSeatingMin = 22 * 60; /* SINGLE RULE: last booking 22:00 (close 23:00 minus 1h), same for customer/manual/secretary/hours */
  var appliedMin = appliedCloseMinutes(iso);
  if (appliedMin) {
    closeMin = appliedMin;
    var last = null;
    if (window.OAState && window.OAState.hours && window.OAState.hours.date === iso)
      last = parseInt(window.OAState.hours.lastReservationMinutes, 10);
    if (!(last >= 0)) {
      var storedH = lsJson("alazaniAppliedHour", null);
      if (storedH && typeof storedH === "object" && storedH.date === iso)
        last = parseInt(storedH.lastReservationMinutes, 10);
    }
    lastSeatingMin = Math.min(lastSeatingMin, last >= 0 && last ? last : appliedMin - 60);
  }
  return {closed: !!reason || lastSeatingMin < openMin, reason: reason,
    openMin: openMin, closeMin: closeMin, lastSeatingMin: lastSeatingMin,
    appliedHour: appliedMin ? Math.floor(appliedMin / 60) : null,
    appliedCloseMin: appliedMin};
}
function setClosedDate(iso, closed, why){
  var map = lsJson("alazaniClosedDates", {});
  if (Array.isArray(map)) { var o = {}; map.forEach(function(x){ o[x] = true; }); map = o; }
  if (closed) map[iso] = why || true; else delete map[iso];
  lsSet("alazaniClosedDates", JSON.stringify(map));
  var oa = ownerState();
  if (oa) { oa.closed = oa.closed || {}; if (closed) oa.closed[iso] = true; else delete oa.closed[iso]; }
  emitAlazani("alazani:rules-changed", {closedDate: iso, closed: !!closed});
  return isClosedDate(iso);
}
function setAppliedHour(hour, iso){
  iso = iso || TODAY_ISO;
  if (hour == null) lsDel("alazaniAppliedHour");
  else lsSet("alazaniAppliedHour", JSON.stringify({date: iso, hour: +hour}));
  var oa = ownerState();
  if (oa && iso === TODAY_ISO) oa.appliedHour = hour == null ? null : +hour;
  emitAlazani("alazani:rules-changed", {appliedHour: hour, date: iso});
  return appliedCloseHour(iso);
}

/* ---------- capacity: true 2-hour overlap, every room and date ---------- */
function occMins(t){
  var p = String(t || "").split(":");
  return (+p[0]) * 60 + (+p[1] || 0);
}
function occFmt(min){ return ("0" + Math.floor(min / 60)).slice(-2) + ":" + ("0" + (min % 60)).slice(-2); }
function roomCapacity(room){ var cap = ROOM_CAPS[roomKeyOf(room)]; return cap === undefined ? ROOM_CAPS.main : cap; }
/* Seats already held by bookings whose 2-hour stay overlaps the
   requested [start, start+duration) window — including bookings that
   start AFTER the requested time but before it ends. */
function overlapPersons(opts){
  opts = opts || {};
  var dateIso = opts.dateIso || opts.date || TODAY_ISO;
  var room = roomKeyOf(opts.room);
  var start = opts.startMin != null ? opts.startMin : occMins(opts.time);
  var dur = opts.duration || STAY_MINUTES;
  var conf = 0, pend = 0;
  reservations.forEach(function(r){
    normalizeReservation(r);
    if (opts.exclude && r === opts.exclude) return;
    if (opts.excludeId && r.id === opts.excludeId) return;
    if (!isActiveStatus(r.status)) return;
    if (r.date !== dateIso || r.room !== room) return;
    var s = occMins(r.time);
    if (s < start + dur && start < s + STAY_MINUTES) {
      if (r.status === "wait") pend += r.persons; else conf += r.persons;
    }
  });
  return {confirmed: conf, pending: pend, total: conf + pend,
    cap: roomCapacity(room), room: room, dateIso: dateIso, startMin: start, duration: dur};
}
function capacityCheck(opts){
  opts = opts || {};
  var o = overlapPersons(opts);
  var persons = Math.max(0, parseInt(opts.persons, 10) || 0);
  /* Pending groups hold seats against NEW bookings; an approval recheck
     passes confirmedOnly so other pending groups cannot block it. */
  var counted = opts.confirmedOnly ? o.confirmed : o.total;
  o.persons = persons;
  o.counted = counted;
  o.free = o.cap == null ? null : Math.max(0, o.cap - counted);
  o.ok = o.cap == null ? true : counted + persons <= o.cap;
  return o;
}
/* Point occupancy for the live card/chart: who is seated at minute `min`. */
function occAt(min, dur, room, dateIso){
  dur = dur || STAY_MINUTES;
  var conf = 0, pend = 0;
  reservations.forEach(function(r){
    normalizeReservation(r);
    if (!isActiveStatus(r.status)) return;
    if (r.date !== (dateIso || TODAY_ISO)) return;
    if (r.room !== roomKeyOf(room)) return;
    var s = occMins(r.time);
    if (min >= s && min < s + dur) {
      if (r.status === "wait") pend += r.persons; else conf += r.persons;
    }
  });
  return {conf: conf, pend: pend, total: conf + pend};
}
/* One final gate used by the engine, approvals, edits and (via the
   global hook) manual entry in app3 / owner assistant in app6.
   opts: {dateIso,time,persons,room,excludeId,confirmedOnly,
          allowClosed,allowPast,allowOverCapacity,now} */
function validateReservationSlot(opts){
  opts = opts || {};
  var dateIso = opts.dateIso || opts.date || null;
  var time = opts.time || null;
  var persons = parseInt(opts.persons, 10);
  function fail(code, el, de, extra){
    var out = {ok: false, code: code, messageEl: el, messageDe: de,
      dateIso: dateIso, time: time, persons: persons, room: roomKeyOf(opts.room)};
    if (extra) Object.keys(extra).forEach(function(k){ out[k] = extra[k]; });
    return out;
  }
  if (!parseIsoDate(dateIso))
    return fail("invalid-date", "Αυτή η ημερομηνία δεν υπάρχει. Ποια μέρα σας βολεύει;",
      "Dieses Datum gibt es nicht. Welcher Tag passt Ihnen?");
  var tm = /^(\d{1,2}):(\d{2})$/.exec(String(time || ""));
  if (!tm || +tm[1] > 23 || +tm[2] > 59)
    return fail("invalid-time", "Αυτή η ώρα δεν υπάρχει. Τι ώρα σας βολεύει;",
      "Diese Uhrzeit gibt es nicht. Um wie viel Uhr passt es Ihnen?");
  time = ("0" + (+tm[1])).slice(-2) + ":" + tm[2];
  if (!persons || persons < 1)
    return fail("invalid-persons", "Για πόσα άτομα;", "Für wie viele Personen?");
  var cap = roomCapacity(opts.room);
  if (cap != null && persons > cap && !opts.allowOverCapacity)
    return fail("over-capacity",
      "Για " + persons + " άτομα αυτός ο χώρος (έως " + cap + ") δεν φτάνει. Καλέστε μας στο 0176 7018 7478 για κλειστή εκδήλωση.",
      "Für " + persons + " Personen reicht dieser Bereich (bis " + cap + ") nicht. Rufen Sie uns für eine geschlossene Veranstaltung an: 0176 7018 7478.",
      {cap: cap});
  var now = opts.now || new Date();
  var startMin = occMins(time);
  if (!opts.allowPast) {
    if (dateIso < isoDate(now))
      return fail("past-date", "Αυτή η ημερομηνία πέρασε. Ποια επόμενη μέρα σας βολεύει;",
        "Dieses Datum ist schon vorbei. Welcher kommende Tag passt Ihnen?");
    if (dateIso === isoDate(now) && startMin <= now.getHours() * 60 + now.getMinutes())
      return fail("past-time", "Αυτή η ώρα σήμερα πέρασε. Ποια μεταγενέστερη ώρα σας βολεύει;",
        "Diese Uhrzeit ist heute schon vorbei. Welche spätere Uhrzeit passt Ihnen?");
  }
  var hours = openingHours(dateIso);
  if (hours.closed && !opts.allowClosed)
    return fail(parseIsoDate(dateIso).getDay() === 2 ? "tuesday-closed" : "closed-date",
      dateLabel(dateIso) + " είμαστε κλειστά" + (hours.reason && hours.reason !== "κλειστά" ? " (" + hours.reason + ")" : "") + ". Ποια άλλη μέρα σας βολεύει;",
      "An diesem Tag haben wir geschlossen. Welcher andere Tag passt Ihnen?",
      {reason: hours.reason, hours: hours});
  if (!opts.allowClosed && startMin < hours.openMin)
    return fail("too-early",
      dateLabel(dateIso) + " ανοίγουμε στις " + occFmt(hours.openMin) + ". Να σας κλείσω στις " + occFmt(hours.openMin) + " ή αργότερα;",
      "Wir öffnen um " + occFmt(hours.openMin) + " Uhr. Soll ich für " + occFmt(hours.openMin) + " Uhr oder später reservieren?",
      {hours: hours});
  if (!opts.allowClosed && startMin > hours.lastSeatingMin)
    return fail(hours.appliedHour ? "early-closing" : "too-late",
      hours.appliedHour
        ? "Σήμερα κλείνουμε νωρίτερα, στις " + occFmt(hours.closeMin) + ". Τελευταία κράτηση " + occFmt(hours.lastSeatingMin) + ". Σας βολεύει;"
        : "Αυτή την ώρα η κουζίνα μας έχει κλείσει (κλείνουμε 23:00, τελευταία κράτηση 22:00). Θέλετε νωρίτερα, π.χ. 20:00 ή 21:00;",
      hours.appliedHour
        ? "Heute schließen wir früher, um " + occFmt(hours.closeMin) + " Uhr. Letzte Reservierung " + occFmt(hours.lastSeatingMin) + " Uhr. Passt Ihnen das?"
        : "Um diese Zeit ist unsere Küche geschlossen (wir schließen um 23:00, letzte Reservierung 22:00 Uhr). Geht es früher, z. B. 20:00 oder 21:00 Uhr?",
      {hours: hours});
  var check = capacityCheck({dateIso: dateIso, time: time, persons: persons,
    room: opts.room, excludeId: opts.excludeId, exclude: opts.exclude,
    confirmedOnly: opts.confirmedOnly});
  if (!check.ok && !opts.allowOverCapacity)
    return fail("full",
      "Εκείνη την ώρα αυτός ο χώρος είναι γεμάτος (" + check.counted + "/" + check.cap + " θέσεις κρατημένες). Ποια άλλη ώρα σας βολεύει;",
      "Zu dieser Zeit ist dieser Bereich voll (" + check.counted + "/" + check.cap + " Plätze reserviert). Welche andere Uhrzeit passt Ihnen?",
      {capacity: check});
  return {ok: true, code: "ok", dateIso: dateIso, time: time, persons: persons,
    room: roomKeyOf(opts.room), hours: hours, capacity: check};
}
window.AlazaniCapacity = {caps: ROOM_CAPS, labels: ROOM_LABELS, stayMinutes: STAY_MINUTES,
  roomCapacity: roomCapacity, overlapPersons: overlapPersons,
  capacityCheck: capacityCheck, occAt: occAt, validateSlot: validateReservationSlot};
window.AlazaniRules = {isClosedDate: isClosedDate, closedReason: closedReason,
  openingHours: openingHours, appliedCloseHour: appliedCloseHour,
  setClosedDate: setClosedDate, setAppliedHour: setAppliedHour, appliedCloseMinutes: appliedCloseMinutes,
  validateSlot: validateReservationSlot};
window.capacityCheck = capacityCheck;
window.validateReservationSlot = validateReservationSlot;

/* ---------- consistent, labelled totals ----------
   One definition everywhere (today summary, badges, livebar hook):
     todayTotal            = active bookings today (confirmed + pending)
     todayConfirmed        = ok/imp today;  todayPending = wait today
     todayConfirmedPersons / todayPendingPersons likewise for seats
     pendingAll            = wait on every date (approval badge/banner)
   Cancelled / no-show / rejected never count. Other files (livebar in
   app4, report in app2) should read window.AlazaniTotals() or listen
   for "alazani:totals" instead of recounting with their own rules. */
function getReservationTotals(){
  var t = {today: TODAY_ISO, todayTotal: 0, todayTotalPersons: 0,
    todayConfirmed: 0, todayConfirmedPersons: 0,
    todayPending: 0, todayPendingPersons: 0,
    pendingAll: 0, pendingPersonsAll: 0, confirmedAll: 0,
    cancelledToday: 0, noshowToday: 0, activeAll: 0};
  reservations.forEach(function(r){
    normalizeReservation(r);
    if (r.status === "wait") { t.pendingAll++; t.pendingPersonsAll += r.persons; }
    if (isConfirmedStatus(r.status)) t.confirmedAll++;
    if (isActiveStatus(r.status)) t.activeAll++;
    if (r.date !== TODAY_ISO) return;
    if (r.status === "cancelled") t.cancelledToday++;
    if (r.status === "noshow") t.noshowToday++;
    if (!isActiveStatus(r.status)) return;
    t.todayTotal++; t.todayTotalPersons += r.persons;
    if (r.status === "wait") { t.todayPending++; t.todayPendingPersons += r.persons; }
    else { t.todayConfirmed++; t.todayConfirmedPersons += r.persons; }
  });
  t.labels = {
    todayTotal: "Σύνολο σήμερα (επιβεβαιωμένες + για έγκριση)",
    todayConfirmed: "Επιβεβαιωμένες σήμερα",
    todayConfirmedPersons: "Επιβεβαιωμένα άτομα σήμερα",
    todayPending: "Για έγκριση σήμερα",
    pendingAll: "Για έγκριση (όλες οι ημερομηνίες)"
  };
  return t;
}
window.AlazaniTotals = getReservationTotals;
function renderTotals(t, opts){
  opts = opts || {};
  t = t || getReservationTotals();
  window._alazaniLastTotals = t;
  var summaryTitle = $("summaryTitle");
  if (summaryTitle) summaryTitle.textContent =
    "Σήμερα " + t.todayTotal + (t.todayTotal === 1 ? " κράτηση" : " κρατήσεις");
  var summaryMeta = $("summaryMeta");
  if (summaryMeta) summaryMeta.textContent =
    personsLabel(t.todayTotalPersons) + " · κύρια αίθουσα 62";
  var summaryPct = window._alazaniOccPct == null ? null :
    Math.max(0, Math.min(100, window._alazaniOccPct));
  if ($("summaryPct")) $("summaryPct").textContent = summaryPct == null ? "–" : summaryPct + "%";
  if ($("summaryRing")) $("summaryRing").style.setProperty("--pct", summaryPct == null ? 0 : summaryPct);
  var summaryBars = $("summaryBars");
  if (summaryBars) {
    var dow = parseIsoDate(TODAY_ISO).getDay();
    var firstHour = dow === 0 ? 14 : 17;
    var hourly = [];
    for (var hour = firstHour; hour <= 22; hour++)
      hourly.push({hour: hour, persons: occAt(hour * 60, STAY_MINUTES, "main", TODAY_ISO).total});
    var peak = hourly.reduce(function(best, x){ return x.persons > best.persons ? x : best; }, hourly[0]);
    var maxPersons = Math.max(1, peak.persons);
    summaryBars.innerHTML = hourly.map(function(x){
      var h = x.persons ? Math.max(18, Math.round(x.persons / maxPersons * 100)) : 8;
      return '<div class="summary-bar' + (x.hour === peak.hour && peak.persons ? " peak" : "") +
        '" title="' + x.hour + ':00 · ' + personsLabel(x.persons) + '"><i style="height:' + h + '%"></i><span>' + x.hour + '</span></div>';
    }).join("");
    summaryBars.setAttribute("aria-label", "Κρατήσεις ανά ώρα: " + hourly.map(function(x){
      return x.hour + ":00 " + personsLabel(x.persons);
    }).join(", "));
    if ($("summaryPeak")) $("summaryPeak").textContent = peak.persons ?
      "Αιχμή " + peak.hour + ":00" : "Αιχμή —";
  }
  if ($("totRes")) $("totRes").textContent = t.todayConfirmed;
  if ($("totPersons")) $("totPersons").textContent = t.todayConfirmedPersons;
  if ($("totPending")) $("totPending").textContent = t.pendingAll;
  document.querySelectorAll("[data-total]").forEach(function(el){
    var key = el.getAttribute("data-total");
    if (t[key] != null) el.textContent = t[key];
    if (t.labels[key]) el.setAttribute("aria-label", t.labels[key] + ": " + t[key]);
  });
  var badgeEl = $("approvalsBadge");
  if (badgeEl) { badgeEl.textContent = t.pendingAll; badgeEl.hidden = t.pendingAll === 0; }
  var qa = $("quickApprovals");
  if (qa) qa.innerHTML = lic("users") + (t.pendingAll ? "Εγκρίσεις (" + t.pendingAll + ")" : "Εγκρίσεις");
  /* Livebar data hook: same numbers, labelled, for app4 to consume.
     We also paint the existing counters so they can never disagree
     with the today summary, even before app4 adopts the hook. */
  window.AlazaniLivebarData = {
    todayTotal: t.todayTotal, todayConfirmed: t.todayConfirmed,
    todayPending: t.todayPending, pendingAll: t.pendingAll,
    todayConfirmedPersons: t.todayConfirmedPersons,
    label: t.labels.todayTotal, totals: t
  };
  if ($("lbRes")) { $("lbRes").textContent = t.todayTotal; $("lbRes").title = t.labels.todayTotal; }
  if ($("lbResMini")) $("lbResMini").textContent = t.todayTotal;
  var bar = $("livebar");
  if (bar) {
    bar.setAttribute("data-today-total", t.todayTotal);
    bar.setAttribute("data-today-confirmed", t.todayConfirmed);
    bar.setAttribute("data-pending-all", t.pendingAll);
  }
  if (opts.emit !== false) emitAlazani("alazani:totals", t);
  return t;
}

/* ---------- notifications (persisted) ---------- */
var notifications = (function(){
  var stored = lsJson(LS_NOTIF, []);
  return Array.isArray(stored) ? stored.filter(function(n){
    return n && typeof n === "object" && typeof n.text === "string" && n.text;
  }).slice(0, 60) : [];
})();
var notifCount = notifications.length;
function persistNotifications(){ lsSet(LS_NOTIF, JSON.stringify(notifications.slice(0, 60))); }
function renderNotifications(){
  var box = $("notifList");
  notifCount = notifications.length;
  if (box) {
    box.innerHTML = "";
    if (!notifications.length) {
      box.innerHTML = '<div class="empty">Καμία ειδοποίηση ακόμα. Νέες κρατήσεις, ομάδες για έγκριση και αλλεργίες θα εμφανίζονται εδώ με ώρα.</div>';
    } else {
      notifications.forEach(function(n){
        var div = document.createElement("div");
        div.className = "notif" + (n.important ? " imp" : "");
        div.innerHTML = '<span class="nic" aria-hidden="true">' + lic("bell") + '</span>' +
          '<span><span class="nt"></span><small></small></span>';
        div.querySelector(".nt").textContent = n.text;
        div.querySelector("small").textContent = (n.timeLabel || "") +
          (n.important ? " · σημαντικό — πάει και στο κινητό της ιδιοκτήτριας" : " · οθόνη μπαρ");
        box.appendChild(div);
      });
    }
  }
  var tn = $("todayNotif");
  if (tn && notifications.length) tn.textContent = notifications[0].text;
}
function notify(text, important){
  var now = new Date();
  notifications.unshift({
    text: String(text), important: !!important, at: now.toISOString(),
    timeLabel: ("0" + now.getHours()).slice(-2) + ":" + ("0" + now.getMinutes()).slice(-2)
  });
  notifications = notifications.slice(0, 60);
  persistNotifications();
  renderNotifications();
  emitAlazani("alazani:notifications-changed", {count: notifications.length, latest: notifications[0]});
  chime(important);
}
window.AlazaniNotifications = function(){ return notifications.slice(); };

/* ---------- approval banner + undo, on every owner panel ---------- */
var _undoTimer = null;
window._lastUndo = null;
window._lastRejected = null; /* legacy shape {r, idx} for app9 */
function ensureApprovalChrome(){
  document.querySelectorAll("[data-approval-banner], .approval-banner").forEach(function(b){ b.remove(); });
  document.querySelectorAll(".app-panel").forEach(function(panel){
    if (panel.getAttribute("data-panel") !== "bookings") {
      panel.querySelectorAll("[data-undo-bar], .undo-bar").forEach(function(u){ u.remove(); });
      return;
    }
    var undo = panel.querySelector("[data-undo-bar], .undo-bar");
    if (!undo) {
      undo = document.createElement("div");
      undo.className = "undo-bar"; undo.hidden = true;
      undo.innerHTML = '<span data-undo-text></span><button type="button" data-undo-btn>Αναίρεση</button>';
      panel.appendChild(undo);
    }
    undo.setAttribute("data-undo-bar", "");
    var uText = undo.querySelector("[data-undo-text]") || undo.querySelector("#undoText") || undo.querySelector("span");
    if (uText) uText.setAttribute("data-undo-text", "");
    var uBtn = undo.querySelector("[data-undo-btn]") || undo.querySelector("#undoRejectBtn") || undo.querySelector("button");
    if (uBtn && !uBtn._alazaniBound) {
      uBtn._alazaniBound = true; uBtn.setAttribute("data-undo-btn", "");
      uBtn.addEventListener("click", function(){ undoLastAction(); });
    }
  });
}
function renderApprovalChrome(pendingCount){
  ensureApprovalChrome();
  var undo = window._lastUndo;
  document.querySelectorAll("[data-undo-bar]").forEach(function(bar){
    bar.hidden = !undo;
    var txt = bar.querySelector("[data-undo-text]");
    if (txt && undo) txt.textContent = undo.label || "";
  });
}
function persistUndo(){
  if (window._lastUndo) lsSet(LS_UNDO, JSON.stringify(window._lastUndo));
  else lsDel(LS_UNDO);
}
function setUndo(action){
  window._lastUndo = action;
  window._lastRejected = action && action.type === "reject"
    ? {r: action.reservation, idx: action.idx} : null;
  persistUndo();
  clearTimeout(_undoTimer);
  if (action) {
    var ms = Math.max(1000, (action.expiresAt || (Date.now() + 30000)) - Date.now());
    _undoTimer = setTimeout(function(){
      window._lastUndo = null; window._lastRejected = null; persistUndo();
      renderApprovalChrome(getReservationTotals().pendingAll);
    }, ms);
  }
  renderApprovalChrome(getReservationTotals().pendingAll);
}
function restorePersistedUndo(){
  var stored = lsJson(LS_UNDO, null);
  if (stored && stored.reservation && typeof stored.reservation === "object" &&
      ["reject","cancel","noshow","edit"].indexOf(stored.type) !== -1 &&
      stored.expiresAt > Date.now()) setUndo(stored);
  else if (stored) lsDel(LS_UNDO);
}
function showUndoReject(){
  if (window._lastRejected && !window._lastUndo) {
    setUndo({type: "reject", label: "Απορρίφθηκε: " + window._lastRejected.r.name,
      reservation: window._lastRejected.r, idx: window._lastRejected.idx,
      expiresAt: Date.now() + 30000});
  } else renderApprovalChrome(getReservationTotals().pendingAll);
}
window.showUndoReject = showUndoReject;
function customerReply(r, text){
  if (!r || !text) return;
  if (window.sendChannelReply) window.sendChannelReply(r.channel || "WhatsApp", text, r.customerId || null);
  else addMsg("sys", text);
}
function undoLastAction(){
  var undo = window._lastUndo;
  if (!undo) return false;
  var r = undo.reservation;
  var existing = reservations.filter(function(x){ return x.id === r.id; })[0];
  if (undo.type === "reject") {
    if (!existing) reservations.splice(Math.min(undo.idx == null ? reservations.length : undo.idx, reservations.length), 0, normalizeReservation(r));
    renderRes(-1);
    notify("Η απόρριψη αναιρέθηκε. Η αίτηση ξαναμπήκε για έγκριση: " + r.name + ".", false);
    customerReply(r, "Μικρή διόρθωση: η αίτησή σας (" + dateLabel(r.date) + " " + r.time + ", " +
      personsLabel(r.persons, r.lang) + ") ξαναμπήκε για έγκριση. Θα σας επιβεβαιώσουμε σύντομα.");
  } else if (existing && (undo.type === "cancel" || undo.type === "noshow")) {
    if (undo.type === "cancel") {
      var undoCheck = capacityCheck({dateIso: existing.date, time: existing.time,
        persons: existing.persons, room: existing.room, excludeId: existing.id, confirmedOnly: true});
      if (!undoCheck.ok) {
        notify("Δεν αναιρέθηκε η ακύρωση: " + bookingLine(existing) +
          " — ο χώρος γέμισε εν τω μεταξύ (" + undoCheck.counted + "/" + undoCheck.cap + ").", true);
        setUndo(null);
        return false;
      }
    }
    existing.status = undo.prevStatus || "ok";
    renderRes(reservations.indexOf(existing));
    notify("Αναιρέθηκε: " + r.name + " ξαναμπήκε στις κρατήσεις.", false);
    if (undo.type === "cancel") customerReply(existing,
      "Μικρή διόρθωση: η κράτησή σας (" + dateLabel(existing.date) + " " + existing.time + ", " +
      personsLabel(existing.persons, existing.lang) + ") ισχύει κανονικά. Σας περιμένουμε!");
  } else if (existing && undo.type === "edit" && undo.prev) {
    ["date","time","name","persons","room","note","status","channel"].forEach(function(k){
      if (undo.prev[k] !== undefined) existing[k] = undo.prev[k];
    });
    normalizeReservation(existing);
    renderRes(reservations.indexOf(existing));
    notify("Αναιρέθηκε η αλλαγή: " + existing.name + ", " + dateLabel(existing.date) + " " + existing.time + ".", false);
    customerReply(existing, "Μικρή διόρθωση: η κράτησή σας είναι " + dateLabel(existing.date) + " " +
      existing.time + ", " + personsLabel(existing.persons, existing.lang) + ", " + existing.name + ".");
  } else {
    renderRes(-1);
  }
  setUndo(null);
  emitAlazani("alazani:undo", {type: undo.type, reservation: r});
  return true;
}
window.undoLastAction = undoLastAction;
window.undoLastReject = undoLastAction;

/* ---------- booking actions: approve / reject / edit / cancel / no-show / search ---------- */
function findReservation(idOrObj){
  if (!idOrObj) return null;
  if (typeof idOrObj === "object") {
    return reservations.filter(function(r){ return r === idOrObj || (idOrObj.id && r.id === idOrObj.id); })[0] || null;
  }
  return reservations.filter(function(r){ return r.id === idOrObj; })[0] || null;
}
function bookingLine(r){
  return r.name + ", " + dateLabel(r.date) + " " + r.time + ", " + personsLabel(r.persons);
}
/* Approval recheck: closed date/hours/past + confirmed-seat overlap are
   verified again at the moment of approval. On failure the request stays
   "wait", the banner stays visible, and the owner is told why. Approval
   never navigates the owner to another tab. */
function approveReservation(idOrObj, opts){
  opts = opts || {};
  var r = findReservation(idOrObj);
  if (!r) return {ok: false, code: "not-found"};
  normalizeReservation(r);
  if (r.status !== "wait") return {ok: false, code: "not-pending", reservation: r};
  var check = validateReservationSlot({dateIso: r.date, time: r.time, persons: r.persons,
    room: r.room, excludeId: r.id, confirmedOnly: true,
    allowClosed: opts.allowClosed, allowPast: opts.allowPast,
    allowOverCapacity: opts.allowOverCapacity});
  if (!check.ok) {
    notify("Δεν εγκρίθηκε ακόμα: " + bookingLine(r) + " — " + check.messageEl, true);
    renderRes(-1);
    emitAlazani("alazani:approval-blocked", {reservation: r, check: check});
    return {ok: false, code: check.code, check: check, reservation: r};
  }
  r.status = r.important ? "imp" : "ok";
  r.approvedAt = new Date().toISOString();
  stopApprovalAlert();
  renderRes(reservations.indexOf(r));
  notify("Εγκρίθηκε: " + bookingLine(r) + ".", false);
  customerReply(r, r.lang === "de"
    ? "Gute Nachrichten! Ihre Reservierung wurde bestätigt: " + dateLabel(r.date) + " " + r.time +
      " Uhr, " + personsLabel(r.persons, "de") + ", " + r.name + ". Wir freuen uns auf Sie in der Schmellerstraße 17."
    : "Καλά νέα! Η κράτησή σας εγκρίθηκε: " + dateLabel(r.date) + " " + r.time + ", " +
      personsLabel(r.persons) + ", " + r.name + ". Σας περιμένουμε στη Schmellerstraße 17.");
  emitAlazani("alazani:reservation-approved", {reservation: r});
  return {ok: true, reservation: r};
}
function rejectReservation(idOrObj, opts){
  opts = opts || {};
  var r = findReservation(idOrObj);
  if (!r) return {ok: false, code: "not-found"};
  if (r.status !== "wait") return {ok: false, code: "not-pending", reservation: r};
  var idx = reservations.indexOf(r);
  reservations.splice(idx, 1);
  setUndo({type: "reject", label: "Απορρίφθηκε: " + r.name, reservation: r, idx: idx,
    expiresAt: Date.now() + 30000});
  renderRes(-1);
  notify("Απορρίφθηκε η αίτηση: " + bookingLine(r) + ".", false);
  customerReply(r, r.lang === "de"
    ? "Es tut uns leid, wir können die Gruppe von " + personsLabel(r.persons, "de") + " am " +
      dateLabel(r.date) + " um " + r.time + " Uhr nicht annehmen. Passt Ihnen ein anderer Tag oder eine andere Uhrzeit? Schreiben Sie mir einfach die neue Zeit."
    : "Λυπάμαι, δεν μπορούμε να δεχτούμε την ομάδα " + personsLabel(r.persons) + " " +
      dateLabel(r.date) + " " + r.time + ". Θέλετε άλλη μέρα ή ώρα; Γράψτε μου απλώς τη νέα ώρα.");
  /* Let the engine keep name/persons/notes so the customer's correction
     ("Σάββατο 20:00") becomes a fresh request without starting over. */
  if (window.noteRejectedReservation) window.noteRejectedReservation(r);
  emitAlazani("alazani:reservation-rejected", {reservation: r});
  return {ok: true, reservation: r};
}
function cancelReservation(idOrObj, opts){
  opts = opts || {};
  var r = findReservation(idOrObj);
  if (!r) return {ok: false, code: "not-found"};
  if (r.status === "cancelled") return {ok: false, code: "already-cancelled", reservation: r};
  var prevStatus = r.status;
  r.status = "cancelled";
  r.cancelledAt = new Date().toISOString();
  setUndo({type: "cancel", label: "Ακυρώθηκε: " + r.name, reservation: r,
    prevStatus: prevStatus, expiresAt: Date.now() + 30000});
  renderRes(-1);
  notify("Ακυρώθηκε η κράτηση: " + bookingLine(r) + ".", false);
  if (opts.notifyCustomer !== false && r.channel) customerReply(r, r.lang === "de"
    ? "Ihre Reservierung (" + dateLabel(r.date) + " " + r.time + " Uhr, " +
      personsLabel(r.persons, "de") + ") wurde leider storniert. Schreiben Sie mir gern für einen neuen Termin."
    : "Η κράτησή σας (" + dateLabel(r.date) + " " + r.time + ", " + personsLabel(r.persons) +
      ") ακυρώθηκε. Γράψτε μου για νέα ημερομηνία όποτε θέλετε.");
  emitAlazani("alazani:reservation-cancelled", {reservation: r});
  return {ok: true, reservation: r};
}
function markNoShow(idOrObj){
  var r = findReservation(idOrObj);
  if (!r) return {ok: false, code: "not-found"};
  if (!isActiveStatus(r.status)) return {ok: false, code: "not-active", reservation: r};
  var prevStatus = r.status;
  r.status = "noshow";
  setUndo({type: "noshow", label: "No-show: " + r.name, reservation: r,
    prevStatus: prevStatus, expiresAt: Date.now() + 30000});
  renderRes(-1);
  notify("Σημειώθηκε no-show: " + bookingLine(r) + ".", false);
  emitAlazani("alazani:reservation-noshow", {reservation: r});
  return {ok: true, reservation: r};
}
function restoreReservation(idOrObj){
  var r = findReservation(idOrObj);
  if (!r) return {ok: false, code: "not-found"};
  if (isActiveStatus(r.status)) return {ok: false, code: "already-active", reservation: r};
  var restoreCheck = validateReservationSlot({dateIso: r.date, time: r.time, persons: r.persons,
    room: r.room, excludeId: r.id, confirmedOnly: true, allowPast: true, allowClosed: true});
  if (!restoreCheck.ok) {
    notify("Δεν επαναφέρθηκε: " + bookingLine(r) + " — " + restoreCheck.messageEl, true);
    return {ok: false, code: restoreCheck.code, check: restoreCheck, reservation: r};
  }
  r.status = r.important ? "imp" : "ok";
  renderRes(reservations.indexOf(r));
  notify("Επαναφέρθηκε η κράτηση: " + bookingLine(r) + ".", false);
  return {ok: true, reservation: r};
}
function updateReservation(idOrObj, patch, opts){
  opts = opts || {};
  var r = findReservation(idOrObj);
  if (!r) return {ok: false, code: "not-found"};
  patch = patch || {};
  var prev = {};
  ["date","time","name","persons","room","note","status","channel"].forEach(function(k){ prev[k] = r[k]; });
  var candidate = {};
  Object.keys(r).forEach(function(k){ candidate[k] = r[k]; });
  ["date","time","name","persons","room","note","channel","customerId","lang"].forEach(function(k){
    if (patch[k] !== undefined) candidate[k] = patch[k];
  });
  normalizeReservation(candidate);
  if (isActiveStatus(candidate.status)) {
    var check = validateReservationSlot({dateIso: candidate.date, time: candidate.time,
      persons: candidate.persons, room: candidate.room, excludeId: r.id,
      allowClosed: opts.allowClosed, allowPast: opts.allowPast,
      allowOverCapacity: opts.allowOverCapacity});
    if (!check.ok) return {ok: false, code: check.code, check: check, reservation: r};
  }
  ["date","time","name","persons","room","note","channel","customerId","lang"].forEach(function(k){
    if (patch[k] !== undefined) r[k] = candidate[k];
  });
  /* Growing into a 9+ group needs a fresh owner approval. */
  if (!opts.keepStatus && prev.persons < 9 && r.persons >= 9 && isConfirmedStatus(r.status))
    r.status = "wait";
  normalizeReservation(r);
  setUndo({type: "edit", label: "Άλλαξε: " + r.name, reservation: r, prev: prev,
    expiresAt: Date.now() + 30000});
  renderRes(reservations.indexOf(r));
  notify("Άλλαξε η κράτηση: " + bookingLine(r) +
    (r.status === "wait" ? " — περιμένει έγκριση." : "."), r.status === "wait");
  if (opts.notifyCustomer !== false && r.channel) customerReply(r, r.lang === "de"
    ? "Ihre Reservierung wurde geändert: " + dateLabel(r.date) + " " + r.time + " Uhr, " +
      personsLabel(r.persons, "de") + ", " + r.name + (r.status === "wait" ? ". Die Inhaberin bestätigt in Kürze." : ".")
    : "Η κράτησή σας άλλαξε: " + dateLabel(r.date) + " " + r.time + ", " + personsLabel(r.persons) +
      ", " + r.name + (r.status === "wait" ? ". Η ιδιοκτήτρια θα επιβεβαιώσει σύντομα." : "."));
  emitAlazani("alazani:reservation-updated", {reservation: r, prev: prev});
  return {ok: true, reservation: r};
}
function foldText(s){
  return String(s || "").toLowerCase()
    .normalize("NFD").replace(/[̀-ͯ]/g, "");
}
function searchReservations(query, list){
  var q = foldText(query).trim();
  var src = (list || reservations).slice();
  if (!q) return src;
  return src.filter(function(r){
    normalizeReservation(r);
    var hay = foldText([r.name, r.date, dateLabel(r.date), r.day, r.time,
      r.persons, r.room, ROOM_LABELS[r.room], r.note, r.channel, r.status].join(" "));
    return q.split(/\s+/).every(function(word){ return hay.indexOf(word) !== -1; });
  });
}
var bookingSearchQuery = "";
function setBookingSearch(query){
  bookingSearchQuery = String(query || "");
  var input = document.querySelector("[data-booking-search]");
  if (input && input.value !== bookingSearchQuery) input.value = bookingSearchQuery;
  renderRes(-1);
  return searchReservations(bookingSearchQuery);
}
function ensureBookingSearch(){
  document.querySelectorAll("[data-booking-search],#bookingSearch,#bookingFilter,#bookingCount").forEach(function(node){ node.remove(); });
  bookingSearchQuery = "";
}
window.AlazaniBookings = {
  list: function(){ return reservations.slice(); },
  find: findReservation, approve: approveReservation, reject: rejectReservation,
  cancel: cancelReservation, noShow: markNoShow, restore: restoreReservation,
  update: updateReservation, search: searchReservations, setSearch: setBookingSearch,
  undoLast: undoLastAction, totals: getReservationTotals,
  validateSlot: validateReservationSlot, capacityCheck: capacityCheck
};
window.approveReservation = approveReservation;
window.rejectReservation = rejectReservation;
window.cancelReservation = cancelReservation;
window.markNoShow = markNoShow;
window.updateReservation = updateReservation;
window.searchReservations = searchReservations;
window.setBookingSearch = setBookingSearch;

function channelBadge(channel){ return channel; }
function statusBadge(r){
  if (r.status === "wait") return '<span class="badge wait">Για έγκριση</span>';
  if (r.status === "cancelled") return '<span class="badge imp">Ακυρωμένη</span>';
  if (r.status === "noshow") return '<span class="badge imp">No-show</span>';
  if (r.status === "imp") return '<span class="badge-stack"><span class="badge ok">Επιβεβαιωμένη</span><span class="badge imp">Προσοχή</span></span>';
  return '<span class="badge ok">Επιβεβαιωμένη</span>';
}
function openEditForm(row, r){
  var existing = row.parentNode && row.parentNode.querySelector(".res-edit[data-for='" + r.id + "']");
  if (existing) { existing.remove(); return; }
  document.querySelectorAll(".res-edit").forEach(function(f){ f.remove(); });
  var form = document.createElement("form");
  form.className = "res-edit";
  form.setAttribute("data-for", r.id);
  form.innerHTML =
    '<label class="oa-label">Όνομα<input class="oa-input" name="name"></label>' +
    '<label class="oa-label">Ημερομηνία<input class="oa-input" name="date" type="date"></label>' +
    '<label class="oa-label">Ώρα<input class="oa-input" name="time" type="time"></label>' +
    '<label class="oa-label">Άτομα<input class="oa-input" name="persons" type="number" min="1" max="62"></label>' +
    '<label class="oa-label">Χώρος<select class="oa-select" name="room">' +
      '<option value="main">Κύρια αίθουσα (62)</option><option value="lounge">Lounge (26)</option>' +
      '<option value="terrace">Βεράντα (καλοκαίρι)</option></select></label>' +
    '<label class="oa-label">Σημείωση<input class="oa-input" name="note"></label>' +
    '<div class="manual-done" data-edit-error hidden></div>' +
    '<div class="approve"><button type="submit" class="yes">' + lic("check") + ' Αποθήκευση</button>' +
    '<button type="button" class="no" data-edit-cancel>' + lic("x") + ' Άκυρο</button></div>';
  form.elements.name.value = r.name;
  form.elements.date.value = r.date;
  form.elements.date.min = TODAY_ISO;
  form.elements.time.value = r.time;
  form.elements.persons.value = r.persons;
  form.elements.room.value = r.room;
  function syncPersonsMax(){
    var cap = roomCapacity(form.elements.room.value);
    form.elements.persons.max = cap == null ? 62 : cap; /* terrace unknown: UI limit only, no capacity claim */
  }
  syncPersonsMax();
  form.elements.room.addEventListener("change", syncPersonsMax);
  form.elements.note.value = r.note || "";
  form.querySelector("[data-edit-cancel]").addEventListener("click", function(){ form.remove(); });
  form.addEventListener("submit", function(e){
    e.preventDefault();
    var result = updateReservation(r.id, {
      name: form.elements.name.value.trim() || r.name,
      date: form.elements.date.value, time: form.elements.time.value,
      persons: +form.elements.persons.value, room: form.elements.room.value,
      note: form.elements.note.value.trim()
    }, {keepStatus: true}); /* owner herself edits: a 9+ group she confirms stays confirmed (manual rule) */
    if (!result.ok) {
      var err = form.querySelector("[data-edit-error]");
      err.hidden = false;
      err.textContent = result.check ? result.check.messageEl : "Δεν αποθηκεύτηκε. Έλεγξε τα στοιχεία.";
    }
  });
  row.after(form);
  form.elements.name.focus({preventScroll: true});
}
function resRow(r, i, showApprove, showActions){
  normalizeReservation(r);
  var div = document.createElement("div");
  div.className = "res";
  div.setAttribute("data-reservation-id", r.id);
  div.setAttribute("data-status", r.status);
  var approveActions = "", bookingActions = "";
  if (showApprove && r.status === "wait")
    approveActions += '<button type="button" class="yes" data-act="approve">' + lic("check") + ' Έγκριση</button>' +
      '<button type="button" class="no" data-act="reject">' + lic("x") + ' Απόρριψη</button>';
  if (showActions) {
    if (r.status === "cancelled" || r.status === "noshow")
      bookingActions += '<button type="button" class="yes" data-act="restore">' + lic("refresh") + ' Επαναφορά</button>';
    else if (isActiveStatus(r.status))
      bookingActions += '<button type="button" class="mini-action secondary" data-act="edit">✎ Αλλαγή</button>' +
        '<button type="button" class="mini-action danger" data-act="cancel">✕ Ακύρωση</button>' +
        '<button type="button" class="mini-action danger" data-act="noshow">! No-show</button>';
  }
  div.innerHTML = '<div class="time">' + r.time + '</div>' +
    '<div class="who"><b></b><small></small>' +
    (approveActions ? '<div class="approve">' + approveActions + '</div>' : "") +
    (bookingActions ? '<div class="approve booking-actions" hidden>' + bookingActions + '</div>' : "") +
    '</div>' + statusBadge(r);
  if (bookingActions) {
    div.classList.add("booking-row");
    div.setAttribute("role", "button");
    div.setAttribute("tabindex", "0");
    div.setAttribute("aria-expanded", "false");
    div.setAttribute("aria-label", "Κράτηση " + r.name + ". Πάτα για Αλλαγή, Ακύρωση ή No-show.");
    var toggleBookingActions = function(){
      var box = div.querySelector(".booking-actions");
      var willOpen = !!(box && box.hidden);
      var scope = div.closest(".reslist") || document;
      scope.querySelectorAll(".booking-actions").forEach(function(other){ other.hidden = true; });
      scope.querySelectorAll(".booking-row").forEach(function(other){ other.setAttribute("aria-expanded", "false"); });
      scope.querySelectorAll(".res-edit").forEach(function(form){ form.remove(); });
      if (box) box.hidden = !willOpen;
      div.setAttribute("aria-expanded", willOpen ? "true" : "false");
    };
    div.addEventListener("click", function(e){
      if (e.target.closest("button, input, select, textarea, a, .res-edit")) return;
      toggleBookingActions();
    });
    div.addEventListener("keydown", function(e){
      if ((e.key === "Enter" || e.key === " ") && !e.target.closest("button, input, select, textarea, a")) {
        e.preventDefault(); toggleBookingActions();
      }
    });
  }
  div.querySelector("b").textContent = r.name + " · " + personsLabel(r.persons);
  var roomNote = r.room !== "main" && (r.note || "").indexOf(ROOM_LABELS[r.room]) === -1
    ? " · " + ROOM_LABELS[r.room] : "";
  div.querySelector("small").innerHTML = dateLabel(r.date) + roomNote +
    (r.channel ? " · " + channelBadge(r.channel) : "") + (r.note ? " — " + r.note.replace(/&/g,"&amp;").replace(/</g,"&lt;") : "");
  div.querySelectorAll("[data-act]").forEach(function(btn){
    btn.addEventListener("click", function(){
      var act = btn.getAttribute("data-act");
      if (act === "approve") {
        if (r._approving) return;
        var pre = validateReservationSlot({dateIso: r.date, time: r.time, persons: r.persons,
          room: r.room, excludeId: r.id, confirmedOnly: true});
        if (!pre.ok) { approveReservation(r.id); return; } /* notifies + keeps banner */
        r._approving = true;
        div.classList.add("approved-now");
        div.setAttribute("aria-live", "polite");
        var box = div.querySelector(".approve");
        if (box) box.innerHTML = '<span class="approved-note">' + lic("check-circle") + ' Εγκρίθηκε</span>';
        var badgeNow = div.querySelector(".badge");
        if (badgeNow) { badgeNow.className = "badge ok"; badgeNow.textContent = "✓ Εγκρίθηκε"; }
        setTimeout(function(){
          delete r._approving;
          approveReservation(r.id); /* final recheck; no navigation */
        }, 1200);
      } else if (act === "reject") {
        if (confirm("Απόρριψη αίτησης " + r.name + ", " + personsLabel(r.persons) + ";"))
          rejectReservation(r.id);
      } else if (act === "edit") {
        openEditForm(div, r);
      } else if (act === "cancel") {
        if (confirm("Ακύρωση κράτησης " + bookingLine(r) + ";")) cancelReservation(r.id);
      } else if (act === "noshow") {
        if (confirm("Σημείωση no-show για " + bookingLine(r) + ";")) markNoShow(r.id);
      } else if (act === "restore") {
        restoreReservation(r.id);
      }
    });
  });
  return div;
}

/* ---------- live occupancy (main room; lounge shown separately) ---------- */
var OCC_CAP = 62, occLastPct = null;
function renderOccupancy(){
  var card = $("occCard");
  var now = new Date(), dow = now.getDay();
  var dur = STAY_MINUTES;
  var nowMin = now.getHours() * 60 + now.getMinutes(), demo = false;
  var openMin = dow === 0 ? 14 * 60 : 17 * 60;
  if (dow === 2 || nowMin < openMin || nowMin >= 23 * 60) { nowMin = 20 * 60; demo = true; }
  var cur = occAt(nowMin, dur), nxt = occAt(nowMin + 60, dur);
  var pct = Math.round(cur.total / OCC_CAP * 100);
  var confPct = Math.round(cur.conf / OCC_CAP * 100);
  var pendPct = Math.round(cur.pend / OCC_CAP * 100);
  var freeTables = Math.max(0, OCC_CAP - cur.total);
  if ($("occPct")) $("occPct").textContent = pct + "%";
  if ($("occFree")) $("occFree").textContent = "ελεύθερες ~" + freeTables + " θέσεις κύριας αίθουσας";
  if ($("occNow")) $("occNow").textContent = dow === 2
    ? "Τρίτη κλειστά · ώρα επίδειξης 20:00"
    : "Τώρα " + occFmt(nowMin) + (demo ? " · ώρα επίδειξης 20:00" : "");
  if ($("occConf")) $("occConf").style.width = Math.min(100, cur.conf / OCC_CAP * 100) + "%";
  if ($("occPend")) $("occPend").style.width = Math.min(
    100 - Math.min(100, cur.conf / OCC_CAP * 100), cur.pend / OCC_CAP * 100) + "%";
  if ($("occBar")) $("occBar").setAttribute("aria-label", "Αναμενόμενη πληρότητα τώρα " + pct +
    " τοις εκατό: επιβεβαιωμένες " + confPct + " τοις εκατό, για έγκριση " + pendPct + " τοις εκατό");
  if ($("occBreak")) $("occBreak").innerHTML = cur.pend
    ? "Επιβεβ. <b>" + confPct + "%</b> · έγκριση <b>" + pendPct + "%</b>"
    : "Όλες επιβεβαιωμένες";
  if ($("occNext")) $("occNext").innerHTML = "Επόμενη " + occFmt(nowMin + 60) + " · <b>" +
    Math.round(nxt.total / OCC_CAP * 100) + "%</b>";
  var lounge = occAt(nowMin, dur, "lounge");
  var note = document.querySelector(".occ-note");
  if (note) note.textContent = "Κύρια αίθουσα 62 · Lounge τώρα " + lounge.total +
    "/26 ξεχωριστά · walk-in δεν μετριούνται";
  var chart = $("occChart");
  if (chart) {
    var html = "", aria = [];
    for (var slot = openMin; slot <= 22 * 60; slot += 30) { /* last seating 22:00; 2h stay definition as capacity */
      var o = occAt(slot, dur), sp = Math.round(o.total / OCC_CAP * 100);
      var h = Math.min(100, o.total / OCC_CAP * 100);
      var confH = o.total ? o.conf / o.total * 100 : 0;
      var pendH = o.total ? o.pend / o.total * 100 : 0;
      html += '<div class="occ-col' + (slot === Math.floor(nowMin / 30) * 30 ? " now" : "") +
        '" title="' + occFmt(slot) + " · " + sp + '%"><div class="occ-stack" style="height:' + h + '%">' +
        '<i class="sc" style="height:' + confH + '%"></i>' +
        '<i class="sp" style="height:' + pendH + '%;bottom:' + confH + '%"></i></div></div>';
      aria.push(occFmt(slot) + " " + sp + "%");
    }
    chart.innerHTML = html;
    chart.setAttribute("aria-label", "Αναμενόμενη πληρότητα ανά μισάωρο: " + aria.join(", "));
  }
  window._alazaniOccPct = pct;
  if (window._alazaniLastTotals) renderTotals(window._alazaniLastTotals, {emit: false});
  if (card && occLastPct !== null && occLastPct !== pct) {
    card.classList.remove("flash"); void card.offsetWidth; card.classList.add("flash");
  }
  occLastPct = pct;
}

/* ---------- bookings day filter: today first, other days visible ----------
   Chips show today + next 6 days + Όλες. The number counts active
   bookings only (confirmed + pending approval); cancelled/no-show
   rows still appear in their day / Όλες for restore, but never count. */
var bookingDayFilter = TODAY_ISO;
var WEEKDAYS_SHORT_EL = ["Κυρ","Δευ","Τρί","Τετ","Πέμ","Παρ","Σάβ"];
function activeBookingCount(dateIso){
  return reservations.filter(function(r){
    return isActiveStatus(r.status) && (dateIso === "all" || r.date === dateIso);
  }).length;
}
function renderBookingDayChips(){
  var wrap = $("bookingDayChips"); if (!wrap) return;
  if (bookingDayFilter !== "all" && bookingDayFilter < TODAY_ISO) bookingDayFilter = TODAY_ISO;
  wrap.innerHTML = "";
  var days = [];
  for (var i = 0; i < 7; i++) days.push(addDaysIso(TODAY_ISO, i));
  days.push("all");
  days.forEach(function(iso){
    var d = iso === "all" ? null : parseIsoDate(iso);
    var label = iso === "all" ? "Όλες"
      : iso === TODAY_ISO ? "Σήμερα"
      : iso === addDaysIso(TODAY_ISO, 1) ? "Αύριο"
      : WEEKDAYS_SHORT_EL[d.getDay()] + " " + d.getDate() + "/" + (d.getMonth() + 1);
    var count = activeBookingCount(iso);
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "booking-day-chip" + (bookingDayFilter === iso ? " on" : "");
    btn.setAttribute("role", "tab");
    btn.setAttribute("aria-selected", bookingDayFilter === iso ? "true" : "false");
    btn.setAttribute("data-booking-day", iso);
    btn.setAttribute("aria-label", label + ": " + count +
      " ενεργές κρατήσεις (επιβεβαιωμένες και για έγκριση)");
    btn.innerHTML = '<span></span><b>' + count + '</b>';
    btn.querySelector("span").textContent = label;
    btn.addEventListener("click", function(){
      bookingDayFilter = iso;
      renderRes(-1);
    });
    wrap.appendChild(btn);
  });
}
window.setBookingDayFilter = function(iso){
  bookingDayFilter = iso === "all" || parseIsoDate(iso) ? iso : TODAY_ISO;
  renderRes(-1);
  return bookingDayFilter;
};
window.getBookingDayFilter = function(){ return bookingDayFilter; };

/* ---------- v74 Revolut-style all-reservations sheet ---------- */
var allReservationsFilter = TODAY_ISO;
var allReservationsReturnScroll = 0;
var allReservationsCloseTimer = null;
function sortedReservationsFor(filter, query){
  var visible = filter === "all" ? reservations.slice()
    : reservations.filter(function(r){ return r.date === filter; });
  if (query) {
    var q = foldText(query);
    visible = visible.filter(function(r){ return foldText(r.name).indexOf(q) !== -1; });
  }
  return visible.map(function(r){ return {r: r, i: reservations.indexOf(r)}; })
    .sort(function(a, b){
      return a.r.date < b.r.date ? -1 : a.r.date > b.r.date ? 1 :
        (a.r.time < b.r.time ? -1 : 1);
    });
}
function renderAllReservationsDays(){
  var wrap = $("allReservationsDays"); if (!wrap) return;
  wrap.innerHTML = "";
  var days = [];
  for (var i = 0; i < 7; i++) days.push(addDaysIso(TODAY_ISO, i));
  days.push("all");
  days.forEach(function(iso){
    var d = iso === "all" ? null : parseIsoDate(iso);
    var label = iso === "all" ? "Όλες"
      : iso === TODAY_ISO ? "Σήμερα"
      : iso === addDaysIso(TODAY_ISO, 1) ? "Αύριο"
      : WEEKDAYS_SHORT_EL[d.getDay()] + " " + d.getDate() + "/" + (d.getMonth() + 1);
    var count = activeBookingCount(iso);
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "booking-day-chip" + (allReservationsFilter === iso ? " on" : "");
    btn.setAttribute("role", "tab");
    btn.setAttribute("aria-selected", allReservationsFilter === iso ? "true" : "false");
    btn.setAttribute("data-all-booking-day", iso);
    btn.setAttribute("aria-label", label + ": " + count +
      " ενεργές κρατήσεις (επιβεβαιωμένες και για έγκριση)");
    btn.innerHTML = '<span></span><b>' + count + '</b>';
    btn.querySelector("span").textContent = label;
    btn.addEventListener("click", function(){
      allReservationsFilter = iso;
      renderAllReservationsDays();
      renderAllReservationsList();
    });
    wrap.appendChild(btn);
  });
}
function renderAllReservationsList(){
  var list = $("allReservationsList"); if (!list) return;
  var search = $("allReservationsSearch");
  var sorted = sortedReservationsFor(allReservationsFilter, search ? search.value.trim() : "");
  list.innerHTML = "";
  if (!sorted.length) {
    list.innerHTML = '<div class="empty">' + (search && search.value.trim()
      ? "Καμία κράτηση με αυτό το όνομα."
      : allReservationsFilter === "all" ? "Καμία κράτηση ακόμα."
      : allReservationsFilter === TODAY_ISO ? "Καμία κράτηση σήμερα."
      : allReservationsFilter === addDaysIso(TODAY_ISO, 1) ? "Καμία κράτηση αύριο."
      : "Καμία κράτηση " + dateLabel(allReservationsFilter) + ".") + '</div>';
    return;
  }
  var lastDate = "";
  sorted.forEach(function(x){
    if (x.r.date !== lastDate) {
      lastDate = x.r.date;
      var h = document.createElement("h3");
      h.className = "day-head";
      h.textContent = dateLabel(x.r.date);
      list.appendChild(h);
    }
    list.appendChild(resRow(x.r, x.i, x.r.status === "wait", true));
  });
}
function renderAllReservationsSheet(preserveScroll){
  var sheet = $("allReservationsSheet");
  if (!sheet || sheet.hidden) return;
  var top = preserveScroll ? sheet.scrollTop : 0;
  renderAllReservationsDays();
  renderAllReservationsList();
  if (preserveScroll) sheet.scrollTop = top;
}
function openAllReservations(){
  var sheet = $("allReservationsSheet"); if (!sheet || !sheet.hidden) return;
  if (allReservationsCloseTimer) clearTimeout(allReservationsCloseTimer);
  allReservationsReturnScroll = window.scrollY || document.documentElement.scrollTop || 0;
  allReservationsFilter = bookingDayFilter;
  var search = $("allReservationsSearch");
  if (search) search.value = "";
  sheet.hidden = false;
  renderAllReservationsSheet(false);
  document.body.classList.add("all-reservations-open");
  requestAnimationFrame(function(){ sheet.classList.add("open"); });
  var back = $("allReservationsBack");
  if (back) back.focus({preventScroll: true});
}
function closeAllReservations(){
  var sheet = $("allReservationsSheet"); if (!sheet || sheet.hidden) return;
  sheet.classList.remove("open");
  document.body.classList.remove("all-reservations-open");
  var finish = function(){
    sheet.hidden = true;
    window.scrollTo(0, allReservationsReturnScroll);
    var btn = $("viewAllReservations");
    if (btn && !btn.hidden) btn.focus({preventScroll: true});
  };
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) finish();
  else allReservationsCloseTimer = setTimeout(finish, 270);
}
window.openAllReservations = openAllReservations;
window.closeAllReservations = closeAllReservations;
window.allReservationsSheetOpen = function(){
  var sheet = $("allReservationsSheet");
  return !!(sheet && !sheet.hidden);
};
(function bindAllReservations(){
  var btn = $("viewAllReservations");
  if (btn) btn.addEventListener("click", openAllReservations);
  var back = $("allReservationsBack");
  if (back) back.addEventListener("click", closeAllReservations);
  var search = $("allReservationsSearch");
  if (search) search.addEventListener("input", renderAllReservationsList);
  document.addEventListener("keydown", function(e){
    if (e.key === "Escape" && window.allReservationsSheetOpen()) closeAllReservations();
  });
})();

/* ---------- render everything reservation-shaped ---------- */
function renderRes(highlightIdx){
  reservations.forEach(normalizeReservation);
  persistReservations();
  var totals = renderTotals();
  renderApprovalChrome(totals.pendingAll);

  var tl = $("todayList");
  if (tl) {
    tl.innerHTML = "";
    var pendingSorted = reservations
      .map(function(r, i){ return {r: r, i: i}; })
      .filter(function(x){ return x.r.status === "wait"; })
      .sort(function(a, b){
        return a.r.date < b.r.date ? -1 : a.r.date > b.r.date ? 1 :
          (a.r.time < b.r.time ? -1 : 1);
      });
    var nextBlock = tl.closest(".next-block");
    if (pendingSorted.length) {
      if (nextBlock) nextBlock.hidden = false;
      var nextLabel = nextBlock && nextBlock.querySelector(".next-label");
      if (nextLabel) nextLabel.textContent = "Προς έγκριση" +
        (pendingSorted.length > 1 ? " (+" + (pendingSorted.length - 1) + " ακόμη)" : "");
      tl.appendChild(resRow(pendingSorted[0].r, pendingSorted[0].i, true, false));
    } else if (nextBlock) nextBlock.hidden = true;
  }

  /* A just-added/approved booking on another day switches the day
     filter to its day, so the highlight is never hidden. */
  if (highlightIdx >= 0 && reservations[highlightIdx]) {
    var hd = reservations[highlightIdx].date;
    if (hd && bookingDayFilter !== "all" && hd !== bookingDayFilter)
      bookingDayFilter = hd >= TODAY_ISO ? hd : "all";
  }
  renderBookingDayChips();
  var bookingsHead = $("bookingsHeadTitle");
  if (bookingsHead) bookingsHead.textContent = bookingDayFilter === "all" ? "Όλες οι κρατήσεις"
    : bookingDayFilter === TODAY_ISO ? "Κρατήσεις σήμερα"
    : bookingDayFilter === addDaysIso(TODAY_ISO, 1) ? "Κρατήσεις αύριο"
    : "Κρατήσεις " + dateLabel(bookingDayFilter);
  var list = $("resList");
  if (list) {
    list.innerHTML = "";
    var sorted = sortedReservationsFor(bookingDayFilter, "");
    if (!sorted.length) {
      list.innerHTML = '<div class="empty">' + (bookingDayFilter === "all"
        ? "Καμία κράτηση ακόμα."
        : bookingDayFilter === TODAY_ISO ? "Καμία κράτηση σήμερα."
        : bookingDayFilter === addDaysIso(TODAY_ISO, 1) ? "Καμία κράτηση αύριο."
        : "Καμία κράτηση " + dateLabel(bookingDayFilter) + ".") + '</div>';
    }
    var lastDate = "";
    sorted.slice(0, 5).forEach(function(x){
      if (x.r.date !== lastDate) {
        lastDate = x.r.date;
        var h = document.createElement("h3");
        h.className = "day-head";
        h.textContent = dateLabel(x.r.date);
        list.appendChild(h);
      }
      var row = resRow(x.r, x.i, x.r.status === "wait", true);
      if (x.i === highlightIdx) row.classList.add("new");
      list.appendChild(row);
    });
  }

  var viewAllBtn = $("viewAllReservations");
  if (viewAllBtn) {
    var mainCount = sortedReservationsFor(bookingDayFilter, "").length;
    viewAllBtn.hidden = mainCount <= 5;
    if (mainCount > 5) viewAllBtn.textContent =
      "Προβολή όλων · +" + (mainCount - 5) + " κρατήσεις";
  }
  renderAllReservationsSheet(true);

  var ap = $("approvalsList");
  if (ap) {
    ap.innerHTML = "";
    var any = false;
    reservations.forEach(function(r, i){
      if (r.status !== "wait") return;
      any = true;
      ap.appendChild(resRow(r, i, true, false));
    });
    if (!any) ap.innerHTML = '<div class="oa-result"><b>' + lic("check-circle") + ' Τίποτα δεν περιμένει</b>' +
      'Όταν έρθει ομάδα 9+ ατόμων, θα εμφανιστεί εδώ για έγκριση με ένα πάτημα.</div>';
  }
  renderOccupancy();
  /* Repaint counters after any wrapper (app4 livebar) has run, so the
     labelled totals can never be overwritten by a different recount. */
  setTimeout(function(){ renderTotals(null, {emit: false}); }, 0);
  emitAlazani("alazani:reservations-changed", {totals: totals, reservations: reservations.slice()});
  return totals;
}
function addReservation(r, opts){
  opts = opts || {};
  normalizeReservation(r);
  if (opts.validate) {
    var check = validateReservationSlot({dateIso: r.date, time: r.time, persons: r.persons,
      room: r.room, confirmedOnly: opts.confirmedOnly,
      allowClosed: opts.allowClosed, allowPast: opts.allowPast,
      allowOverCapacity: opts.allowOverCapacity});
    if (!check.ok) return {ok: false, code: check.code, check: check, reservation: r};
  }
  reservations.push(r);
  renderRes(reservations.length - 1);
  var important = r.status === "wait" || r.status === "imp";
  var label = r.status === "wait" ? "Αίτηση ομάδας για έγκριση: "
    : r.status === "imp" ? "Νέα κράτηση με σημείωση προσοχής: " : "Νέα κράτηση: ";
  notify(label + (r.channel ? "[" + r.channel + "] " : "") + bookingLine(r) +
    (r.note ? " (" + r.note + ")" : "") + ".", important);
  emitAlazani("alazani:reservation-added", {reservation: r});
  return r;
}
function tickClock(){
  var now = new Date();
  var iso = isoDate(now);
  if (iso !== TODAY_ISO) {
    TODAY_ISO = iso;
    window.AlazaniDates.today = iso;
    reservations.forEach(function(r){ if (r.seed && r.date < TODAY_ISO) r.date = TODAY_ISO; });
    renderRes(-1);
  }
  if ($("clock")) $("clock").textContent =
    ("0" + now.getHours()).slice(-2) + ":" + ("0" + now.getMinutes()).slice(-2);
  renderOccupancy();
}
/* Presentation reset hook for app9: clears persisted demo state.
   Sound preference is kept unless opts.sound === true. */
window.resetAlazaniDemoState = function(opts){
  opts = opts || {};
  [LS_RES, LS_NOTIF, LS_UNDO, "alazaniDemoInvoicePhoto",
   "alazaniOAStateV1", "alazaniClosedDates", "alazaniAppliedHour"].forEach(lsDel);
  if (window.resetOwnerActionsState) window.resetOwnerActionsState();
  if (window.resetCustomerEngineState) window.resetCustomerEngineState();
  if (window.resetManualReservationForm) window.resetManualReservationForm();
  if (opts.sound) lsDel(LS_SOUND);
  reservations = seedReservations();
  bookingDayFilter = TODAY_ISO;
  notifications = [];
  setUndo(null);
  bookingSearchQuery = "";
  var input = document.querySelector("[data-booking-search]");
  if (input) input.value = "";
  persistReservations();
  persistNotifications();
  renderNotifications();
  renderRes(-1);
  emitAlazani("alazani:demo-reset", {});
};
window.AlazaniState = {
  reservations: function(){ return reservations.slice(); },
  notifications: function(){ return notifications.slice(); },
  totals: getReservationTotals,
  soundOn: function(){ return soundOn; },
  persist: function(){ persistReservations(); persistNotifications(); }
};
window.addEventListener("beforeunload", function(){
  persistReservations(); persistNotifications();
});

ensureApprovalChrome();
ensureBookingSearch();
restorePersistedUndo();
renderNotifications();
tickClock();
setInterval(tickClock, 20000);
renderRes(-1);
updateTestSoundButton();

/* ---------- chat rendering ---------- */
function addMsg(who, text){
  var div = document.createElement("div");
  div.className = "msg " + who;
  if (who === "ai" || who === "me") {
    var tag = document.createElement("span");
    tag.className = "who";
    tag.textContent = who === "ai" ? "AI γραμματέας Alazani" : "Πελάτης";
    div.appendChild(tag);
  }
  div.appendChild(document.createTextNode(text));
  chatEl.appendChild(div);
  requestAnimationFrame(function(){ div.scrollIntoView({block: "end", behavior: "smooth"}); });
  return div;
}
var typingEl = null;
function showTyping(){
  hideTyping();
  typingEl = document.createElement("div");
  typingEl.className = "typing";
  typingEl.textContent = "ο γραμματέας γράφει…";
  chatEl.appendChild(typingEl);
  chatEl.scrollTop = chatEl.scrollHeight;
}
function hideTyping(){ if (typingEl) { typingEl.remove(); typingEl = null; } }
function aiSay(text, delay){
  return new Promise(function(resolve){
    showTyping();
    setTimeout(function(){ hideTyping(); addMsg("ai", text); resolve(text); }, delay || 750);
  });
}
