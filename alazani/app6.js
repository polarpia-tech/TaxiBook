"use strict";
/* Supplier orders demo: fictional suppliers, approval before demo send.
   No real WhatsApp/email is sent. Supplier confirmation is never invented. */
(function(){
  var suppliers=[
    {id:"veg",name:"Λαχανικά",detail:"Demo προμηθευτής · WhatsApp",example:"10 κιλά ντομάτες, 5 κιλά αγγούρια, 2 κιβώτια λεμόνια, παράδοση αύριο πρωί"},
    {id:"meat",name:"Κρέας",detail:"Demo προμηθευτής · e-mail",example:"8 κιλά αρνί, 6 κιλά κοτόπουλο, παράδοση αύριο"},
    {id:"drinks",name:"Ποτά",detail:"Demo προμηθευτής · WhatsApp",example:"2 κιβώτια νερό, 1 κιβώτιο αναψυκτικά, παράδοση μεθαύριο"}
  ];
  var selected=suppliers[0], draft=null;
  var history=[
    {supplier:"Ποτά",items:["2 κιβώτια νερό","1 κιβώτιο αναψυκτικά"],time:"Χθες 18:20",state:"noreply"}
  ];
  function el(id){return document.getElementById(id);}
  function esc(s){return String(s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
  function nowTime(){var d=new Date();return ("0"+d.getHours()).slice(-2)+":"+("0"+d.getMinutes()).slice(-2);}
  function renderSuppliers(){
    el("supplierGrid").innerHTML=suppliers.map(function(s){
      return '<button type="button" class="supplier-card'+(s.id===selected.id?' on':'')+'" data-supplier="'+s.id+'" role="radio" aria-checked="'+(s.id===selected.id)+'"><b>'+esc(s.name)+'</b><small>'+esc(s.detail)+'</small></button>';
    }).join("");
    el("supplierGrid").querySelectorAll("[data-supplier]").forEach(function(b){
      b.addEventListener("click",function(){
        selected=suppliers.filter(function(s){return s.id===b.getAttribute("data-supplier");})[0];
        draft=null; el("orderPreview").hidden=true; el("orderStatus").hidden=true;
        el("orderText").placeholder="π.χ. "+selected.example;
        renderSuppliers();
      });
    });
  }
  function parseOrder(text){
    return text.replace(/\s+/g," ").split(/\n|;|,/).map(function(x){return x.trim();})
      .flatMap(function(x){return x.split(/\s+και\s+(?=\d)/i);})
      .map(function(x){return x.replace(/^παραγγελία\s+/i,"").trim();})
      .filter(Boolean);
  }
  function renderHistory(){
    el("ordersHistory").innerHTML=history.map(function(o,i){
      var state=o.state==="noreply"
        ? '<div class="order-state warn"><b>Δεν απάντησε.</b> Ο προμηθευτής δεν απάντησε, πάρε τηλέφωνο.</div>'
        : '<div class="order-state wait"><b>Στάλθηκε '+esc(o.time)+'.</b> Περιμένει απάντηση. Δεν είναι επιβεβαιωμένη.</div>';
      var btn=o.state==="waiting" ? '<button type="button" class="order-noreply-btn" data-noreply="'+i+'">Demo: πέρασε χρόνος χωρίς απάντηση</button>' : '';
      return '<article class="order-card"><div class="order-card-head"><b>'+esc(o.supplier)+'</b><small>'+esc(o.time)+'</small></div><ul>'+o.items.map(function(x){return '<li>'+esc(x)+'</li>';}).join("")+'</ul>'+state+btn+'</article>';
    }).join("");
    el("ordersHistory").querySelectorAll("[data-noreply]").forEach(function(b){
      b.addEventListener("click",function(){
        var o=history[+b.getAttribute("data-noreply")]; o.state="noreply"; renderHistory();
        el("orderStatus").hidden=false;
        el("orderStatus").innerHTML='<b>Ο προμηθευτής δεν απάντησε.</b><span>Πάρε τηλέφωνο. Η παραγγελία δεν θεωρείται επιβεβαιωμένη.</span>';
      });
    });
  }
  el("orderMake").addEventListener("click",function(){
    var items=parseOrder(el("orderText").value);
    if(!items.length){
      el("orderVoiceStatus").textContent="Γράψε ή μίλα πρώτα την παραγγελία. Παράδειγμα: "+selected.example;
      el("orderText").focus(); return;
    }
    draft={supplier:selected.name,items:items};
    el("orderPreviewTitle").textContent="Καθαρή λίστα για "+selected.name;
    el("orderPreviewList").innerHTML=items.map(function(x){return '<li>'+esc(x)+'</li>';}).join("");
    el("orderPreview").hidden=false; el("orderStatus").hidden=true;
    el("orderPreview").scrollIntoView({behavior:"smooth",block:"nearest"});
  });
  el("orderApprove").addEventListener("click",function(){
    if(!draft) return;
    var order={supplier:draft.supplier,items:draft.items.slice(),time:nowTime(),state:"waiting"};
    history.unshift(order); draft=null;
    el("orderPreview").hidden=true; el("orderText").value="";
    el("orderStatus").hidden=false;
    el("orderStatus").innerHTML='<b>Στάλθηκε '+esc(order.time)+' (demo).</b><span>Περιμένει απάντηση από τον προμηθευτή. Δεν είναι επιβεβαιωμένη μέχρι να απαντήσει ο ίδιος.</span>';
    renderHistory();
  });
  el("orderVoice").addEventListener("click",function(){
    var SR=window.SpeechRecognition||window.webkitSpeechRecognition;
    if(!SR){el("orderVoiceStatus").textContent="Η φωνή δεν υποστηρίζεται εδώ. Γράψε την παραγγελία από κάτω.";el("orderText").focus();return;}
    var rec=new SR(); rec.lang="el-GR"; rec.interimResults=false; rec.maxAlternatives=1;
    el("orderVoiceStatus").textContent="Ακούω… μίλα καθαρά την παραγγελία.";
    rec.onresult=function(e){
      var text=e.results[0][0].transcript;
      el("orderText").value=(el("orderText").value?el("orderText").value+", ":"")+text;
      el("orderVoiceStatus").textContent="Άκουσα: «"+text+"». Έλεγξέ το και πάτα «Φτιάξε καθαρή λίστα».";
    };
    rec.onerror=function(){el("orderVoiceStatus").textContent="Δεν άκουσα σωστά. Δοκίμασε ξανά ή γράψε την παραγγελία.";};
    rec.onend=function(){if(el("orderVoiceStatus").textContent.indexOf("Ακούω")===0)el("orderVoiceStatus").textContent="Δεν άκουσα κάτι. Δοκίμασε ξανά ή γράψε την παραγγελία.";};
    try{rec.start();}catch(e){el("orderVoiceStatus").textContent="Η φωνή δεν ξεκίνησε. Γράψε την παραγγελία από κάτω.";}
  });
  renderSuppliers(); renderHistory();
})();
