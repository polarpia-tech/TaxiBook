
"use strict";
/* ---------- live status bar + charts ---------- */
(function(){
  var bar = document.getElementById("livebar");
  var statusEl = document.getElementById("lbStatus");
  var resEl = document.getElementById("lbRes");
  var callsEl = document.getElementById("lbCalls");
  var respEl = document.getElementById("lbResp");
  function todayCount(){return window.AlazaniTotals?window.AlazaniTotals().todayTotal:reservations.filter(function(r){return (r.date||window.AlazaniDates.today)===window.AlazaniDates.today&&r.status!=="cancelled"&&r.status!=="noshow";}).length;} var resToday=todayCount();
  var callsToday = 0;
  var paused = false, eventUntil = 0, idleIdx = 0;
  var IDLE = [
    "Προσομοίωση — WhatsApp demo",
    "Προσομοίωση — έλεγχος τραπεζιών…",
    "Προσομοίωση — καμία πραγματική σύνδεση",
    "Demo: υπενθυμίσεις/αναμονή = επόμενη φάση"
  ];
  var miniEl = document.getElementById("lbResMini");
  var detailEl = document.getElementById("lbDetailStatus");
  var toggleBtn = document.getElementById("lbToggle");
  function setLivebarOpen(open){
    bar.classList.toggle("open", !!open);
    toggleBtn.setAttribute("aria-expanded", open ? "true" : "false");
  }
  window.livebarOpen = function(){ return bar.classList.contains("open"); };
  window.closeLivebar = function(){ setLivebarOpen(false); };
  toggleBtn.addEventListener("click", function(){
    var opening = !bar.classList.contains("open");
    setLivebarOpen(opening);
    if (opening) {
      /* Details now expand in flow; bring the whole bar above the
         floating tab capsule so nothing is hidden behind it. */
      requestAnimationFrame(function(){
        bar.scrollIntoView({block:"end", behavior:"auto"});
      });
    }
  });
  document.addEventListener("keydown", function(e){
    if (e.key === "Escape" && bar.classList.contains("open")) setLivebarOpen(false);
  });
  new MutationObserver(function(){ detailEl.textContent = statusEl.textContent; })
    .observe(statusEl, {childList:true, characterData:true, subtree:true});
  function setCounter(el, val){
    el.textContent = val;
    el.classList.remove("bump");
    void el.offsetWidth;
    el.classList.add("bump");
  }
  resEl.textContent = resToday;
  miniEl.textContent = resToday;
  callsEl.textContent = callsToday;
  respEl.textContent = "—";
  function showEvent(text, holdMs){
    statusEl.textContent = text;
    eventUntil = Date.now() + (holdMs || 6500);
    bar.classList.add("event");
    setTimeout(function(){
      if (Date.now() >= eventUntil - 50) bar.classList.remove("event");
    }, holdMs || 6500);
  }
  setInterval(function(){
    if (paused || Date.now() < eventUntil) return;
    idleIdx = (idleIdx + 1) % IDLE.length;
    statusEl.textContent = IDLE[idleIdx];
  }, 4500);

  /* new reservation from chat / scene / owner approval / manual entry */
  var origAdd = addReservation;
  addReservation = function(r, opts){
    var result = origAdd(r, opts);
    if (result && result.ok === false) return result; /* validated-out: no counter/event */
    if (reservations.indexOf(r) === -1) return result;
    resToday=todayCount();
    setCounter(resEl, resToday);
    miniEl.textContent = resToday;
    if (r.channel === "Κλήση" || /κλήση|Τηλεφωνική/.test(r.note || "")) {
      callsToday++;
      setCounter(callsEl, callsToday);
    }
    var label = r.status === "wait" ? "Αίτηση ομάδας για έγκριση: "
      : r.status === "imp" ? "Νέα κράτηση με σημείωση προσοχής: "
      : "Νέα κράτηση μπήκε στη λίστα: ";
    showEvent(label + r.name + ", " + (r.date?dateLabel(r.date):r.day) + " " + r.time + ", " + r.persons + " άτομα");
    return result;
  };
  /* Cancel / no-show / undo / approve change today's total too. */
  window.addEventListener("alazani:totals", function(e){
    if (!e.detail) return;
    resToday = e.detail.todayTotal;
    resEl.textContent = resToday;
    miniEl.textContent = resToday;
  });

  /* approvals / rejections / pause from the owner screen */
  var origNotify = notify;
  notify = function(text, important){
    origNotify(text, important);
    if (/σταμάτησε προσωρινά/.test(text)) {
      paused = true;
      bar.classList.add("paused");
      bar.classList.remove("event");
      statusEl.textContent = "Γραμματέας σε παύση — μήνυμα αναμονής στον πελάτη, ειδοποίηση στην ιδιοκτήτρια";
      eventUntil = Date.now() + 86400000;
    } else if (/ξαναδουλεύει/.test(text)) {
      paused = false;
      bar.classList.remove("paused");
      showEvent("Ο γραμματέας ξαναδουλεύει • Προσομοίωση WhatsApp demo");
    } else if (/^Εγκρίθηκε/.test(text)) {
      showEvent(text + " — ο πελάτης ενημερώθηκε");
    } else if (/^Απορρίφθηκε/.test(text)) {
      showEvent(text + " — ο γραμματέας ενημερώνει τον πελάτη");
    } else if (important) {
      /* Pause / takeover / complaint alerts stay visible on the livebar,
         without clearing the paused state. */
      statusEl.textContent = text;
      eventUntil = Date.now() + 12000;
      bar.classList.add("event");
    }
  };
  function syncPaused(){
    var isPaused = !!(window.OAState && window.OAState.paused) ||
      (typeof OA !== "undefined" && OA.paused);
    if (isPaused && !paused) {
      paused = true;
      bar.classList.add("paused");
      statusEl.textContent = "Γραμματέας σε παύση — μήνυμα αναμονής στον πελάτη, ειδοποίηση στην ιδιοκτήτρια";
      eventUntil = Date.now() + 86400000;
    } else if (!isPaused && paused) {
      paused = false;
      bar.classList.remove("paused");
      showEvent("Ο γραμματέας ξαναδουλεύει • Προσομοίωση WhatsApp demo");
    }
  }
  window.addEventListener("oa-state-change", syncPaused);
  syncPaused();

  /* customer writing in the demo chat */
  var origHandle = handleUserText;
  handleUserText = function(text, speakBack, opts){
    if (text && text.trim() && !paused) {
      showEvent(speakBack ? "Προσομοίωση κλήσης — ο γραμματέας απαντάει στον πελάτη…"
                          : "Προσομοίωση μηνύματος πελάτη — ο γραμματέας απαντάει…", 2600);
    }
    return origHandle(text, speakBack, opts || (speakBack ? {channel:"Κλήση"} : opts));
  };

  /* simulated call started from the customer call screen */
  var callStartBtn = document.getElementById("callStart");
  var callCounted = false;
  if (callStartBtn) callStartBtn.addEventListener("click", function(){
    if (callCounted) return; /* one count per call, not per click */
    callCounted = true;
    callsToday++;
    setCounter(callsEl, callsToday);
    showEvent("Προσομοίωση κλήσης — ο γραμματέας μιλάει με πελάτη…", 5000);
  });
  var callEndBtn = document.getElementById("callEnd");
  if (callEndBtn) callEndBtn.addEventListener("click", function(){ callCounted = false; });

  /* charts animate in + KPI count-up */
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function countUp(el){
    var target = +el.getAttribute("data-count");
    if (reduced) { el.textContent = target; return; }
    var start = null;
    function frame(ts){
      if (!start) start = ts;
      var p = Math.min(1, (ts - start) / 1100);
      el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }
  var io = ("IntersectionObserver" in window) ? new IntersectionObserver(function(entries){
    entries.forEach(function(e){
      if (!e.isIntersecting) return;
      e.target.classList.add("in");
      e.target.querySelectorAll("[data-count]").forEach(countUp);
      io.unobserve(e.target);
    });
  }, {threshold: 0.25}) : null;
  document.querySelectorAll(".chart, .kpis").forEach(function(el){
    if (io) io.observe(el);
    else { el.classList.add("in"); el.querySelectorAll("[data-count]").forEach(countUp); }
  });
})();
