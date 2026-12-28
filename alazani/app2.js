
"use strict";
/* ---------- owner actions: what she does on her own ---------- */
var OA = {
  tab: "closeDay",
  group: "pending", groupAdded: false,
  manualPersons: 4, manualDone: null,
  closed: {}, closeHour: 23, appliedHour: null,
  takeover: false, ownerMsgs: [],
  paused: false
};
var OA_TABS = [
  {id:"approve",  ic:"users", b:"Εγκρίνει ομάδα",            s:"Μεγάλη ομάδα περιμένει το «ναι» της"},
  {id:"manual",   ic:"pen", b:"Βάζει κράτηση η ίδια",      s:"Τηλεφωνική ή στην πόρτα, με δύο πατήματα"},
  {id:"closeDay", ic:"ban", b:"Κλείνει ημερομηνία",        s:"Αργία, ιδιωτική εκδήλωση, άδεια"},
  {id:"hours",    ic:"clock", b:"Αλλάζει ωράριο ημέρας",     s:"«Σήμερα κλείνουμε νωρίτερα»"},
  {id:"evening",  ic:"moon", b:"Λίστα βραδιάς",             s:"Ποιος έρχεται απόψε, με μία ματιά"},
  {id:"report",   ic:"chart", b:"Εβδομαδιαία αναφορά",       s:"Τι έπιασε ο γραμματέας αυτή την εβδομάδα"},
  {id:"takeover", ic:"user-check", b:"Παίρνει συνομιλία",         s:"Απαντάει η ίδια όποτε θέλει"},
  {id:"pause",    ic:"pause", b:"Σταματάει τον γραμματέα",   s:"Προσωρινή παύση, όποτε χρειαστεί"}
];
var OA_CLOSED_DAYS = (function(){
  var days=["Κυριακή","Δευτέρα","Τρίτη","Τετάρτη","Πέμπτη","Παρασκευή","Σάββατο"];
  var months=["Ιανουαρίου","Φεβρουαρίου","Μαρτίου","Απριλίου","Μαΐου","Ιουνίου","Ιουλίου","Αυγούστου","Σεπτεμβρίου","Οκτωβρίου","Νοεμβρίου","Δεκεμβρίου"];
  var out=[],d=new Date();d.setHours(12,0,0,0);
  for(var add=1;out.length<7&&add<21;add++){
    var x=new Date(d);x.setDate(x.getDate()+add);
    if(x.getDay()===2)continue;
    var iso=x.getFullYear()+"-"+("0"+(x.getMonth()+1)).slice(-2)+"-"+("0"+x.getDate()).slice(-2);
    var why=(x.getMonth()===11&&x.getDate()===31)?"παραμονή Πρωτοχρονιάς":(x.getMonth()===0&&x.getDate()===1)?"Πρωτοχρονιά":"αργία / ιδιωτική εκδήλωση";
    out.push({id:iso,label:days[x.getDay()]+" "+x.getDate()+" "+months[x.getMonth()],why:why});
  }
  return out;
})();
function oaEsc(s){ return String(s).replace(/[&<>"']/g, function(c){
  return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; }); }
function oaStage(){ return document.getElementById("stage-" + OA.tab) || document.getElementById("stage-closeDay"); }
function oaRenderBtns(){
  var box = document.getElementById("oaBtns"); if (!box) return; box.innerHTML = "";
  OA_TABS.forEach(function(t){
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "oa-btn" + (OA.tab === t.id ? " on" : "");
    btn.setAttribute("role", "tab");
    btn.setAttribute("aria-selected", OA.tab === t.id ? "true" : "false");
    btn.innerHTML = '<span class="ic">' + lic(t.ic) + '</span><b>' + t.b + '</b><small>' + t.s + '</small>';
    btn.addEventListener("click", function(){ OA.tab = t.id; oaRender(); });
    box.appendChild(btn);
  });
}
function oaRender(){ oaRenderBtns(); OA_VIEWS[OA.tab](); }

