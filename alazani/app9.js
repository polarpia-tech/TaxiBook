"use strict";
(function(){
  function el(id){return document.getElementById(id);}
  var md=el("manualDate");
  if(md&&window.AlazaniDates){md.value=window.AlazaniDates.today;md.min=window.AlazaniDates.today;}
  var undo=el("undoRejectBtn");
  if(undo)undo.addEventListener("click",function(){
    if(window.AlazaniBookings&&window.AlazaniBookings.undoLast){window.AlazaniBookings.undoLast();return;}
    if(!window._lastRejected)return;
    reservations.splice(Math.min(window._lastRejected.idx,reservations.length),0,window._lastRejected.r);
    window._lastRejected=null;el("undoBar").hidden=true;renderRes(-1);
    notify("Η απόρριψη αναιρέθηκε. Η αίτηση ξαναμπήκε για έγκριση.",false);
  });

  /* ---- reset presentation: version-neutral, explicit confirm ---- */
  function resetPresentation(){
    if(!confirm("Επαναφορά παρουσίασης;\n\nΘα καθαρίσουν από αυτή τη συσκευή: κρατήσεις, ειδοποιήσεις, προμηθευτές, παραγγελίες, τιμολόγια και φωτογραφία τιμολογίου, συνομιλίες, κλειστές ημερομηνίες/ωράριο/παύση/συνομιλία ιδιοκτήτριας ο κωδικός (ξαναγίνεται demo 1234) και το δακτυλικό αποτύπωμα.\n\nΣυνέχεια;"))return;
    ["alazaniDemoSuppliers","alazaniDemoOrders","alazaniDemoPriceHistory","alazaniDemoInvoices",
     "alazaniDemoInvoicePhoto","alazaniDemoVoiceLang",
     "alazaniOwnerPinHashV1","alazaniOwnerWebAuthnV1","alazaniOAStateV1","alazaniClosedDates","alazaniAppliedHour",
     "alazaniDemoReservationsV1","alazaniDemoNotificationsV1","alazaniDemoUndoV1",
     "alazaniDemoSoundOnV1"].forEach(function(k){
      try{localStorage.removeItem(k);}catch(e){}
    });
    if(window.AlazaniAssistant&&window.AlazaniAssistant.clearInvoicePhoto)
      window.AlazaniAssistant.clearInvoicePhoto();
    try{sessionStorage.setItem("alazaniResetConfirmed","1");}catch(e){}location.href=location.pathname+"?reset=1";
  }
  var rb=el("resetPresentationBtn");if(rb)rb.addEventListener("click",resetPresentation);
  window.resetPresentation=resetPresentation;

  /* ---- install handler: native prompt when offered, sheet otherwise ---- */
  var deferredInstall=null;
  var installBtn=el("installBtn"),installSheet=el("installSheet"),installClose=el("installSheetClose");
  var installReturnFocus=null;
  function isStandalone(){
    return (window.matchMedia&&window.matchMedia("(display-mode: standalone)").matches)
      ||window.navigator.standalone===true;
  }
  function syncInstallBtn(){
    if(installBtn)installBtn.hidden=isStandalone();
  }
  window.addEventListener("beforeinstallprompt",function(e){
    e.preventDefault();deferredInstall=e;syncInstallBtn();
  });
  window.addEventListener("appinstalled",function(){
    deferredInstall=null;syncInstallBtn();
    if(installSheet)installSheet.hidden=true;
  });
  function closeInstallSheet(){
    if(installSheet)installSheet.hidden=true;
    if(installReturnFocus&&document.contains(installReturnFocus))installReturnFocus.focus();
    installReturnFocus=null;
  }
  if(installBtn)installBtn.addEventListener("click",function(){
    if(deferredInstall){
      var promptEvent=deferredInstall;deferredInstall=null;
      promptEvent.prompt();
      if(promptEvent.userChoice)promptEvent.userChoice.then(function(){syncInstallBtn();}).catch(function(){});
      return;
    }
    if(installSheet){
      var ios=/iPhone|iPad|iPod/i.test(navigator.userAgent);
      var steps=installSheet.querySelector("ol");
      if(steps)steps.innerHTML=ios?'<li>Πάτα <b>Κοινοποίηση</b> στο Safari.</li><li>Διάλεξε <b>Προσθήκη στην οθόνη αφετηρίας</b>.</li><li>Πάτα <b>Προσθήκη</b>.</li>':'<li>Πάτα <b>⋮</b> στο Chrome.</li><li>Διάλεξε <b>Εγκατάσταση εφαρμογής</b> ή <b>Προσθήκη στην αρχική οθόνη</b>.</li><li>Πάτα <b>Εγκατάσταση / Προσθήκη</b>.</li>';
      installReturnFocus=document.activeElement;
      installSheet.hidden=false;
      if(installClose)installClose.focus();
    }
  });
  if(installClose)installClose.addEventListener("click",closeInstallSheet);
  if(installSheet)installSheet.addEventListener("click",function(e){
    if(e.target===installSheet)closeInstallSheet();
  });
  document.addEventListener("keydown",function(e){
    if(e.key==="Escape"&&installSheet&&!installSheet.hidden)closeInstallSheet();
  });
  syncInstallBtn();

  var sb=el("soundBtn");
  function syncSound(){
    if(!sb)return;
    var on=sb.getAttribute("aria-pressed")==="true";
    var w=sb.querySelector(".sound-word");if(w)w.textContent=on?"Ήχος ✓":"Ήχος";
    var ts=el("testSoundBtn");if(ts){var sm=ts.querySelector("small");if(sm)sm.textContent="Ήχος ενεργός — πάτα για δοκιμή";}
  }
  if(sb){new MutationObserver(syncSound).observe(sb,{attributes:true,attributeFilter:["aria-pressed"]});syncSound();}

  /* ---- unseen notifications badge (Άλλα + Ειδοποιήσεις) ---- */
  window._unseenNotifs=0;
  window.markNotifsSeen=function(){
    window._unseenNotifs=0;
    if(window.oaUpdateBadges)window.oaUpdateBadges();
  };
  if(typeof notify==="function"&&!notify._unseenWrapped){
    var origNotify=notify;
    notify=function(text,important){
      origNotify(text,important);
      var panel=document.querySelector('.app-panel[data-panel="notifs"]');
      if(!panel||panel.hidden)window._unseenNotifs++;
      if(window.oaUpdateBadges)window.oaUpdateBadges();
    };
    notify._unseenWrapped=true;
  }

  /* ---- bookings UI layer: filter + past/year labels ----
     Row actions (edit/cancel/no-show/restore) and text search are app0's;
     this layer only adds the status/date filter, full year, past badge,
     count/empty state and the approval banner sync. Rows are matched by
     data-reservation-id so search-filtered lists stay correct. */
  var DAYS=["Κυριακή","Δευτέρα","Τρίτη","Τετάρτη","Πέμπτη","Παρασκευή","Σάββατο"];
  var MONTHS=["Ιανουαρίου","Φεβρουαρίου","Μαρτίου","Απριλίου","Μαΐου","Ιουνίου","Ιουλίου","Αυγούστου","Σεπτεμβρίου","Οκτωβρίου","Νοεμβρίου","Δεκεμβρίου"];
  function fullLabel(iso){
    var d=new Date(iso+"T12:00:00"),today=window.AlazaniDates.today;
    if(isNaN(d.getTime()))return String(iso||"");
    var base=DAYS[d.getDay()]+" "+d.getDate()+" "+MONTHS[d.getMonth()]+" "+d.getFullYear();
    if(iso===today)return "Σήμερα · "+base;
    var t=new Date(today+"T12:00:00");t.setDate(t.getDate()+1);
    if(iso===window.AlazaniDates.isoDate(t))return "Αύριο · "+base;
    return base;
  }
  function isPast(r){
    var d=r.date||window.AlazaniDates.today;
    if(d<window.AlazaniDates.today)return true;
    if(d>window.AlazaniDates.today)return false;
    var now=new Date(),p=String(r.time||"").split(":");
    return (+p[0])*60+(+p[1]||0)<=now.getHours()*60+now.getMinutes();
  }
  function decorateBookings(){
    if(typeof reservations==="undefined")return;
    ["resList","allReservationsList"].forEach(function(listId){
    var list=el(listId);if(!list)return;
    var byId={};
    reservations.forEach(function(r){if(r.id)byId[r.id]=r;});
    var filter=(el("bookingFilter")&&el("bookingFilter").value)||"all";
    var visible=0,headDate=null;
    /* walk children in order: day-head then its rows */
    var heads=[];
    Array.prototype.forEach.call(list.children,function(node){
      if(node.classList&&node.classList.contains("day-head")){
        headDate=null;heads.push({el:node,any:false});return;
      }
      if(!node.classList||!node.classList.contains("res"))return;
      var r=byId[node.getAttribute("data-reservation-id")];
      if(!r){node.hidden=false;visible++;return;}
      var d=r.date||window.AlazaniDates.today,past=isPast(r);
      if(!headDate){headDate=d;if(heads.length)heads[heads.length-1].el.textContent=fullLabel(d);}
      var small=node.querySelector("small");
      if(small&&small.textContent.indexOf(String(new Date(d+"T12:00:00").getFullYear()))<0){
        small.textContent=/\d{1,2}\/\d{1,2}/.test(small.textContent)
          ? small.textContent.replace(/^.*?\d{1,2}\/\d{1,2}\s*/,fullLabel(d)+" ")
          : small.textContent.replace(/^[^·—]+/,fullLabel(d)+" ");
      }
      if(past&&r.status!=="cancelled"&&r.status!=="noshow"&&!node.querySelector(".badge.past")){
        var badge=document.createElement("span");
        badge.className="badge past";badge.textContent="Παρελθόν";
        node.appendChild(badge);
      }
      if(r.status==="cancelled")node.classList.add("is-cancelled");
      if(r.status==="noshow")node.classList.add("is-noshow");
      var show=
        filter==="all"?true:
        filter==="today"?d===window.AlazaniDates.today:
        filter==="past"?past:
        filter==="wait"?r.status==="wait":
        filter==="cancelled"?r.status==="cancelled":
        filter==="noshow"?r.status==="noshow":
        d>=window.AlazaniDates.today&&r.status!=="cancelled"&&r.status!=="noshow";
      node.hidden=!show;
      if(show){visible++;if(heads.length)heads[heads.length-1].any=true;}
    });
    heads.forEach(function(h){h.el.hidden=!h.any;});
    var empty=el("bookingEmpty");if(empty)empty.hidden=visible>0;
    var count=el("bookingCount");
    if(count&&listId==="resList")count.textContent=visible===1?"1 κράτηση":visible+" κρατήσεις";
    });
  }
  window.decorateBookings=decorateBookings;
  var searchInput=el("bookingSearch");
  if(searchInput)searchInput.addEventListener("input",function(){
    if(window.setBookingSearch)window.setBookingSearch(searchInput.value);
    else decorateBookings();
  });
  var filterSel=el("bookingFilter");
  if(filterSel)filterSel.addEventListener("change",decorateBookings);
  if(typeof renderRes==="function"){
    var origRenderRes=renderRes;
    renderRes=function(highlightIdx){
      var out=origRenderRes(highlightIdx);decorateBookings();return out;
    };
  }
  decorateBookings();

})();

