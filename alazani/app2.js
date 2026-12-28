"use strict";
/* ---------- owner actions: close date / hours / report / takeover / pause ----------
   OAState is the shared, persisted state for app1 (customer engine):
     window.OAState = {
       paused: boolean,
       closedDates: [{date:"YYYY-MM-DD", reason:"..."}],
       hours: null | {date:"YYYY-MM-DD", close:"HH:MM", closeMinutes:n,
                      lastReservation:"HH:MM", lastReservationMinutes:n},
       takeover: null | {active:true, customer:"...", channel:"WhatsApp|SMS|Email|Κλήση", since:iso}
     }
   Persisted in localStorage "alazaniOAStateV1". Every change saves and
   dispatches window CustomEvent "oa-state-change" with detail = OAState.
   OA.* below is the legacy in-memory mirror app1/app6 already read. */
var OA_STATE_KEY = "alazaniOAStateV1";
function oaTodayIso(){ return (window.AlazaniDates && window.AlazaniDates.today) ||
  (function(){ var d=new Date(); return d.getFullYear()+"-"+("0"+(d.getMonth()+1)).slice(-2)+"-"+("0"+d.getDate()).slice(-2); })(); }
function oaLoadState(){
  var st = {paused:false, closedDates:[], hours:null, takeover:null};
  try {
    var raw = localStorage.getItem(OA_STATE_KEY);
    if (raw) {
      var v = JSON.parse(raw);
      if (v && typeof v === "object") {
        st.paused = !!v.paused;
        if (Array.isArray(v.closedDates)) st.closedDates = v.closedDates.filter(function(x){
          return x && typeof x === "object" && window.AlazaniDates &&
            window.AlazaniDates.parseIsoDate(x.date);
        }).map(function(x){ return {date:x.date, reason:String(x.reason||"κλειστά").slice(0,80)}; });
        if (v.hours && v.hours.date === oaTodayIso() && /^\d{2}:\d{2}$/.test(v.hours.close||"") &&
            +v.hours.closeMinutes >= 12*60 && +v.hours.closeMinutes <= 23*60) {
          st.hours = {date:v.hours.date, close:v.hours.close,
            closeMinutes:+v.hours.closeMinutes,
            lastReservation:oaFmtMin(+v.hours.closeMinutes-60),
            lastReservationMinutes:+v.hours.closeMinutes-60};
        }
        if (v.takeover && v.takeover.active && typeof v.takeover.customer === "string" &&
            typeof v.takeover.channel === "string") st.takeover = v.takeover;
      }
    }
  } catch(e){}
  return st;
}
window.OAState = oaLoadState();
var OA = {
  tab: "closeDay",
  closed: {}, closeMinutes: 23*60, appliedMinutes: null, appliedHour: null,
  takeover: false, ownerMsgs: [], paused: false,
  pendingClose: null, takeoverPick: null, ownerMsgsByKey: {}
};
function oaFmtMin(min){ return ("0"+Math.floor(min/60)).slice(-2)+":"+("0"+(min%60)).slice(-2); }
function oaSyncFromState(){
  OA.paused = !!window.OAState.paused;
  OA.closed = {};
  window.OAState.closedDates.forEach(function(x){ OA.closed[x.date] = x.reason || true; });
  if (window.OAState.hours && window.OAState.hours.date === oaTodayIso()) {
    OA.appliedMinutes = window.OAState.hours.closeMinutes;
    OA.closeMinutes = OA.appliedMinutes;
    OA.appliedHour = Math.floor(OA.appliedMinutes/60);
  } else { OA.appliedMinutes = null; OA.appliedHour = null; window.OAState.hours = null; }
  OA.takeover = !!(window.OAState.takeover && window.OAState.takeover.active);
  OA.takeoverChannel = OA.takeover ? window.OAState.takeover.channel : null;
  OA.takeoverCustomer = OA.takeover ? window.OAState.takeover.customer : null;
  OA.takeoverCustomerId = null; /* demo customer on that channel (app1 hook) */
}
function oaSyncToState(){
  /* Pick up direct OA mutations from app6 (closed / appliedHour / paused). */
  var known = {};
  window.OAState.closedDates.forEach(function(x){ known[x.date] = x.reason; });
  var list = [];
  Object.keys(OA.closed).forEach(function(date){
    if (!OA.closed[date]) return;
    list.push({date:date, reason: typeof OA.closed[date] === "string" ? OA.closed[date] : (known[date] || "κλειστά")});
  });
  list.sort(function(a,b){ return a.date < b.date ? -1 : 1; });
  window.OAState.closedDates = list;
  window.OAState.paused = !!OA.paused;
  if (OA.appliedMinutes >= 12*60 && OA.appliedMinutes <= 23*60) {
    window.OAState.hours = {date:oaTodayIso(), close:oaFmtMin(OA.appliedMinutes),
      closeMinutes:OA.appliedMinutes, lastReservation:oaFmtMin(OA.appliedMinutes-60),
      lastReservationMinutes:OA.appliedMinutes-60};
  } else if (OA.appliedHour >= 12 && OA.appliedHour <= 23) {
    OA.appliedMinutes = OA.appliedHour*60; OA.closeMinutes = OA.appliedMinutes;
    window.OAState.hours = {date:oaTodayIso(), close:oaFmtMin(OA.appliedMinutes),
      closeMinutes:OA.appliedMinutes, lastReservation:oaFmtMin(OA.appliedMinutes-60),
      lastReservationMinutes:OA.appliedMinutes-60};
  } else window.OAState.hours = null;
  if (!OA.takeover) { window.OAState.takeover = null; OA.takeoverChannel = null; OA.takeoverCustomer = null; }
}
function oaSaveState(){
  oaSyncToState();
  var saved = true;
  try {
    localStorage.setItem(OA_STATE_KEY, JSON.stringify(window.OAState));
    var cmap = {};
    window.OAState.closedDates.forEach(function(x){ cmap[x.date] = x.reason; });
    localStorage.setItem("alazaniClosedDates", JSON.stringify(cmap));
    if (window.OAState.hours) localStorage.setItem("alazaniAppliedHour", JSON.stringify({
      date: window.OAState.hours.date, hour: Math.floor(window.OAState.hours.closeMinutes/60),
      close: window.OAState.hours.close, closeMinutes: window.OAState.hours.closeMinutes,
      lastReservationMinutes: window.OAState.hours.lastReservationMinutes}));
    else localStorage.removeItem("alazaniAppliedHour");
  } catch(e){
    saved = false; /* quota/corrupt storage: in-memory state + badges still update */
    try { window.dispatchEvent(new CustomEvent("alazani:storage-error", {detail:{key:OA_STATE_KEY}})); } catch(e2){}
  }
  oaUpdateBadges();
  try { window.dispatchEvent(new CustomEvent("oa-state-change", {detail: window.OAState})); } catch(e){}
  return saved;
}
window.resetOwnerActionsState = function(){
  OA.closed = {}; OA.closeMinutes = 23*60; OA.appliedMinutes = null; OA.appliedHour = null;
  OA.takeover = false; OA.paused = false; OA.pendingClose = null; OA.takeoverPick = null;
  OA.ownerMsgs = []; OA.ownerMsgsByKey = {};
  OA.takeoverChannel = null; OA.takeoverCustomer = null; OA.takeoverCustomerId = null;
  window.OAState = {paused:false, closedDates:[], hours:null, takeover:null};
  if (window.clearTakeoverCustomer) window.clearTakeoverCustomer();
  oaSaveState();
  if (typeof OA_VIEWS !== "undefined" && OA_VIEWS[OA.tab]) OA_VIEWS[OA.tab]();
};
window.OAStateSave = oaSaveState;
oaSyncFromState();

