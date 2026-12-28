"use strict";
/* Supplier orders + owner voice assistant demo.
   Fictional suppliers, localStorage only, approval before demo send.
   No real WhatsApp/email/AI backend. Supplier confirmation is never invented. */
(function(){
  var CHANNELS=["WhatsApp","Email","SMS","Τηλέφωνο/τηλεφωνητής","Portal"];
  function channelLabel(c){
    c=String(c||"").trim();
    if(/^e-?mail$/i.test(c))return "Email";
    if(/^whats\s*app$/i.test(c))return "WhatsApp";
    if(/^sms$/i.test(c))return "SMS";
    if(/τηλεφων|phone/i.test(c))return "Τηλέφωνο/τηλεφωνητής";
    if(/portal|site|ιστοσελ/i.test(c))return "Portal";
    return CHANNELS.indexOf(c)>-1?c:"WhatsApp";
  }
  var DEFAULT_SUPPLIERS=[
    {id:"veg",name:"Μάρκος Λαχανικά",category:"λαχανικά, φρούτα",channel:"WhatsApp",contact:"0176 1234567",days:"Δευ–Σαβ πρωί",example:"10 κιλά ντομάτες, 5 κιλά αγγούρια, 2 κιβώτια λεμόνια, παράδοση αύριο πρωί"},
    {id:"meat",name:"Νίκος Κρέατα",category:"κρέας, κοτόπουλο",channel:"Email",contact:"bestellung@nikos-kreata.example.de",days:"Τετ–Σαβ",example:"8 κιλά αρνί, 6 κιλά κοτόπουλο, παράδοση αύριο"},
    {id:"drinks",name:"Ποτά Μόναχο",category:"ποτά, νερά, αναψυκτικά",channel:"SMS",contact:"0171 2345678",days:"Δευ, Πεμ",example:"2 κιβώτια νερό, 1 κιβώτιο αναψυκτικά, παράδοση μεθαύριο"},
    {id:"fish",name:"Γιώργος Ψάρια",category:"ψάρια, θαλασσινά",channel:"Portal",contact:"https://portal.giorgos-psaria.example.de",days:"Τρι, Παρ",example:"5 κιλά λαβράκι, 3 κιλά γαρίδες, παράδοση αύριο πρωί"},
    {id:"sweets",name:"Ελένη Γλυκά",category:"γλυκά, παγωτά",channel:"Τηλέφωνο/τηλεφωνητής",contact:"089 123456",days:"Δευ, Τετ, Παρ",example:"2 ταψιά μπακλαβά, 1 κιβώτιο παγωτό, παράδοση αύριο"}
  ];
  function load(key,fallback){try{var v=localStorage.getItem(key);return v?JSON.parse(v):fallback;}catch(e){return fallback;}}
  function save(key,v){try{localStorage.setItem(key,JSON.stringify(v));}catch(e){}}
  function normKey(s){return String(s||"").trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/\s+/g," ");}
  function dedupeSuppliers(list){
    var seen={},out=[];
    (Array.isArray(list)?list:[]).forEach(function(s){
      if(!s||!String(s.name||"").trim())return;
      var item=Object.assign({},s);
      var legacy={veg:"Μάρκος Λαχανικά",meat:"Νίκος Κρέατα",drinks:"Ποτά Μόναχο"};
      if(legacy[item.id]&&["Λαχανικά","Κρέας","Ποτά"].indexOf(item.name)>-1)item.name=legacy[item.id];
      item.channel=channelLabel(item.channel);
      var seed=DEFAULT_SUPPLIERS.filter(function(x){return x.id===item.id;})[0];
      if(seed&&(!item.contact||item.contact==="0176 0000000"||item.contact==="demo επαφή")){item.channel=seed.channel;item.contact=seed.contact;}
      var key=[item.name,item.contact,item.category,item.channel].map(normKey).join("|");
      if(seen[key])return;
      seen[key]=true;
      if(!item.id||out.some(function(x){return x.id===item.id;}))item.id="s"+(out.length+1)+"-"+key.length;
      out.push(item);
    });
    return out;
  }
  var suppliers=dedupeSuppliers(load("alazaniDemoSuppliers",DEFAULT_SUPPLIERS));
  if(!suppliers.length)suppliers=dedupeSuppliers(DEFAULT_SUPPLIERS);
  save("alazaniDemoSuppliers",suppliers);
  var selected=suppliers[0], draft=null, editingId=null, pendingVoiceDraft=false, pendingAction=null;
  var history=load("alazaniDemoOrders",[
    {id:"demo-veg-1",supplier:"Μάρκος Λαχανικά",channel:"WhatsApp",contact:"0176 1234567",items:["10 κιλά ντομάτες","5 κιλά αγγούρια"],time:"Χθες 21:40",state:"waiting",expected:"Αύριο 08:00–10:00",checkTime:"10:30",message:""},
    {id:"demo-drinks-1",supplier:"Ποτά Μόναχο",channel:"SMS",contact:"0171 2345678",items:["2 κιβώτια νερό","1 κιβώτιο αναψυκτικά"],time:"Χθες 18:20",state:"silent",expected:"Αύριο 08:00–10:00",checkTime:"10:30",message:""}
  ]);
  history=history.map(function(o,i){
    o.id=o.id||("order-"+i+"-"+String(o.time||"").replace(/[^0-9]/g,""));
    o.expected=o.expected||"Αύριο 08:00–10:00";o.checkTime=o.checkTime||"10:30";o.channel=channelLabel(o.channel);
    if(!o.contact){var os=suppliers.filter(function(x){return normKey(x.name)===normKey(o.supplier);})[0];if(os){o.channel=os.channel;o.contact=os.contact;}}
    if(o.state==="noreply")o.state="silent";
    return o;
  });
  var PRICE_HISTORY_SEED=[
    {supplier:"Μάρκος Λαχανικά",product:"ντομάτες",unit:"kg",price:1.70,date:"Προηγούμενο τιμολόγιο"},
    {supplier:"Μάρκος Λαχανικά",product:"ντομάτες",unit:"kg",price:1.80,date:"Τελευταίο τιμολόγιο"},
    {supplier:"Μάρκος Λαχανικά",product:"αγγούρια",unit:"kg",price:1.10,date:"Προηγούμενο τιμολόγιο"},
    {supplier:"Μάρκος Λαχανικά",product:"αγγούρια",unit:"kg",price:1.15,date:"Τελευταίο τιμολόγιο"},
    {supplier:"Λαχανικά Μόναχο",product:"ντομάτες",unit:"kg",price:1.90,date:"Άλλος προμηθευτής"}
  ];
  var priceHistory=load("alazaniDemoPriceHistory",PRICE_HISTORY_SEED);
  var invoices=load("alazaniDemoInvoices",[]);
  function el(id){return document.getElementById(id);}
  function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":">",'"':"&quot;","'":"&#39;"}[c];});}
  function nowTime(){var d=new Date();return ("0"+d.getHours()).slice(-2)+":"+("0"+d.getMinutes()).slice(-2);}
  function norm(s){return String(s||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");}
  function supplierDetail(s){return [s.category,channelLabel(s.channel)+(s.contact?" · "+s.contact:""),s.days?"Παράδοση: "+s.days:""].filter(Boolean).join(" · ");}
  function destinationText(s){return "Προς: "+s.name+" · "+channelLabel(s.channel)+(s.contact?" · "+s.contact:"");}
  var orderTab="new";
  function showOrderTab(tab){
    orderTab=tab;
    document.querySelectorAll("[data-order-tab]").forEach(function(b){var on=b.getAttribute("data-order-tab")===tab;b.classList.toggle("on",on);b.setAttribute("aria-selected",on?"true":"false");});
    document.querySelectorAll("[data-order-panel]").forEach(function(pn){pn.hidden=pn.getAttribute("data-order-panel")!==tab;});
  }
  document.querySelectorAll("[data-order-tab]").forEach(function(b){b.addEventListener("click",function(){showOrderTab(b.getAttribute("data-order-tab"));});});
  function showNewOrderFlow(){
    showOrderTab("new");el("newOrderFlow").hidden=false;el("orderStatus").hidden=true;
  }
  function contactField(channel){
    channel=channelLabel(channel);
    if(channel==="Email")return {label:"Email προμηθευτή",placeholder:"π.χ. bestellung@company.de",type:"email",inputmode:"email"};
    if(channel==="Portal")return {label:"Link portal προμηθευτή",placeholder:"π.χ. https://portal.company.de",type:"url",inputmode:"url"};
    if(channel==="SMS")return {label:"Αριθμός SMS",placeholder:"π.χ. 0171 2345678",type:"tel",inputmode:"tel"};
    if(channel==="Τηλέφωνο/τηλεφωνητής")return {label:"Τηλέφωνο / τηλεφωνητής",placeholder:"π.χ. 089 123456",type:"tel",inputmode:"tel"};
    return {label:"Αριθμός WhatsApp",placeholder:"π.χ. 0176 1234567",type:"tel",inputmode:"tel"};
  }
  function updateContactField(){
    var f=contactField(el("supplierChannel").value),input=el("supplierContact");
    el("supplierContactLabel").textContent=f.label;input.placeholder=f.placeholder;input.type=f.type;input.setAttribute("inputmode",f.inputmode);
    el("supplierFormError").hidden=true;
  }
  function validContact(channel,contact){
    channel=channelLabel(channel);contact=String(contact||"").trim();
    if(channel==="Email")return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(contact);
    if(channel==="Portal")return /^(https?:\/\/)?[a-z0-9-]+(\.[a-z0-9-]+)+([\/?#].*)?$/i.test(contact);
    return contact.replace(/[^0-9]/g,"").length>=6;
  }
  function contactError(channel){
    channel=channelLabel(channel);
    if(channel==="Email")return "Βάλε σωστό email προμηθευτή, π.χ. bestellung@company.de.";
    if(channel==="Portal")return "Βάλε σωστό link portal, π.χ. https://portal.company.de.";
    return "Βάλε σωστό αριθμό τηλεφώνου για "+channel+".";
  }
  function renderSuppliers(){
    el("supplierGrid").innerHTML=suppliers.map(function(s){
      var on=s.id===selected.id;
      return '<article class="supplier-row'+(on?' on':'')+'"><button type="button" class="supplier-main" data-supplier="'+esc(s.id)+'" role="radio" aria-checked="'+on+'"><span class="supplier-name">'+esc(s.name)+'</span><small>'+esc(supplierDetail(s))+'</small><span class="supplier-action">'+(on?'Επιλεγμένος — γράψε παραγγελία κάτω':'Πάτα για νέα παραγγελία')+'</span></button><button type="button" class="supplier-edit" data-edit-supplier="'+esc(s.id)+'">Επεξεργασία</button></article>';
    }).join("");
    el("supplierGrid").querySelectorAll("[data-supplier]").forEach(function(b){b.addEventListener("click",function(){
      selected=suppliers.filter(function(s){return s.id===b.getAttribute("data-supplier");})[0]||suppliers[0];
      draft=null;pendingVoiceDraft=false;el("orderPreview").hidden=true;showNewOrderFlow();
      el("orderText").placeholder="Νέα παραγγελία για "+selected.name+" — π.χ. "+(selected.example||"γράψε την παραγγελία");
      el("orderVoiceStatus").textContent="Νέα παραγγελία για "+selected.name+". Μίλα ή γράψε, μετά «Φτιάξε καθαρή λίστα».";
      renderSuppliers();el("orderText").scrollIntoView({behavior:"smooth",block:"center"});
    });});
    el("supplierGrid").querySelectorAll("[data-edit-supplier]").forEach(function(b){b.addEventListener("click",function(){openSupplierForm(b.getAttribute("data-edit-supplier"));});});
  }
  function openSupplierForm(id){
    var s=id?suppliers.filter(function(x){return x.id===id;})[0]:null;editingId=s?s.id:null;
    el("supplierFormTitle").textContent=s?"Επεξεργασία προμηθευτή":"Νέος προμηθευτής";
    el("supplierName").value=s?s.name:"";el("supplierCategory").value=s?(s.category||""):"";
    el("supplierChannel").value=s?channelLabel(s.channel):"WhatsApp";el("supplierContact").value=s?(s.contact||""):"";updateContactField();
    el("supplierDays").value=s?(s.days||""):"";el("supplierForm").hidden=false;el("supplierName").focus();
  }
  el("supplierChannel").addEventListener("change",updateContactField);
  el("supplierAddBtn").addEventListener("click",function(){showNewOrderFlow();openSupplierForm(null);});
  el("supplierCancel").addEventListener("click",function(){el("supplierForm").hidden=true;});
  el("supplierForm").addEventListener("submit",function(e){
    e.preventDefault();
    var data={id:editingId||("s"+Date.now()),name:el("supplierName").value.trim(),category:el("supplierCategory").value.trim(),channel:channelLabel(el("supplierChannel").value),contact:el("supplierContact").value.trim(),days:el("supplierDays").value.trim(),example:"γράψε την παραγγελία"};
    if(!data.name)return;
    if(!validContact(data.channel,data.contact)){el("supplierFormError").textContent=contactError(data.channel);el("supplierFormError").hidden=false;el("supplierContact").focus();return;}
    if(editingId){suppliers=suppliers.map(function(s){return s.id===editingId?Object.assign({},s,data):s;});}
    else suppliers.push(data);
    suppliers=dedupeSuppliers(suppliers);
    selected=suppliers.filter(function(s){return s.id===data.id;})[0]||suppliers.filter(function(s){return normKey(s.name)===normKey(data.name);})[0]||suppliers[0];
    save("alazaniDemoSuppliers",suppliers);el("supplierForm").hidden=true;renderSuppliers();
    el("orderVoiceStatus").textContent="Ο προμηθευτής αποθηκεύτηκε.";
  });
  function parseOrder(text){
    return String(text||"").replace(/\s+/g," ").split(/\n|;|,/).map(function(x){return x.trim();})
      .flatMap(function(x){return x.split(/\s+και\s+(?=\d)/i);})
      .map(function(x){return x.replace(/^παραγγελία\s+/i,"").trim();}).filter(Boolean);
  }
  function expectedDelivery(supplier,items){
    var text=norm((items||[]).join(" ")+" "+(supplier.days||""));
    var d=new Date();d.setHours(12,0,0,0);
    var add=/μεθαυριο/.test(text)?2:/αυριο|πρωι/.test(text)?1:1;
    var dayMap=[["κυριακη",0],["δευτερα",1],["τριτη",2],["τεταρτη",3],["πεμπτη",4],["παρασκευη",5],["σαββατο",6]];
    for(var i=0;i<dayMap.length;i++){if(text.indexOf(dayMap[i][0])>-1&&!/δευ–σαβ|δευ-σαβ/.test(text)){add=(dayMap[i][1]-d.getDay()+7)%7||7;break;}}
    d.setDate(d.getDate()+add);
    var days=["Κυριακή","Δευτέρα","Τρίτη","Τετάρτη","Πέμπτη","Παρασκευή","Σάββατο"];
    var label=add===1?"Αύριο":add===2?"Μεθαύριο":days[d.getDay()]+" "+d.getDate()+"/"+(d.getMonth()+1);
    var windowText=/απογευμα/.test(text)?"15:00–17:00":"08:00–10:00";
    return {expected:label+" "+windowText,checkTime:/απογευμα/.test(text)?"17:30":"10:30"};
  }
  function buildMessage(supplier,items){
    var exp=expectedDelivery(supplier,items);
    return "Γεια σας, παραγγελία από Restaurant Alazani Valley:\n"+items.map(function(x){return "• "+x;}).join("\n")+"\nΠαράδοση: "+exp.expected+". Αν υπάρχει πρόβλημα, παρακαλώ ενημερώστε μας. Ευχαριστούμε.";
  }
  function refreshPreview(){
    if(!draft)return;
    draft.items=el("orderItemsEdit").value.split(/\n/).map(function(x){return x.trim();}).filter(Boolean);
    el("orderMessagePreview").textContent=buildMessage(draft.supplier,draft.items);
  }
  function makeDraft(supplier,items){
    draft={supplier:supplier,items:items.slice()};
    showNewOrderFlow();
    el("orderPreviewTitle").textContent="Καθαρή λίστα για "+supplier.name;
    el("orderDestination").textContent=destinationText(supplier);
    el("orderItemsEdit").value=items.join("\n");refreshPreview();
    el("orderPreview").hidden=false;
  }
  el("orderItemsEdit").addEventListener("input",refreshPreview);
  function orderTimeline(o){
    var stage=o.state==="autoclosed"||o.state==="problem"?3:(o.state==="silent"||o.state==="confirmed"?2:1);
    var labels=["Στάλθηκε","Περιμένει απάντηση / παράδοση","Κλείστηκε αυτόματα"];
    return '<ol class="order-timeline">'+labels.map(function(x,i){
      return '<li class="'+(i<stage?"done":i===stage?"now":"")+'">'+esc(x)+'</li>';
    }).join("")+'</ol>';
  }
  var historyExpanded=false;
  function renderHistory(){
    var visible=historyExpanded?history:history.slice(0,2);
    el("ordersHistory").innerHTML=visible.map(function(o,i){
      var state="",btn="";
      if(o.state==="confirmed"){
        state='<div class="order-state ok"><b>Επιβεβαιώθηκε από προμηθευτή (απάντηση προμηθευτή).</b><span>Αναμενόμενη παράδοση: '+esc(o.expected)+'. Θα κλείσει αυτόματα μετά τις '+esc(o.checkTime)+' αν δεν δηλωθεί πρόβλημα.</span></div>';
        btn='<div class="order-sim-actions"><button type="button" data-autoclose="'+i+'">Προσομοίωση: πέρασε η ώρα ελέγχου '+esc(o.checkTime)+'</button></div>';
      }else if(o.state==="silent"){
        state='<div class="order-state wait"><b>Δεν απάντησε — αυτό είναι φυσιολογικό για πολλούς προμηθευτές.</b><span>Δεν θεωρείται επιβεβαιωμένη. Αναμενόμενη παράδοση: '+esc(o.expected)+'. Έλεγχος '+esc(o.checkTime)+': αν δεν δηλωθεί πρόβλημα, κλείνει αυτόματα.</span></div>';
        btn='<div class="order-sim-actions"><button type="button" data-autoclose="'+i+'">Προσομοίωση: πέρασε η ώρα ελέγχου '+esc(o.checkTime)+' χωρίς πρόβλημα</button></div>';
      }else if(o.state==="autoclosed"){
        state='<div class="order-state ok"><b>Κλείστηκε αυτόματα χωρίς αναφορά προβλήματος.</b><span>'+(o.supplierConfirmed?"Ο προμηθευτής είχε απαντήσει. ":"Ο προμηθευτής δεν απάντησε· δεν ισχυριζόμαστε ότι επιβεβαίωσε. ")+'Δεν χρειάστηκε να πατήσεις «Ήρθε».</span></div>';
      }else if(o.state==="problem"){
        state='<div class="order-state warn"><b>Δηλώθηκε πρόβλημα / δεν ήρθε.</b><span>Η παραγγελία ξανάνοιξε για έλεγχο και τηλέφωνο στον προμηθευτή.</span></div>';
        btn='<div class="order-sim-actions"><button type="button" data-undo-problem="'+i+'">Άκυρο προβλήματος</button></div>';
      }else{
        state='<div class="order-state wait"><b>Στάλθηκε '+esc(o.time)+'.</b><span>Περιμένει απάντηση ή παράδοση. Δεν είναι επιβεβαιωμένη. Αναμενόμενη παράδοση: '+esc(o.expected)+' · έλεγχος '+esc(o.checkTime)+'.</span></div>';
        btn='<div class="order-sim-actions"><button type="button" data-confirm="'+i+'">Προσομοίωση: απάντησε επιβεβαίωση</button><button type="button" data-noreply="'+i+'">Προσομοίωση: πέρασε χρόνος χωρίς απάντηση</button></div>';
      }
      if(o.state!=="problem")btn+='<button type="button" class="order-problem-btn" data-problem="'+i+'">Πρόβλημα / Δεν ήρθε</button>';
      return '<article class="order-card"><div class="order-card-head"><b>'+esc(o.supplier)+'</b><small>'+esc(o.channel||"")+' · '+esc(o.time)+'</small></div><ul>'+o.items.map(function(x){return '<li>'+esc(x)+'</li>';}).join("")+'</ul>'+orderTimeline(o)+state+btn+'</article>';
    }).join("")||'<p class="orders-note">Καμία παραγγελία ακόμα.</p>';
    if(history.length>2)el("ordersHistory").innerHTML+='<button type="button" class="history-toggle" id="historyToggle">'+(historyExpanded?'Λιγότερα':'Περισσότερα ('+(history.length-2)+' ακόμα)')+'</button>';
    var ht=el("historyToggle");if(ht)ht.addEventListener("click",function(){historyExpanded=!historyExpanded;renderHistory();});
    function bind(attr,fn){el("ordersHistory").querySelectorAll("["+attr+"]").forEach(function(b){b.addEventListener("click",function(){fn(history[+b.getAttribute(attr)]);});});}
    bind("data-noreply",function(o){
      o.state="silent";save("alazaniDemoOrders",history);renderHistory();
    });
    bind("data-confirm",function(o){
      o.state="confirmed";o.supplierConfirmed=true;save("alazaniDemoOrders",history);renderHistory();
    });
    bind("data-autoclose",function(o){
      o.state="autoclosed";save("alazaniDemoOrders",history);renderHistory();
    });
    bind("data-problem",function(o){
      o.prevState=o.state;o.state="problem";save("alazaniDemoOrders",history);renderHistory();
    });
    bind("data-undo-problem",function(o){
      o.state=o.prevState||"autoclosed";delete o.prevState;save("alazaniDemoOrders",history);renderHistory();
    });
  }
  function approveDraft(){
    if(!draft)return null;refreshPreview();if(!draft.items.length)return null;
    var exp=expectedDelivery(draft.supplier,draft.items);var order={id:"order-"+Date.now(),supplier:draft.supplier.name,channel:channelLabel(draft.supplier.channel),contact:draft.supplier.contact,items:draft.items.slice(),time:nowTime(),state:"waiting",expected:exp.expected,checkTime:exp.checkTime,message:buildMessage(draft.supplier,draft.items)};
    history.unshift(order);save("alazaniDemoOrders",history);
    draft=null;pendingVoiceDraft=false;pendingAction=null;el("orderPreview").hidden=true;el("orderText").value="";el("assistantConfirm").hidden=true;
    showOrderTab("new");el("newOrderFlow").hidden=true;el("orderStatus").hidden=false;
    el("orderStatus").innerHTML='<div class="order-success-check" aria-hidden="true">✓</div><b>Στάλθηκε με '+esc(order.channel)+'</b><span>'+esc(destinationText({name:order.supplier,channel:order.channel,contact:order.contact}))+'</span><span>Ώρα '+esc(order.time)+' · Αναμενόμενη παράδοση '+esc(order.expected)+' · Έλεγχος '+esc(order.checkTime)+'.</span><span>Δεν είναι επιβεβαιωμένη μέχρι να απαντήσει ο προμηθευτής ή να παραδοθεί. Αν δεν δηλωθεί πρόβλημα, κλείνει αυτόματα μετά τον έλεγχο.</span><div class="order-actions"><button type="button" class="oa-bigbtn main" id="successNewOrder">Νέα παραγγελία</button><button type="button" class="oa-bigbtn ghost" id="successHistory">Δες ιστορικό</button></div>';
    el("successNewOrder").addEventListener("click",function(){showNewOrderFlow();el("orderText").focus();});
    el("successHistory").addEventListener("click",function(){showOrderTab("history");});
    renderHistory();return order;
  }
  el("orderMake").addEventListener("click",function(){
    var items=parseOrder(el("orderText").value);
    if(!items.length){el("orderVoiceStatus").textContent="Γράψε ή μίλα πρώτα την παραγγελία. Παράδειγμα: "+(selected.example||"");el("orderText").focus();return;}
    makeDraft(selected,items);el("orderPreview").scrollIntoView({behavior:"smooth",block:"nearest"});
  });
  var orderSending=false;
  el("orderApprove").addEventListener("click",function(){
    if(orderSending||!draft)return;orderSending=true;
    var b=el("orderApprove");b.disabled=true;b.classList.add("sending");
    b.innerHTML='<span class="send-plane" aria-hidden="true">➤</span> Στέλνεται…';
    setTimeout(function(){
      var order=approveDraft();
      b.disabled=false;b.classList.remove("sending");b.textContent="Έγκριση και αποστολή";orderSending=false;
      if(order){el("orderStatus").classList.remove("sent-pop");void el("orderStatus").offsetWidth;el("orderStatus").classList.add("sent-pop");}
    },900);
  });


  function money(n){return Number(n||0).toFixed(2).replace(".",",")+" €";}
  function demoInvoice(){
    var d=new Date(),date=("0"+d.getDate()).slice(-2)+"/"+("0"+(d.getMonth()+1)).slice(-2)+"/"+d.getFullYear();
    return {supplier:"Μάρκος Λαχανικά",date:date,number:"1042",vatRate:7,
      items:[
        {product:"ντομάτες",qty:8,unit:"kg",unitLabel:"κιλά",price:2.05},
        {product:"αγγούρια",qty:5,unit:"kg",unitLabel:"κιλά",price:1.18}
      ]};
  }
  function compareInvoice(inv,hist){
    hist=hist||priceHistory;
    return inv.items.map(function(it){
      var same=hist.filter(function(h){return normKey(h.supplier)===normKey(inv.supplier)&&normKey(h.product)===normKey(it.product)&&h.unit===it.unit;});
      var prev=same.length?same[same.length-1].price:null;
      var avg=same.length?same.reduce(function(n,h){return n+h.price;},0)/same.length:null;
      var pct=prev?((it.price-prev)/prev*100):null;
      var other=hist.filter(function(h){return normKey(h.supplier)!==normKey(inv.supplier)&&normKey(h.product)===normKey(it.product)&&h.unit===it.unit;})[0]||null;
      return {product:it.product,unit:it.unit,price:it.price,prev:prev,avg:avg,pct:pct,alert:pct!==null&&pct>=8,other:other};
    });
  }
  function orderedQty(order,product){
    if(!order)return null;
    for(var i=0;i<order.items.length;i++){
      var t=norm(order.items[i]);
      if(t.indexOf(norm(product).slice(0,6))>-1){
        var m=t.match(/(\d+(?:[.,]\d+)?)/);if(m)return parseFloat(m[1].replace(",","."));
      }
    }
    return null;
  }
  function renderInvoiceArchive(){
    if(!el("invoiceArchive"))return;
    el("invoiceArchive").innerHTML=invoices.length?invoices.map(function(inv){
      return '<article class="invoice-archive-item"><b>'+esc(inv.supplier)+'</b><small>'+esc(inv.date)+' · '+esc(inv.number)+' · '+money(inv.gross)+'</small><span>'+esc(inv.alerts&&inv.alerts.length?inv.alerts.join(" · "):"Χωρίς σημαντική αύξηση τιμής")+'</span></article>';
    }).join(""):'<p class="orders-note">Κανένα τιμολόγιο ακόμα. Πάτα «Παράδειγμα τιμολογίου» για δοκιμή.</p>';
  }
  function processInvoice(inv,sourceLabel){
    var comparisons=compareInvoice(inv);
    var order=history.filter(function(o){return normKey(o.supplier)===normKey(inv.supplier);})[0]||null;
    var alerts=[],notes=[];
    comparisons.forEach(function(c){
      if(c.alert)alerts.push(c.product+" "+money(c.prev)+"/kg → "+money(c.price)+"/kg (+"+Math.round(c.pct)+"%)");
      else if(c.prev)notes.push(c.product+": "+money(c.prev)+"/kg → "+money(c.price)+"/kg, χωρίς σημαντική αύξηση");
      if(c.other)notes.push(c.product+" σε άλλο προμηθευτή ("+c.other.supplier+"): "+money(c.other.price)+"/kg");
    });
    inv.items.forEach(function(it){
      var oq=orderedQty(order,it.product);
      if(oq!==null&&oq!==it.qty)alerts.push(it.product+": παραγγείλαμε "+oq+" "+it.unitLabel+", τιμολόγιο γράφει "+it.qty+" "+it.unitLabel);
    });
    var net=inv.items.reduce(function(n,it){return n+it.qty*it.price;},0);
    var vat=net*inv.vatRate/100,gross=net+vat;
    var record=Object.assign({},inv,{net:net,vat:vat,gross:gross,alerts:alerts,source:sourceLabel});
    var existing=invoices.filter(function(x){return x.number===inv.number&&x.date===inv.date;})[0];
    if(existing){Object.assign(existing,record);}
    else{
      invoices.unshift(record);
      inv.items.forEach(function(it){priceHistory.push({supplier:inv.supplier,product:it.product,unit:it.unit,price:it.price,date:inv.date});});
      save("alazaniDemoPriceHistory",priceHistory);
    }
    save("alazaniDemoInvoices",invoices);renderInvoiceArchive();
    var qtyMismatch=alerts.some(function(a){return /παραγγείλαμε/.test(a);});
    if(order&&(order.state==="waiting"||order.state==="silent"||order.state==="confirmed")){
      order.invoiceNumber=inv.number;
      if(qtyMismatch){order.prevState=order.state;order.state="problem";}
      else order.state="autoclosed";
      save("alazaniDemoOrders",history);renderHistory();
    }
    var rows=inv.items.map(function(it){
      var c=comparisons.filter(function(x){return x.product===it.product;})[0];
      return '<tr><td>'+esc(it.product)+'</td><td>'+it.qty+' '+esc(it.unitLabel)+'</td><td>'+money(it.price)+'/kg</td><td>'+money(it.qty*it.price)+'</td><td>'+(c&&c.prev?money(c.prev)+"/kg":"—")+'</td></tr>';
    }).join("");
    el("invoiceResult").hidden=false;
    el("invoiceResult").innerHTML=
      '<div class="order-state '+(alerts.length?"warn":"ok")+'"><b>'+(alerts.length?"Προσοχή στο τιμολόγιο":"Τιμολόγιο εντάξει")+' (παράδειγμα ανάγνωσης).</b><span>'+esc(sourceLabel)+' Στο πραγματικό σύστημα AI/OCR θα διαβάζει τη φωτογραφία στον server· εδώ είναι προσομοίωση.</span></div>'+
      '<p><b>'+esc(inv.supplier)+'</b> · '+esc(inv.date)+' · Αρ. '+esc(inv.number)+'</p>'+
      '<div class="invoice-table-wrap"><table class="invoice-table"><thead><tr><th>Είδος</th><th>Ποσότητα</th><th>Τιμή</th><th>Σύνολο</th><th>Προηγούμενη</th></tr></thead><tbody>'+rows+'</tbody></table></div>'+
      '<p>Καθαρό: <b>'+money(net)+'</b> · ΦΠΑ '+inv.vatRate+'%: <b>'+money(vat)+'</b> · Σύνολο: <b>'+money(gross)+'</b></p>'+
      (alerts.length?'<ul class="invoice-alerts">'+alerts.map(function(a){return '<li>⚠ '+esc(a)+'</li>';}).join("")+'</ul>':"")+
      (notes.length?'<ul class="invoice-notes">'+notes.map(function(n){return '<li>'+esc(n)+'</li>';}).join("")+'</ul>':"")+
      '<p class="orders-note">Ταίριαξε με τελευταία παραγγελία '+(order?esc(order.supplier):"—")+'. Αρχειοθετήθηκε στο αρχείο τιμολογίων. Ειδοποίηση τιμής μόνο από +8% και πάνω, ίδιο προϊόν και ίδια μονάδα.</p>';
    el("invoiceResult").scrollIntoView({behavior:"smooth",block:"nearest"});
    return record;
  }
  if(el("invoiceDemoBtn"))el("invoiceDemoBtn").addEventListener("click",function(){
    processInvoice(demoInvoice(),"Παράδειγμα τιμολογίου χωρίς φωτογραφία.");
  });
  if(el("invoicePhoto"))el("invoicePhoto").addEventListener("change",function(e){
    var f=e.target.files&&e.target.files[0];if(!f)return;
    var url=URL.createObjectURL(f);
    el("invoicePreview").src=url;el("invoicePreview").hidden=false;
    el("invoiceResult").hidden=false;
    el("invoiceResult").innerHTML='<div class="order-state warn"><b>Η φωτογραφία έμεινε μόνο στη συσκευή.</b><span>Εδώ δεν γίνεται πραγματική ανάγνωση OCR. Για να δεις πώς θα φαίνεται το αποτέλεσμα, πάτα «Παράδειγμα τιμολογίου». Στο πραγματικό σύστημα η φωτογραφία θα διαβάζεται στον server και θα ταιριάζει με την παραγγελία.</span></div>';
  });
  renderInvoiceArchive();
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
  var assistantContext="app";
  function supplierMatch(text){
    var t=" "+norm(text)+" ";
    var best=null,bestScore=0;
    suppliers.forEach(function(s){
      var score=0;
      norm(s.name).replace(/\(demo\)/g,"").split(/[^a-zα-ω0-9]+/).filter(function(w){return w.length>2;}).forEach(function(w){
        if(t.indexOf(w)>-1)score+=3;
        else if(w.length>4&&t.indexOf(w.slice(0,w.length-1))>-1)score+=2;
      });
      norm(s.category).split(/[^a-zα-ω0-9]+/).filter(function(w){return w.length>4;}).forEach(function(w){
        if(t.indexOf(w.slice(0,6))>-1)score+=1;
      });
      if(score>bestScore){bestScore=score;best=s;}
    });
    return bestScore?best:null;
  }
  var ASSISTANT_TEXT={
    app:{title:"Μίλα στον γραμματέα",
      examples:"Πες π.χ. «Τι κρατήσεις έχουμε απόψε;», «Πόσο γεμάτοι είμαστε;», «Έχουμε κάτι για έγκριση;», «Βάλε κράτηση αύριο 20:00 για 4 άτομα, όνομα Παπαδόπουλος», «Σήμερα κλείνουμε στις 22:00» ή, για προμηθευτή, «Παραγγελία λαχανικών: 10 κιλά ντομάτες, παράδοση αύριο πρωί».",
      placeholder:"Γράψε εντολή στον γραμματέα"},
    orders:{title:"Γραμματέας παραγγελιών",
      examples:"Εδώ μιλάμε μόνο για παραγγελίες και προμηθευτές. Πες π.χ. «Παραγγελία στον Μάρκο: 10 κιλά ντομάτες, 5 κιλά αγγούρια, παράδοση αύριο πρωί», «Ποιος φέρνει κρέας;», «Τι παραγγελίες περιμένουμε;», «Πότε παραδίδει ο Νίκος;», «Ανέβηκε καμία τιμή στο τιμολόγιο;» ή «Επανάλαβε την τελευταία παραγγελία».",
      placeholder:"Γράψε παραγγελία ή ερώτηση για προμηθευτή"}
  };
  function setAssistantContext(ctx){
    assistantContext=ctx==="orders"?"orders":"app";
    var tx=ASSISTANT_TEXT[assistantContext];
    if(el("assistantTitle"))el("assistantTitle").textContent=tx.title;
    if(el("assistantExamples"))el("assistantExamples").textContent=tx.examples;
    if(el("assistantText"))el("assistantText").placeholder=tx.placeholder;
    clearPending();
    el("assistantReply").hidden=true;
    el("assistantTranscript").textContent="Πάτα το μικρόφωνο και μίλα. Μίλα καθαρά ή γράψε την εντολή από κάτω.";
  }
  var NUM_WORDS={ενα:1,ενας:1,μια:1,δυο:2,τρια:3,τρεις:3,τεσσερα:4,τεσσερις:4,πεντε:5,εξι:6,επτα:7,εφτα:7,οκτω:8,εννια:9,εννεα:9,δεκα:10,εντεκα:11,δωδεκα:12,δεκατρια:13,δεκατεσσερα:14,δεκαπεντε:15,εικοσι:20};
  var DAY_WORDS=[["δευτερα","Δευτέρα"],["τριτη","Τρίτη"],["τεταρτη","Τετάρτη"],["πεμπτη","Πέμπτη"],["παρασκευη","Παρασκευή"],["σαββατο","Σάββατο"],["κυριακη","Κυριακή"]];
  function parsePersons(t){
    var m=t.match(/(\d{1,2})\s*(?:ατομα|ατομων|ατομο)(?![α-ω])/);
    if(m)return +m[1];
    m=t.match(/(?:^|\s)(ενα|ενας|μια|δυο|τρια|τρεις|τεσσερα|τεσσερις|πεντε|εξι|επτα|εφτα|οκτω|εννια|εννεα|δεκα|εντεκα|δωδεκα)\s+(?:ατομα|ατομων|ατομο)(?![α-ω])/);
    if(m)return NUM_WORDS[m[1]];
    m=t.match(/(?:^|\s)για\s+(\d{1,2})(?![\d:.])/);
    return m?+m[1]:null;
  }
  function parseTime(t){
    var m=t.match(/(?:^|\s)(\d{1,2})[:.](\d{2})(?!\d)/);
    if(m)return ("0"+(+m[1])).slice(-2)+":"+m[2];
    if(/οκτωμισι|8\s*μισι/.test(t))return "20:30";
    if(/εννιαμισι|9\s*μισι/.test(t))return "21:30";
    if(/επταμισι|εφταμισι|7\s*μισι/.test(t))return "19:30";
    m=t.match(/(?:^|\s)(?:στις|ωρα|κατα τις)\s+(\d{1,2})(?:\s*(?:το βραδυ|απογευμα))?(?![\d:.])/);
    if(m){var h=+m[1];if(h>=1&&h<=11)h+=12;return ("0"+h).slice(-2)+":00";}
    m=t.match(/(?:^|\s)(?:στις|ωρα|κατα τις)\s+(επτα|εφτα|οκτω|εννια|εννεα|δεκα|εντεκα)(?![α-ω])/);
    if(m)return ("0"+(NUM_WORDS[m[1]]+12)).slice(-2)+":00";
    return null;
  }
  function parseDay(t){
    if(/(?:^|\s)αυριο(?![α-ω])/.test(t))return "Αύριο";
    if(/(?:^|\s)μεθαυριο(?![α-ω])/.test(t))return "Μεθαύριο";
    for(var i=0;i<DAY_WORDS.length;i++)if(new RegExp("(?:^|\\s)"+DAY_WORDS[i][0]+"(?![α-ω])").test(t))return DAY_WORDS[i][1];
    var m=t.match(/(?:^|\s)(\d{1,2})[\/](\d{1,2})(?!\d)/);
    if(m)return m[1]+"/"+m[2];
    return "Σήμερα";
  }
  function parseName(raw,t){
    var m=raw.match(/(?:όνομα|ονομα|στο όνομα|στο ονομα)\s+([^,.;]+)/i);
    if(m)return m[1].trim().replace(/\s+(?:στις|για)\s+.*$/i,"").trim();
    m=raw.match(/\bγια\s+(?:τον|την|το)\s+([A-Za-zΑ-Ωα-ωΆ-ώ][^,.;]*?)(?=\s+(?:στις|αύριο|αυριο|σήμερα|σημερα|απόψε|αποψε|\d)|[,.;]|$)/i);
    if(m&&!/^\d/.test(m[1].trim()))return m[1].trim();
    return "";
  }
  function parseAssistantCommand(raw,context){
    var text=String(raw||"").trim(), t=norm(text);
    var ctx=context||assistantContext;
    if(!text)return {intent:"empty"};
    if(/^(ναι|ενταξει|οκ|ok|κανε το|καντο|στειλ|στειλε|προχωρα)(?![α-ωa-z])/.test(t))return {intent:"confirm"};
    if(/^(οχι|ακυρο|σταματα|μην)(?![α-ω])/.test(t))return {intent:"cancel"};
    var nav=null;
    if(/(ανοιξε|πηγαινε|γυρνα|βαλε με|δειξε μου την καρτελα|δειξε την καρτελα)/.test(t)){
      if(/κρατησ/.test(t))nav="bookings";
      else if(/παραγγελ/.test(t))nav="orders";
      else if(/εγκρισ/.test(t))nav="approvals";
      else if(/(?:^|\s)αλλα(?![α-ω])|περισσοτερα/.test(t))nav="more";
      else if(/σημερα|αρχικη/.test(t))nav="today";
    }
    if(nav)return {intent:"navigate",screen:nav};
    if(/(επαναλαβε|ξαναστειλε|ιδια παραγγελια|τελευταια παραγγελια)/.test(t)&&!/^παραγγελ/.test(t))
      return {intent:"repeatOrder"};
    if(/τιμολογ|αυξησ.*τιμ|τιμ.*αυξη|ακριβυν|κλειστηκε αυτοματα|αυτοματο κλεισιμο|δεν ηρθε|προβλημα.*παραγγελ/.test(t))
      return {intent:"invoiceStatus"};
    if(/(τι|ποιες) παραγγελι.*(περιμεν|εκκρεμ)|παραγγελι.*(περιμενουμε|κατασταση|απαντησ|επιβεβαιωθ)|εκκρεμ.*παραγγελ|περιμενουμε απο προμηθευτ/.test(t))
      return {intent:"orderStatus"};
    if(/(βαλε|προσθεσε|νεο|νεα).{0,20}προμηθευτ|προμηθευτ.{0,10}(βαλε|προσθεσε)/.test(t))
      return {intent:"addSupplier",text:text};
    if(/(αλλαξε|διορθωσε|επεξεργασια).{0,25}προμηθευτ|προμηθευτ.{0,15}(αλλαξε|διορθωσε)/.test(t))
      return {intent:"editSupplier",text:text};
    if(/ποιος (φερνει|εχει|προμηθευει|πουλαει)|ποιοι ειναι οι προμηθευτες|ποτε παραδιδει|μερες παραδοσης|στοιχεια προμηθευτ|επαφη (του|της)|καναλι (του|της)/.test(t))
      return {intent:"supplierInfo",text:text};
    if(/(κλεινουμε|κλεισιμο|ωραριο)/.test(t)&&parseTime(t)&&/(σημερα|αποψε|νωριτερα|κλεινουμε)/.test(t))
      return {intent:"hours",time:parseTime(t),hour:+parseTime(t).slice(0,2)};
    if(/(κλεισε|κλεισιμο|κλειστη|κλειστα)/.test(t)&&/(ημερομηνια|μερα|δευτερα|τριτη|τεταρτη|πεμπτη|παρασκευη|σαββατο|κυριακη|\d{1,2}\s+(?:δεκεμβριου|ιανουαριου))/.test(t))
      return {intent:"closeDay",day:parseDay(t),text:text};
    if(/(βαλε|προσθεσε|κλεισε τραπεζι|νεα κρατηση|κρατηση για|κρατηση αυριο|κρατηση σημερα|κρατηση αποψε)/.test(t)&&/(κρατηση|τραπεζι)/.test(t))
      return {intent:"addReservation",day:parseDay(t),time:parseTime(t),persons:parsePersons(t),name:parseName(text,t),text:text};
    if(/(ωραριο|ποτε ανοιγ|τι ωρα ανοιγ|τριτη κλειστα|κυριακη|αργι)/.test(t)&&!/βαλε|κρατηση για|κλεισε τραπεζι/.test(t))return {intent:"shopInfo",topic:"hours"};
    if(/(διευθυνση|που ειναι|που βρισκεται|u-bahn|ubahn|μετρο|parking|παρκινγκ|τηλεφωνο|email)/.test(t))return {intent:"shopInfo",topic:"address"};
    if(/(lounge|κυρια αιθουσα|βεραντα|χωροι|ποσα ατομα χωρα|γιορτη|ομαδα.*ατομα)/.test(t)&&!/εγκρισ/.test(t))return {intent:"shopInfo",topic:"rooms"};
    if(/(chatschapuri|chinkali|mtsvadi|phali|badridschani|tabaka|πιατα|μενου|vegan|χορτοφαγ|κρασι|qvevri|παιδικο μενου|τιμες)/.test(t))return {intent:"shopInfo",topic:"menu"};
    if(/εγκρισ|περιμενουν|περιμενει|ομαδα για/.test(t))return {intent:"approvals"};
    if(/πληροτητα|γεματ|ελευθερα τραπεζ|ποσα τραπεζια|χωραμε/.test(t))return {intent:"occupancy"};
    if(/παραγγελ/.test(t)||/\d+\s*(κιλα|κιλο|κιβωτ|τεμαχ|μπουκαλ)/.test(t))return {intent:"supplierOrder",text:text};
    if(/κρατησ|ποιοι ερχονται|λιστα βραδιας|αποψε|σημερα|αυριο/.test(t))
      return {intent:"reservations",day:/αυριο/.test(t)?"Αύριο":"Σήμερα"};
    return {intent:"unknown"};
  }
  function statusLabel(r){return r.status==="wait"?"για έγκριση":r.status==="imp"?"επιβεβαιωμένη, προσοχή":"επιβεβαιωμένη";}
  function reservationCapacity(day,time,persons){
    if(typeof reservations==="undefined")return {used:0,cap:62,ok:true};
    var cap=(typeof OCC_CAP!=="undefined"?OCC_CAP:62), used=0;
    if(day==="Σήμερα"&&typeof occAt==="function"&&typeof occMins==="function")used=occAt(occMins(time),120).total;
    else{
      var start=typeof occMins==="function"?occMins(time):0;
      reservations.forEach(function(r){
        if(r.day!==day||typeof occMins!=="function")return;
        var s=occMins(r.time);
        if(start>=s&&start<s+120)used+=r.persons;
      });
    }
    return {used:used,cap:cap,ok:used+persons<=cap};
  }
  function askConfirm(action,question){
    pendingAction=action;pendingVoiceDraft=action.type==="supplierOrder";
    el("assistantConfirm").hidden=false;
    assistantReply(question+" Πες ναι ή πάτα «Ναι, κάν' το».");
  }
  function clearPending(){pendingAction=null;pendingVoiceDraft=false;el("assistantConfirm").hidden=true;}
  function executePending(){
    if(!pendingAction){assistantReply("Δεν υπάρχει κάτι που περιμένει επιβεβαίωση.");return;}
    var a=pendingAction;clearPending();
    if(a.type==="supplierOrder"){
      var sent=approveDraft();
      assistantReply(sent?"Στάλθηκε με "+sent.channel+" προς "+sent.supplier+(sent.contact?" ("+sent.contact+")":"")+". Περιμένει απάντηση ή παράδοση "+sent.expected+"· δεν είναι επιβεβαιωμένη. Μετά τις "+sent.checkTime+" κλείνει αυτόματα αν δεν δηλωθεί πρόβλημα.":"Δεν υπάρχει παραγγελία για αποστολή.");
    }else if(a.type==="addReservation"){
      var room=(a.notes||[]).indexOf("Lounge")>-1?"lounge":(a.notes||[]).indexOf("Βεράντα")>-1?"terrace":"main";
      addReservation({date:a.dateIso,room:room,day:window.AlazaniDates.dateLabel(a.dateIso),time:a.time,name:a.name,persons:a.persons,
        note:[(a.notes||[]).join(", "),"Χειροκίνητη — μέσω γραμματέα ιδιοκτήτριας"].filter(Boolean).join(" · "),status:a.persons>=9?"wait":"ok"});
      assistantReply("Μπήκε η κράτηση: "+a.name+", "+window.AlazaniDates.dateLabel(a.dateIso)+" "+a.time+", "+a.persons+" άτομα. "+(a.persons>=9?"Περιμένει έγκριση ιδιοκτήτριας.":"Είναι επιβεβαιωμένη στη λίστα."));
    }else if(a.type==="closeDay"){
      OA.closed[a.id]=true;
      notify("Κλείστηκε ημερομηνία: "+a.label+" ("+a.why+").",false);
      if(typeof oaRender==="function")oaRender();
      assistantReply("Έκλεισα "+a.label+". Ο γραμματέας δεν θα κλείνει κρατήσεις για τότε.");
    }else if(a.type==="addSupplier"){
      suppliers.push(a.supplier);suppliers=dedupeSuppliers(suppliers);
      selected=suppliers.filter(function(x){return normKey(x.name)===normKey(a.supplier.name);})[0]||suppliers[0];
      save("alazaniDemoSuppliers",suppliers);renderSuppliers();
      assistantReply("Μπήκε ο προμηθευτής "+selected.name+" ("+selected.category+", "+selected.channel+(selected.days?", παράδοση "+selected.days:"")+"). Τον βλέπεις στη λίστα Παραγγελιών.");
    }else if(a.type==="hours"){
      OA.closeHour=a.hour;OA.appliedHour=a.hour;
      notify("Ωράριο σήμερα: κλείνουμε "+a.hour+":00 (μέσω γραμματέα).",false);
      if(typeof oaRender==="function")oaRender();
      assistantReply("Έγινε. Σήμερα κλείνουμε στις "+a.hour+":00. Τελευταία κράτηση "+(a.hour-1)+":00.");
    }
  }
  function handleCommand(raw){
    var text=String(raw||"").trim();if(!text)return;
    el("assistantTranscript").textContent="Εσύ: «"+text+"»";
    var cmd=parseAssistantCommand(text), t=norm(text);
    if(cmd.intent==="confirm"){executePending();return;}
    if(cmd.intent==="cancel"){
      var had=!!pendingAction;clearPending();draft=null;el("orderPreview").hidden=true;
      assistantReply(had?"Εντάξει, δεν έγινε καμία αλλαγή. Διόρθωσέ το και πες το ξανά.":"Εντάξει.");
      return;
    }
    if(cmd.intent==="navigate"){
      var labels={today:"Σήμερα",bookings:"Κρατήσεις",orders:"Παραγγελίες",approvals:"Εγκρίσεις",more:"Άλλα"};
      assistantReply("Ανοίγω "+labels[cmd.screen]+".");
      if(window.openOwnerTab)window.openOwnerTab(cmd.screen);
      return;
    }
    if(assistantContext==="orders"&&["approvals","occupancy","addReservation","closeDay","hours","reservations"].indexOf(cmd.intent)>-1){
      assistantReply("Εδώ είμαι γραμματέας παραγγελιών: παραγγελίες και προμηθευτές μόνο. Για κρατήσεις, πληρότητα και εγκρίσεις πήγαινε «Σήμερα» και πάτα «Μίλα στον γραμματέα» εκεί.");
      return;
    }
    if(cmd.intent==="invoiceStatus"){
      var inv=invoices[0],closed=history.filter(function(o){return o.state==="autoclosed";});
      var prob=history.filter(function(o){return o.state==="problem";});
      var msg=[];
      if(inv)msg.push("Τελευταίο τιμολόγιο "+inv.supplier+", "+inv.date+", σύνολο "+money(inv.gross)+". "+(inv.alerts&&inv.alerts.length?"Προσοχή: "+inv.alerts.join(" · ")+".":"Καμία σημαντική αύξηση τιμής από +8% και πάνω."));
      else msg.push("Δεν έχουμε σκαναρισμένο τιμολόγιο ακόμα. Στις Παραγγελίες πάτα «Φωτογράφισε τιμολόγιο» ή «Παράδειγμα τιμολογίου».");
      if(closed.length)msg.push("Κλεισμένες αυτόματα χωρίς αναφορά προβλήματος: "+closed.map(function(o){return o.supplier;}).join(", ")+".");
      if(prob.length)msg.push("Πρόβλημα δηλωμένο: "+prob.map(function(o){return o.supplier;}).join(", ")+".");
      assistantReply(msg.join(" "));return;
    }
    if(cmd.intent==="orderStatus"){
      var waiting=history.filter(function(o){return o.state==="waiting";});
      var silent=history.filter(function(o){return o.state==="silent";});
      var confirmed=history.filter(function(o){return o.state==="confirmed";});
      var closed=history.filter(function(o){return o.state==="autoclosed";});
      var problem=history.filter(function(o){return o.state==="problem";});
      var parts=[];
      if(waiting.length)parts.push("περιμένουμε απάντηση ή παράδοση: "+waiting.map(function(o){return o.supplier+" με "+channelLabel(o.channel)+" ("+o.time+", παράδοση "+o.expected+", έλεγχος "+o.checkTime+")";}).join(" · "));
      if(silent.length)parts.push("δεν απάντησε, περιμένουμε παράδοση και αυτόματο κλείσιμο μετά τις "+silent[0].checkTime+" αν δεν δηλωθεί πρόβλημα: "+silent.map(function(o){return o.supplier;}).join(", "));
      if(confirmed.length)parts.push("επιβεβαιωμένες από προμηθευτή: "+confirmed.map(function(o){return o.supplier+" ("+o.time+")";}).join(" · "));
      if(closed.length)parts.push("κλεισμένες αυτόματα χωρίς αναφορά προβλήματος: "+closed.map(function(o){return o.supplier;}).join(", "));
      if(problem.length)parts.push("πρόβλημα / δεν ήρθε: "+problem.map(function(o){return o.supplier;}).join(", "));
      assistantReply(parts.length?"Παραγγελίες — "+parts.join(". ")+".":"Δεν έχουμε καμία παραγγελία ακόμα.");
      return;
    }
    if(cmd.intent==="supplierInfo"){
      var sup=supplierMatch(text);
      if(/ποιοι ειναι οι προμηθευτες/.test(t)||!sup){
        assistantReply("Οι προμηθευτές μας: "+suppliers.map(function(x){return x.name+" — "+supplierDetail(x);}).join(" · ")+".");
      }else{
        assistantReply(sup.name+": φέρνει "+(sup.category||"—")+", κανάλι "+sup.channel+(sup.contact?", επαφή "+sup.contact:"")+(sup.days?", παράδοση "+sup.days:"")+".");
      }
      return;
    }
    if(cmd.intent==="repeatOrder"){
      var last=history[0];
      if(!last){assistantReply("Δεν υπάρχει προηγούμενη παραγγελία για επανάληψη.");return;}
      var rsup=suppliers.filter(function(x){return normKey(x.name)===normKey(last.supplier);})[0]||supplierMatch(last.supplier);
      if(!rsup){assistantReply("Ο προμηθευτής της τελευταίας παραγγελίας ("+last.supplier+") δεν είναι πια στη λίστα. Διάλεξε προμηθευτή από τις Παραγγελίες.");return;}
      selected=rsup;renderSuppliers();makeDraft(rsup,last.items.slice());
      askConfirm({type:"supplierOrder"},"Επαναλαμβάνω την τελευταία παραγγελία για "+rsup.name+": "+last.items.join(", ")+". Να τη στείλω;");
      return;
    }
    if(cmd.intent==="addSupplier"){
      var nm=text.match(/προμηθευτ(?:η|ή|ης|ής)?\s*[:\-]?\s*([^,.;]+)/i);
      var name=nm?nm[1].trim().replace(/^(τον|την|το)\s+/i,""):"";
      if(!name||/^(νεο|νεα|καινουριο)/i.test(norm(name))){
        assistantReply("Πες μου όνομα και τι φέρνει, π.χ. «Βάλε νέο προμηθευτή Γιώργος Ψάρια, φέρνει ψάρια, WhatsApp, παράδοση Δευτέρα και Πέμπτη». Ή πάτα «+ Νέος προμηθευτής» στις Παραγγελίες και συμπλήρωσέ τον.");
        return;
      }
      var catM=text.match(/φερνει\s+([^,.;]+)/i);
      var daysM=text.match(/παραδοση\s+([^,.;]+)/i);
      var chan=/portal/i.test(text)?"Portal":/sms/i.test(text)?"SMS":/τηλεφωνητ|τηλεφωνο/i.test(norm(text))?"Τηλέφωνο/τηλεφωνητής":/e-?mail|ηλεκτρονικο ταχυδρομειο/i.test(norm(text))?"Email":/whats\s*app/i.test(text)?"WhatsApp":null;
      var contactMatch=text.match(/[^\s,;]+@[^\s,;]+\.[^\s,;]+/)||text.match(/https?:\/\/[^\s,;]+/i)||text.match(/(?:\+49|0)[0-9][0-9 \/\-]{5,}[0-9]/);
      var contact=contactMatch?contactMatch[0].trim():"";
      if(!chan||!validContact(chan,contact)){
        assistantReply("Για νέο προμηθευτή πες μου και κανάλι με επαφή: WhatsApp αριθμό, Email, SMS αριθμό, Τηλέφωνο/τηλεφωνητή ή Portal link. Π.χ. «Βάλε νέο προμηθευτή Γιώργος Ψάρια, φέρνει ψάρια, Email bestellung@company.de».");
        return;
      }
      var newSup={id:"s"+Date.now(),name:name,category:catM?catM[1].trim():"",channel:chan,contact:contact,days:daysM?daysM[1].trim():"",example:"γράψε την παραγγελία"};
      askConfirm({type:"addSupplier",supplier:newSup},
        "Να βάλω νέο προμηθευτή "+newSup.name+(newSup.category?", φέρνει "+newSup.category:"")+", "+newSup.channel+" "+newSup.contact+(newSup.days?", παράδοση "+newSup.days:"")+";");
      return;
    }
    if(cmd.intent==="editSupplier"){
      var esup=supplierMatch(text);
      if(window.openOwnerTab)window.openOwnerTab("orders");
      showNewOrderFlow();
      if(esup){openSupplierForm(esup.id);
        assistantReply("Άνοιξα την επεξεργασία για "+esup.name+" στις Παραγγελίες. Άλλαξε όνομα, τι φέρνει, κανάλι, επαφή ή ημέρες παράδοσης και πάτα Αποθήκευση.");
      }else{
        assistantReply("Ποιον προμηθευτή να αλλάξω; Πες το όνομά του, π.χ. «Άλλαξε προμηθευτή Νίκος», ή πάτα «Επεξεργασία» στην κάρτα του στις Παραγγελίες.");
      }
      return;
    }
    if(cmd.intent==="shopInfo"){
      var info={
        hours:"Ωράριο Alazani: Δευτέρα και Τετάρτη–Σάββατο 17:00–23:00, Κυριακή 14:00–23:00, Τρίτη κλειστά. Αργίες τηλέφωνο πρώτα: 0176 7018 7478.",
        address:"Alazani Valley, Schmellerstraße 17, 80337 München. U-Bahn Goetheplatz U3/U6, λίγα λεπτά περπάτημα· parking γύρω δύσκολο. Τηλέφωνο 0176 7018 7478, email kontakt@alazani-restaurant.de.",
        rooms:"Χώροι: κύρια αίθουσα έως 62, private Lounge 26 για γιορτές/οικογενειακά/εταιρικά, καλοκαίρι βεράντα. Η πληρότητα μετράει κύρια αίθουσα 62· Lounge ξεχωριστά, δεν τα προσθέτουμε τυφλά 88.",
        menu:"Κλασικά: Adjaruli Chatschapuri, Chinkali, Mtsvadi, Phali, Badridschani, Tabaka. Πολλά vegetarian/vegan, παιδικό μενού, γεωργιανά κρασιά Qvevri. Ενδεικτικά επίσημο μενού 28/12/2026: Adjaruli 19,50 €, Chinkali 13,50 €."
      };
      assistantReply(info[cmd.topic]||info.hours);return;
    }
    if(cmd.intent==="approvals"){
      var pending=(typeof reservations!=="undefined"?reservations:[]).filter(function(r){return r.status==="wait";});
      assistantReply(pending.length?
        "Έχουμε "+pending.length+(pending.length===1?" κράτηση":" κρατήσεις")+" για έγκριση: "+
          pending.map(function(r){return r.name+", "+r.day.toLowerCase()+" "+r.time+", "+r.persons+" άτομα";}).join(" · ")+".":
        "Δεν έχουμε τίποτα για έγκριση αυτή τη στιγμή.");
      return;
    }
    if(cmd.intent==="occupancy"){
      var pct=el("occPct")?el("occPct").textContent:"—",free=el("occFree")?el("occFree").textContent:"";
      var summary=el("todaySummary")?el("todaySummary").textContent:"";
      assistantReply("Η αναμενόμενη πληρότητα κύριας αίθουσας (62 θέσεις) από κρατήσεις είναι "+pct+". "+free+". "+summary+". Lounge 26 ξεχωριστά· walk-in δεν μετριούνται.");return;
    }
    if(cmd.intent==="addReservation"){
      var missing=[];
      if(!cmd.time)missing.push("ώρα");
      if(!cmd.persons)missing.push("πόσα άτομα");
      if(!cmd.name)missing.push("όνομα");
      if(missing.length){
        assistantReply("Για να βάλω την κράτηση μου λείπει: "+missing.join(", ")+". Πες το όλο μαζί, π.χ. «Βάλε κράτηση αύριο 20:00 για 4 άτομα, όνομα Παπαδόπουλος».");
        return;
      }
      var cmdNorm=norm(cmd.text||"");
      if(cmd.day==="Τρίτη"){
        assistantReply("Τρίτη το Alazani είναι κλειστά, κανονική κράτηση δεν μπαίνει. Κλειστή εκδήλωση Τρίτη μόνο κατόπιν συνεννόησης με την ιδιοκτήτρια. Διάλεξε άλλη μέρα, π.χ. Τετάρτη.");
        return;
      }
      var openHour=cmd.day==="Κυριακή"?14:17;
      if(+cmd.time.slice(0,2)<openHour){
        assistantReply(cmd.day+" ανοίγουμε στις "+openHour+":00. Διάλεξε ώρα από "+openHour+":00 και μετά.");
        return;
      }
      var resNotes=[];
      [[/lounge/,"Lounge"],[/κυρια αιθουσα/,"Κύρια αίθουσα"],[/βεραντα/,"Βεράντα"],[/γενεθλια/,"Γενέθλια"],[/γιορτη/,"Γιορτή"],[/μενου μοιρασματος/,"Μενού μοιράσματος"],[/vegan/,"Vegan"],[/χορτοφαγ/,"Χορτοφαγικό"],[/αλλεργ/,"Αλλεργία"],[/παιδικο μενου/,"Παιδικό μενού"]].forEach(function(pair){if(pair[0].test(cmdNorm))resNotes.push(pair[1]);});
      cmd.notes=resNotes;
      var capCheck=reservationCapacity(cmd.day,cmd.time,cmd.persons);
      if(!capCheck.ok){
        assistantReply("Δεν τη βάζω: "+cmd.day.toLowerCase()+" "+cmd.time+" είναι ήδη κλεισμένα "+capCheck.used+" άτομα στην κύρια αίθουσα και με "+cmd.persons+" ακόμα ξεπερνάμε τις "+capCheck.cap+" θέσεις. Διάλεξε άλλη ώρα ή Lounge.");
        return;
      }
      var dateIso=(function(){var d=new Date();d.setHours(12,0,0,0);var map={"Κυριακή":0,"Δευτέρα":1,"Τρίτη":2,"Τετάρτη":3,"Πέμπτη":4,"Παρασκευή":5,"Σάββατο":6};
        if(cmd.day==="Αύριο")d.setDate(d.getDate()+1);else if(cmd.day==="Μεθαύριο")d.setDate(d.getDate()+2);
        else if(map[cmd.day]!==undefined)d.setDate(d.getDate()+((map[cmd.day]-d.getDay()+7)%7));
        else if(/^\d+\/\d+$/.test(cmd.day)){var pp=cmd.day.split("/");d=new Date(d.getFullYear(),+pp[1]-1,+pp[0],12);}
        return window.AlazaniDates.isoDate(d);})();
      cmd.dateIso=dateIso;
      askConfirm({type:"addReservation",day:cmd.day,dateIso:dateIso,time:cmd.time,persons:cmd.persons,name:cmd.name,notes:cmd.notes},
        "Να βάλω κράτηση "+cmd.name+", "+window.AlazaniDates.dateLabel(dateIso)+" "+cmd.time+", "+cmd.persons+" άτομα"+(cmd.notes.length?" ("+cmd.notes.join(", ")+")":"")+";");
      return;
    }
    if(cmd.intent==="closeDay"){
      var match=(typeof OA_CLOSED_DAYS!=="undefined"?OA_CLOSED_DAYS:[]).filter(function(d){
        return t.indexOf(norm(d.label))>-1||norm(d.label).split(" ").some(function(w){return w.length>3&&t.indexOf(w)>-1&&/\d/.test(norm(d.label));});
      })[0];
      if(!match){
        assistantReply("Μπορώ να κλείσω: "+OA_CLOSED_DAYS.map(function(d){return d.label;}).join(", ")+". Πες π.χ. «Κλείσε "+OA_CLOSED_DAYS[0].label+"».");
        return;
      }
      if(OA.closed[match.id]){assistantReply(match.label+" είναι ήδη κλειστά.");return;}
      askConfirm({type:"closeDay",id:match.id,label:match.label,why:match.why},
        "Να κλείσω "+match.label+" ("+match.why+");");
      return;
    }
    if(cmd.intent==="hours"){
      if(cmd.hour<19||cmd.hour>23){assistantReply("Η ώρα κλεισίματος μπαίνει από 19:00 έως 23:00.");return;}
      askConfirm({type:"hours",hour:cmd.hour},"Να βάλω για σήμερα κλείσιμο στις "+cmd.hour+":00;");
      return;
    }
    if(cmd.intent==="supplierOrder"){
      var supplier=supplierMatch(text)||findSupplier(text);selected=supplier;renderSuppliers();
      var body=text.replace(/^.*?παραγγελ\S*\s*/i,"");
      if(body.indexOf(":")>-1&&body.indexOf(":")<28)body=body.slice(body.indexOf(":")+1);
      body=body.replace(/^[:\-]\s*/,"").replace(/^(στον|στην|στο|για τον|για την|για το)\s+\S+\s*/i,"");
      norm(supplier.name).replace(/\(demo\)/g,"").split(/[^a-zα-ω0-9]+/).filter(function(w){return w.length>2;}).forEach(function(w){
        body=body.replace(new RegExp("^"+w+"\\S*\\s*:?\\s*","i"),"");
      });
      body=body.replace(/^[:\-]\s*/,"");
      var items=parseOrder(body);
      if(!items.length){assistantReply("Σε ποιον προμηθευτή και τι ακριβώς να παραγγείλω; Πες το όπως: «Παραγγελία στον Μάρκο: 10 κιλά ντομάτες, 5 κιλά αγγούρια, παράδοση αύριο πρωί».");return;}
      makeDraft(supplier,items);
      askConfirm({type:"supplierOrder"},"Ετοίμασα παραγγελία για "+supplier.name+": "+items.join(", ")+". Να τη στείλω;");
      return;
    }
    if(cmd.intent==="reservations"){
      var targetIso=(function(){var d=new Date();if(cmd.day==="Αύριο")d.setDate(d.getDate()+1);return window.AlazaniDates.isoDate(d);})();
      var list=(typeof reservations!=="undefined"?reservations:[])
        .filter(function(r){return (r.date||window.AlazaniDates.today)===targetIso;})
        .slice().sort(function(a,b){return a.time<b.time?-1:1;});
      var persons=list.reduce(function(n,r){return n+r.persons;},0);
      assistantReply(list.length?
        cmd.day+" έχουμε "+list.length+(list.length===1?" κράτηση":" κρατήσεις")+", "+persons+" άτομα: "+
          list.map(function(r){return r.time+" "+r.name+" "+r.persons+" άτομα ("+statusLabel(r)+")";}).join(" · ")+".":
        cmd.day+" δεν βλέπω κρατήσεις στη λίστα.");
      return;
    }
    if(assistantContext==="orders"){
      assistantReply("Εδώ βοηθάω μόνο σε παραγγελίες και προμηθευτές. Δοκίμασε: «Παραγγελία στον Μάρκο: 10 κιλά ντομάτες, παράδοση αύριο πρωί», «Ποιος φέρνει κρέας;», «Τι παραγγελίες περιμένουμε;» ή «Επανάλαβε την τελευταία παραγγελία».");
    }else{
      assistantReply("Ο γραμματέας βοηθάει σε όλη την εφαρμογή: κρατήσεις απόψε, πληρότητα, εγκρίσεις, νέα κράτηση, κλείσιμο ημέρας ή ωραρίου, άνοιγμα καρτέλας και παραγγελίες προμηθευτών. Δοκίμασε: «Τι κρατήσεις έχουμε απόψε;»");
    }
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
  el("assistantYes").addEventListener("click",function(){handleCommand("ναι κάν' το");});
  el("assistantNo").addEventListener("click",function(){handleCommand("όχι");});
  document.querySelectorAll("[data-assistant-context]").forEach(function(b){
    b.addEventListener("click",function(){setAssistantContext(b.getAttribute("data-assistant-context"));});
  });
  window.AlazaniAssistant={handleCommand:handleCommand,parseOrder:parseOrder,buildMessage:buildMessage,parseCommand:parseAssistantCommand,reservationCapacity:reservationCapacity,setContext:setAssistantContext,getContext:function(){return assistantContext;},supplierMatch:supplierMatch,compareInvoice:compareInvoice,demoInvoice:demoInvoice,processInvoice:processInvoice,getOrders:function(){return history;},getInvoices:function(){return invoices;},showOrderTab:showOrderTab,getOrderTab:function(){return orderTab;},channelLabel:channelLabel,validContact:validContact};
  renderSuppliers();renderHistory();
})();