/* targeted demo blockers: storage warning, Android Back, draft restore */
(function(){
  var warned=false;
  window.addEventListener("alazani:storage-error",function(){
    if(warned)return;warned=true;
    if(window.notify)notify("Προσοχή: ο χώρος αποθήκευσης γέμισε. Κάτι μπορεί να μη μείνει μετά από reload.",true);
    else alert("Προσοχή: ο χώρος αποθήκευσης γέμισε. Κάτι μπορεί να μη μείνει μετά από reload.");
  });
  try{
    var drafts=JSON.parse(sessionStorage.getItem("alazaniDrafts")||"{}");
    Object.keys(drafts).forEach(function(id){var f=document.getElementById(id);if(f&&!f.value)f.value=drafts[id];});
  }catch(e){}
  document.addEventListener("input",function(e){
    var f=e.target;if(!f.id||!/^(INPUT|TEXTAREA)$/.test(f.tagName)||f.type==="password")return;
    try{var d=JSON.parse(sessionStorage.getItem("alazaniDrafts")||"{}");d[f.id]=f.value;sessionStorage.setItem("alazaniDrafts",JSON.stringify(d));}catch(err){}
  });
  if(window.history&&history.pushState){
    history.pushState({alazani:1},"",location.href);
    window.addEventListener("popstate",function(){
      var sheet=document.getElementById("installSheet");
      if(sheet&&!sheet.hidden){history.pushState({alazani:1},"",location.href);sheet.hidden=true;return;}
      if(window.supplierSheetOpen&&window.supplierSheetOpen()){history.pushState({alazani:1},"",location.href);window.closeSupplierForm();return;}
      if(window.allReservationsSheetOpen&&window.allReservationsSheetOpen()){history.pushState({alazani:1},"",location.href);window.closeAllReservations();return;}
      if(window.livebarOpen&&window.livebarOpen()){history.pushState({alazani:1},"",location.href);window.closeLivebar();return;}
      if(document.body.getAttribute("data-mode")==="owner"&&window.ownerUnlocked&&window.ownerCanGoBack&&window.ownerCanGoBack()){history.pushState({alazani:1},"",location.href);window.ownerGoBack();return;}
      var pres=document.querySelector('.pres-screen:not([hidden])');
      if(document.body.getAttribute("data-mode")!=="owner"&&pres&&pres.getAttribute("data-pres")!=="home"&&window.openPresScreen){history.pushState({alazani:1},"",location.href);window.openPresScreen("home");return;}
      history.back();
    });
  }
})();