var OA_CLOSED_DAYS = (function(){
  var days=["Κυριακή","Δευτέρα","Τρίτη","Τετάρτη","Πέμπτη","Παρασκευή","Σάββατο"];
  var months=["Ιανουαρίου","Φεβρουαρίου","Μαρτίου","Απριλίου","Μαΐου","Ιουνίου","Ιουλίου","Αυγούστου","Σεπτεμβρίου","Οκτωβρίου","Νοεμβρίου","Δεκεμβρίου"];
  var out=[],d=new Date();d.setHours(12,0,0,0);
  for(var add=1;out.length<7&&add<21;add++){
    var x=new Date(d);x.setDate(x.getDate()+add);
    if(x.getDay()===2)continue;
    var iso=x.getFullYear()+"-"+("0"+(x.getMonth()+1)).slice(-2)+"-"+("0"+x.getDate()).slice(-2);
    var why=(x.getMonth()===11&&x.getDate()===31)?"παραμονή Πρωτοχρονιάς":(x.getMonth()===0&&x.getDate()===1)?"Πρωτοχρονιά":"αργία / ιδιωτική εκδήλωση";
    out.push({id:iso,label:days[x.getDay()]+" "+x.getDate()+" "+months[x.getMonth()]+" "+x.getFullYear(),why:why});
  }
  return out;
})();
function oaEsc(s){ return String(s==null?"":s).replace(/[&<>"']/g, function(c){
  return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; }); }
