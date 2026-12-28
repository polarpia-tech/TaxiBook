
"use strict";
var $ = function(id){ return document.getElementById(id); };
function lic(n){ return '<svg class="lic" aria-hidden="true"><use href="#i-' + n + '"></use></svg>'; }
var chatEl = $("chat"), inputEl = $("input");

/* ---------- sound ---------- */
var audioCtx = null, soundOn = false;
$("soundBtn").addEventListener("click", function(){
  if (!audioCtx) { try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch(e){} }
  if (audioCtx && audioCtx.state === "suspended") audioCtx.resume();
  soundOn = !soundOn;
  this.classList.toggle("on", soundOn);
  /* label and width never change, so the top bar cannot overflow;
     the gold colour + aria-pressed carry the on/off state */
  this.setAttribute("aria-pressed", soundOn ? "true" : "false");
  this.title = soundOn ? "Ήχος ειδοποιήσεων: ενεργός" : "Ήχος ειδοποιήσεων";
  if (soundOn) chime(false); else stopApprovalAlert();
});
var alertTimer=null, alertNodes=[];
function stopApprovalAlert(){
  if(alertTimer){clearInterval(alertTimer);alertTimer=null;}
  alertNodes.forEach(function(n){try{n.stop();}catch(e){}});alertNodes=[];
}
window.stopApprovalAlert=stopApprovalAlert;
function alertTone(freq,start,dur,gainVal){
  var o=audioCtx.createOscillator(),g=audioCtx.createGain(),comp=audioCtx.createDynamicsCompressor();
  o.type="triangle";o.frequency.value=freq;
  g.gain.setValueAtTime(0.0001,start);
  g.gain.exponentialRampToValueAtTime(gainVal,start+0.03);
  g.gain.setValueAtTime(gainVal,start+dur-0.08);
  g.gain.exponentialRampToValueAtTime(0.0001,start+dur);
  o.connect(g);g.connect(comp);comp.connect(audioCtx.destination);
  o.start(start);o.stop(start+dur+0.05);alertNodes.push(o);
}
function playAlert(important){
  if(!soundOn||!audioCtx)return;
  if(audioCtx.state==="suspended")audioCtx.resume();
  var t=audioCtx.currentTime+0.02;
  if(important){
    [880,1174,880,1318].forEach(function(f,i){alertTone(f,t+i*0.34,0.30,0.55);});
  }else{
    [784,1046,1318].forEach(function(f,i){alertTone(f,t+i*0.42,0.38,0.48);});
  }
  if(navigator.vibrate)navigator.vibrate(important?[220,90,220,90,320]:[180,80,240]);
}
function chime(important){
  if(!soundOn||!audioCtx)return;
  stopApprovalAlert();
  playAlert(important);
  if(important){
    var repeats=0;
    alertTimer=setInterval(function(){
      repeats++;
      if(repeats>=12){stopApprovalAlert();return;}
      playAlert(true);
    },1700);
  }
}
window.testAlertSound=function(){
  if(!audioCtx){try{audioCtx=new (window.AudioContext||window.webkitAudioContext)();}catch(e){}}
  if(!soundOn){var b=$("soundBtn");if(b)b.click();return;}
  chime(true);
};

