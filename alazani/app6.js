"use strict";
/* Supplier orders + owner voice assistant demo.
   Fictional suppliers, localStorage only, approval before demo send.
   No real WhatsApp/email/AI backend. Supplier confirmation is never invented. */
(function(){
  var DEFAULT_SUPPLIERS=[
    {id:"veg",name:"Λαχανικά",category:"λαχανικά, φρούτα",channel:"WhatsApp",contact:"demo επαφή",days:"Δευ–Σαβ πρωί",example:"10 κιλά ντομάτες, 5 κιλά αγγούρια, 2 κιβώτια λεμόνια, παράδοση αύριο πρωί"},
    {id:"meat",name:"Κρέας",category:"κρέας, κοτόπουλο",channel:"e-mail",contact:"demo επαφή",days:"Τετ–Σαβ",example:"8 κιλά αρνί, 6 κιλά κοτόπουλο, παράδοση αύριο"},
    {id:"drinks",name:"Ποτά",category:"ποτά, νερά, αναψυκτικά",channel:"WhatsApp",contact:"demo επαφή",days:"Δευ, Πεμ",example:"2 κιβώτια νερό, 1 κιβώτιο αναψυκτικά, παράδοση μεθαύριο"}
  ];
  function load(key,fallback){try{var v=localStorage.getItem(key);return v?JSON.parse(v):fallback;}catch(e){return fallback;}}
  function save(key,v){try{localStorage.setItem(key,JSON.stringify(v));}catch(e){}}
  var suppliers=load("alazaniDemoSuppliers",DEFAULT_SUPPLIERS);
  if(!Array.isArray(suppliers)||!suppliers.length)suppliers=DEFAULT_SUPPLIERS;
  var selected=suppliers[0], draft=null, editingId=null, pendingVoiceDraft=false;
  var history=load("alazaniDemoOrders",[{supplier:"Ποτά",channel:"WhatsApp",items:["2 κιβώτια νερό","1 κιβώτιο αναψυκτικά"],time:"Χθες 18:20",state:"noreply",message:""}]);
  function el(id){return document.getElementById(id);}
  function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":">",'"':"&quot;","'":"&#39;"}[c];});}
  function nowTime(){var d=new Date();return ("0"+d.getHours()).slice(-2)+":"+("0"+d.getMinutes()).slice(-2);}
  function norm(s){return String(s||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");}
  function supplierDetail(s){return "Demo · "+s.channel+" · "+(s.category||"")+" · "+(s.days||"");}
  function renderSuppliers(){
    el("supplierGrid").innerHTML=suppliers.map(function(s){
      return '<div class="supplier-wrap"><button type="button" class="supplier-card'+(s.id===selected.id?' on':'')+'" data-supplier="'+esc(s.id)+'" role="radio" aria-checked="'+(s.id===selected.id)+'"><b>'+esc(s.name)+'</b><small>'+esc(supplierDetail(s))+'</small></button><button type="button" class="supplier-edit" data-edit-supplier="'+esc(s.id)+'">Επεξεργασία</button></div>';
    }).join("");
    el("supplierGrid").querySelectorAll("[data-supplier]").forEach(function(b){b.addEventListener("click",function(){
      selected=suppliers.filter(function(s){return s.id===b.getAttribute("data-supplier");})[0]||suppliers[0];
      draft=null;pendingVoiceDraft=false;el("orderPreview").hidden=true;el("orderStatus").hidden=true;
      el("orderText").placeholder="π.χ. "+(selected.example||"γράψε την παραγγελία");renderSuppliers();
    });});
    el("supplierGrid").querySelectorAll("[data-edit-supplier]").forEach(function(b){b.addEventListener("click",function(){openSupplierForm(b.getAttribute("data-edit-supplier"));});});
  }
  function openSupplierForm(id){
    var s=id?suppliers.filter(function(x){return x.id===id;})[0]:null;editingId=s?s.id:null;
    el("supplierFormTitle").textContent=s?"Επεξεργασία προμηθευτή":"Νέος προμηθευτής";
    el("supplierName").value=s?s.name:"";el("supplierCategory").value=s?(s.category||""):"";
    el("supplierChannel").value=s?s.channel:"WhatsApp";el("supplierContact").value=s?(s.contact||"demo επαφή"):"demo επαφή";
    el("supplierDays").value=s?(s.days||""):"";el("supplierForm").hidden=false;el("supplierName").focus();
  }
  el("supplierAddBtn").addEventListener("click",function(){openSupplierForm(null);});
  el("supplierCancel").addEventListener("click",function(){el("supplierForm").hidden=true;});
  el("supplierForm").addEventListener("submit",function(e){
    e.preventDefault();
    var data={id:editingId||("s"+Date.now()),name:el("supplierName").value.trim(),category:el("supplierCategory").value.trim(),channel:el("supplierChannel").value,contact:el("supplierContact").value.trim()||"demo επαφή",days:el("supplierDays").value.trim(),example:"γράψε την παραγγελία"};
    if(!data.name)return;
    if(editingId){suppliers=suppliers.map(function(s){return s.id===editingId?Object.assign({},s,data):s;});}
    else suppliers.push(data);
    selected=suppliers.filter(function(s){return s.id===data.id;})[0];
    save("alazaniDemoSuppliers",suppliers);el("supplierForm").hidden=true;renderSuppliers();
    el("orderVoiceStatus").textContent="Ο προμηθευτής αποθηκεύτηκε στο demo αυτής της συσκευής.";
  });
  function parseOrder(text){
    return String(text||"").replace(/\s+/g," ").split(/\n|;|,/).map(function(x){return x.trim();})
      .flatMap(function(x){return x.split(/\s+και\s+(?=\d)/i);})
      .map(function(x){return x.replace(/^παραγγελία\s+/i,"").trim();}).filter(Boolean);
  }
  function buildMessage(supplier,items){
    return "Γεια σας, παραγγελία από Restaurant Alazani Valley:\n"+items.map(function(x){return "• "+x;}).join("\n")+"\nΠαρακαλώ επιβεβαιώστε παραλαβή και ώρα παράδοσης. Ευχαριστούμε.";
  }
  function refreshPreview(){
    if(!draft)return;
    draft.items=el("orderItemsEdit").value.split(/\n/).map(function(x){return x.trim();}).filter(Boolean);
    el("orderMessagePreview").textContent=buildMessage(draft.supplier,draft.items);
  }
  function makeDraft(supplier,items){
    draft={supplier:supplier,items:items.slice()};
    el("orderPreviewTitle").textContent="Καθαρή λίστα για "+supplier.name+" · "+supplier.channel;
    el("orderItemsEdit").value=items.join("\n");refreshPreview();
    el("orderPreview").hidden=false;el("orderStatus").hidden=true;
  }
  el("orderItemsEdit").addEventListener("input",refreshPreview);
  function renderHistory(){
    el("ordersHistory").innerHTML=history.map(function(o,i){
      var state,btn="";
      if(o.state==="confirmed")state='<div class="order-state ok"><b>Επιβεβαιώθηκε από προμηθευτή (demo απάντηση).</b></div>';
      else if(o.state==="noreply")state='<div class="order-state warn"><b>Δεν απάντησε.</b> Ο προμηθευτής δεν απάντησε, πάρε τηλέφωνο.</div>';
      else{state='<div class="order-state wait"><b>Στάλθηκε '+esc(o.time)+'.</b> Περιμένει απάντηση. Δεν είναι επιβεβαιωμένη.</div>';
        btn='<div class="order-sim-actions"><button type="button" data-confirm="'+i+'">Demo: απάντησε επιβεβαίωση</button><button type="button" data-noreply="'+i+'">Demo: πέρασε χρόνος χωρίς απάντηση</button></div>';}
      return '<article class="order-card"><div class="order-card-head"><b>'+esc(o.supplier)+'</b><small>'+esc(o.channel||"")+' · '+esc(o.time)+'</small></div><ul>'+o.items.map(function(x){return '<li>'+esc(x)+'</li>';}).join("")+'</ul>'+state+btn+'</article>';
    }).join("")||'<p class="orders-note">Καμία παραγγελία ακόμα.</p>';
    el("ordersHistory").querySelectorAll("[data-noreply]").forEach(function(b){b.addEventListener("click",function(){
      history[+b.getAttribute("data-noreply")].state="noreply";save("alazaniDemoOrders",history);renderHistory();
      el("orderStatus").hidden=false;el("orderStatus").innerHTML='<b>Ο προμηθευτής δεν απάντησε.</b><span>Πάρε τηλέφωνο. Η παραγγελία δεν θεωρείται επιβεβαιωμένη.</span>';
    });});
    el("ordersHistory").querySelectorAll("[data-confirm]").forEach(function(b){b.addEventListener("click",function(){
      history[+b.getAttribute("data-confirm")].state="confirmed";save("alazaniDemoOrders",history);renderHistory();
      el("orderStatus").hidden=false;el("orderStatus").innerHTML='<b>Επιβεβαιώθηκε (demo απάντηση προμηθευτή).</b><span>Στο πραγματικό αυτό θα φαίνεται μόνο όταν απαντήσει ο ίδιος.</span>';
    });});
  }
  function approveDraft(){
    if(!draft)return null;refreshPreview();if(!draft.items.length)return null;
    var order={supplier:draft.supplier.name,channel:draft.supplier.channel,items:draft.items.slice(),time:nowTime(),state:"waiting",message:buildMessage(draft.supplier,draft.items)};
    history.unshift(order);save("alazaniDemoOrders",history);
    draft=null;pendingVoiceDraft=false;el("orderPreview").hidden=true;el("orderText").value="";el("assistantConfirm").hidden=true;
    el("orderStatus").hidden=false;
    el("orderStatus").innerHTML='<b>Στάλθηκε '+esc(order.time)+' (demo) με '+esc(order.channel)+'.</b><span>Περιμένει απάντηση από τον προμηθευτή. Δεν είναι επιβεβαιωμένη μέχρι να απαντήσει ο ίδιος.</span>';
    renderHistory();return order;
  }
  el("orderMake").addEventListener("click",function(){
    var items=parseOrder(el("orderText").value);
    if(!items.length){el("orderVoiceStatus").textContent="Γράψε ή μίλα πρώτα την παραγγελία. Παράδειγμα: "+(selected.example||"");el("orderText").focus();return;}
    makeDraft(selected,items);el("orderPreview").scrollIntoView({behavior:"smooth",block:"nearest"});
  });
  el("orderApprove").addEventListener("click",approveDraft);

  function speak(text){
    if(!("speechSynthesis" in window))return false;
    try{
      window.speechSynthesis.cancel();
      var u=new SpeechSynthesisUtterance(text);u.lang="el-GR";u.rate=0.96;
      var voices=window.speechSynthesis.getVoices()||[];
      var greek=voices.filter(function(v){return /^el/i.test(v.lang);})[0];
      if(greek)u.voice=greek;
      window.speechSynthesis.speak(u);return true;
    }catch(e){return false;}
  }
  function assistantReply(text,say){
    el("assistantReply").hidden=false;el("assistantReply").textContent=text;
    if(say!==false&&!speak(text))el("assistantTranscript").textContent+=" Η φωνητική απάντηση δεν υποστηρίζεται εδώ· η απάντηση φαίνεται γραπτά.";
  }
  function findSupplier(text){
    var t=norm(text);
    return suppliers.filter(function(s){
      return t.indexOf(norm(s.name))>-1||norm(s.category).split(/[, ]+/).filter(function(w){return w.length>4;}).some(function(w){return t.indexOf(w.slice(0,6))>-1;});
    })[0]||selected;
  }
  function handleCommand(raw){
    var text=String(raw||"").trim();if(!text)return;
    el("assistantTranscript").textContent="Εσύ: «"+text+"»";
    var t=norm(text);
    if(pendingVoiceDraft&&/^(ναι|ναι στείλ|στείλ|στειλ|εντάξει|οκ|ok)/.test(t)){
      var sent=approveDraft();
      assistantReply(sent?"Έφυγε στο demo προς "+sent.supplier+". Περιμένει απάντηση· δεν είναι επιβεβαιωμένη ακόμα.":"Δεν υπάρχει παραγγελία για αποστολή.");
      return;
    }
    if(pendingVoiceDraft&&/^(οχι|όχι|ακυρο|άκυρο)/.test(t)){
      pendingVoiceDraft=false;el("assistantConfirm").hidden=true;
      assistantReply("Εντάξει, δεν έφυγε. Διόρθωσέ την στην καρτέλα Παραγγελίες.");
      if(window.openOwnerScreen)window.openOwnerScreen("orders");return;
    }
    if(t.indexOf("πληροτητα")>-1||t.indexOf("γεματ")>-1){
      var pct=el("occPct")?el("occPct").textContent:"—",free=el("occFree")?el("occFree").textContent:"";
      assistantReply("Η αναμενόμενη πληρότητα από κρατήσεις είναι "+pct+". "+free+". Τα walk-in δεν μετριούνται.");return;
    }
    if(t.indexOf("κρατησ")>-1){
      var list=el("resList")?el("resList").innerText.replace(/\s+/g," ").trim():"";
      assistantReply(list?"Οι κρατήσεις που φαίνονται τώρα: "+list.slice(0,420):"Δεν βλέπω κρατήσεις στη λίστα αυτή τη στιγμή.");return;
    }
    if(t.indexOf("παραγγελ")>-1||/\d+\s*(κιλα|κιλο|κιβωτ|τεμαχ|μπουκαλ)/.test(t)){
      var supplier=findSupplier(text);selected=supplier;renderSuppliers();
      var body=text.replace(/^.*?παραγγελ\S*\s*/i,"");
      if(body.indexOf(":")>-1&&body.indexOf(":")<28)body=body.slice(body.indexOf(":")+1);
      body=body.replace(new RegExp("^"+supplier.name+"\\s*:?\\s*","i"),"").replace(/^[:\-]\s*/,"");
      var items=parseOrder(body);
      if(!items.length){assistantReply("Σε ποιον προμηθευτή και τι ακριβώς να παραγγείλω; Πες το όπως: παραγγελία λαχανικών, δέκα κιλά ντομάτες.");return;}
      makeDraft(supplier,items);pendingVoiceDraft=true;el("assistantConfirm").hidden=false;
      assistantReply("Ετοίμασα παραγγελία για "+supplier.name+": "+items.join(", ")+". Να τη στείλω; Πες ναι ή πάτα «Ναι, στείλ' τη».");
      return;
    }
    assistantReply("Στο demo καταλαβαίνω παραγγελίες προμηθευτών, κρατήσεις απόψε και πληρότητα. Δοκίμασε: «Παραγγελία λαχανικών: 10 κιλά ντομάτες, παράδοση αύριο πρωί».");
  }
  function listen(onText,statusEl){
    var SR=window.SpeechRecognition||window.webkitSpeechRecognition;
    if(!SR){statusEl.textContent="Η φωνητική αναγνώριση δεν υποστηρίζεται εδώ. Γράψε την εντολή από κάτω.";return;}
    var rec=new SR();rec.lang="el-GR";rec.interimResults=true;rec.maxAlternatives=1;
    var finalText="";
    statusEl.textContent="Ακούω… μίλα καθαρά.";
    rec.onresult=function(e){
      var interim="";
      for(var i=e.resultIndex;i<e.results.length;i++){
        if(e.results[i].isFinal)finalText+=e.results[i][0].transcript;
        else interim+=e.results[i][0].transcript;
      }
      statusEl.textContent="Ακούω: «"+(finalText+interim)+"»";
    };
    rec.onerror=function(e){statusEl.textContent="Δεν άκουσα σωστά ("+(e.error||"σφάλμα")+"). Δοκίμασε ξανά ή γράψε την εντολή.";};
    rec.onend=function(){if(finalText.trim())onText(finalText.trim());else if(statusEl.textContent.indexOf("Ακούω")===0)statusEl.textContent="Δεν άκουσα κάτι. Δοκίμασε ξανά ή γράψε την εντολή.";};
    try{rec.start();}catch(e){statusEl.textContent="Η φωνή δεν ξεκίνησε. Γράψε την εντολή από κάτω.";}
  }
  el("orderVoice").addEventListener("click",function(){
    listen(function(text){
      el("orderText").value=(el("orderText").value?el("orderText").value+", ":"")+text;
      el("orderVoiceStatus").textContent="Άκουσα: «"+text+"». Έλεγξέ το και πάτα «Φτιάξε καθαρή λίστα».";
    },el("orderVoiceStatus"));
  });
  el("assistantMic").addEventListener("click",function(){listen(handleCommand,el("assistantTranscript"));});
  el("assistantSend").addEventListener("click",function(){handleCommand(el("assistantText").value);el("assistantText").value="";});
  el("assistantYes").addEventListener("click",function(){handleCommand("ναι στείλ' τη");});
  el("assistantNo").addEventListener("click",function(){handleCommand("όχι");});
  window.AlazaniAssistant={handleCommand:handleCommand,parseOrder:parseOrder,buildMessage:buildMessage};
  renderSuppliers();renderHistory();
})();