function oaStage(){ return document.getElementById("stage-" + OA.tab) || document.getElementById("stage-closeDay"); }
function oaDateLabel(iso){
  var d=new Date(iso+"T12:00:00");
  var days=["Κυριακή","Δευτέρα","Τρίτη","Τετάρτη","Πέμπτη","Παρασκευή","Σάββατο"];
  var months=["Ιανουαρίου","Φεβρουαρίου","Μαρτίου","Απριλίου","Μαΐου","Ιουνίου","Ιουλίου","Αυγούστου","Σεπτεμβρίου","Οκτωβρίου","Νοεμβρίου","Δεκεμβρίου"];
  return days[d.getDay()]+" "+d.getDate()+" "+months[d.getMonth()]+" "+d.getFullYear();
}
function oaExistingOn(iso){
  if (typeof reservations === "undefined") return [];
  return reservations.filter(function(r){
    return (r.date||oaTodayIso()) === iso &&
      ["ok","imp","wait"].indexOf(r.status) !== -1; /* cancelled/no-show/rejected never count as existing */
  }).sort(function(a,b){ return a.time < b.time ? -1 : 1; });
}
function oaUpdateBadges(){
  var today = oaTodayIso();
  var futureClosed = window.OAState.closedDates.filter(function(x){ return x.date >= today; }).length;
  var vals = {
    closeDay: futureClosed ? futureClosed + (futureClosed===1?" κλειστή":" κλειστές") : "",
    hours: window.OAState.hours ? "Σήμερα " + window.OAState.hours.close : "",
    takeover: window.OAState.takeover ? window.OAState.takeover.channel : "",
    pause: window.OAState.paused ? "Σε παύση" : ""
  };
  var active = 0;
  Object.keys(vals).forEach(function(k){
    if (vals[k]) active++;
    document.querySelectorAll('[data-oa-badge="'+k+'"]').forEach(function(el){
      el.hidden = !vals[k]; el.textContent = vals[k];
    });
  });
  var unseen = window._unseenNotifs || 0;
  document.querySelectorAll('[data-oa-badge="notifs"]').forEach(function(el){
    el.hidden = !unseen; el.textContent = unseen ? String(unseen) : "";
  });
  var more = document.getElementById("moreBadge");
  if (more) { var n = active + (unseen ? 1 : 0); more.hidden = !n; more.textContent = n; }
}
window.oaUpdateBadges = oaUpdateBadges;
function oaRender(){
  oaSaveState();
  if (OA_VIEWS[OA.tab]) OA_VIEWS[OA.tab]();
}