/* ---------- owner screen state ---------- */
var reservations = [
  {day:"Σήμερα", time:"18:00", name:"Familie Schneider", persons:2, note:"", status:"ok"},
  {day:"Σήμερα", time:"19:00", name:"Γ. Παπαδόπουλος", persons:4, note:"", status:"ok"},
  {day:"Σήμερα", time:"20:00", name:"M. Hoffmann", persons:6, note:"Αλλεργία: ξηροί καρποί", status:"imp"},
  {day:"Σήμερα", time:"19:30", name:"Οικογένεια Γεωργίου", persons:12, note:"Lounge · γενέθλια · μενού μοιράσματος και τούρτα", status:"wait"},
  {day:"Σήμερα", time:"20:30", name:"K. Wagner", persons:2, note:"Ήσυχο τραπέζι", status:"ok"}
];
var notifCount = 0;
function resRow(r, i, showApprove){
  var div = document.createElement("div");
  div.className = "res";
  var badge = r.status === "wait" ? '<span class="badge wait">Για έγκριση</span>'
    : r.status === "imp" ? '<span class="badge-stack"><span class="badge ok">Επιβεβαιωμένη</span><span class="badge imp">Προσοχή</span></span>'
    : '<span class="badge ok">Επιβεβαιωμένη</span>';
  div.innerHTML = '<div class="time">' + r.time + '</div>' +
    '<div class="who"><b></b><small></small>' +
    (showApprove && r.status === "wait" ? '<div class="approve"><button type="button" class="yes">' + lic("check") + ' Έγκριση</button><button type="button" class="no">' + lic("x") + ' Απόρριψη</button></div>' : "") +
    '</div>' + badge;
  div.querySelector("b").textContent = r.name + " · " + r.persons + " άτομα";
  div.querySelector("small").textContent = r.day + (r.channel ? " · " + r.channel : "") + (r.note ? " — " + r.note : "");
  if (showApprove && r.status === "wait") {
    div.querySelector(".yes").addEventListener("click", function(){
      if (r._approving) return;
      r._approving = true;
      div.classList.add("approved-now");
      div.setAttribute("aria-live", "polite");
      var approveBox = div.querySelector(".approve");
      if (approveBox) approveBox.innerHTML = '<span class="approved-note">' + lic("check-circle") +
        ' Εγκρίθηκε — πάει στις Κρατήσεις…</span>';
      var badgeNow = div.querySelector(".badge");
      if (badgeNow) { badgeNow.className = "badge ok"; badgeNow.textContent = "Εγκρίθηκε"; }
      setTimeout(function(){
        r.status = r.important ? "imp" : "ok";
        r.hideFromNext = true;
        delete r._approving;
        var idx = reservations.indexOf(r);
        renderRes(idx);
        notify("Εγκρίθηκε: " + r.name + ", " + r.day + " " + r.time + ", " + r.persons + " άτομα.", false);
        addMsg("sys", "Η ιδιοκτήτρια ενέκρινε την κράτηση " + r.name + " (" + r.day + " " + r.time + ")");
        if (window.openOwnerTab) window.openOwnerTab("bookings");
        var highlighted = document.querySelector("#resList .res.new");
        if (highlighted) highlighted.scrollIntoView({block:"center", behavior:"smooth"});
      }, 2000);
    });
    div.querySelector(".no").addEventListener("click", function(){
      reservations.splice(i, 1);
      renderRes(-1);
      notify("Απορρίφθηκε η αίτηση: " + r.name + ", " + r.day + " " + r.time + ".", false);
      addMsg("sys", "Η κράτηση " + r.name + " δεν εγκρίθηκε — ο γραμματέας θα ενημερώσει τον πελάτη.");
    });
  }
  return div;
}
/* Live expected occupancy, main room only: official main-room capacity 62.
   Lounge (26) is separate and is NOT added as blind 88 bookable capacity.
   Demo bookable denominator = 62 until owner confirms table layout. */
