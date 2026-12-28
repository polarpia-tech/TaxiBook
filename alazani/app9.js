"use strict";
(function(){
  function el(id){return document.getElementById(id);}
  var md=el("manualDate");if(md){md.value=window.AlazaniDates.today;md.min=window.AlazaniDates.today;}
  var undo=el("undoRejectBtn");
  if(undo)undo.addEventListener("click",function(){
    if(window.AlazaniBookings&&window.AlazaniBookings.undoLast){window.AlazaniBookings.undoLast();return;}
    if(!window._lastRejected)return;
    reservations.splice(Math.min(window._lastRejected.idx,reservations.length),0,window._lastRejected.r);
    window._lastRejected=null;el("undoBar").hidden=true;renderRes(-1);
    notify("Η απόρριψη αναιρέθηκε. Η αίτηση ξαναμπήκε για έγκριση.",false);
  });

  /* ---- reset presentation: current version v41, explicit confirm ---- */
  function resetPresentation(){
    if(!confirm("Επαναφορά παρουσίασης (v41);\n\nΘα καθαρίσουν από αυτή τη συσκευή: κρατήσεις, ειδοποιήσεις, προμηθευτές, παραγγελίες, τιμολόγια, συνομιλίες, κλειστές ημερομηνίες/ωράριο/παύση/συνομιλία ιδιοκτήτριας και ο κωδικός (ξαναγίνεται demo 1234).\n\nΣυνέχεια;"))return;
    ["alazaniDemoSuppliers","alazaniDemoOrders","alazaniDemoPriceHistory","alazaniDemoInvoices",
     "alazaniOwnerPinHashV1","alazaniOAStateV1","alazaniClosedDates","alazaniAppliedHour",
     "alazaniDemoReservationsV1","alazaniDemoNotificationsV1","alazaniDemoUndoV1",
     "alazaniDemoSoundOnV1"].forEach(function(k){
      try{localStorage.removeItem(k);}catch(e){}
    });
    location.href=location.pathname+"?v=41&reset=1";
  }
  var rb=el("resetPresentationBtn");if(rb)rb.addEventListener("click",resetPresentation);
  window.resetPresentation=resetPresentation;

  var sb=el("soundBtn");
  function syncSound(){
    if(!sb)return;
    var on=sb.getAttribute("aria-pressed")==="true";
    var w=sb.querySelector(".sound-word");if(w)w.textContent=on?"Ήχος ✓":"Ήχος";
    var ts=el("testSoundBtn");if(ts){var sm=ts.querySelector("small");if(sm)sm.textContent=on?"Ήχος ενεργός — πάτα για δοκιμή":"Πάτα για ενεργοποίηση και δοκιμή ήχου";}
  }
  if(sb){new MutationObserver(syncSound).observe(sb,{attributes:true,attributeFilter:["aria-pressed"]});syncSound();}

  /* ---- unseen notifications badge (Άλλα + Ειδοποιήσεις) ---- */
  window._unseenNotifs=0;
  window.markNotifsSeen=function(){
    window._unseenNotifs=0;
    if(window.oaUpdateBadges)window.oaUpdateBadges();
  };
  if(typeof notify==="function"){
    var origNotify=notify;
    notify=function(text,important){
      origNotify(text,important);
      var panel=document.querySelector('.app-panel[data-panel="notifs"]');
      if(!panel||panel.hidden)window._unseenNotifs++;
      if(window.oaUpdateBadges)window.oaUpdateBadges();
    };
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
  function syncBanner(){
    var banner=el("approvalBanner");if(!banner)return;
    var n=(typeof reservations==="undefined"?[]:reservations).filter(function(r){return r.status==="wait";}).length;
    banner.hidden=!n;
    if(n)el("approvalBannerText").textContent=n===1?"1 ομάδα περιμένει έγκριση":n+" ομάδες περιμένουν έγκριση";
  }
  function decorateBookings(){
    syncBanner();
    var list=el("resList");if(!list||typeof reservations==="undefined")return;
    var byId={};
    reservations.forEach(function(r){if(r.id)byId[r.id]=r;});
    var filter=el("bookingFilter")?el("bookingFilter").value:"upcoming";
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
    if(count)count.textContent=visible===1?"1 κράτηση":visible+" κρατήσεις";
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

  /* ---- supplier simulation wording (app6 renders the flow) ---- */
  function fixSupplierWording(){
    var dest=el("orderDestination");
    if(dest&&dest.textContent&&dest.textContent.indexOf("Προσομοίωση")<0){
      var mech=/Portal/.test(dest.textContent)
        ? "Προσομοίωση demo — στο πραγματικό σύστημα portal μόνο με πρόσβαση/API του προμηθευτή, αλλιώς καταχώριση από εσένα."
        : /Τηλέφωνο/.test(dest.textContent)
        ? "Προσομοίωση demo — στο πραγματικό σύστημα κλήση/τηλεφωνητής μόνο αν έχει συμφωνηθεί και δοκιμαστεί."
        : "Προσομοίωση demo — τίποτα δεν φεύγει πραγματικά από αυτή τη σελίδα.";
      dest.textContent=dest.textContent+" · "+mech;
    }
    var approve=el("orderApprove");
    if(approve&&approve.textContent.trim()==="Έγκριση και αποστολή")
      approve.textContent="Έγκριση — προσομοίωση αποστολής";
    var status=el("orderStatus");
    if(status&&status.innerHTML.indexOf("Στάλθηκε με")>-1){
      status.innerHTML=status.innerHTML.replace("Στάλθηκε με","Προσομοίωση αποστολής με")
        .replace("</b>"," — τίποτα δεν στάλθηκε πραγματικά</b>");
    }
    var hist=el("ordersHistory");
    if(hist){
      hist.querySelectorAll(".order-timeline li").forEach(function(li){
        if(li.textContent.trim()==="Στάλθηκε")li.textContent="Προσομοίωση αποστολής";
      });
      hist.querySelectorAll(".order-state b").forEach(function(b){
        if(/^Στάλθηκε /.test(b.textContent))
          b.textContent=b.textContent.replace(/^Στάλθηκε /,"Προσομοίωση αποστολής ");
      });
    }
  }
  var supplierObserver=new MutationObserver(function(){fixSupplierWording();});
  ["orderDestination","orderStatus","ordersHistory","orderApprove"].forEach(function(id){
    var t=el(id);if(t)supplierObserver.observe(t,{childList:true,subtree:true,characterData:true});
  });
  fixSupplierWording();
})();