var OA_VIEWS = {
  approve: function(){
    var h = '<h3>' + lic("users") + ' Έγκριση ομάδας</h3>' +
      '<p class="lead">Ομάδες 9+ ατόμων δεν κλείνουν αυτόματα. Έρχονται εδώ, με έντονη ειδοποίηση, ' +
      'και η ιδιοκτήτρια αποφασίζει με ένα πάτημα. Δοκίμασε:</p>' +
      '<div class="oa-card"><div class="big">Οικογένεια Γεωργίου · 12 άτομα</div>' +
      '<div class="sub">Σήμερα 19:30 · γενέθλια · ζητάνε μενού ομάδας και τούρτα στο τέλος</div></div>';
    if (OA.group === "pending") {
      h += '<div class="oa-row">' +
        '<button type="button" class="oa-bigbtn yes" id="oaApprove">' + lic("check") + ' Έγκριση</button>' +
        '<button type="button" class="oa-bigbtn no" id="oaReject">' + lic("x") + ' Απόρριψη</button></div>';
    } else if (OA.group === "approved") {
      h += '<div class="oa-result"><b>' + lic("check-circle") + ' Εγκρίθηκε — μπήκε στη λίστα βραδιάς</b>' +
        'Ο γραμματέας έστειλε ήδη επιβεβαίωση στον πελάτη και ζήτησε προπαραγγελία φαγητού για την κουζίνα.</div>' +
        '<div class="oa-msg ai"><b>Γραμματέας → πελάτης</b>Καλά νέα! Η κράτησή σας για σήμερα 19:30, 12 άτομα, ' +
        'εγκρίθηκε. Θα θέλατε να μας πείτε από τώρα τι θα φάτε, για να είμαστε έτοιμοι;</div>' +
        '<div class="oa-row"><button type="button" class="oa-bigbtn ghost" id="oaGroupReset">Επαναφορά παραδείγματος</button></div>';
    } else {
      h += '<div class="oa-result bad"><b>' + lic("x-circle") + ' Απορρίφθηκε</b>' +
        'Ο γραμματέας ενημερώνει τον πελάτη ευγενικά και του προτείνει άλλη μέρα — η ιδιοκτήτρια δεν γράφει τίποτα.</div>' +
        '<div class="oa-msg ai"><b>Γραμματέας → πελάτης</b>Λυπάμαι, σήμερα δεν μπορούμε να δεχτούμε ομάδα 12 ατόμων. ' +
        'Θέλετε να σας κλείσω για αύριο ίδια ώρα;</div>' +
        '<div class="oa-row"><button type="button" class="oa-bigbtn ghost" id="oaGroupReset">Επαναφορά παραδείγματος</button></div>';
    }
    oaStage().innerHTML = h;
    var ap = document.getElementById("oaApprove"), rj = document.getElementById("oaReject"),
        rs = document.getElementById("oaGroupReset");
    if (ap) ap.addEventListener("click", function(){
      OA.group = "approved";
      if (!OA.groupAdded) {
        OA.groupAdded = true;
        var existing = reservations.filter(function(r){ return r.name === "Οικογένεια Γεωργίου"; })[0];
        if (existing) {
          existing.status = "ok";
          existing.hideFromNext = true;
          existing.note = "Γενέθλια — εγκρίθηκε από την ιδιοκτήτρια";
          renderRes(reservations.indexOf(existing));
          notify("Εγκρίθηκε: Οικογένεια Γεωργίου, Σήμερα 19:30, 12 άτομα.", false);
        } else {
          addReservation({day:"Σήμερα", time:"19:30", name:"Οικογένεια Γεωργίου", persons:12,
            note:"Γενέθλια — εγκρίθηκε από την ιδιοκτήτρια", status:"ok", hideFromNext:true});
        }
      } else {
        notify("Εγκρίθηκε: Οικογένεια Γεωργίου, Σήμερα 19:30, 12 άτομα.", false);
      }
      oaRender();
    });
    if (rj) rj.addEventListener("click", function(){
      OA.group = "rejected";
      if (OA.groupAdded) {
        OA.groupAdded = false;
        reservations = reservations.filter(function(r){ return r.name !== "Οικογένεια Γεωργίου"; });
        renderRes(-1);
      }
      notify("Απορρίφθηκε η ομάδα: Οικογένεια Γεωργίου, Σήμερα 19:30, 12 άτομα.", false);
      oaRender();
    });
    if (rs) rs.addEventListener("click", function(){ OA.group = "pending"; oaRender(); });
  },

  manual: function(){
    var times = ["14:00","14:30","15:00","15:30","16:00","16:30","17:00","17:30","18:00","18:30","19:00","19:30","20:00","20:30","21:00","21:30","22:00"];
    var h = '<h3>' + lic("pen") + ' Χειροκίνητη κράτηση</h3>' +
      '<p class="lead">Κράτηση που πήρε τηλεφωνικά ή στην πόρτα μπαίνει στο σύστημα με δύο πατήματα — ' +
      'αυτός είναι ο μόνος κανόνας του μαγαζιού, για να μην γίνει ποτέ διπλοκράτηση.</p>';
    if (OA.manualDone) {
      h += '<div class="oa-result"><b>' + lic("check-circle") + ' Μπήκε στη λίστα: ' + oaEsc(OA.manualDone) + '</b>' +
        'Ο γραμματέας το ξέρει ήδη και δεν θα κλείσει άλλο τραπέζι πάνω της.</div>';
    }
    h += '<label class="oa-label" for="oaName">Όνομα πελάτη</label>' +
      '<input class="oa-input" id="oaName" type="text" placeholder="π.χ. Κ. Αντωνίου" autocomplete="off" />' +
      '<label class="oa-label" for="oaTime">Ώρα (σήμερα)</label>' +
      '<select class="oa-select" id="oaTime">' +
      times.map(function(t){ return '<option' + (t === "20:00" ? " selected" : "") + '>' + t + '</option>'; }).join("") +
      '</select>' +
      '<span class="oa-label">Άτομα</span>' +
      '<div class="oa-stepper"><button type="button" id="oaMinus" aria-label="Λιγότερα άτομα">−</button>' +
      '<span class="val" id="oaPersons">' + OA.manualPersons + '</span>' +
      '<button type="button" id="oaPlus" aria-label="Περισσότερα άτομα">+</button></div>' +
      '<div class="oa-row"><button type="button" class="oa-bigbtn main" id="oaAdd">Προσθήκη στη λίστα</button>' +
      '<button type="button" class="oa-bigbtn ghost" id="oaGoEvening">Δες τη λίστα βραδιάς</button></div>';
    oaStage().innerHTML = h;
    document.getElementById("oaMinus").addEventListener("click", function(){
      OA.manualPersons = Math.max(1, OA.manualPersons - 1);
      document.getElementById("oaPersons").textContent = OA.manualPersons;
    });
    document.getElementById("oaPlus").addEventListener("click", function(){
      OA.manualPersons = Math.min(30, OA.manualPersons + 1);
      document.getElementById("oaPersons").textContent = OA.manualPersons;
    });
    document.getElementById("oaAdd").addEventListener("click", function(){
      var name = document.getElementById("oaName").value.trim() || "Τηλεφωνική κράτηση";
      var time = document.getElementById("oaTime").value;
      addReservation({day:"Σήμερα", time:time, name:name, persons:OA.manualPersons,
        note:"Χειροκίνητη — την έβαλε η ιδιοκτήτρια", status:"ok"});
      OA.manualDone = name + ", σήμερα " + time + ", " + OA.manualPersons + " άτομα";
      oaRender();
    });
    document.getElementById("oaGoEvening").addEventListener("click", function(){
      OA.tab = "evening"; oaRender();
    });
  },

  closeDay: function(){
    var closedList = OA_CLOSED_DAYS.filter(function(d){ return OA.closed[d.id]; });
    var h = '<h3>' + lic("ban") + ' Κλείσιμο ημερομηνίας</h3>' +
      '<p class="lead">Αργία, ιδιωτική εκδήλωση ή άδεια; Πατάει τη μέρα και ο γραμματέας σταματάει ' +
      'να κλείνει κρατήσεις για τότε. Πάτα ξανά για να την ξανανοίξει.</p><div class="oa-row" style="margin-bottom:22px">';
    OA_CLOSED_DAYS.forEach(function(d){
      h += '<button type="button" class="oa-chip' + (OA.closed[d.id] ? " on" : "") + '" data-day="' + d.id + '">' +
        (OA.closed[d.id] ? lic("ban") + " Κλειστά · " : "") + d.label + ' <small>(' + d.why + ')</small></button>';
    });
    h += '</div>';
    if (closedList.length) {
      var d0 = closedList[0];
      h += '<div class="oa-msg"><b>Πελάτης</b>Θέλω κράτηση ' + d0.label.toLowerCase() + ' για 4 άτομα.</div>' +
        '<div class="oa-msg ai"><b>Γραμματέας</b>Λυπάμαι, ' + d0.label.toLowerCase() + ' είμαστε κλειστά (' + d0.why + '). ' +
        'Θέλετε να σας κλείσω για την επόμενη ανοιχτή μέρα;</div>';
    } else {
      h += '<p class="lead">Καμία ημερομηνία κλειστή αυτή τη στιγμή. Πάτα μία από πάνω και δες τι απαντάει ο γραμματέας.</p>';
    }
    oaStage().innerHTML = h;
    oaStage().querySelectorAll("[data-day]").forEach(function(btn){
      btn.addEventListener("click", function(){
        var id = btn.getAttribute("data-day");
        OA.closed[id] = !OA.closed[id];
        var d = OA_CLOSED_DAYS.filter(function(x){ return x.id === id; })[0];
        notify((OA.closed[id] ? "Κλείστηκε ημερομηνία: " : "Ξανανοίχτηκε ημερομηνία: ") + d.label + " (" + d.why + ").", false);
        oaRender();
      });
    });
  },

  hours: function(){
    var h = '<h3>' + lic("clock") + ' Αλλαγή ωραρίου ημέρας</h3>' +
      '<p class="lead">«Σήμερα κλείνουμε νωρίτερα» — το αλλάζει μόνη της και ο γραμματέας το εφαρμόζει ' +
      'αμέσως σε WhatsApp και τηλέφωνο, μόνο για σήμερα.</p>' +
      '<span class="oa-label">Σήμερα κλείνουμε στις</span>' +
      '<div class="oa-stepper"><button type="button" id="oaHourMinus" aria-label="Νωρίτερα">−</button>' +
      '<span class="val" id="oaHourVal">' + OA.closeHour + ':00</span>' +
      '<button type="button" id="oaHourPlus" aria-label="Αργότερα">+</button></div>' +
      '<div class="oa-row" style="margin-bottom:22px"><button type="button" class="oa-bigbtn main" id="oaHourApply">Εφαρμογή για σήμερα</button></div>';
    if (OA.appliedHour) {
      h += '<div class="oa-result"><b>' + lic("check-circle") + ' Σήμερα κλείνουμε ' + OA.appliedHour + ':00</b>' +
        'Τελευταία κράτηση ' + (OA.appliedHour - 1) + ':00. Αύριο το ωράριο επανέρχεται μόνο του.</div>' +
        '<div class="oa-msg"><b>Πελάτης</b>Έχετε τραπέζι απόψε στις 21:30;</div>' +
        '<div class="oa-msg ai"><b>Γραμματέας</b>' +
        (OA.appliedHour > 21
          ? "Βεβαίως, στις 21:30 έχουμε τραπέζι. Για πόσα άτομα;"
          : "Σήμερα κλείνουμε νωρίτερα, στις " + OA.appliedHour + ":00, οπότε η τελευταία κράτηση είναι " +
            (OA.appliedHour - 1) + ":00. Σας βολεύει;") +
        '</div>';
    }
    oaStage().innerHTML = h;
    document.getElementById("oaHourMinus").addEventListener("click", function(){
      OA.closeHour = Math.max(19, OA.closeHour - 1);
      document.getElementById("oaHourVal").textContent = OA.closeHour + ":00";
    });
    document.getElementById("oaHourPlus").addEventListener("click", function(){
      OA.closeHour = Math.min(23, OA.closeHour + 1);
      document.getElementById("oaHourVal").textContent = OA.closeHour + ":00";
    });
    document.getElementById("oaHourApply").addEventListener("click", function(){
      OA.appliedHour = OA.closeHour;
      notify("Ωράριο σήμερα: κλείνουμε " + OA.appliedHour + ":00 (αλλαγή από την ιδιοκτήτρια).", false);
      oaRender();
    });
  },

  evening: function(){
    var today = reservations.filter(function(r){ return r.day === "Σήμερα"; })
      .slice().sort(function(a, b){ return a.time < b.time ? -1 : 1; });
    var persons = today.reduce(function(s, r){ return s + r.persons; }, 0);
    var waiting = reservations.filter(function(r){ return r.status === "wait"; }).length;
    var h = '<h3>' + lic("moon") + ' Λίστα βραδιάς</h3>' +
      '<p class="lead">Ό,τι έρχεται απόψε, σε μεγάλα γράμματα για το μπαρ. Ενημερώνεται ζωντανά: ' +
      'κράτηση από το chat, έγκριση ομάδας ή χειροκίνητη προσθήκη εμφανίζεται εδώ αμέσως.</p>' +
      '<div class="oa-totals">' +
      '<div class="oa-total"><div class="num">' + today.length + '</div><div class="cap">κρατήσεις απόψε</div></div>' +
      '<div class="oa-total"><div class="num">' + persons + '</div><div class="cap">άτομα συνολικά</div></div>' +
      '<div class="oa-total"><div class="num">' + waiting + '</div><div class="cap">περιμένουν έγκριση</div></div></div>' +
      '<div class="oa-list">';
    if (!today.length) h += '<p class="lead">Καμία κράτηση για σήμερα ακόμα.</p>';
    today.forEach(function(r){
      h += '<div class="oa-res"><span class="time">' + r.time + '</span>' +
        '<span class="who"><b>' + oaEsc(r.name) + ' · ' + r.persons + ' άτομα</b>' +
        (r.note ? '<small>' + oaEsc(r.note) + '</small>' : '') + '</span>' +
        (r.status === "wait" ? '<span class="badge wait">Για έγκριση</span>'
          : r.status === "imp" ? '<span class="badge imp">Προσοχή</span>'
          : '<span class="badge ok">Επιβεβαιωμένη</span>') + '</div>';
    });
    h += '</div><div class="oa-row"><button type="button" class="oa-bigbtn ghost" id="oaRefresh">' + lic("refresh") + ' Ανανέωση λίστας</button></div>';
    oaStage().innerHTML = h;
    document.getElementById("oaRefresh").addEventListener("click", oaRender);
  },

  report: function(){
    var dayNames=["Κυριακή","Δευτέρα","Τρίτη","Τετάρτη","Πέμπτη","Παρασκευή","Σάββατο"];
    var counts=[0,0,0,0,0,0,0];
    reservations.forEach(function(r){var d=new Date((r.date||window.AlazaniDates.today)+"T12:00:00");counts[d.getDay()]++;});
    var days = [["Δευτέρα",counts[1]],["Τρίτη · κλειστά",counts[2]],["Τετάρτη",counts[3]],["Πέμπτη",counts[4]],
                ["Παρασκευή",counts[5]],["Σάββατο",counts[6]],["Κυριακή",counts[0]]];
    var totalRes=reservations.length,totalPersons=reservations.reduce(function(n,r){return n+r.persons;},0),pendingRes=reservations.filter(function(r){return r.status==="wait";}).length;
    var h = '<h3>' + lic("chart") + ' Εβδομαδιαία αναφορά</h3>' +
      '<p class="lead">Μία σύντομη σύνοψη από τις κρατήσεις που βλέπει τώρα το σύστημα. ' +
      'Τα ιστορικά νούμερα εβδομάδας θα έρχονται από πραγματικά δεδομένα λειτουργίας.</p>' +
      '<div class="oa-totals">' +
      '<div class="oa-total"><div class="num">'+totalRes+'</div><div class="cap">κρατήσεις στη λίστα</div></div>' +
      '<div class="oa-total"><div class="num">'+totalPersons+'</div><div class="cap">άτομα συνολικά</div></div>' +
      '<div class="oa-total"><div class="num">'+pendingRes+'</div><div class="cap">περιμένουν έγκριση</div></div></div>';
    days.forEach(function(d){
      h += '<div class="oa-bar-row"><span>' + d[0] + '</span>' +
        '<span class="oa-bar"><i style="width:' + Math.round(d[1] / Math.max(1,Math.max.apply(null,days.map(function(x){return x[1];}))) * 100) + '%"></i></span>' +
        '<span>' + d[1] + '</span></div>';
    });
    h += '<p class="lead" style="margin-top:18px">Η αναφορά ενημερώνεται από την ίδια λίστα κρατήσεων. ' +
      'Κλήσεις εκτός ωραρίου, no-show και αναμονή θα μετριούνται στην πραγματική λειτουργία.</p>';
    oaStage().innerHTML = h;
  },

  takeover: function(){
    var h = '<h3>' + lic("user-check") + ' Ανάληψη συνομιλίας</h3>' +
      '<p class="lead">Όποτε θέλει, παίρνει μια συνομιλία από τον γραμματέα και απαντάει η ίδια — ' +
      'π.χ. σε τακτικό πελάτη ή σε παράπονο. Ο γραμματέας σωπαίνει μόνο για αυτόν τον πελάτη.</p>' +
      '<div class="oa-msg"><b>Πελάτης · WhatsApp</b>Καλησπέρα! Είμαστε οι Παπαδόπουλοι, ερχόμαστε κάθε Σάββατο. ' +
      'Αυτό το Σάββατο γιορτάζουμε επέτειο, μπορείτε να μας κρατήσετε το τραπέζι στο παράθυρο;</div>' +
      '<div class="oa-msg ai"><b>Γραμματέας</b>Καλησπέρα και χρόνια πολλά! Σας κρατάω Σάββατο 20:00, 2 άτομα. ' +
      'Για το τραπέζι στο παράθυρο ενημερώνω την ιδιοκτήτρια.</div>';
    OA.ownerMsgs.forEach(function(m){
      h += '<div class="oa-msg ai"><b>Ιδιοκτήτρια</b>' + oaEsc(m) + '</div>';
    });
    if (!OA.takeover) {
      h += '<div class="oa-row"><button type="button" class="oa-bigbtn main" id="oaTake">' + lic("user-check") + ' Παίρνω εγώ τη συνομιλία</button></div>';
    } else {
      h += '<div class="oa-result"><b>' + lic("user-check") + ' Μιλάς εσύ τώρα</b>Ο γραμματέας σταμάτησε για αυτόν τον πελάτη. ' +
        'Οι υπόλοιποι πελάτες εξυπηρετούνται κανονικά.</div>' +
        '<label class="oa-label" for="oaOwnerText">Το μήνυμά σου</label>' +
        '<input class="oa-input" id="oaOwnerText" type="text" autocomplete="off" ' +
        'placeholder="π.χ. Φυσικά, το τραπέζι στο παράθυρο είναι δικό σας. Χρόνια πολλά!" />' +
        '<div class="oa-row"><button type="button" class="oa-bigbtn yes" id="oaOwnerSend">Αποστολή</button>' +
        '<button type="button" class="oa-bigbtn ghost" id="oaGiveBack">Επιστροφή στον γραμματέα</button></div>';
    }
    oaStage().innerHTML = h;
    var take = document.getElementById("oaTake");
    if (take) take.addEventListener("click", function(){
      OA.takeover = true;
      notify("Η ιδιοκτήτρια πήρε συνομιλία πελάτη από τον γραμματέα.", false);
      oaRender();
    });
    var send = document.getElementById("oaOwnerSend");
    if (send) send.addEventListener("click", function(){
      var v = document.getElementById("oaOwnerText").value.trim();
      if (v) { OA.ownerMsgs.push(v); if(window.sendChannelReply)window.sendChannelReply("WhatsApp",v); oaRender(); }
    });
    var back = document.getElementById("oaGiveBack");
    if (back) back.addEventListener("click", function(){
      OA.takeover = false;
      notify("Η συνομιλία επέστρεψε στον γραμματέα.", false);
      oaRender();
    });
  },

  pause: function(){
    var h = '<h3>' + lic("pause") + ' Προσωρινή παύση γραμματέα</h3>' +
      '<p class="lead">Γέμισε το μαγαζί από εκδήλωση ή θέλει μια ήσυχη βραδιά; Ένας διακόπτης και ' +
      'ο γραμματέας σταματάει να κλείνει κρατήσεις, μέχρι να τον ξανανοίξει.</p>' +
      '<div class="oa-switch"><div class="txt"><b>' +
      (OA.paused ? lic("pause") + " Ο γραμματέας είναι σταματημένος" : lic("play") + " Ο γραμματέας δουλεύει") + '</b><small>' +
      (OA.paused ? "Δεν κλείνει νέες κρατήσεις. Κάθε μήνυμα πελάτη έρχεται σαν ειδοποίηση στην ιδιοκτήτρια."
                 : "Απαντάει WhatsApp και τηλέφωνο, κλείνει κρατήσεις, στέλνει υπενθυμίσεις.") +
      '</small></div>' +
      '<button type="button" class="oa-toggle' + (OA.paused ? " paused" : "") + '" id="oaToggle" ' +
      'aria-label="' + (OA.paused ? "Επανεκκίνηση γραμματέα" : "Παύση γραμματέα") + '"></button></div>' +
      '<div class="oa-msg"><b>Πελάτης</b>Καλησπέρα, έχετε τραπέζι απόψε για 4 άτομα;</div>' +
      '<div class="oa-msg ai"><b>Γραμματέας</b>' +
      (OA.paused
        ? "Καλησπέρα! Απόψε δεχόμαστε μόνο με τηλεφωνική επιβεβαίωση. Σας συνδέω με το μαγαζί — θα σας απαντήσουμε αμέσως."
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
