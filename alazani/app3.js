"use strict";
/* ---------- separate screens: owner app + presentation mode ---------- */
(function(){
  var TITLES = {bookings:"Κρατήσεις", manual:"Νέα κράτηση", approvals:"Εγκρίσεις",
    more:"Άλλα", orders:"Παραγγελίες", assistant:"Γραμματέας", charts:"Γραφήματα παραδείγματος",
    report:"Αναφορά", notifs:"Ειδοποιήσεις", closeDay:"Κλείσιμο ημερομηνίας", hours:"Ωράριο ημέρας",
    takeover:"Συνομιλία", pause:"Παύση"};
  var PARENT = {bookings:"bookings", manual:"bookings", approvals:"approvals",
    more:"more", orders:"orders", assistant:"bookings", charts:"more", report:"more", notifs:"more",
    closeDay:"more", hours:"more", takeover:"more", pause:"more"};
  var OA_SCREENS = {report:1, closeDay:1, hours:1, takeover:1, pause:1};
  var stack = ["bookings"];
  var chartsDone = false;
  var currentScreen = "bookings";

  /* v72: the owner top bar scrolls away 1:1 with the active panel.
     Customer mode keeps its normal sticky top bar. */
  var topbar = document.querySelector(".topbar");
  function syncOwnerTopbar(){
    if (!topbar) return;
    if (document.body.getAttribute("data-mode") !== "owner") {
      document.body.style.removeProperty("--owner-topbar-shift");
      topbar.classList.remove("topbar-away");
      if ("inert" in topbar) topbar.inert = false;
      return;
    }
    var panel = document.querySelector('.app-panel[data-panel="'+currentScreen+'"]');
    var height = topbar.offsetHeight || 48;
    var shift = panel ? -Math.min(height, Math.max(0, panel.scrollTop || 0)) : 0;
    document.body.style.setProperty("--owner-topbar-shift", shift + "px");
    var away = shift <= -(height - 1);
    topbar.classList.toggle("topbar-away", away);
    if ("inert" in topbar) topbar.inert = away;
  }
  document.addEventListener("scroll", function(e){
    if (e.target && e.target.classList && e.target.classList.contains("app-panel")) {
      syncOwnerTopbar();
    }
  }, {passive:true, capture:true});
  window.addEventListener("resize", syncOwnerTopbar, {passive:true});
  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", syncOwnerTopbar, {passive:true});
  }

  /* Floating bars step aside while an owner field is being edited, so the
     phone keyboard never leaves the field or its actions covered. */
  function ownerEditable(el){
    if (!el || document.body.getAttribute("data-mode") !== "owner") return false;
    if (el.isContentEditable) return true;
    if (el.tagName === "TEXTAREA" || el.tagName === "SELECT") return true;
    if (el.tagName !== "INPUT") return false;
    return /^(text|search|email|tel|url|password|number|date|time|datetime-local|month|week)$/.test(el.type || "text");
  }
  document.addEventListener("focusin", function(e){
    document.body.classList.toggle("owner-keyboard", ownerEditable(e.target));
  });
  document.addEventListener("focusout", function(){
    setTimeout(function(){
      document.body.classList.toggle("owner-keyboard", ownerEditable(document.activeElement));
    }, 0);
  });
  var idleTimer = null;
  var IDLE_RETURN_MS = 20000;

  function visibleDraft(){
    var panel = document.querySelector('.app-panel[data-panel="'+currentScreen+'"]');
    if (!panel) return false;
    var fields = panel.querySelectorAll("input, textarea, select");
    for (var i=0;i<fields.length;i++) {
      var f = fields[i];
      if (f.type === "date" || f.type === "search") { if (f.value && f.id !== "manualDate") return true; continue; }
      if (f.tagName === "SELECT") continue;
      if (f.value && f.value.trim()) return true;
    }
    return false;
  }
  function idleBlocked(){
    if (document.body.getAttribute("data-mode") !== "owner" || !window.ownerUnlocked) return true;
    if (currentScreen === "bookings" || currentScreen === "assistant" ||
        currentScreen === "manual" || currentScreen === "orders") return true;
    var pin = document.getElementById("pinLock");
    var install = document.getElementById("installSheet");
    if ((pin && !pin.hidden) || (install && !install.hidden)) return true;
    var active = document.activeElement;
    if (active && /^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName)) return true;
    if (active && active.isContentEditable) return true;
    if (document.querySelector("[data-oa-confirm]")) return true;
    if (document.querySelector(".res-edit")) return true;
    var busyIds = ["supplierForm","orderPreview","pinChangeForm","assistantConfirm","bookingEditForm"];
    for (var i = 0; i < busyIds.length; i++) {
      var el = document.getElementById(busyIds[i]);
      if (el && !el.hidden) return true;
    }
    if (visibleDraft()) return true;
    if (window.OAState && window.OAState.takeover && currentScreen === "takeover") return true;
    if (document.querySelector(".res.approved-now")) return true;
    var callEnd = document.getElementById("callEnd");
    if (callEnd && !callEnd.hidden && !callEnd.disabled) return true;
    return false;
  }
  function scheduleIdleReturn(){
    if (idleTimer) clearTimeout(idleTimer);
    idleTimer = null;
    if (document.body.getAttribute("data-mode") !== "owner" || !window.ownerUnlocked ||
        currentScreen === "bookings") return;
    idleTimer = setTimeout(function(){
      idleTimer = null;
      if (idleBlocked()) { scheduleIdleReturn(); return; }
      goTab("bookings");
    }, IDLE_RETURN_MS);
  }
  ["pointerdown","touchstart","wheel","keydown","input","focusin"].forEach(function(type){
    document.addEventListener(type, scheduleIdleReturn, {passive:true});
  });
  document.addEventListener("scroll", scheduleIdleReturn, {passive:true, capture:true});

  function renderCharts(){
    if (chartsDone) return;
    chartsDone = true;
    var tpl = document.getElementById("chartsTpl");
    var stage = document.getElementById("chartsStage");
    if (!tpl || !stage) return;
    stage.innerHTML = tpl.innerHTML;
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
    function reveal(el){
      el.classList.add("in");
      el.querySelectorAll("[data-count]").forEach(countUp);
    }
    var cards = stage.querySelectorAll(".kpis, .chart");
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function(entries){
        entries.forEach(function(e){
          if (!e.isIntersecting) return;
          reveal(e.target);
          io.unobserve(e.target);
        });
      }, {root: stage, threshold: 0.18});
      cards.forEach(function(el){ io.observe(el); });
    } else cards.forEach(reveal);
  }

  function show(id){
    currentScreen = id;
    document.querySelectorAll(".app-panel").forEach(function(pn){
      pn.hidden = pn.getAttribute("data-panel") !== id;
      if (!pn.hidden) pn.scrollTop = 0;
    });
    document.querySelectorAll(".tabbar .tab").forEach(function(t){
      var on = t.getAttribute("data-tab") === PARENT[id];
      t.classList.toggle("on", on);
      t.setAttribute("aria-selected", on ? "true" : "false");
    });
    var title = document.getElementById("appScreenTitle");
    if (title) title.textContent = TITLES[id] || "";
    if (id === "charts") renderCharts();
    if (["bookings","approvals","notifs","orders"].indexOf(id) > -1 && window.stopApprovalAlert) window.stopApprovalAlert();
    if (id === "notifs" && window.markNotifsSeen) window.markNotifsSeen();
    if (OA_SCREENS[id] && typeof OA !== "undefined") { OA.tab = id; oaRender(); }
    syncOwnerTopbar();
    scheduleIdleReturn();
  }
  function openScreen(id){
    if (stack[stack.length - 1] !== id) stack.push(id);
    show(id);
  }
  function goTab(id){ stack = [id]; show(id); }
  function goBack(){
    if (stack.length > 1) stack.pop();
    else if (currentScreen !== "bookings") stack = ["bookings"];
    show(stack[stack.length - 1]);
  }
  window.ownerGoBack = goBack;
  window.ownerCanGoBack = function(){ return stack.length > 1 || currentScreen !== "bookings"; };
  window.ownerCurrentScreen = function(){ return currentScreen; };

  function openPres(id){
    document.querySelectorAll(".pres-screen").forEach(function(sc){
      sc.hidden = sc.getAttribute("data-pres") !== id;
    });
    window.scrollTo(0, 0);
  }
  window.openPresScreen = openPres;

  /* mode: Ιδιοκτήτρια | Πελάτης — only one visible at a time.
     Customer entry always lands on the presentation home (not mid-chat),
     and locks the owner side. Sound button is hidden in customer mode (CSS). */
  function setMode(mode){
    if(window.onAppModeChange)window.onAppModeChange(mode);
    if(mode!=="customer"&&window.endChannelCall)window.endChannelCall("mode-change");
    if (mode !== "owner" && window.lockOwner) window.lockOwner(false);
    document.body.setAttribute("data-mode", mode);
    document.getElementById("ownerApp").hidden = mode !== "owner" || !window.ownerUnlocked;
    if (mode === "owner" && !window.ownerUnlocked && window.showOwnerLock) window.showOwnerLock();
    document.getElementById("presentation").hidden = mode === "owner";
    var bo = document.getElementById("modeOwner"), bp = document.getElementById("modePres");
    bo.classList.toggle("on", mode === "owner");
    bp.classList.toggle("on", mode === "customer");
    bo.setAttribute("aria-selected", mode === "owner" ? "true" : "false");
    bp.setAttribute("aria-selected", mode === "customer" ? "true" : "false");
    if (mode === "customer") openPres("home");
    if (mode === "owner" && window.ownerUnlocked) goTab("bookings");
    window.scrollTo(0, 0);
    syncOwnerTopbar();
    scheduleIdleReturn();
  }
  window.setAppMode = setMode;
  window.openOwnerScreen = function(id){
    if (id === "today") id = "bookings";
    if (["bookings","approvals","more"].indexOf(id) > -1) { setMode("owner"); goTab(id); return; }
    setMode("owner"); openScreen(id);
  };
  window.openOwnerTab = function(id){ if (id === "today") id = "bookings"; setMode("owner"); goTab(id); };
  /* Called by app8 on PIN unlock / lock so navigation resets cleanly. */
  window.onOwnerUnlocked = function(){
    document.body.setAttribute("data-mode", "owner");
    document.getElementById("presentation").hidden = true;
    document.getElementById("ownerApp").hidden = false;
    var bo = document.getElementById("modeOwner"), bp = document.getElementById("modePres");
    bo.classList.add("on"); bp.classList.remove("on");
    bo.setAttribute("aria-selected","true"); bp.setAttribute("aria-selected","false");
    goTab("bookings");
    syncOwnerTopbar();
  };
  window.onOwnerLocked = function(){
    stack = ["bookings"]; currentScreen = "bookings";
    document.body.classList.remove("owner-keyboard");
    syncOwnerTopbar();
    if (idleTimer) clearTimeout(idleTimer);
    var form = document.getElementById("pinChangeForm");
    if (form) form.hidden = true;
  };
  document.getElementById("modeOwner").addEventListener("click", function(){ setMode("owner"); });
  document.getElementById("modePres").addEventListener("click", function(){ setMode("customer"); });

  document.querySelectorAll(".tabbar .tab").forEach(function(t){
    t.addEventListener("click", function(){ goTab(t.getAttribute("data-tab")); });
  });
  document.querySelectorAll("[data-screen]").forEach(function(b){
    b.addEventListener("click", function(){
      openScreen(b.getAttribute("data-screen"));
    });
  });
  document.querySelectorAll("[data-back]").forEach(function(b){
    b.addEventListener("click", goBack);
  });
  document.querySelectorAll("[data-pres-open]").forEach(function(b){
    b.addEventListener("click", function(){ openPres(b.getAttribute("data-pres-open")); });
  });
  document.querySelectorAll("[data-pres-back]").forEach(function(b){
    b.addEventListener("click", function(){ openPres("home"); });
  });

  var days = ["Κυριακή","Δευτέρα","Τρίτη","Τετάρτη","Πέμπτη","Παρασκευή","Σάββατο"];
  var months = ["Ιανουαρίου","Φεβρουαρίου","Μαρτίου","Απριλίου","Μαΐου","Ιουνίου",
                "Ιουλίου","Αυγούστου","Σεπτεμβρίου","Οκτωβρίου","Νοεμβρίου","Δεκεμβρίου"];
  var now = new Date();
  var td = document.getElementById("todayDate");
  if (td) td.textContent = days[now.getDay()] + " " + now.getDate() + " " + months[now.getMonth()] + " " + now.getFullYear();

  /* manual reservation screen */
  var persons = 4;
  var pEl = document.getElementById("manualPersons");
  var addBtn = document.getElementById("manualAdd");
  var duplicateArmed = false;
  function disarmDuplicate(){
    duplicateArmed = false;
    addBtn.textContent = "Προσθήκη στη λίστα";
  }
  ["manualName","manualDate","manualTime","manualRoom","manualNote"].forEach(function(id){
    var el = document.getElementById(id);
    if (el) el.addEventListener("input", disarmDuplicate);
    if (el) el.addEventListener("change", disarmDuplicate);
  });
  function manualMaxPersons(){
    var roomEl = document.getElementById("manualRoom");
    var roomVal = roomEl ? roomEl.value : "";
    if (roomVal.indexOf("Lounge") === 0) return 26;
    return 62; /* main cap; terrace unknown — 62 is only a UI limit, owner confirms */
  }
  function syncManualPersons(){
    persons = Math.max(1, Math.min(manualMaxPersons(), persons));
    pEl.textContent = persons;
  }
  var manualRoomEl = document.getElementById("manualRoom");
  if (manualRoomEl) manualRoomEl.addEventListener("change", function(){
    syncManualPersons(); disarmDuplicate();
  });
  window.resetManualReservationForm = function(){
    ["manualName","manualNote"].forEach(function(id){
      var el = document.getElementById(id); if (el) el.value = "";
    });
    var md = document.getElementById("manualDate");
    if (md) md.value = window.AlazaniDates.today;
    persons = 4; syncManualPersons(); disarmDuplicate();
    var warn = document.getElementById("manualDone");
    if (warn) warn.hidden = true;
  };
  document.getElementById("manualMinus").addEventListener("click", function(){
    persons = Math.max(1, persons - 1); pEl.textContent = persons; disarmDuplicate();
  });
  document.getElementById("manualPlus").addEventListener("click", function(){
    persons = Math.min(manualMaxPersons(), persons + 1); pEl.textContent = persons; disarmDuplicate();
  });
  function normName(s){
    return String(s||"").trim().toLowerCase().normalize("NFD")
      .replace(/[\u0300-\u036f]/g,"").replace(/\s+/g," ");
  }
  addBtn.addEventListener("click", function(){
    if (addBtn.disabled) return;
    var name = document.getElementById("manualName").value.trim();
    var time = document.getElementById("manualTime").value;
    var dateIso = document.getElementById("manualDate") && document.getElementById("manualDate").value
      ? document.getElementById("manualDate").value : window.AlazaniDates.today;
    var dateObj = new Date(dateIso + "T12:00:00");
    var room = document.getElementById("manualRoom") ? document.getElementById("manualRoom").value : "Κύρια αίθουσα (62)";
    var note = document.getElementById("manualNote") ? document.getElementById("manualNote").value.trim() : "";
    var warn = document.getElementById("manualDone");
    function fail(text){ warn.hidden = false; warn.textContent = text; }
    if (!name) { fail("Βάλε όνομα πελάτη — χωρίς όνομα δεν μπαίνει κράτηση."); document.getElementById("manualName").focus(); return; }
    if (dateIso < window.AlazaniDates.today) {
      fail(dateLabel(dateIso) + " είναι στο παρελθόν. Διάλεξε σημερινή ή μελλοντική ημερομηνία."); return;
    }
    var dow = dateObj.getDay(), openH = dow === 0 ? 14 : 17;
    if (dow === 2) {
      fail(dateLabel(dateIso) + " Τρίτη το Alazani είναι κλειστά. Κανονική κράτηση δεν μπαίνει· κλειστή εκδήλωση μόνο κατόπιν συνεννόησης με την ιδιοκτήτρια.");
      return;
    }
    if (+time.slice(0,2) < openH) {
      fail(dateLabel(dateIso) + " ανοίγουμε στις " + openH + ":00. Διάλεξε ώρα από " + openH + ":00 και μετά."); return;
    }
    if (dateIso === window.AlazaniDates.today) {
      var nowD = new Date();
      if (occMins(time) <= nowD.getHours()*60 + nowD.getMinutes()) {
        fail("Αυτή η ώρα σήμερα πέρασε. Διάλεξε μεταγενέστερη ώρα."); return;
      }
      var st = window.OAState;
      if (st && st.hours && st.hours.date === dateIso && occMins(time) > st.hours.lastReservationMinutes) {
        fail("Σήμερα κλείνουμε " + st.hours.close + ", τελευταία κράτηση " + st.hours.lastReservation +
          ". Διάλεξε νωρίτερα ή άλλαξε το ωράριο ημέρας."); return;
      }
    }
    if (typeof OA !== "undefined" && OA.closed[dateIso]) {
      fail(dateLabel(dateIso) + " είναι κλειστά. Διάλεξε άλλη ημερομηνία."); return;
    }
    var roomKey = room.indexOf("Lounge") === 0 ? "lounge" : room.indexOf("Βεράντα") === 0 ? "terrace" : "main";
    var duplicate = (typeof reservations !== "undefined" ? reservations : []).filter(function(r){
      return (r.date||window.AlazaniDates.today) === dateIso && r.time === time &&
        normName(r.name) === normName(name) &&
        ["ok","imp","wait"].indexOf(r.status) !== -1;
    })[0];
    if (duplicate && !duplicateArmed) {
      duplicateArmed = true;
      addBtn.textContent = "Προσθήκη παρόλα αυτά";
      fail("Προσοχή, πιθανή διπλοκράτηση: υπάρχει ήδη «" + duplicate.name + "», " + dateLabel(dateIso) +
        " " + time + ", " + duplicate.persons + " άτομα. " +
        "Αν είναι δεύτερη, ξεχωριστή κράτηση, πάτα «Προσθήκη παρόλα αυτά».");
      return;
    }
    var chk = (typeof validateReservationSlot === "function")
      ? validateReservationSlot({dateIso:dateIso, time:time, persons:persons, room:roomKey}) : null;
    if (chk && !chk.ok) {
      if (chk.code === "full" || chk.code === "over-capacity") {
        var capInfo = chk.capacity || {};
        var occ = capInfo.counted != null ? capInfo.counted : 0;
        var cap = chk.cap != null ? chk.cap : capInfo.cap;
        fail("Προσοχή: " + dateLabel(dateIso) + " στις " + time + " είναι ήδη κλεισμένα " + occ +
          " άτομα σε αυτόν τον χώρο (2ωρη κράτηση θέσεων). Με " + persons + " ακόμα ξεπερνάμε τις " + cap +
          " θέσεις. Δεν μπήκε η κράτηση — διάλεξε άλλη ώρα/χώρο ή λιγότερα άτομα.");
      } else {
        fail(chk.messageEl || "Δεν μπήκε η κράτηση — έλεγξε μέρα και ώρα.");
      }
      return;
    }
    if (roomKey === "terrace") {
      /* Terrace capacity is unknown — never invent a number. Owner confirms.
         Date/hours/past were still validated above. */
      if (!confirm("Βεράντα: η χωρητικότητα δεν έχει επιβεβαιωθεί, οπότε δεν γίνεται αυτόματος έλεγχος θέσεων. " +
        "Να μπει η κράτηση με σημείωση «χωρητικότητα προς επιβεβαίωση»;")) return;
    }
    addBtn.disabled = true;
    var group = persons >= 9;
    addReservation({date:dateIso, room:roomKey, day:dateLabel(dateIso), time:time, name:name, persons:persons,
      note:[room, note, group ? "Ομάδα — επιβεβαιωμένη από την ιδιοκτήτρια" : "Χειροκίνητη — την έβαλε η ιδιοκτήτρια"]
        .filter(Boolean).join(" · "),
      status:"ok"});
    warn.hidden = false;
    warn.textContent = "Μπήκε στη λίστα επιβεβαιωμένη: " + name + ", " + dateLabel(dateIso) + " " + time + ", " +
      persons + " άτομα" + (group ? " (ομάδα που έβαλες η ίδια — δεν περιμένει έγκριση)" : "") +
      ". Πάτα «Πίσω» για τη λίστα.";
    document.getElementById("manualName").value = "";
    if (document.getElementById("manualNote")) document.getElementById("manualNote").value = "";
    disarmDuplicate();
    setTimeout(function(){ addBtn.disabled = false; }, 600);
  });

  show("bookings");
})();
