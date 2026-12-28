
"use strict";
/* ---------- separate screens: owner app + presentation mode ---------- */
(function(){
  var TITLES = {today:"Σήμερα", bookings:"Κρατήσεις", manual:"Νέα κράτηση", approvals:"Εγκρίσεις",
    more:"Άλλα", orders:"Παραγγελίες", assistant:"Γραμματέας", charts:"Γραφήματα", report:"Αναφορά", notifs:"Ειδοποιήσεις",
    closeDay:"Κλείσιμο ημέρας", hours:"Ωράριο ημέρας", takeover:"Συνομιλία", pause:"Παύση"};
  var PARENT = {today:"today", bookings:"bookings", manual:"bookings", approvals:"approvals",
    more:"more", orders:"more", assistant:"today", charts:"more", report:"more", notifs:"more", closeDay:"more",
    hours:"more", takeover:"more", pause:"more"};
  var OA_SCREENS = {report:1, closeDay:1, hours:1, takeover:1, pause:1};
  var stack = ["today"];
  var chartsDone = false;
  var currentScreen = "today";
  var idleTimer = null;
  var IDLE_RETURN_MS = 20000;


  function idleBlocked(){
    if (document.body.getAttribute("data-mode") !== "owner" || !window.ownerUnlocked) return true;
    if (currentScreen === "today" || currentScreen === "assistant" || currentScreen === "manual" || currentScreen === "orders") return true;
    var pin = document.getElementById("pinLock");
    var install = document.getElementById("installSheet");
    if ((pin && !pin.hidden) || (install && !install.hidden)) return true;
    var active = document.activeElement;
    if (active && /^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName)) return true;
    if (active && active.isContentEditable) return true;
    var busyIds = ["supplierForm","orderPreview","pinChangeForm","assistantConfirm"];
    for (var i = 0; i < busyIds.length; i++) {
      var el = document.getElementById(busyIds[i]);
      if (el && !el.hidden) return true;
    }
    var draftIds = ["orderText","orderItemsEdit","assistantText"];
    for (var j = 0; j < draftIds.length; j++) {
      var draft = document.getElementById(draftIds[j]);
      if (draft && draft.value && draft.value.trim()) return true;
    }
    if (document.querySelector(".res.approved-now")) return true;
    var callEnd = document.getElementById("callEnd");
    if (callEnd && !callEnd.disabled) return true;
    return false;
  }
  function scheduleIdleReturn(){
    if (idleTimer) clearTimeout(idleTimer);
    idleTimer = null;
    if (document.body.getAttribute("data-mode") !== "owner" || !window.ownerUnlocked || currentScreen === "today") return;
    idleTimer = setTimeout(function(){
      idleTimer = null;
      if (idleBlocked()) { scheduleIdleReturn(); return; }
      goTab("today");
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
    if (tpl && stage) {
      stage.innerHTML = tpl.innerHTML;
      /* vertical scroll: KPI summary first, then every chart in a row,
         each card animates in as it scrolls into view — no prev/next */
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
      } else {
        cards.forEach(reveal);
      }
    }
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
    if (id === "approvals" && window.stopApprovalAlert) window.stopApprovalAlert();
    if (OA_SCREENS[id]) { OA.tab = id; oaRender(); }
    scheduleIdleReturn();
  }
  function openScreen(id){
    if (stack[stack.length - 1] !== id) stack.push(id);
    show(id);
  }
  function goTab(id){ stack = [id]; show(id); }
  function goBack(){
    if (stack.length > 1) stack.pop();
    show(stack[stack.length - 1]);
  }

  /* mode: Ιδιοκτήτρια | Παρουσίαση — only one visible at a time */
  function setMode(mode){
    if (mode !== "owner" && window.lockOwner) window.lockOwner(false);
    document.body.setAttribute("data-mode", mode);
    document.getElementById("ownerApp").hidden = mode !== "owner" || !window.ownerUnlocked;
    if (mode === "owner" && !window.ownerUnlocked && window.showOwnerLock) window.showOwnerLock();
    document.getElementById("presentation").hidden = mode === "owner";
    var bo = document.getElementById("modeOwner"), bp = document.getElementById("modePres"), bc = document.getElementById("modeCall");
    bo.classList.toggle("on", mode === "owner");
    bp.classList.toggle("on", mode === "customer");
    if (bc) bc.classList.toggle("on", mode === "call");
    bo.setAttribute("aria-selected", mode === "owner" ? "true" : "false");
    bp.setAttribute("aria-selected", mode === "customer" ? "true" : "false");
    if (bc) bc.setAttribute("aria-selected", mode === "call" ? "true" : "false");
    window.scrollTo(0, 0);
    scheduleIdleReturn();
  }
  window.setAppMode = setMode;
  window.openOwnerScreen = function(id){ setMode("owner"); openScreen(id); };
  window.openOwnerTab = function(id){ setMode("owner"); goTab(id); };
  document.getElementById("modeOwner").addEventListener("click", function(){ setMode("owner"); });
  document.getElementById("modePres").addEventListener("click", function(){ setMode("customer"); openPres("chat"); var t=document.getElementById("tabChat"); if(t) t.click(); });
  var modeCallBtn = document.getElementById("modeCall");
  if (modeCallBtn) modeCallBtn.addEventListener("click", function(){ setMode("call"); openPres("chat"); var t=document.getElementById("tabCall"); if(t) t.click(); });

  document.querySelectorAll(".tabbar .tab").forEach(function(t){
    t.addEventListener("click", function(){ goTab(t.getAttribute("data-tab")); });
  });
  document.querySelectorAll("[data-screen]").forEach(function(b){
    b.addEventListener("click", function(){
      if (b.getAttribute("data-screen") === "assistant")
        PARENT.assistant = currentScreen === "orders" ? "orders" : "today";
      openScreen(b.getAttribute("data-screen"));
      if (b.id === "quickAdd") {
        var inp = document.getElementById("manualName");
        if (inp) setTimeout(function(){ inp.focus({preventScroll:true}); }, 60);
      }
    });
  });
  document.querySelectorAll("[data-back]").forEach(function(b){
    b.addEventListener("click", goBack);
  });

  /* presentation screens: one at a time, back to presentation home */
  function openPres(id){
    document.querySelectorAll(".pres-screen").forEach(function(sc){
      sc.hidden = sc.getAttribute("data-pres") !== id;
    });
    window.scrollTo(0, 0);
  }
  window.openPresScreen = openPres;
  document.querySelectorAll("[data-pres-open]").forEach(function(b){
    b.addEventListener("click", function(){ openPres(b.getAttribute("data-pres-open")); });
  });
  document.querySelectorAll("[data-pres-back]").forEach(function(b){
    b.addEventListener("click", function(){ openPres("home"); });
  });

  /* Σήμερα date line */
  var days = ["Κυριακή","Δευτέρα","Τρίτη","Τετάρτη","Πέμπτη","Παρασκευή","Σάββατο"];
  var months = ["Ιανουαρίου","Φεβρουαρίου","Μαρτίου","Απριλίου","Μαΐου","Ιουνίου",
                "Ιουλίου","Αυγούστου","Σεπτεμβρίου","Οκτωβρίου","Νοεμβρίου","Δεκεμβρίου"];
  var now = new Date();
  var td = document.getElementById("todayDate");
  if (td) td.textContent = days[now.getDay()] + " " + now.getDate() + " " + months[now.getMonth()];

  /* manual reservation screen */
  var persons = 4;
  var pEl = document.getElementById("manualPersons");
  document.getElementById("manualMinus").addEventListener("click", function(){
    persons = Math.max(1, persons - 1); pEl.textContent = persons;
  });
  document.getElementById("manualPlus").addEventListener("click", function(){
    persons = Math.min(30, persons + 1); pEl.textContent = persons;
  });
  document.getElementById("manualAdd").addEventListener("click", function(){
    var name = document.getElementById("manualName").value.trim() || "Τηλεφωνική κράτηση";
    var time = document.getElementById("manualTime").value;
    var dateIso = document.getElementById("manualDate")&&document.getElementById("manualDate").value?document.getElementById("manualDate").value:window.AlazaniDates.today;
    var dateObj=new Date(dateIso+"T12:00:00");
    var room = document.getElementById("manualRoom") ? document.getElementById("manualRoom").value : "Κύρια αίθουσα (62)";
    var note = document.getElementById("manualNote") ? document.getElementById("manualNote").value.trim() : "";
    var warn = document.getElementById("manualDone");
    var dow = dateObj.getDay(), openH = dow === 0 ? 14 : 17;
    if (dow === 2) {
      warn.hidden = false;
      warn.textContent = dateLabel(dateIso)+" Τρίτη το Alazani είναι κλειστά. Κανονική κράτηση δεν μπαίνει· κλειστή εκδήλωση μόνο κατόπιν συνεννόησης με την ιδιοκτήτρια.";
      return;
    }
    if (+time.slice(0,2) < openH) {
      warn.hidden = false;
      warn.textContent = dateLabel(dateIso)+" ανοίγουμε στις " + openH + ":00. Διάλεξε ώρα από " + openH + ":00 και μετά.";
      return;
    }
    if(dateIso===window.AlazaniDates.today){var nowD=new Date();if(occMins(time)<=nowD.getHours()*60+nowD.getMinutes()){warn.hidden=false;warn.textContent="Αυτή η ώρα σήμερα πέρασε. Διάλεξε μεταγενέστερη ώρα.";return;}}
    if(typeof OA!=="undefined"&&OA.closed[dateIso]){warn.hidden=false;warn.textContent=dateLabel(dateIso)+" είναι κλειστά. Διάλεξε άλλη ημερομηνία.";return;}
    var roomKey=room.indexOf("Lounge")===0?"lounge":room.indexOf("Βεράντα")===0?"terrace":"main";
    var occ = (typeof occAt === "function" && typeof occMins === "function") ? occAt(occMins(time), 120, roomKey, dateIso).total : 0;
    var cap = roomKey==="lounge"?26:roomKey==="terrace"?40:62;
    if (occ + persons > cap) {
      warn.hidden = false;
      warn.textContent = "Προσοχή: "+dateLabel(dateIso)+" στις " + time + " είναι ήδη κλεισμένα " + occ + " άτομα σε αυτόν τον χώρο. Με " + persons + " ακόμα ξεπερνάμε τις " + cap + " θέσεις. Δεν μπήκε η κράτηση — διάλεξε άλλη ώρα/χώρο ή λιγότερα άτομα.";
      return;
    }
    addReservation({date:dateIso,room:roomKey,day:dateLabel(dateIso), time:time, name:name, persons:persons,
      note:[room, note, "Χειροκίνητη — την έβαλε η ιδιοκτήτρια"].filter(Boolean).join(" · "), status:persons>=9?"wait":"ok"});
    var done = document.getElementById("manualDone");
    done.hidden = false;
    done.textContent = "Μπήκε στη λίστα: " + name + ", " + dateLabel(dateIso) + " " + time + ", " + persons +
      " άτομα. Ο γραμματέας το ξέρει ήδη — διπλοκράτηση δεν γίνεται. Πάτα «Πίσω» για τη λίστα.";
    document.getElementById("manualName").value = "";
    if (document.getElementById("manualNote")) document.getElementById("manualNote").value = "";
  });

  show("today");
})();
