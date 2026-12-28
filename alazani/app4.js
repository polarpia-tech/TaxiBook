
"use strict";
/* ---------- live status bar + charts ---------- */
(function(){
  var bar = document.getElementById("livebar");
  var statusEl = document.getElementById("lbStatus");
  var resEl = document.getElementById("lbRes");
  var callsEl = document.getElementById("lbCalls");
  var respEl = document.getElementById("lbResp");
  var resToday = reservations.filter(function(r){ return (r.date||window.AlazaniDates.today)===window.AlazaniDates.today; }).length;
  var callsToday = 0;
  var paused = false, eventUntil = 0, idleIdx = 0;
  var IDLE = [
    "Ακούει WhatsApp",
    "Έλεγχος τραπεζιών…",
    "Λίστα αναμονής…",
    "Υπενθυμίσεις ενεργές"
  ];
  var miniEl = document.getElementById("lbResMini");
  var detailEl = document.getElementById("lbDetailStatus");
  var toggleBtn = document.getElementById("lbToggle");
  toggleBtn.addEventListener("click", function(){
    var open = bar.classList.toggle("open");
    toggleBtn.setAttribute("aria-expanded", open ? "true" : "false");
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
  addReservation = function(r){
    origAdd(r);
    resToday = reservations.filter(function(x){return (x.date||window.AlazaniDates.today)===window.AlazaniDates.today;}).length;
    setCounter(resEl, resToday);
    miniEl.textContent = resToday;
    if (/κλήση|Τηλεφωνική/.test(r.note || "")) {
      callsToday++;
      setCounter(callsEl, callsToday);
    }
    var label = r.status === "wait" ? "Αίτηση ομάδας για έγκριση: "
      : r.status === "imp" ? "Νέα κράτηση με σημείωση προσοχής: "
      : "Νέα κράτηση μπήκε στη λίστα: ";
    showEvent(label + r.name + ", " + (r.date?dateLabel(r.date):r.day) + " " + r.time + ", " + r.persons + " άτομα");
  };

  /* approvals / rejections / pause from the owner screen */
  var origNotify = notify;
  notify = function(text, important){
    origNotify(text, important);
    if (/σταμάτησε προσωρινά/.test(text)) {
      paused = true;
      bar.classList.add("paused");
      bar.classList.remove("event");
      statusEl.textContent = "Γραμματέας σε παύση από την ιδιοκτήτρια — τα μηνύματα πάνε σε εκείνη";
      eventUntil = Date.now() + 86400000;
    } else if (/ξαναδουλεύει/.test(text)) {
      paused = false;
      bar.classList.remove("paused");
      showEvent("Ο γραμματέας ξαναδουλεύει • Ακούει WhatsApp και τηλέφωνο");
    } else if (/^Εγκρίθηκε/.test(text)) {
      showEvent(text + " — ο πελάτης ενημερώθηκε");
    } else if (/^Απορρίφθηκε/.test(text)) {
      showEvent(text + " — ο γραμματέας ενημερώνει τον πελάτη");
    }
  };

  /* customer writing in the demo chat */
  var origHandle = handleUserText;
  handleUserText = function(text, speakBack){
    if (text && text.trim() && !paused) {
      showEvent(speakBack ? "Κλήση σε εξέλιξη — ο γραμματέας απαντάει στον πελάτη…"
                          : "Μήνυμα πελάτη — ο γραμματέας απαντάει…", 2600);
    }
    return origHandle(text, speakBack);
  };

  /* voice call started from the mic button */
  document.getElementById("micBtn").addEventListener("click", function(){
    if (this.classList.contains("live")) {
      callsToday++;
      setCounter(callsEl, callsToday);
      showEvent("Κλήση σε εξέλιξη — ο γραμματέας μιλάει με πελάτη…", 5000);
    }
  });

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