/* v75: live/open status beside the restaurant name, from real demo hours. */
(function(){
  var box=document.getElementById("shopLiveStatus"),txt=document.getElementById("shopLiveText");
  if(!box||!txt)return;
  var DAYS=["Κυριακή","Δευτέρα","Τρίτη","Τετάρτη","Πέμπτη","Παρασκευή","Σάββατο"];
  function iso(d){return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");}
  function fmt(min){return String(Math.floor(min/60)).padStart(2,"0")+":"+String(min%60).padStart(2,"0");}
  function hoursFor(d){
    if(window.AlazaniRules&&window.AlazaniRules.openingHours)return window.AlazaniRules.openingHours(iso(d));
    return {closed:d.getDay()===2,openMin:(d.getDay()===0?14:17)*60,closeMin:23*60};
  }
  function render(){
    var now=new Date(),mins=now.getHours()*60+now.getMinutes(),h=hoursFor(now);
    var open=!h.closed&&mins>=h.openMin&&mins<h.closeMin;
    box.classList.toggle("is-open",open);box.classList.toggle("is-closed",!open);
    if(open){txt.textContent="Ζωντανά · Ανοιχτό έως "+fmt(h.closeMin);return;}
    var label="";
    for(var add=0;add<8;add++){
      var d=new Date(now);d.setDate(now.getDate()+add);var hh=hoursFor(d);
      if(hh.closed||(add===0&&mins>=hh.openMin))continue;
      label=(add===0?"":add===1?"αύριο ":DAYS[d.getDay()]+" ")+fmt(hh.openMin);break;
    }
    txt.textContent="Κλειστό · ανοίγει "+label;
  }
  render();setInterval(render,30000);
  window.addEventListener("alazani:rules-changed",render);
})();