var OCC_CAP = 62, occLastPct = null;
function occMins(t){ var p = t.split(":"); return (+p[0]) * 60 + (+p[1]); }
function occFmt(min){ return ("0" + Math.floor(min / 60)).slice(-2) + ":" + ("0" + (min % 60)).slice(-2); }
function occAt(min, dur){
  var conf = 0, pend = 0;
  reservations.forEach(function(r){
    if (r.day !== "Σήμερα") return;
    var s = occMins(r.time);
    if (min >= s && min < s + dur) {
      if (r.status === "wait") pend += r.persons; else conf += r.persons;
    }
  });
  return {conf:conf, pend:pend, total:conf + pend};
}
function renderOccupancy(){
  var card = $("occCard"); if (!card) return;
  var now = new Date(), dow = now.getDay();
  var dur = (dow === 0 || dow === 6) ? 150 : 120;
  var nowMin = now.getHours() * 60 + now.getMinutes(), demo = false;
  var openMin = dow === 0 ? 14 * 60 : 17 * 60;
  if (dow === 2 || nowMin < openMin || nowMin >= 23 * 60) { nowMin = 20 * 60; demo = true; }
  var cur = occAt(nowMin, dur), nxt = occAt(nowMin + 60, dur);
  var pct = Math.round(cur.total / OCC_CAP * 100);
  var confPct = Math.round(cur.conf / OCC_CAP * 100);
  var pendPct = Math.round(cur.pend / OCC_CAP * 100);
  var freeTables = Math.max(0, OCC_CAP - cur.total);
  $("occPct").textContent = pct + "%";
  $("occFree").textContent = "ελεύθερες ~" + freeTables + " θέσεις κύριας αίθουσας";
  $("occNow").textContent = dow === 2 ? "Τρίτη κλειστά · demo" : "Τώρα " + occFmt(nowMin) + (demo ? " · demo" : "");
  $("occConf").style.width = Math.min(100, cur.conf / OCC_CAP * 100) + "%";
  $("occPend").style.width = Math.min(100 - Math.min(100, cur.conf / OCC_CAP * 100),
    cur.pend / OCC_CAP * 100) + "%";
  $("occBar").setAttribute("aria-label", "Αναμενόμενη πληρότητα τώρα " + pct +
    " τοις εκατό: επιβεβαιωμένες " + confPct + " τοις εκατό, για έγκριση " + pendPct + " τοις εκατό");
  $("occBreak").innerHTML = cur.pend
    ? "Επιβεβ. <b>" + confPct + "%</b> · έγκριση <b>" + pendPct + "%</b>"
    : "Όλες επιβεβαιωμένες";
  $("occNext").innerHTML = "Επόμενη " + occFmt(nowMin + 60) + " · <b>" +
    Math.round(nxt.total / OCC_CAP * 100) + "%</b>";
  var chart = $("occChart"), html = "", aria = [];
  if (!chart) { occLastPct = pct; return; }
  for (var slot = openMin; slot <= 22 * 60 + 30; slot += 30) {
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
  if (occLastPct !== null && occLastPct !== pct) {
    card.classList.remove("flash"); void card.offsetWidth; card.classList.add("flash");
  }
  occLastPct = pct;
}
function renderRes(highlightIdx){
  var today = [], pendingCount = 0, confirmedToday = 0, personsToday = 0;
  reservations.forEach(function(r, i){
    if (r.status === "wait") pendingCount++;
    if (r.day === "Σήμερα") {
      today.push({r:r, i:i});
      if (r.status !== "wait") { confirmedToday++; personsToday += r.persons; }
    }
  });
  today.sort(function(a, b){ return a.r.time < b.r.time ? -1 : 1; });

  var tl = $("todayList");
  if (tl) {
    tl.innerHTML = "";
    var nowD = new Date(), nowM = nowD.getHours() * 60 + nowD.getMinutes();
    var next = null;
    today.forEach(function(x){
      if (!next && x.r.status === "wait") next = x;
    });
    var nextBlock = tl.closest(".next-block");
    if (next) {
      if (nextBlock) nextBlock.hidden = false;
      tl.appendChild(resRow(next.r, next.i, false));
    } else if (nextBlock) {
      nextBlock.hidden = true;
    }
  }
  var summary = $("todaySummary");
  if (summary) {
    var allPersons = today.reduce(function(n,x){ return n + x.r.persons; }, 0);
    var pendingToday = today.filter(function(x){ return x.r.status === "wait"; }).length;
    summary.textContent = "Σήμερα: " + today.length + (today.length === 1 ? " κράτηση" : " κρατήσεις") +
      " · " + allPersons + " άτομα" +
      (pendingToday ? " · " + pendingToday + " για έγκριση" : " · καμία για έγκριση");
  }
  var banner = $("approvalBanner");
  if (banner) {
    banner.hidden = pendingCount === 0;
    if (pendingCount) $("approvalBannerText").textContent =
      pendingCount === 1 ? "1 ομάδα περιμένει έγκριση" : pendingCount + " ομάδες περιμένουν έγκριση";
  }
  var list = $("resList");
  if (list) {
    list.innerHTML = "";
    reservations.forEach(function(r, i){
      var row = resRow(r, i, false);
      if (i === highlightIdx) row.classList.add("new");
      list.appendChild(row);
    });
  }
  var ap = $("approvalsList");
  if (ap) {
    ap.innerHTML = "";
    var any = false;
    reservations.forEach(function(r, i){
      if (r.status !== "wait") return;
      any = true;
      ap.appendChild(resRow(r, i, true));
    });
    if (!any) ap.innerHTML = '<div class="oa-result"><b>' + lic("check-circle") + ' Τίποτα δεν περιμένει</b>' +
      'Όταν έρθει ομάδα 9+ ατόμων, θα εμφανιστεί εδώ για έγκριση με ένα πάτημα.</div>';
  }
  if ($("totRes")) $("totRes").textContent = confirmedToday;
  if ($("totPersons")) $("totPersons").textContent = personsToday;
  if ($("totPending")) $("totPending").textContent = pendingCount;
  var badgeEl = $("approvalsBadge");
  if (badgeEl) { badgeEl.textContent = pendingCount; badgeEl.hidden = pendingCount === 0; }
  var qa = $("quickApprovals");
  if (qa) qa.innerHTML = lic("users") + (pendingCount ? "Εγκρίσεις (" + pendingCount + ")" : "Εγκρίσεις");
  renderOccupancy();
}
function notify(text, important){
  notifCount++;
  var box = $("notifList");
  if (notifCount === 1) box.innerHTML = "";
  var div = document.createElement("div");
  div.className = "notif" + (important ? " imp" : "");
  var now = new Date();
  var hh = ("0" + now.getHours()).slice(-2), mm = ("0" + now.getMinutes()).slice(-2);
  div.innerHTML = '<span class="nic">' + lic(important ? "alert" : "bell") + '</span><span><span class="nt"></span><small>' +
    hh + ":" + mm + (important ? " · σημαντικό — πάει και στο κινητό της ιδιοκτήτριας" : " · οθόνη μπαρ") + '</small></span>';
  div.querySelector(".nt").textContent = text;
  box.insertBefore(div, box.firstChild);
  var tn = document.getElementById("todayNotif"); if (tn) tn.textContent = text;
  chime(important);
}
function addReservation(r){
  reservations.push(r);
  renderRes(reservations.length - 1);
  var important = r.status === "wait" || r.status === "imp";
  var label = r.status === "wait" ? "Αίτηση ομάδας για έγκριση: "
    : r.status === "imp" ? "Νέα κράτηση με σημείωση προσοχής: " : "Νέα κράτηση: ";
  notify(label + (r.channel ? "[" + r.channel + "] " : "") + r.name + ", " + r.day + " " + r.time + ", " + r.persons + " άτομα" +
    (r.note ? " (" + r.note + ")" : "") + ".", important);
}
function tickClock(){
  var now = new Date();
  $("clock").textContent = ("0" + now.getHours()).slice(-2) + ":" + ("0" + now.getMinutes()).slice(-2);
  renderOccupancy();
}
tickClock(); setInterval(tickClock, 20000);
renderRes(-1);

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
  requestAnimationFrame(function(){div.scrollIntoView({block:"end",behavior:"smooth"});});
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
