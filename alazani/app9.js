"use strict";
(function(){
  function el(id){return document.getElementById(id);}
  var md=el("manualDate");if(md){md.value=window.AlazaniDates.today;md.min=window.AlazaniDates.today;}
  var undo=el("undoRejectBtn");
  if(undo)undo.addEventListener("click",function(){
    if(!window._lastRejected)return;
    reservations.splice(Math.min(window._lastRejected.idx,reservations.length),0,window._lastRejected.r);
    window._lastRejected=null;el("undoBar").hidden=true;renderRes(-1);
    notify("Η απόρριψη αναιρέθηκε. Η αίτηση ξαναμπήκε για έγκριση.",false);
  });
  function resetPresentation(){
    if(!confirm("Επαναφορά παρουσίασης; Θα καθαρίσουν προμηθευτές, παραγγελίες, τιμολόγια και συνομιλίες αυτής της συσκευής."))return;
    ["alazaniDemoSuppliers","alazaniDemoOrders","alazaniDemoPriceHistory","alazaniDemoInvoices","alazaniOwnerPinHashV1"].forEach(function(k){try{localStorage.removeItem(k);}catch(e){}});
    location.href=location.pathname+"?v=37&reset=1";
  }
  var rb=el("resetPresentationBtn");if(rb)rb.addEventListener("click",resetPresentation);
  window.resetPresentation=resetPresentation;
  var sb=el("soundBtn");
  if(sb)new MutationObserver(function(){
    var on=sb.getAttribute("aria-pressed")==="true";
    var w=sb.querySelector(".sound-word");if(w)w.textContent=on?"Ήχος ✓":"Ήχος";
    var ts=el("testSoundBtn");if(ts){var sm=ts.querySelector("small");if(sm)sm.textContent=on?"Ήχος ενεργός — πάτα για δοκιμή":"Πάτα για ενεργοποίηση και δοκιμή ήχου";}
  }).observe(sb,{attributes:true,attributeFilter:["aria-pressed"]});
})();