var OA_VIEWS = {
  closeDay: function(){
    var today = oaTodayIso();
    var closedList = window.OAState.closedDates.slice();
    var h = '<h3>' + lic("ban") + ' Κλείσιμο ημερομηνίας</h3>' +
      '<p class="lead">Αργία, ιδιωτική εκδήλωση ή άδεια; Διάλεξε οποιαδήποτε ημερομηνία. ' +
      'Πριν κλείσει θα δεις επιβεβαίωση και τυχόν υπάρχουσες κρατήσεις — αυτές δεν ακυρώνονται αυτόματα.</p>' +
      '<label class="oa-label" for="oaCloseDate">Ημερομηνία</label>' +
      '<input class="oa-input" id="oaCloseDate" type="date" min="' + today + '">' +
      '<label class="oa-label" for="oaCloseReason">Λόγος</label>' +
      '<select class="oa-select" id="oaCloseReason">' +
      '<option>αργία</option><option>ιδιωτική εκδήλωση</option><option>άδεια</option><option>άλλος λόγος</option></select>' +
      '<div class="oa-row" style="margin:14px 0 22px"><button type="button" class="oa-bigbtn main" id="oaCloseAsk">Κλείσιμο αυτής της ημερομηνίας</button></div>' +
      '<span class="oa-label">Ή διάλεξε από τις επόμενες ανοιχτές μέρες</span><div class="oa-row" style="margin-bottom:22px">';
    OA_CLOSED_DAYS.forEach(function(d){
      h += '<button type="button" class="oa-chip' + (OA.closed[d.id] ? " on" : "") + '" data-day="' + d.id + '" data-why="' + oaEsc(d.why) + '">' +
        (OA.closed[d.id] ? lic("ban") + " Κλειστά · " : "") + d.label + ' <small>(' + d.why + ')</small></button>';
    });
    h += '</div>';
    if (OA.pendingClose) {
      var pc = OA.pendingClose, existing = oaExistingOn(pc.date);
      h += '<div class="oa-confirm" data-oa-confirm role="alertdialog" aria-label="Επιβεβαίωση κλεισίματος">' +
        '<b>' + (pc.action === "open" ? "Ξανανοίγουμε " : "Κλείνουμε ") + oaDateLabel(pc.date) +
        (pc.action === "close" ? " (" + oaEsc(pc.reason) + ")" : "") + ';</b>';
      if (pc.action === "close" && existing.length) {
        h += '<p>Προσοχή: υπάρχουν ήδη ' + existing.length + ' κρατήσεις εκείνη τη μέρα. ' +
          'Δεν θα ακυρωθούν αυτόματα — πρέπει να ενημερώσεις τους πελάτες η ίδια:</p><ul>' +
          existing.map(function(r){ return '<li>' + oaEsc(r.time) + ' · ' + oaEsc(r.name) + ' · ' +
            r.persons + ' άτομα</li>'; }).join("") + '</ul>';
      } else if (pc.action === "close") {
        h += '<p>Δεν υπάρχουν κρατήσεις εκείνη τη μέρα. Ο γραμματέας θα σταματήσει να κλείνει για τότε.</p>';
      } else {
        h += '<p>Ο γραμματέας θα ξαναδέχεται κρατήσεις για εκείνη τη μέρα.</p>';
      }
      h += '<div class="oa-row"><button type="button" class="oa-bigbtn ghost" id="oaCloseCancel">Άκυρο</button>' +
        '<button type="button" class="oa-bigbtn ' + (pc.action==="close"?"no":"yes") + '" id="oaCloseConfirm">' +
        (pc.action === "close" ? "Ναι, κλείσιμο" : "Ναι, ξανανοίγουμε") + '</button></div></div>';
    }
    if (closedList.length) {
      h += '<span class="oa-label">Κλειστές ημερομηνίες</span><div class="oa-list">';
      closedList.forEach(function(x){
        h += '<div class="oa-res"><span class="who"><b>' + oaDateLabel(x.date) + '</b><small>' + oaEsc(x.reason) +
          (x.date < today ? ' · παρελθόν' : '') + '</small></span>' +
          '<button type="button" class="mini-action" data-reopen="' + x.date + '">Ξανανοίγουμε</button></div>';
      });
      h += '</div>';
      var d0 = closedList.filter(function(x){ return x.date >= today; })[0] || closedList[0];
      h += '<div class="oa-msg"><b>Πελάτης</b>Θέλω κράτηση ' + oaDateLabel(d0.date) + ' για 4 άτομα.</div>' +
        '<div class="oa-msg ai"><b>Γραμματέας</b>Λυπάμαι, ' + oaDateLabel(d0.date) + ' είμαστε κλειστά (' + oaEsc(d0.reason) + '). ' +
        'Θέλετε να σας κλείσω για την επόμενη ανοιχτή μέρα;</div>';
    } else {
      h += '<p class="lead">Καμία ημερομηνία κλειστή αυτή τη στιγμή.</p>';
    }
    oaStage().innerHTML = h;
    function ask(date, reason){
      if (!date) { notify("Διάλεξε πρώτα ημερομηνία για κλείσιμο.", false); return; }
      if (date < today) { notify("Αυτή η ημερομηνία πέρασε. Διάλεξε σημερινή ή μελλοντική.", false); return; }
      OA.pendingClose = {date:date, reason:reason || "κλειστά",
        action: OA.closed[date] ? "open" : "close"};
      oaRender();
      var c = oaStage().querySelector("[data-oa-confirm]");
      if (c) c.scrollIntoView({behavior:"smooth", block:"nearest"});
    }
    document.getElementById("oaCloseAsk").addEventListener("click", function(){
      ask(document.getElementById("oaCloseDate").value,
          document.getElementById("oaCloseReason").value);
    });
    oaStage().querySelectorAll("[data-day]").forEach(function(btn){
      btn.addEventListener("click", function(){ ask(btn.getAttribute("data-day"), btn.getAttribute("data-why")); });
    });
    oaStage().querySelectorAll("[data-reopen]").forEach(function(btn){
      btn.addEventListener("click", function(){ ask(btn.getAttribute("data-reopen"), ""); });
    });
    var cancel = document.getElementById("oaCloseCancel");
    if (cancel) cancel.addEventListener("click", function(){ OA.pendingClose = null; oaRender(); });
    var confirmBtn = document.getElementById("oaCloseConfirm");
    if (confirmBtn) confirmBtn.addEventListener("click", function(){
      var pc = OA.pendingClose; if (!pc) return;
      OA.pendingClose = null;
      if (pc.action === "close") OA.closed[pc.date] = pc.reason; else delete OA.closed[pc.date];
      notify((pc.action === "close" ? "Κλείστηκε ημερομηνία: " : "Ξανανοίχτηκε ημερομηνία: ") +
        oaDateLabel(pc.date) + (pc.action === "close" ? " (" + pc.reason + ")." : "."), false);
      oaRender();
    });
  },

  hours: function(){
    var applied = OA.appliedMinutes;
    var h = '<h3>' + lic("clock") + ' Αλλαγή ωραρίου ημέρας</h3>' +
      '<p class="lead">«Σήμερα κλείνουμε νωρίτερα» — το αλλάζει μόνη της, ανά 15 λεπτά, και ο γραμματέας ' +
      'το εφαρμόζει μόνο για σήμερα (' + oaDateLabel(oaTodayIso()) + '). Αύριο επανέρχεται το κανονικό ωράριο.</p>' +
      '<span class="oa-label">Σήμερα κλείνουμε στις</span>' +
      '<div class="oa-stepper"><button type="button" id="oaHourMinus" aria-label="15 λεπτά νωρίτερα">−</button>' +
      '<span class="val" id="oaHourVal">' + oaFmtMin(OA.closeMinutes) + '</span>' +
      '<button type="button" id="oaHourPlus" aria-label="15 λεπτά αργότερα">+</button></div>' +
      '<p class="lead">Τελευταία κράτηση: <b id="oaLastRes">' + oaFmtMin(OA.closeMinutes - 60) + '</b> (μία ώρα πριν το κλείσιμο).</p>' +
      '<div class="oa-row" style="margin-bottom:22px"><button type="button" class="oa-bigbtn main" id="oaHourApply">Εφαρμογή για σήμερα</button>' +
      (applied ? '<button type="button" class="oa-bigbtn ghost" id="oaHourClear">Επαναφορά κανονικού ωραρίου</button>' : '') + '</div>';
    if (applied) {
      var late = oaExistingOn(oaTodayIso()).filter(function(r){
        var p = r.time.split(":"); return (+p[0])*60 + (+p[1]) > applied - 60;
      });
      h += '<div class="oa-result"><b>' + lic("check-circle") + ' Σήμερα κλείνουμε ' + oaFmtMin(applied) + '</b>' +
        'Τελευταία κράτηση ' + oaFmtMin(applied - 60) + '. Αύριο το ωράριο επανέρχεται μόνο του.' +
        (late.length ? ' Προσοχή: ' + late.length + ' υπάρχουσες κρατήσεις είναι μετά την τελευταία ώρα (' +
          late.map(function(r){ return r.time + ' ' + oaEsc(r.name); }).join(", ") +
          ') — δεν ακυρώθηκαν, ενημέρωσέ τους η ίδια.' : '') + '</div>' +
        '<div class="oa-msg"><b>Πελάτης</b>Έχετε τραπέζι απόψε στις 21:30;</div>' +
        '<div class="oa-msg ai"><b>Γραμματέας</b>' +
        (applied - 60 >= 21*60+30
          ? "Βεβαίως, στις 21:30 έχουμε τραπέζι. Για πόσα άτομα;"
          : "Σήμερα κλείνουμε νωρίτερα, στις " + oaFmtMin(applied) + ", οπότε η τελευταία κράτηση είναι " +
            oaFmtMin(applied - 60) + ". Σας βολεύει;") +
        '</div>';
    }
    oaStage().innerHTML = h;
    function step(d){
      OA.closeMinutes = Math.max(18*60, Math.min(23*60, OA.closeMinutes + d));
      document.getElementById("oaHourVal").textContent = oaFmtMin(OA.closeMinutes);
      document.getElementById("oaLastRes").textContent = oaFmtMin(OA.closeMinutes - 60);
    }
    document.getElementById("oaHourMinus").addEventListener("click", function(){ step(-15); });
    document.getElementById("oaHourPlus").addEventListener("click", function(){ step(15); });
    document.getElementById("oaHourApply").addEventListener("click", function(){
      OA.appliedMinutes = OA.closeMinutes;
      OA.appliedHour = Math.floor(OA.appliedMinutes/60);
      notify("Ωράριο σήμερα: κλείνουμε " + oaFmtMin(OA.appliedMinutes) +
        ", τελευταία κράτηση " + oaFmtMin(OA.appliedMinutes - 60) + " (αλλαγή από την ιδιοκτήτρια).", false);
      oaRender();
    });
    var clear = document.getElementById("oaHourClear");
    if (clear) clear.addEventListener("click", function(){
      OA.appliedMinutes = null; OA.appliedHour = null; OA.closeMinutes = 23*60;
      notify("Ωράριο σήμερα: επαναφορά στο κανονικό (κλείσιμο 23:00).", false);
      oaRender();
    });
  },

  report: function(){
    var now = new Date(); now.setHours(12,0,0,0);
    var monday = new Date(now);
    monday.setDate(now.getDate() - ((now.getDay() + 6) % 7));
    var sunday = new Date(monday); sunday.setDate(monday.getDate() + 6);
    function iso(d){ return d.getFullYear()+"-"+("0"+(d.getMonth()+1)).slice(-2)+"-"+("0"+d.getDate()).slice(-2); }
    var from = iso(monday), to = iso(sunday);
    var all = (typeof reservations === "undefined" ? [] : reservations).filter(function(r){
      var d = r.date || oaTodayIso(); return d >= from && d <= to;
    });
    var active = all.filter(function(r){ return ["ok","imp","wait"].indexOf(r.status) !== -1; });
    var counts = [0,0,0,0,0,0,0];
    active.forEach(function(r){ counts[new Date((r.date||oaTodayIso())+"T12:00:00").getDay()]++; });
    var days = [["Δευτέρα",counts[1]],["Τρίτη · κλειστά",counts[2]],["Τετάρτη",counts[3]],["Πέμπτη",counts[4]],
                ["Παρασκευή",counts[5]],["Σάββατο",counts[6]],["Κυριακή",counts[0]]];
    var totalPersons = active.reduce(function(n,r){ return n + (r.persons||0); },0);
    var pendingRes = active.filter(function(r){ return r.status === "wait"; }).length;
    var cancelled = all.filter(function(r){ return r.status === "cancelled"; }).length;
    var noshow = all.filter(function(r){ return r.status === "noshow"; }).length;
    var max = Math.max(1, Math.max.apply(null, days.map(function(x){ return x[1]; })));
    var h = '<h3>' + lic("chart") + ' Εβδομαδιαία αναφορά</h3>' +
      '<p class="lead">Εβδομάδα <b>' + oaDateLabel(from) + ' — ' + oaDateLabel(to) + '</b>. ' +
      'Μόνο κρατήσεις αυτής της εβδομάδας από τη λίστα που βλέπει τώρα το σύστημα (demo) — ' +
      'όχι ιστορικά αποτελέσματα και όχι υπόσχεση απόδοσης.</p>' +
      '<div class="oa-totals">' +
      '<div class="oa-total"><div class="num">'+active.length+'</div><div class="cap">κρατήσεις εβδομάδας</div></div>' +
      '<div class="oa-total"><div class="num">'+totalPersons+'</div><div class="cap">άτομα συνολικά</div></div>' +
      '<div class="oa-total"><div class="num">'+pendingRes+'</div><div class="cap">περιμένουν έγκριση</div></div></div>';
    days.forEach(function(d){
      h += '<div class="oa-bar-row"><span>' + d[0] + '</span>' +
        '<span class="oa-bar"><i style="width:' + Math.round(d[1] / max * 100) + '%"></i></span>' +
        '<span>' + d[1] + '</span></div>';
    });
    h += '<p class="lead" style="margin-top:18px">Ακυρωμένες αυτή την εβδομάδα: ' + cancelled +
      ' · Δεν ήρθαν (no-show): ' + noshow + '. Κλήσεις μετριούνται μόνο στο Plus· ' +
      'υπενθυμίσεις/αναμονή όταν ενεργοποιηθεί η επόμενη φάση.</p>';
    oaStage().innerHTML = h;
  },

  takeover: function(){
    var seed = [
      {customer:"Παπαδόπουλοι", channel:"WhatsApp",
       msg:"Καλησπέρα! Είμαστε οι Παπαδόπουλοι, ερχόμαστε κάθε Σάββατο. Αυτό το Σάββατο γιορτάζουμε επέτειο, μπορείτε να μας κρατήσετε το τραπέζι στο παράθυρο;",
       ai:"Καλησπέρα και χρόνια πολλά! Σας κρατάω Σάββατο 20:00, 2 άτομα. Για το τραπέζι στο παράθυρο ενημερώνω την ιδιοκτήτρια."},
      {customer:"M. Hoffmann", channel:"SMS",
       msg:"Guten Abend, wir haben eine Allergie gegen Nüsse. Ist das am Samstag möglich?",
       ai:"Guten Abend! Ich notiere die Allergie in der Reservierung; die Inhaberin bestätigt sie persönlich."},
      {customer:"K. Wagner", channel:"Email",
       msg:"Betreff: Firmenfeier — Guten Tag, wir planen eine Feier für 14 Personen.",
       ai:"Guten Tag! Für Gruppen ab 9 Personen braucht es die Bestätigung der Inhaberin. Ich leite die Anfrage weiter."},
      {customer:"Familie Schneider", channel:"Κλήση",
       msg:"(τηλεφωνικά) Θα θέλαμε ήσυχο τραπέζι απόψε.",
       ai:"Βεβαίως, το σημειώνω. Για πόσα άτομα και τι ώρα;"}
    ];
    var seen = {};
    var customers = seed.filter(function(c){ seen[c.customer+"|"+c.channel]=1; return true; });
    if (typeof reservations !== "undefined") reservations.forEach(function(r){
      if (!r.channel) return;
      var key = r.name + "|" + r.channel;
      if (seen[key]) return; seen[key] = 1;
      customers.push({customer:r.name, channel:r.channel,
        msg:"Κράτηση " + (r.date ? oaDateLabel(r.date) : r.day) + " " + r.time + ", " + r.persons + " άτομα.",
        ai:"Η κράτησή σας είναι στη λίστα. Η ιδιοκτήτρια μπορεί να πάρει αυτή τη συνομιλία."});
    });
    var active = window.OAState.takeover;
    if (!OA.takeoverPick) OA.takeoverPick = active ? active.customer+"|"+active.channel
      : customers[0].customer+"|"+customers[0].channel;
    var pick = customers.filter(function(c){ return c.customer+"|"+c.channel === OA.takeoverPick; })[0] || customers[0];
    var isActivePick = active && active.customer === pick.customer && active.channel === pick.channel;
    var h = '<h3>' + lic("user-check") + ' Ανάληψη συνομιλίας</h3>' +
      '<p class="lead">Διάλεξε <b>έναν πελάτη και ένα κανάλι</b>. Ο γραμματέας σωπαίνει μόνο για αυτόν τον πελάτη ' +
      'σε αυτό το κανάλι — όλοι οι άλλοι εξυπηρετούνται κανονικά. Στο demo τα μηνύματα είναι προσομοίωση.</p>' +
      '<div class="takeover-list" role="radiogroup" aria-label="Πελάτης και κανάλι">';
    customers.forEach(function(c){
      var key = c.customer+"|"+c.channel, on = key === OA.takeoverPick;
      var locked = active && !(active.customer === c.customer && active.channel === c.channel);
      h += '<button type="button" class="takeover-pick' + (on ? " on" : "") + '" role="radio" aria-checked="' + on + '"' +
        ' data-takeover-pick="' + oaEsc(key) + '"' + (locked ? " disabled" : "") + '>' +
        '<b>' + oaEsc(c.customer) + '</b><small>' + oaEsc(c.channel) +
        (active && active.customer === c.customer && active.channel === c.channel ? ' · μιλάς εσύ τώρα' :
         locked ? ' · πρώτα επέστρεψε την ενεργή συνομιλία' : '') + '</small></button>';
    });
    h += '</div>' +
      '<div class="oa-msg"><b>Πελάτης · ' + oaEsc(pick.channel) + ' · ' + oaEsc(pick.customer) + '</b>' + oaEsc(pick.msg) + '</div>' +
      '<div class="oa-msg ai"><b>Γραμματέας</b>' + oaEsc(pick.ai) + '</div>';
    (OA.ownerMsgsByKey[OA.takeoverPick] || []).forEach(function(m){
      h += '<div class="oa-msg ai"><b>Ιδιοκτήτρια → ' + oaEsc(pick.customer) + ' (' + oaEsc(pick.channel) + ')</b>' + oaEsc(m) + '</div>';
    });
    if (!isActivePick) {
      h += '<div class="oa-row"><button type="button" class="oa-bigbtn main" id="oaTake">' + lic("user-check") +
        ' Παίρνω εγώ: ' + oaEsc(pick.customer) + ' (' + oaEsc(pick.channel) + ')</button></div>';
    } else {
      h += '<div class="oa-result"><b>' + lic("user-check") + ' Μιλάς εσύ τώρα με ' + oaEsc(pick.customer) +
        ' στο ' + oaEsc(pick.channel) + '</b>Ο γραμματέας σταμάτησε μόνο για αυτόν τον πελάτη/κανάλι.</div>' +
        '<label class="oa-label" for="oaOwnerText">Το μήνυμά σου προς ' + oaEsc(pick.customer) + '</label>' +
        '<input class="oa-input" id="oaOwnerText" type="text" autocomplete="off" ' +
        'placeholder="Γράψε το μήνυμά σου">' +
        '<p class="form-feedback" id="oaOwnerFeedback" role="alert" hidden></p>' +
        '<div class="oa-row"><button type="button" class="oa-bigbtn yes" id="oaOwnerSend">Αποστολή (' + oaEsc(pick.channel) + ')</button>' +
        '<button type="button" class="oa-bigbtn ghost" id="oaGiveBack">Επιστροφή στον γραμματέα</button></div>';
    }
    oaStage().innerHTML = h;
    oaStage().querySelectorAll("[data-takeover-pick]").forEach(function(b){
      b.addEventListener("click", function(){ OA.takeoverPick = b.getAttribute("data-takeover-pick"); oaRender(); });
    });
    var take = document.getElementById("oaTake");
    if (take) take.addEventListener("click", function(){
      OA.takeover = true;
      window.OAState.takeover = {active:true, customer:pick.customer, channel:pick.channel,
        since:new Date().toISOString()};
      OA.takeoverChannel = pick.channel; OA.takeoverCustomer = pick.customer; OA.takeoverCustomerId = null;
      if (window.setTakeoverCustomer) window.setTakeoverCustomer(pick.channel, null);
      notify("Η ιδιοκτήτρια πήρε τη συνομιλία: " + pick.customer + " (" + pick.channel + ").", false);
      oaRender();
    });
    var send = document.getElementById("oaOwnerSend");
    if (send) send.addEventListener("click", function(){
      var input = document.getElementById("oaOwnerText"), v = input.value.trim();
      var fb = document.getElementById("oaOwnerFeedback");
      if (!v) { fb.hidden = false; fb.textContent = "Γράψε πρώτα το μήνυμα — δεν στάλθηκε τίποτα."; input.focus(); return; }
      var key = OA.takeoverPick;
      (OA.ownerMsgsByKey[key] = OA.ownerMsgsByKey[key] || []).push(v);
      OA.ownerMsgs.push(v);
      if (window.sendChannelReply) window.sendChannelReply(pick.channel, v, pick.customer);
      notify("Μήνυμα ιδιοκτήτριας προς " + pick.customer + " (" + pick.channel + ") — προσομοίωση demo.", false);
      oaRender();
    });
    var back = document.getElementById("oaGiveBack");
    if (back) back.addEventListener("click", function(){
      OA.takeover = false; window.OAState.takeover = null;
      OA.takeoverChannel = null; OA.takeoverCustomer = null;
      if (window.clearTakeoverCustomer) window.clearTakeoverCustomer();
      notify("Η συνομιλία " + pick.customer + " (" + pick.channel + ") επέστρεψε στον γραμματέα.", false);
      oaRender();
    });
  },

  pause: function(){
    var h = '<h3>' + lic("pause") + ' Προσωρινή παύση γραμματέα</h3>' +
      '<p class="lead">Γέμισε το μαγαζί από εκδήλωση ή θέλει μια ήσυχη βραδιά; Ένας διακόπτης και ' +
      'ο γραμματέας σταματάει να κλείνει νέες κρατήσεις, μέχρι να τον ξανανοίξει.</p>' +
      '<div class="oa-switch"><div class="txt"><b>' +
      (OA.paused ? lic("pause") + " Ο γραμματέας είναι σταματημένος" : lic("play") + " Ο γραμματέας δουλεύει") + '</b><small>' +
      (OA.paused ? "Δεν κλείνει νέες κρατήσεις. Απαντάει με μήνυμα αναμονής και κάθε μήνυμα πελάτη έρχεται σαν ειδοποίηση στην ιδιοκτήτρια."
                 : "Απαντάει WhatsApp (βασικό) και τηλέφωνο μόνο στο Plus, και κλείνει κρατήσεις.") +
      '</small></div>' +
      '<button type="button" class="oa-toggle' + (OA.paused ? " paused" : "") + '" id="oaToggle" ' +
      'aria-pressed="' + !!OA.paused + '" aria-label="' + (OA.paused ? "Επανεκκίνηση γραμματέα" : "Παύση γραμματέα") + '"></button></div>' +
      '<div class="oa-msg"><b>Πελάτης</b>Καλησπέρα, έχετε τραπέζι απόψε για 4 άτομα;</div>' +
      '<div class="oa-msg ai"><b>Γραμματέας</b>' +
      (OA.paused
        ? "Καλησπέρα! Αυτή τη στιγμή επιβεβαιώνουμε μόνο προσωπικά. Ενημέρωσα την ιδιοκτήτρια και θα σας απαντήσει η ίδια."
        : "Καλησπέρα! Ναι, έχουμε τραπέζι για 4 άτομα. Τι ώρα σας βολεύει;") +
      '</div>';
    oaStage().innerHTML = h;
    document.getElementById("oaToggle").addEventListener("click", function(){
      OA.paused = !OA.paused;
      notify(OA.paused ? "Ο γραμματέας σταμάτησε προσωρινά (από την ιδιοκτήτρια)."
                       : "Ο γραμματέας ξαναδουλεύει.", OA.paused);
      oaRender();
    });
  }
};
oaRender();
