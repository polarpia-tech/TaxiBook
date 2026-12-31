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
    if(CHANNELS.indexOf(c)>-1)return c;
    return c||"Άγνωστο κανάλι";
  }
  var DEFAULT_SUPPLIERS=[
    {id:"veg",name:"Μάρκος Λαχανικά",category:"λαχανικά, φρούτα",channel:"WhatsApp",contact:"0176 1234567",days:"Δευ–Σαβ πρωί",example:"10 κιλά ντομάτες, 5 κιλά αγγούρια, 2 κιβώτια λεμόνια, παράδοση αύριο πρωί"},
    {id:"meat",name:"Νίκος Κρέατα",category:"κρέας, κοτόπουλο",channel:"Email",contact:"bestellung@nikos-kreata.example.de",days:"Τετ–Σαβ",example:"8 κιλά αρνί, 6 κιλά κοτόπουλο, παράδοση αύριο"},
    {id:"drinks",name:"Ποτά Μόναχο",category:"ποτά, νερά, αναψυκτικά",channel:"SMS",contact:"0171 2345678",days:"Δευ, Πεμ",example:"2 κιβώτια νερό, 1 κιβώτιο αναψυκτικά, παράδοση μεθαύριο"},
    {id:"fish",name:"Γιώργος Ψάρια",category:"ψάρια, θαλασσινά",channel:"Portal",contact:"https://portal.giorgos-psaria.example.de",days:"Τρι, Παρ",example:"5 κιλά λαβράκι, 3 κιλά γαρίδες, παράδοση αύριο πρωί"},
    {id:"sweets",name:"Ελένη Γλυκά",category:"γλυκά, παγωτά",channel:"Τηλέφωνο/τηλεφωνητής",contact:"089 123456",days:"Δευ, Τετ, Παρ",example:"2 ταψιά μπακλαβά, 1 κιβώτιο παγωτό, παράδοση αύριο"}
  ];
  var storageWarned=false;
  function load(key,fallback){
    try{
      var v=localStorage.getItem(key);if(!v)return fallback;
      var parsed=JSON.parse(v);
      /* corrupt/wrong-shape storage must never crash the demo */
      if(Array.isArray(fallback)&&!Array.isArray(parsed))return fallback;
      if(fallback&&typeof fallback==="object"&&!Array.isArray(fallback)&&(typeof parsed!=="object"||parsed===null||Array.isArray(parsed)))return fallback;
      return parsed;
    }catch(e){return fallback;}
  }
  function save(key,v){
    try{localStorage.setItem(key,JSON.stringify(v));return true;}
    catch(e){
      if(!storageWarned){storageWarned=true;
        var st=document.getElementById("orderVoiceStatus");
        if(st)st.textContent="Προσοχή: η αποθήκευση στη συσκευή είναι γεμάτη ή κλειστή — οι αλλαγές μένουν μόνο μέχρι να κλείσει η σελίδα (demo).";
      }
      return false;
    }
  }
  function cleanList(list,keep){return (Array.isArray(list)?list:[]).filter(keep);}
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
  function isoDay(offset,hour,min){
    var d=new Date();d.setDate(d.getDate()+offset);d.setHours(hour,min||0,0,0);return d.toISOString();
  }
  function dayLabel(offset){
    var d=new Date();d.setDate(d.getDate()+offset);
    var days=["Κυριακή","Δευτέρα","Τρίτη","Τετάρτη","Πέμπτη","Παρασκευή","Σάββατο"];
    return (offset===0?"Σήμερα":offset===1?"Αύριο":offset===2?"Μεθαύριο":days[d.getDay()])+" "+d.getDate()+"/"+(d.getMonth()+1);
  }
  var history=load("alazaniDemoOrders",[
    {id:"demo-veg-1",supplier:"Μάρκος Λαχανικά",channel:"WhatsApp",contact:"0176 1234567",items:["10 κιλά ντομάτες","5 κιλά αγγούρια"],time:"Χθες 21:40",createdAt:isoDay(-1,21,40),state:"waiting",expected:dayLabel(1)+" 08:00–10:00",deliveryAt:isoDay(1,8,0),checkTime:"10:30",checkAt:isoDay(1,10,30),message:""},
    {id:"demo-drinks-1",supplier:"Ποτά Μόναχο",channel:"SMS",contact:"0171 2345678",items:["2 κιβώτια νερό","1 κιβώτιο αναψυκτικά"],time:"Χθες 18:20",createdAt:isoDay(-1,18,20),state:"silent",expected:dayLabel(1)+" 08:00–10:00",deliveryAt:isoDay(1,8,0),checkTime:"10:30",checkAt:isoDay(1,10,30),message:""}
  ]);
  history=cleanList(history,function(o){return o&&typeof o==="object"&&o.supplier&&Array.isArray(o.items);}).map(function(o,i){
    o.id=o.id||("order-"+i+"-"+String(o.time||"").replace(/[^0-9]/g,""));
    o.items=o.items.filter(function(x){return typeof x==="string"&&x.trim();});
    o.expected=o.expected||dayLabel(1)+" 08:00–10:00";o.checkTime=o.checkTime||"10:30";o.channel=channelLabel(o.channel);
    if((o.id==="demo-veg-1"||o.id==="demo-drinks-1")&&!o.checkAt){
      o.expected=dayLabel(1)+" 08:00–10:00";o.deliveryAt=isoDay(1,8,0);o.checkAt=isoDay(1,10,30);
      o.createdAt=o.createdAt||isoDay(-1,o.id==="demo-veg-1"?21:18,o.id==="demo-veg-1"?40:20);
    }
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
  var priceHistory=cleanList(load("alazaniDemoPriceHistory",PRICE_HISTORY_SEED),function(h){
    return h&&h.supplier&&h.product&&isFinite(+h.price);
  });
  var invoices=cleanList(load("alazaniDemoInvoices",[]),function(inv){
    return inv&&inv.supplier&&Array.isArray(inv.items);
  });
  function el(id){return document.getElementById(id);}
  function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":">",'"':"&quot;","'":"&#39;"}[c];});}
  function nowTime(){var d=new Date();return ("0"+d.getHours()).slice(-2)+":"+("0"+d.getMinutes()).slice(-2);}
  function norm(s){return String(s||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");}
  function supplierDetail(s){return [s.category,channelLabel(s.channel)+(s.contact?" · "+s.contact:""),s.days?"Παράδοση: "+s.days:""].filter(Boolean).join(" · ");}
  function destinationText(s){return "Προς: "+s.name+" · "+channelLabel(s.channel)+(s.contact?" · "+s.contact:" · χωρίς επαφή");}
  function channelChip(channel){return esc(channelLabel(channel));}
  function destinationHtml(s){return "Προς: "+esc(s.name)+" · "+channelChip(s.channel)+(s.contact?" · "+esc(s.contact):" · χωρίς επαφή");}
  function setDestination(node,supplier,warn){if(node)node.innerHTML=destinationHtml(supplier)+(warn?' <span class="status-wait">⚠ '+esc(warn)+'</span>':"");}
  function isKnownChannel(c){return CHANNELS.indexOf(channelLabel(c))>-1;}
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
    if(channel==="WhatsApp")return {label:"Αριθμός WhatsApp",placeholder:"π.χ. 0176 1234567",type:"tel",inputmode:"tel"};
    return {label:"Επαφή (άγνωστο κανάλι — διάλεξε κανάλι)",placeholder:"Διάλεξε πρώτα γνωστό κανάλι",type:"text",inputmode:"text"};
  }
  function updateContactField(){
    var f=contactField(el("supplierChannel").value),input=el("supplierContact");
    el("supplierContactLabel").textContent=f.label;input.placeholder=f.placeholder;input.type=f.type;input.setAttribute("inputmode",f.inputmode);
    el("supplierFormError").hidden=true;
  }
  function validContact(channel,contact){
    channel=channelLabel(channel);contact=String(contact||"").trim();
    if(!isKnownChannel(channel)||!contact||/\s/.test(contact)&&channel!=="WhatsApp"&&channel!=="SMS"&&channel!=="Τηλέφωνο/τηλεφωνητής")return false;
    if(channel==="Email"){
      if(contact.length>254||contact.indexOf("..")>-1)return false;
      var m=contact.match(/^([A-Za-z0-9.!#$%&'*+\/=?^_`{|}~-]+)@([A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+)$/);
      if(!m||/^\.|\.$/.test(m[1]))return false;
      var labels=m[2].split(".");
      return labels.every(function(x){return x&&!/^-|-$/.test(x);})&&/^[A-Za-z]{2,}$/.test(labels[labels.length-1]);
    }
    if(channel==="Portal"){
      /* scheme is required and must be https: a bare host or javascript:/data: is not a portal */
      if(!/^https:\/\//i.test(contact))return false;
      try{
        var u=new URL(contact);
        return u.protocol==="https:"&&/^[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(u.hostname)&&!u.username&&!u.password;
      }catch(e){return false;}
    }
    /* phone-like channels: optional leading +, then digits with space / - ( ) separators only */
    if(!/^\+?[0-9][0-9 \/\-()]*[0-9]$/.test(contact))return false;
    if(contact.indexOf("(")>-1&&contact.indexOf(")")<contact.indexOf("("))return false;
    var digits=contact.replace(/[^0-9]/g,"");
    if(digits.length<7||digits.length>15)return false;
    if(contact.charAt(0)==="+"&&digits.charAt(0)==="0")return false;
    if(/^00/.test(digits)&&digits.length<10)return false;
    return true;
  }
  function contactError(channel){
    channel=channelLabel(channel);
    if(channel==="Email")return "Βάλε σωστό email προμηθευτή, π.χ. bestellung@company.de.";
    if(channel==="Portal")return "Βάλε σωστό link portal με https://, π.χ. https://portal.company.de.";
    if(!isKnownChannel(channel))return "Άγνωστο κανάλι «"+channel+"». Διάλεξε WhatsApp, Email, SMS, Τηλέφωνο/τηλεφωνητής ή Portal — δεν μπαίνει WhatsApp από μόνο του.";
    return "Βάλε σωστό αριθμό για "+channel+" (7–15 ψηφία, προαιρετικά +49 μπροστά).";
  }
  function renderSuppliers(){
    el("supplierGrid").innerHTML=suppliers.map(function(s){
      var on=s.id===selected.id;
      return '<article class="supplier-row'+(on?' on':'')+'"><button type="button" class="supplier-main" data-supplier="'+esc(s.id)+'" role="radio" aria-checked="'+on+'" title="'+esc(s.name+" · "+supplierDetail(s))+'" aria-label="'+esc(s.name+", "+supplierDetail(s))+'"><span class="supplier-name">'+esc(s.name)+'</span><small title="'+esc(supplierDetail(s))+'">'+esc([s.category].filter(Boolean).join(" · "))+(s.category?' · ':'')+channelChip(s.channel)+(s.contact?' · '+esc(s.contact):'')+(s.days?' · Παράδοση: '+esc(s.days):'')+'</small><span class="supplier-action">'+(on?'Επιλεγμένος — γράψε παραγγελία κάτω':'Πάτα για νέα παραγγελία')+'</span></button><button type="button" class="supplier-edit" data-edit-supplier="'+esc(s.id)+'" aria-label="'+esc("Επεξεργασία προμηθευτή "+s.name)+'">Επεξεργασία</button></article>';
    }).join("");
    el("supplierGrid").querySelectorAll("[data-supplier]").forEach(function(b){b.addEventListener("click",function(){
      var picked=suppliers.filter(function(s){return s.id===b.getAttribute("data-supplier");})[0];
      if(!picked)return;selected=picked;
      draft=null;pendingVoiceDraft=false;el("orderPreview").hidden=true;showNewOrderFlow();
      el("orderText").placeholder="Νέα παραγγελία για "+selected.name+" — π.χ. "+(selected.example||"γράψε την παραγγελία");
      el("orderVoiceStatus").textContent="Νέα παραγγελία για "+selected.name+". Μίλα ή γράψε, μετά «Φτιάξε καθαρή λίστα».";
      renderSuppliers();el("orderText").scrollIntoView({behavior:"smooth",block:"center"});
    });});
    el("supplierGrid").querySelectorAll("[data-edit-supplier]").forEach(function(b){b.addEventListener("click",function(){openSupplierForm(b.getAttribute("data-edit-supplier"));});});
    el("supplierGrid").querySelectorAll("[data-delete-supplier]").forEach(function(b){b.addEventListener("click",function(){deleteSupplier(b.getAttribute("data-delete-supplier"));});});
  }
  function deleteSupplier(id,skipConfirm){
    var s=suppliers.filter(function(x){return x.id===id;})[0];
    if(!s)return false;
    if(suppliers.length<=1){el("orderVoiceStatus").textContent="Δεν διαγράφεται ο τελευταίος προμηθευτής. Βάλε πρώτα άλλον.";return false;}
    if(!skipConfirm&&typeof window.confirm==="function"&&!window.confirm("Διαγραφή προμηθευτή «"+s.name+"»; Οι παλιές παραγγελίες στο ιστορικό μένουν."))return false;
    suppliers=suppliers.filter(function(x){return x.id!==id;});
    if(selected&&selected.id===id)selected=suppliers[0];
    if(draft&&draft.supplier&&draft.supplier.id===id)invalidateDraft("Ο προμηθευτής της πρόχειρης παραγγελίας διαγράφηκε, οπότε η πρόχειρη λίστα ακυρώθηκε.");
    if(pendingAction&&pendingAction.type==="addSupplier"&&pendingAction.supplier&&pendingAction.supplier.id===id)clearPending();
    save("alazaniDemoSuppliers",suppliers);renderSuppliers();
    el("orderVoiceStatus").textContent="Διαγράφηκε ο προμηθευτής "+s.name+".";
    return true;
  }
  /* HTML option is "Portal (με πρόσβαση προμηθευτή)": normalize values so
     editing a Portal supplier does not silently fall back to WhatsApp. */
  Array.prototype.forEach.call(el("supplierChannel").options,function(o){o.value=channelLabel(o.textContent);});
  var supplierDeleteBtn=document.createElement("button");
  supplierDeleteBtn.type="button";supplierDeleteBtn.className="oa-bigbtn ghost";
  supplierDeleteBtn.id="supplierDeleteBtn";supplierDeleteBtn.textContent="✕ Διαγραφή προμηθευτή";supplierDeleteBtn.classList.add("danger");
  supplierDeleteBtn.hidden=true;
  el("supplierForm").appendChild(supplierDeleteBtn);
  supplierDeleteBtn.addEventListener("click",function(){
    if(!editingId)return;
    if(deleteSupplier(editingId)){closeSupplierForm();}
  });
  var supplierSheetReturnScroll=0,supplierSheetReturnFocus=null,supplierSheetCloseTimer=null;
  function closeSupplierForm(){
    var sheet=el("supplierSheet");if(!sheet||sheet.hidden)return;
    editingId=null;supplierDeleteBtn.hidden=true;
    sheet.classList.remove("open");
    document.body.classList.remove("supplier-sheet-open");
    var finish=function(){
      supplierSheetCloseTimer=null;
      sheet.hidden=true;el("supplierForm").hidden=true;
      window.scrollTo(0,supplierSheetReturnScroll);
      var target=supplierSheetReturnFocus&&document.contains(supplierSheetReturnFocus)
        ?supplierSheetReturnFocus:el("supplierAddBtn");
      if(target&&!target.hidden)target.focus({preventScroll:true});
    };
    if(window.matchMedia("(prefers-reduced-motion: reduce)").matches)finish();
    else{clearTimeout(supplierSheetCloseTimer);supplierSheetCloseTimer=setTimeout(finish,270);}
  }
  window.closeSupplierForm=closeSupplierForm;
  window.supplierSheetOpen=function(){var sheet=el("supplierSheet");return !!(sheet&&!sheet.hidden);};
  function openSupplierForm(id){
    var s=id?suppliers.filter(function(x){return x.id===id;})[0]:null;editingId=s?s.id:null;
    var sheet=el("supplierSheet");
    if(sheet&&sheet.hidden){
      supplierSheetReturnScroll=window.scrollY||document.documentElement.scrollTop||0;
      supplierSheetReturnFocus=document.activeElement;
    }
    clearTimeout(supplierSheetCloseTimer);supplierSheetCloseTimer=null;
    el("supplierFormTitle").textContent=s?"Επεξεργασία προμηθευτή":"Νέος προμηθευτής";
    el("supplierSheetTitle").textContent=s?"Επεξεργασία προμηθευτή":"Νέος προμηθευτής";
    el("supplierName").value=s?s.name:"";el("supplierCategory").value=s?(s.category||""):"";
    var chan=s?channelLabel(s.channel):"WhatsApp",sel=el("supplierChannel");
    if(!Array.prototype.some.call(sel.options,function(o){return o.value===chan||o.textContent===chan;})){
      var opt=document.createElement("option");opt.value=chan;opt.textContent=chan+" (άγνωστο)";sel.appendChild(opt);
    }
    sel.value=chan;el("supplierContact").value=s?(s.contact||""):"";updateContactField();
    if(s&&!isKnownChannel(chan)){el("supplierFormError").textContent=contactError(chan);el("supplierFormError").hidden=false;}
    el("supplierDays").value=s?(s.days||""):"";
    supplierDeleteBtn.hidden=!s;
    el("supplierForm").hidden=false;
    if(sheet){
      sheet.hidden=false;sheet.scrollTop=0;
      document.body.classList.add("supplier-sheet-open");
      requestAnimationFrame(function(){sheet.classList.add("open");});
    }
    el("supplierName").focus({preventScroll:true});
  }
  el("supplierChannel").addEventListener("change",updateContactField);
  el("supplierAddBtn").addEventListener("click",function(){showNewOrderFlow();openSupplierForm(null);});
  el("supplierCancel").addEventListener("click",closeSupplierForm);
  el("supplierSheetBack").addEventListener("click",closeSupplierForm);
  document.addEventListener("keydown",function(e){
    if(e.key==="Escape"&&window.supplierSheetOpen())closeSupplierForm();
  });
  el("supplierForm").addEventListener("submit",function(e){
    e.preventDefault();
    var data={id:editingId||("s"+Date.now()),name:el("supplierName").value.trim(),category:el("supplierCategory").value.trim(),channel:channelLabel(el("supplierChannel").value),contact:el("supplierContact").value.trim(),days:el("supplierDays").value.trim(),example:"γράψε την παραγγελία"};
    function formError(msg,field){el("supplierFormError").textContent=msg;el("supplierFormError").hidden=false;if(field)field.focus();}
    if(!data.name){formError("Βάλε όνομα προμηθευτή.",el("supplierName"));return;}
    if(data.name.length>80||data.category.length>120||data.days.length>80){formError("Κάποιο πεδίο είναι πολύ μεγάλο — κάν' το πιο σύντομο.",el("supplierName"));return;}
    if(!validContact(data.channel,data.contact)){formError(contactError(data.channel),el("supplierContact"));return;}
    var dup=suppliers.filter(function(s){return s.id!==editingId&&normKey(s.name)===normKey(data.name)&&normKey(s.contact)===normKey(data.contact);})[0];
    if(dup){formError("Υπάρχει ήδη προμηθευτής «"+dup.name+"» με την ίδια επαφή. Δεν τον έγραψα από πάνω — επεξεργάσου τον υπάρχοντα.",el("supplierName"));return;}
    if(editingId){suppliers=suppliers.map(function(s){return s.id===editingId?Object.assign({},s,data):s;});}
    else suppliers.push(data);
    suppliers=dedupeSuppliers(suppliers);
    selected=suppliers.filter(function(s){return s.id===data.id;})[0]
      ||suppliers.filter(function(s){return normKey(s.name)===normKey(data.name)&&normKey(s.contact)===normKey(data.contact);})[0]
      ||selected;
    save("alazaniDemoSuppliers",suppliers);renderSuppliers();closeSupplierForm();
    if(draft&&draft.supplier&&draft.supplier.id===data.id){
      /* preview was built from the old supplier record: refresh destination/message
         from the edited record and cancel any secretary Yes that quoted the old text */
      draft.supplier=selected;
      if(pendingAction&&pendingAction.type==="supplierOrder")clearPending();
      el("orderPreviewTitle").textContent="Καθαρή λίστα για "+selected.name;
      setDestination(el("orderDestination"),selected);
      refreshPreview();el("orderPreview").hidden=false;
      el("orderVoiceStatus").textContent="Ο προμηθευτής αποθηκεύτηκε και η πρόχειρη παραγγελία ενημερώθηκε με τη νέα επαφή. Έλεγξε το μήνυμα πριν την έγκριση.";
    }else el("orderVoiceStatus").textContent="Ο προμηθευτής αποθηκεύτηκε.";
  });
  /* Delivery wording is metadata, never an item. Decimal commas (2,5 kg) are
     protected before splitting on commas. Greek and German items both parse. */
  var DELIVERY_WORD="(?:παράδοση|παραδοση|lieferung|liefertermin|anlieferung)";
  var DAY_PHRASE="(?:σήμερα|σημερα|αύριο|αυριο|μεθαύριο|μεθαυριο|heute|übermorgen|ubermorgen|morgen|δευτέρα|δευτερα|τρίτη|τριτη|τετάρτη|τεταρτη|πέμπτη|πεμπτη|παρασκευή|παρασκευη|σάββατο|σαββατο|κυριακή|κυριακη|montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonnabend|sonntag)";
  var PART_PHRASE="(?:πρωί|πρωι|απόγευμα|απογευμα|βράδυ|βραδυ|μεσημέρι|μεσημερι|früh|fruh|morgens|vormittags|nachmittags?|abends?|mittags?)";
  function parseOrderDetails(text){
    if(window.AlazaniI18n)text=window.AlazaniI18n.normalizeInput(text);
    var raw=String(text||"").replace(/\s+/g," ").trim();
    /* protect decimal comma/dot between digits: 2,5 kg / 2.5 kg stay one number */
    var protectedText=raw.replace(/(\d),(\d)/g,"$1\u0001$2");
    var items=[],delivery=[];
    function restore(x){return x.replace(/\u0001/g,",").trim();}
    function pushDelivery(x){x=restore(x).replace(/^[\s:,-]+|[\s.]+$/g,"");if(x)delivery.push(x);}
    function pushItem(x){
      x=restore(x).replace(/^[•\-*\s]+/,"").trim();
      var before;
      do{before=x;
        x=x.replace(/^(?:παραγγελία|παραγγελια|bestellung)\s*:?\s*/i,"")
           .replace(/^(?:θέλω|θελω|θα ήθελα|θα ηθελα|παρακαλώ|παρακαλω|ich brauche|wir brauchen|ich möchte|ich mochte|ich hätte gern|bitte)\b[\s:,-]*/i,"")
           .trim();
      }while(x!==before);
      x=x.replace(/[\s,]+bitte\.?$/i,"").trim();
      if(/^(θέλω|θελω|παρακαλώ|παρακαλω|bitte|ich brauche|wir brauchen)$/i.test(x))return;
      if(x)items.push(x);
    }
    protectedText.split(/\n|;|,/).map(function(x){return x.trim();}).filter(Boolean).forEach(function(seg){
      /* split joined items: "... και 5 κιλά ..." / "... und 2,5 kg ..." and bare "10 κιλά X 5 κιλά Y" */
      var parts=seg.split(/\s+(?:και|und|sowie)\s+(?=(?:-?\d|ένα|ενα|μία|μια|δύο|δυο|τρία|τρια|τέσσερα|τεσσερα|πέντε|πεντε|ein|eine|zwei|drei|vier|fünf|funf)(?![A-Za-zΑ-Ωα-ωΆ-ώ]))/i)
        .flatMap(function(x){return x.split(/\s+(?=-?\d+(?:[\u0001.]\d+)?\s*(?:κιλά|κιλα|κιλό|κιλο|kg|kilo|κιβώτια|κιβωτια|κιβώτιο|κιβωτιο|kisten|kiste|τεμάχια|τεμαχια|stück|stuck|μπουκάλια|μπουκαλια|flaschen|ταψιά|ταψια|πακέτα|πακετα|packungen|λίτρα|λιτρα|λίτρο|λιτρο|liter|l|ματσάκια|ματσακια|ματσάκι|ματσακι|bund|bunde|σακιά|σακια|σακί|σακι|τελάρα|τελαρα)(?![A-Za-zΑ-Ωα-ωΆ-ώ]))/i);});
      parts.forEach(function(part){
        part=part.trim();if(!part)return;
        var m=part.match(new RegExp("^(.*?)(?:\\s|^)"+DELIVERY_WORD+"(?![A-Za-zΑ-Ωα-ωΆ-ώ])\\s*:?\\s*(.*)$","i"));
        if(m){if(m[1].trim())pushItem(m[1]);pushDelivery(m[2]||m[0]);return;}
        /* delivery tail may be any time expression: αύριο εξίμισι,
           αύριο 6,30, morgen halb sieben, αύριο επτά και τέταρτο */
        function deliveryTail(x){
          var dm=x.match(new RegExp("^(?:για\\s+|für\\s+|fur\\s+)?("+DAY_PHRASE+")((?:\\s+"+PART_PHRASE+")?)(\\s+.*)?$","i"));
          if(!dm)return null;
          var tail=(dm[3]||"").trim();
          if(!tail)return x.trim();
          var probe=window.AlazaniTime.parse(restore(tail),{context:"delivery"});
          return probe?x.trim():null;
        }
        var whole=deliveryTail(part);
        if(whole){pushDelivery(whole.replace(/^(?:για|für|fur)\s+/i,""));return;}
        m=part.match(new RegExp("^(.*\\S)\\s+((?:για\\s+|für\\s+|fur\\s+)?"+DAY_PHRASE+"(?:\\s+"+PART_PHRASE+")?(?:\\s+.*)?)$","i"));
        if(m&&/\d/.test(m[1])&&deliveryTail(m[2])){pushItem(m[1]);pushDelivery(m[2].replace(/^(?:για|für|fur)\s+/i,""));return;}
        pushItem(part);
      });
    });
    return {items:items,deliveryText:delivery.join(" ")};
  }
  function parseOrder(text){return parseOrderDetails(text).items;}
  function itemQuantityProblem(items){
    for(var i=0;i<(items||[]).length;i++){
      var t=norm(items[i]);
      var m=t.match(/(?:^|\s)(-?\d+(?:[.,]\d+)?)\s*(κιλα|κιλο|kg|kilo|κιβωτ|kisten|τεμαχ|stuck|μπουκαλ|flaschen|λιτρ|liter|ματσακ|bund|σακι|ταψ|πακετ|packungen)/);
      if(m&&parseFloat(m[1].replace(",","."))<=0)
        return "Η ποσότητα «"+items[i]+"» δεν γίνεται: βάλε αριθμό μεγαλύτερο από 0.";
      if(/(?:^|\s)(μηδεν|null)\s+(κιλα|κιλο|kg|κιβωτ|τεμαχ|λιτρ|ματσακ)/.test(t))
        return "Η ποσότητα «"+items[i]+"» είναι μηδέν: βάλε αριθμό μεγαλύτερο από 0 ή βγάλ' το.";
    }
    return null;
  }
  function expectedDelivery(supplier,items,deliveryText){
    /* Only the requested delivery phrase decides the date. Supplier delivery
       days (a range like "Δευ–Σαβ πρωί") must not invent tomorrow/a weekday.
       "6.30"/"18.30" are TIMES, not dates; a date needs d/m, d.m. or d.m.yyyy.
       Invalid calendar dates (31/02) and explicit past dates are flagged,
       never rolled silently. A named weekday whose morning already passed
       today means next week (Δευτέρα πρωί said Monday afternoon). */
    var raw=String(deliveryText||"");
    if(!raw&&(items||[]).length)raw=parseOrderDetails((items||[]).join(", ")).deliveryText;
    var text=norm(raw);
    var now=new Date();
    var d=new Date();d.setHours(12,0,0,0);
    var add=1,specified=!!raw.trim(),weekdayNamed=false,explicitDate=false;
    var dateMatch=text.match(/(?:^|\s)(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?(?!\d)/)
      ||text.match(/(?:^|\s)(\d{1,2})\.(\d{1,2})\.(\d{2,4})?(?!\d)/);
    var timeInfo=raw&&window.AlazaniTime?window.AlazaniTime.parse(raw,{context:"delivery"}):null;
    if(/χθες|gestern/.test(text)){
      return {expected:raw,checkTime:"",specified:specified,addDays:-1,deliveryText:raw,
        past:true,rawTime:raw};
    }
    if(/μεθαυριο|ubermorgen/.test(text))add=2;
    else if(/σημερα|heute/.test(text))add=0;
    else if(/αυριο|morgen/.test(text))add=1;
    else if(dateMatch){
      explicitDate=true;
      var yr=dateMatch[3]?(+dateMatch[3]<100?2000+ +dateMatch[3]:+dateMatch[3]):d.getFullYear();
      var target=new Date(yr,+dateMatch[2]-1,+dateMatch[1],12);
      if(target.getDate()!==+dateMatch[1]||target.getMonth()!==+dateMatch[2]-1){
        return {expected:raw,checkTime:"",specified:specified,addDays:0,deliveryText:raw,
          invalidDate:true,rawTime:dateMatch[0].trim()};
      }
      if(dateMatch[3]&&target<d){
        return {expected:raw,checkTime:"",specified:specified,addDays:Math.round((target-d)/86400000),
          deliveryText:raw,past:true,rawTime:dateMatch[0].trim()};
      }
      if(!dateMatch[3]&&target<d)target.setFullYear(yr+1);
      add=Math.round((target-d)/86400000);
    }else{
      var dayMap=[["κυριακη",0],["sonntag",0],["δευτερα",1],["montag",1],["τριτη",2],["dienstag",2],["τεταρτη",3],["mittwoch",3],["πεμπτη",4],["donnerstag",4],["παρασκευη",5],["freitag",5],["σαββατο",6],["samstag",6],["sonnabend",6]];
      for(var i=0;i<dayMap.length;i++){if(text.indexOf(dayMap[i][0])>-1){add=(dayMap[i][1]-d.getDay()+7)%7;weekdayNamed=true;break;}}
    }
    var windowText,checkTime,winStart,winEnd;
    if(timeInfo&&timeInfo.ambiguous){
      var ambDay=new Date(d);ambDay.setDate(ambDay.getDate()+add);
      return {expected:dayLabel(add)+" "+timeInfo.raw,checkTime:"",specified:specified,addDays:add,
        deliveryDateIso:isoDay(add,12,0).slice(0,10),deliveryText:raw,ambiguous:true,options:timeInfo.options,rawTime:timeInfo.raw};
    }
    if(timeInfo&&timeInfo.invalid){
      return {expected:dayLabel(add)+" "+timeInfo.raw,checkTime:"",specified:specified,addDays:add,
        deliveryText:raw,invalid:true,rawTime:timeInfo.raw};
    }
    if(timeInfo){winStart=timeInfo.h*60+timeInfo.min;winEnd=winStart;windowText=timeInfo.text;}
    else if(/απογευμα|nachmittag/.test(text)){windowText="15:00–17:00";winStart=15*60;winEnd=17*60;}
    else if(/βραδυ|abend/.test(text)){windowText="17:00–19:00";winStart=17*60;winEnd=19*60;}
    else if(/μεσημερι|mittag/.test(text)){windowText="12:00–14:00";winStart=12*60;winEnd=14*60;}
    else{windowText="08:00–10:00";winStart=8*60;winEnd=10*60;}
    var nowMin=now.getHours()*60+now.getMinutes();
    if(add===0&&winEnd<=nowMin){
      if(weekdayNamed)add=7; /* Δευτέρα πρωί, said Monday after the window: next Monday */
      else if(specified){
        return {expected:dayLabel(0)+" "+windowText,checkTime:"",specified:specified,addDays:0,
          deliveryText:raw,past:true,rawTime:windowText};
      }
    }
    var chk=winEnd+30;
    checkTime=("0"+Math.floor(chk/60)%24).slice(-2)+":"+("0"+(chk%60)).slice(-2);
    var deliv=new Date(d);deliv.setDate(deliv.getDate()+add);
    var days=["Κυριακή","Δευτέρα","Τρίτη","Τετάρτη","Πέμπτη","Παρασκευή","Σάββατο"];
    var label=add===0?"Σήμερα "+deliv.getDate()+"/"+(deliv.getMonth()+1)
      :add===1?"Αύριο "+deliv.getDate()+"/"+(deliv.getMonth()+1)
      :add===2?"Μεθαύριο "+deliv.getDate()+"/"+(deliv.getMonth()+1)
      :days[deliv.getDay()]+" "+deliv.getDate()+"/"+(deliv.getMonth()+1);
    return {expected:label+" "+windowText,checkTime:checkTime,specified:specified,addDays:add,
      deliveryText:raw,weekday:deliv.getDay(),
      deliveryDateIso:deliv.getFullYear()+"-"+("0"+(deliv.getMonth()+1)).slice(-2)+"-"+("0"+deliv.getDate()).slice(-2),
      deliveryAt:new Date(deliv.getFullYear(),deliv.getMonth(),deliv.getDate(),Math.floor(winStart/60),winStart%60).toISOString(),
      checkAt:new Date(deliv.getFullYear(),deliv.getMonth(),deliv.getDate(),Math.floor(chk/60),chk%60).toISOString()};
  }
  /* Supplier delivery days: "Δευ–Σαβ πρωί", "Δευ, Πεμ", "Τρι, Παρ", German too.
     Returns a Set-like object of weekday numbers, or null if unparseable. */
  function supplierDeliveryDays(supplier){
    var t=norm(supplier&&supplier.days||"");
    if(!t.trim())return null;
    var names=[["κυριακη",0],["κυρ",0],["sonntag",0],["so",0],["δευτερα",1],["δευ",1],["montag",1],["mo",1],
      ["τριτη",2],["τρι",2],["dienstag",2],["di",2],["τεταρτη",3],["τετ",3],["mittwoch",3],["mi",3],
      ["πεμπτη",4],["πεμ",4],["donnerstag",4],["do",4],["παρασκευη",5],["παρ",5],["freitag",5],["fr",5],
      ["σαββατο",6],["σαβ",6],["samstag",6],["sonnabend",6],["sa",6]];
    function dayOf(word){
      for(var i=0;i<names.length;i++)if(word===names[i][0])return names[i][1];
      return null;
    }
    var found={},any=false;
    t.split(/[,;/]+/).forEach(function(part){
      var range=part.split(/\s*[-–—]\s*|\s+(?:εως|bis)\s+/);
      var words=part.split(/[^a-zα-ω]+/).filter(Boolean);
      if(range.length===2){
        var a=dayOf(range[0].trim().split(/\s+/).pop()),b=dayOf(range[1].trim().split(/\s+/)[0]);
        if(a!==null&&b!==null){any=true;for(var d=a;;d=(d+1)%7){found[d]=true;if(d===b)break;}return;}
      }
      words.forEach(function(w){var d=dayOf(w);if(d!==null){found[d]=true;any=true;}});
    });
    return any?found:null;
  }
  function deliveryDayWarning(supplier,exp){
    if(!supplier||!exp||exp.weekday===undefined||exp.invalidDate||exp.past||exp.ambiguous||exp.invalid)return "";
    var days=supplierDeliveryDays(supplier);
    if(!days||days[exp.weekday])return "";
    var names=["Κυριακή","Δευτέρα","Τρίτη","Τετάρτη","Πέμπτη","Παρασκευή","Σάββατο"];
    return "Προσοχή: "+supplier.name+" παραδίδει "+supplier.days+" — η "+names[exp.weekday]+" δεν είναι στις ημέρες του. Η παραγγελία μπορεί να πάει για την επόμενη ημέρα παράδοσης.";
  }
  function messageIsGerman(supplier,items,deliveryText){
    if(supplier&&supplier.lang==="de")return true;
    var t=norm((items||[]).join(" ")+" "+(deliveryText||""));
    return /\b(ich|wir|brauche|bitte|lieferung|morgen|heute|bestellung|kilo|kisten|liter|flaschen|montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag)\b/.test(t)
      &&!/[α-ω]/.test(t);
  }
  function buildMessage(supplier,items,deliveryText){
    var clean=parseOrderDetails((items||[]).join("\n"));
    var useItems=clean.items.length?clean.items:(items||[]);
    var exp=expectedDelivery(supplier,useItems,deliveryText||clean.deliveryText);
    var de=messageIsGerman(supplier,useItems,deliveryText||clean.deliveryText);
    var subject=channelLabel(supplier&&supplier.channel)==="Email"
      ?(de?"Betreff: Bestellung Restaurant Alazani Valley – Lieferung "+exp.expected+"\n"
          :"Θέμα: Παραγγελία Restaurant Alazani Valley – παράδοση "+exp.expected+"\n")
      :"";
    if(de)return subject+"Guten Tag, Bestellung vom Restaurant Alazani Valley:\n"
      +useItems.map(function(x){return "• "+x;}).join("\n")
      +"\nLieferung: "+exp.expected+". Bei Problemen bitten wir um Rückmeldung. Vielen Dank.";
    return subject+"Γεια σας, παραγγελία από Restaurant Alazani Valley:\n"+useItems.map(function(x){return "• "+x;}).join("\n")+"\nΠαράδοση: "+exp.expected+". Αν υπάρχει πρόβλημα, παρακαλώ ενημερώστε μας. Ευχαριστούμε.";
  }
  function refreshPreview(){
    if(!draft||orderSending)return;
    var parsed=parseOrderDetails(el("orderItemsEdit").value.split(/\n/).join(", "));
    draft.items=parsed.items;
    if(parsed.deliveryText)draft.deliveryText=parsed.deliveryText;
    var warn=deliveryDayWarning(draft.supplier,expectedDelivery(draft.supplier,draft.items,draft.deliveryText));
    setDestination(el("orderDestination"),draft.supplier,warn);
    el("orderDestination").title=destinationText(draft.supplier);
    el("orderMessagePreview").textContent=buildMessage(draft.supplier,draft.items,draft.deliveryText);
    /* a correction after the secretary quoted the exact message cancels that Yes:
       the owner must hear/see the new exact text before confirming again */
    if(pendingAction&&pendingAction.type==="supplierOrder"&&pendingAction.message&&pendingAction.message!==el("orderMessagePreview").textContent){
      clearPending();
      assistantReply("Η λίστα άλλαξε, οπότε ακύρωσα το προηγούμενο «ναι». Έλεγξε το νέο ακριβές μήνυμα στην προεπισκόπηση και ζήτα ξανά αποστολή αν είναι σωστό.");
    }
  }
  function invalidateDraft(reason){
    if(orderSending)return;
    var had=!!draft;draft=null;pendingVoiceDraft=false;
    if(pendingAction&&pendingAction.type==="supplierOrder")clearPending();
    el("orderPreview").hidden=true;
    if(reason&&had)el("orderVoiceStatus").textContent=reason;
  }
  function makeDraft(supplier,items,deliveryText){
    var parsed=parseOrderDetails((items||[]).join(", "));
    draft={supplier:supplier,items:parsed.items,deliveryText:deliveryText||parsed.deliveryText||""};
    showNewOrderFlow();
    el("orderPreviewTitle").textContent="Καθαρή λίστα για "+supplier.name;
    setDestination(el("orderDestination"),supplier);
    el("orderItemsEdit").value=draft.items.join("\n");refreshPreview();
    el("orderPreview").hidden=false;
    return draft;
  }
  el("orderItemsEdit").addEventListener("input",refreshPreview);
  el("orderText").addEventListener("input",function(){
    if(draft)invalidateDraft("Άλλαξες το κείμενο, οπότε η παλιά καθαρή λίστα ακυρώθηκε. Πάτα «Φτιάξε καθαρή λίστα» για νέα προεπισκόπηση.");
  });
  function orderTimeline(o){
    var sim=" (προσομοίωση demo)";
    var steps;
    if(o.state==="confirmed")steps=[["Καταχωρήθηκε ως σταλμένη"+sim,"done"],["Προμηθευτής επιβεβαίωσε"+sim,"done"],["Αναμονή παράδοσης / αυτόματο κλείσιμο μετά τις "+o.checkTime,"now"]];
    else if(o.state==="silent")steps=[["Καταχωρήθηκε ως σταλμένη"+sim,"done"],["Δεν απάντησε"+sim+" — δεν είναι επιβεβαιωμένη","now"],["Αυτόματο κλείσιμο μετά τις "+o.checkTime+" αν δεν δηλωθεί πρόβλημα","closed"]];
    else if(o.state==="autoclosed")steps=[["Καταχωρήθηκε ως σταλμένη"+sim,"done"],[o.supplierConfirmed?"Προμηθευτής είχε επιβεβαιώσει"+sim:"Χωρίς απάντηση προμηθευτή — καμία επιβεβαίωση δεν ισχυριζόμαστε","done"],["Κλείστηκε αυτόματα χωρίς αναφορά προβλήματος"+sim,"closed"]];
    else if(o.state==="problem")steps=[["Καταχωρήθηκε ως σταλμένη"+sim,"done"],["Δηλώθηκε πρόβλημα / δεν ήρθε"+(o.problemAt?" "+o.problemAt:""),"problem"],["Ξανάνοιξε για έλεγχο — δεν είναι κλεισμένη","now"]];
    else steps=[["Καταχωρήθηκε ως σταλμένη"+sim,"done"],["Περιμένει απάντηση ή παράδοση — δεν είναι επιβεβαιωμένη","now"],["Αυτόματο κλείσιμο μετά τις "+o.checkTime+" αν δεν δηλωθεί πρόβλημα","closed"]];
    return '<ol class="order-timeline">'+steps.map(function(x){
      return '<li class="'+x[1]+'">'+esc(x[0])+'</li>';
    }).join("")+'</ol>';
  }
  var historyExpanded=false;
  function autoCloseDueOrders(){
    var now=Date.now(),changed=false;
    history.forEach(function(o){
      if(o.state==="problem"||o.state==="autoclosed")return;
      var due=o.checkAt?Date.parse(o.checkAt):NaN;
      if(isFinite(due)&&due<=now){
        o.state="autoclosed";o.autoClosedAt=new Date().toISOString();changed=true;
      }
    });
    if(changed)save("alazaniDemoOrders",history);
    return changed;
  }
  function renderHistory(){
    autoCloseDueOrders();
    var visible=historyExpanded?history:history.slice(0,2);
    el("ordersHistory").innerHTML=visible.map(function(o,i){
      var state="",btn="";
      if(o.state==="confirmed"){
        state='<div class="order-state ok"><b>Επιβεβαιώθηκε από προμηθευτή.</b><span>Αναμενόμενη παράδοση: '+esc(o.expected)+'. Θα κλείσει αυτόματα μετά τις '+esc(o.checkTime)+' αν δεν δηλωθεί πρόβλημα.</span></div>';
        btn='<div class="order-sim-actions"><button type="button" class="sim-wait" data-autoclose="'+esc(o.id)+'">Προσομοίωση: πέρασε η ώρα ελέγχου '+esc(o.checkTime)+'</button></div>';
      }else if(o.state==="silent"){
        state='<div class="order-state wait"><b>Δεν απάντησε — φυσιολογικό για πολλούς προμηθευτές.</b><span>Δεν θεωρείται επιβεβαιωμένη. Αναμενόμενη παράδοση: '+esc(o.expected)+'. Έλεγχος '+esc(o.checkTime)+': αν δεν δηλωθεί πρόβλημα, κλείνει αυτόματα.</span></div>';
        btn='<div class="order-sim-actions"><button type="button" class="sim-wait" data-autoclose="'+esc(o.id)+'">Προσομοίωση: πέρασε η ώρα ελέγχου '+esc(o.checkTime)+' χωρίς πρόβλημα</button></div>';
      }else if(o.state==="autoclosed"){
        state='<div class="order-state closed"><b>Προσομοίωση: κλείστηκε αυτόματα χωρίς αναφορά προβλήματος.</b><span>'+(o.supplierConfirmed?"Στην προσομοίωση ο προμηθευτής είχε απαντήσει. ":"Ο προμηθευτής δεν απάντησε· δεν ισχυριζόμαστε ότι επιβεβαίωσε ή ότι παραδόθηκε. ")+'Δεν χρειάστηκε να πατήσεις «Ήρθε».</span></div>';
      }else if(o.state==="problem"){
        state='<div class="order-state warn"><b>Δηλώθηκε πρόβλημα / δεν ήρθε.</b><span>Η παραγγελία ξανάνοιξε για έλεγχο και τηλέφωνο στον προμηθευτή.</span></div>';
        btn='<div class="order-sim-actions"><button type="button" data-undo-problem="'+esc(o.id)+'">Άκυρο προβλήματος</button></div>';
      }else{
        state='<div class="order-state wait"><b>Στάλθηκε '+esc(o.time)+'.</b><span>Περιμένει απάντηση ή παράδοση. Δεν είναι επιβεβαιωμένη. Αναμενόμενη παράδοση: '+esc(o.expected)+' · έλεγχος '+esc(o.checkTime)+'.</span></div>';
        btn='<div class="order-sim-actions"><button type="button" class="sim-confirm" data-confirm="'+esc(o.id)+'">Προσομοίωση: απάντησε επιβεβαίωση</button><button type="button" class="sim-wait" data-noreply="'+esc(o.id)+'">Προσομοίωση: πέρασε χρόνος χωρίς απάντηση</button></div>';
      }
      if(o.state!=="problem")btn+='<button type="button" class="order-problem-btn" data-problem="'+esc(o.id)+'">Πρόβλημα / Δεν ήρθε</button>';
      var contactLine='<p class="orders-note">Προς: '+esc(o.supplier)+' · '+channelChip(o.channel)+(o.contact?' · '+esc(o.contact):' · χωρίς αποθηκευμένη επαφή')+' · καταχώρηση '+esc(o.time)+' · αναμενόμενη παράδοση '+esc(o.expected)+' · έλεγχος '+esc(o.checkTime)+'</p>';
      var msgBlock=o.message?'<details class="order-message-details"><summary>Ακριβές μήνυμα που ετοιμάστηκε</summary><pre class="order-message">'+esc(o.message)+'</pre></details>':'<p class="orders-note">Το ακριβές μήνυμα δεν είχε αποθηκευτεί για αυτή την παλιά παραγγελία· δεν το ξαναφτιάχνουμε εκ των υστέρων.</p>';
      return '<article class="order-card"><div class="order-card-head"><b>'+esc(o.supplier)+'</b><small>'+channelChip(o.channel)+' · '+esc(o.time)+'</small></div>'+contactLine+'<ul>'+o.items.map(function(x){return '<li>'+esc(x)+'</li>';}).join("")+'</ul>'+msgBlock+orderTimeline(o)+state+btn+'</article>';
    }).join("")||'<p class="orders-note">Καμία παραγγελία ακόμα.</p>';
    if(history.length>2)el("ordersHistory").innerHTML+='<button type="button" class="history-toggle" id="historyToggle">'+(historyExpanded?'Λιγότερα':'Περισσότερα ('+(history.length-2)+' ακόμα)')+'</button>';
    var ht=el("historyToggle");if(ht)ht.addEventListener("click",function(){historyExpanded=!historyExpanded;renderHistory();});
    function bind(attr,fn){el("ordersHistory").querySelectorAll("["+attr+"]").forEach(function(b){b.addEventListener("click",function(){var o=history.filter(function(x){return x.id===b.getAttribute(attr);})[0];if(o)fn(o);});});}
    bind("data-noreply",function(o){
      o.state="silent";o.simulated=true;o.stateAt=nowTime();save("alazaniDemoOrders",history);renderHistory();
    });
    bind("data-confirm",function(o){
      o.state="confirmed";o.supplierConfirmed=true;o.simulated=true;o.stateAt=nowTime();save("alazaniDemoOrders",history);renderHistory();
    });
    bind("data-autoclose",function(o){
      o.state="autoclosed";o.simulated=true;o.stateAt=nowTime();save("alazaniDemoOrders",history);renderHistory();
    });
    bind("data-problem",function(o){
      o.prevState=o.state;o.state="problem";o.problemAt=nowTime();save("alazaniDemoOrders",history);renderHistory();
    });
    bind("data-undo-problem",function(o){
      o.state=o.prevState||"autoclosed";delete o.prevState;save("alazaniDemoOrders",history);renderHistory();
    });
  }
  setInterval(function(){if(autoCloseDueOrders())renderHistory();},60000);
  var orderSending=false;
  function setOrderSendingLock(on){
    orderSending=on;
    ["orderItemsEdit","orderText","orderMake","orderVoice"].forEach(function(id){
      var n=el(id);if(n)n.disabled=on;
    });
    document.querySelectorAll("#supplierGrid button").forEach(function(b){b.disabled=on;});
  }
  function unlockOrderApprove(){
    setOrderSendingLock(false);
    var b=el("orderApprove");if(b){b.disabled=false;b.classList.remove("sending");b.textContent="Έγκριση και αποστολή";}
  }
  function snapshotDraft(){
    if(!draft)return null;
    refreshPreview();
    return {supplier:Object.assign({},draft.supplier),items:draft.items.slice(),
      deliveryText:draft.deliveryText||"",message:buildMessage(draft.supplier,draft.items,draft.deliveryText)};
  }
  function draftProblem(){
    if(!draft)return "Δεν υπάρχει πρόχειρη παραγγελία.";
    refreshPreview();
    if(!draft.items.length)return "Η λίστα είναι άδεια. Γράψε τουλάχιστον ένα είδος — η φράση παράδοσης μόνη της δεν είναι παραγγελία.";
    if(!isKnownChannel(draft.supplier.channel))return "Άγνωστο κανάλι «"+channelLabel(draft.supplier.channel)+"» για "+draft.supplier.name+". Διόρθωσε τον προμηθευτή και διάλεξε γνωστό κανάλι· δεν στέλνουμε σε WhatsApp από μόνοι μας.";
    if(!validContact(draft.supplier.channel,draft.supplier.contact))return "Η επαφή για "+draft.supplier.name+" ("+channelLabel(draft.supplier.channel)+") δεν είναι σωστή: "+contactError(draft.supplier.channel);
    var expT=expectedDelivery(draft.supplier,draft.items,draft.deliveryText);
    if(expT.ambiguous)return "Για να μην κάνω λάθος στην παράδοση: εννοείς "+expT.options[0]+" ή "+expT.options[1]+"; Διόρθωσε την ώρα παράδοσης, π.χ. «παράδοση αύριο "+expT.options[0]+" το πρωί».";
    if(expT.invalid)return "Η ώρα παράδοσης «"+expT.rawTime+"» δεν υπάρχει. Διόρθωσέ την, π.χ. «παράδοση αύριο 6:30 το πρωί».";
    if(expT.invalidDate)return "Η ημερομηνία παράδοσης «"+expT.rawTime+"» δεν υπάρχει στο ημερολόγιο. Διόρθωσέ την, π.χ. «παράδοση 28/02» ή «παράδοση αύριο πρωί».";
    if(expT.past)return "Η παράδοση «"+(draft.deliveryText||expT.rawTime)+"» είναι στο παρελθόν. Διάλεξε μελλοντική ημέρα/ώρα, π.χ. «παράδοση αύριο πρωί».";
    var qtyProblem=itemQuantityProblem(draft.items);
    if(qtyProblem)return qtyProblem;
    return null;
  }
  function approveDraft(snapshot){
    var snap=snapshot||snapshotDraft();
    if(!snap){unlockOrderApprove();return null;}
    var problem=draftProblem();
    if(problem){el("orderVoiceStatus").textContent=problem;unlockOrderApprove();return null;}
    if(draft&&draft._approved)return null;
    if(draft)draft._approved=true;
    var exp=expectedDelivery(snap.supplier,snap.items,snap.deliveryText);
    var order={id:"order-"+Date.now(),supplier:snap.supplier.name,channel:channelLabel(snap.supplier.channel),contact:snap.supplier.contact,items:snap.items.slice(),deliveryText:snap.deliveryText||"",time:nowTime(),createdAt:new Date().toISOString(),state:"waiting",expected:exp.expected,deliveryDateIso:exp.deliveryDateIso||null,deliveryAt:exp.deliveryAt||null,checkTime:exp.checkTime,checkAt:exp.checkAt||null,message:snap.message,simulated:true};
    history.unshift(order);save("alazaniDemoOrders",history);
    draft=null;pendingVoiceDraft=false;clearPending();el("orderPreview").hidden=true;el("orderText").value="";
    showOrderTab("new");el("newOrderFlow").hidden=true;el("orderStatus").hidden=false;
    el("orderStatus").innerHTML='<div class="order-success-check" aria-hidden="true">✓</div><b>Στάλθηκε με '+esc(order.channel)+'</b><span>'+esc(destinationText({name:order.supplier,channel:order.channel,contact:order.contact}))+'</span><span>Ώρα '+esc(order.time)+' · Αναμενόμενη παράδοση '+esc(order.expected)+' · Έλεγχος '+esc(order.checkTime)+'.</span><span>Δεν είναι επιβεβαιωμένη μέχρι να απαντήσει ο προμηθευτής ή να παραδοθεί. Αν δεν δηλωθεί πρόβλημα, κλείνει αυτόματα μετά τον έλεγχο.</span><small>Προσομοίωση demo — δεν στάλθηκε πραγματικά.</small><details class="order-message-details"><summary>Ακριβές μήνυμα που ετοιμάστηκε</summary><pre class="order-message">'+esc(order.message)+'</pre></details><div class="order-actions"><button type="button" class="oa-bigbtn main" id="successNewOrder">Νέα παραγγελία</button><button type="button" class="oa-bigbtn ghost" id="successHistory">Δες ιστορικό</button></div>';
    el("successNewOrder").addEventListener("click",function(){showNewOrderFlow();el("orderText").focus();});
    el("successHistory").addEventListener("click",function(){showOrderTab("history");});
    renderHistory();unlockOrderApprove();return order;
  }
  el("orderMake").addEventListener("click",function(){
    var parsed=parseOrderDetails(el("orderText").value);
    if(!parsed.items.length){el("orderVoiceStatus").textContent=(parsed.deliveryText?"Άκουσα μόνο φράση παράδοσης («"+parsed.deliveryText+"»), κανένα είδος. ":"Γράψε ή μίλα πρώτα την παραγγελία. ")+"Παράδειγμα: "+(selected.example||"");el("orderText").focus();return;}
    var qp=itemQuantityProblem(parsed.items);
    if(qp){el("orderVoiceStatus").textContent=qp;el("orderText").focus();return;}
    makeDraft(selected,parsed.items,parsed.deliveryText);el("orderPreview").scrollIntoView({behavior:"smooth",block:"nearest"});
  });
  el("orderApprove").addEventListener("click",function(){
    if(orderSending)return;
    var problem=draftProblem();
    if(problem){el("orderVoiceStatus").textContent=problem;if(draft)el("orderItemsEdit").focus();return;}
    /* snapshot BEFORE the animation: edits during the 900ms can never
       change what was approved; the form is locked meanwhile. */
    var snap=snapshotDraft();
    setOrderSendingLock(true);
    var b=el("orderApprove");b.disabled=true;b.classList.add("sending");
    b.innerHTML='<span class="send-plane" aria-hidden="true">➤</span> Στέλνεται…';
    setTimeout(function(){
      var order=approveDraft(snap);
      unlockOrderApprove();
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
  function unitInfo(it){
    var u=norm((it&&it.unit)||""),label=norm((it&&it.unitLabel)||"");
    var all=u+" "+label;
    if(/kg|κιλ/.test(all))return {code:"kg",label:"κιλά",priceLabel:"€/kg"};
    if(/(^|\s)l($|\s)|λιτρ|liter/.test(all))return {code:"l",label:"λίτρα",priceLabel:"€/l"};
    if(/crate|kiste|κιβωτ|τελαρ/.test(all))return {code:"crate",label:"κιβώτια",priceLabel:"€/κιβώτιο"};
    if(/bunch|bund|ματσακ/.test(all))return {code:"bunch",label:"ματσάκια",priceLabel:"€/ματσάκι"};
    if(/bottle|flasche|μπουκαλ|φιαλ/.test(all))return {code:"bottle",label:"μπουκάλια",priceLabel:"€/μπουκάλι"};
    if(/tray|ταψ/.test(all))return {code:"tray",label:"ταψιά",priceLabel:"€/ταψί"};
    if(/pack|πακετ/.test(all))return {code:"pack",label:"πακέτα",priceLabel:"€/πακέτο"};
    if(/sack|σακ/.test(all))return {code:"sack",label:"σακιά",priceLabel:"€/σακί"};
    if(/piece|stuck|τεμαχ/.test(all))return {code:"piece",label:"τεμάχια",priceLabel:"€/τεμάχιο"};
    return {code:u||"unit",label:(it&&it.unitLabel)||u||"μονάδες",priceLabel:"€/"+((it&&it.unitLabel)||u||"μονάδα")};
  }
  function priceDateValue(h,index){
    var t=String(h&&h.date||"");
    var m=t.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
    if(m)return new Date(+m[3],+m[2]-1,+m[1]).getTime();
    m=t.match(/(\d{4})-(\d{2})-(\d{2})/);
    if(m)return new Date(+m[1],+m[2]-1,+m[3]).getTime();
    return index; /* seed labels keep their stored order */
  }
  function latestPrice(list){
    if(!list.length)return null;
    return list.map(function(h,i){return {h:h,v:priceDateValue(h,i),i:i};})
      .sort(function(a,b){return b.v-a.v||b.i-a.i;})[0].h;
  }
  function compareInvoice(inv,hist){
    hist=hist||priceHistory;
    return inv.items.map(function(it){
      var unit=unitInfo(it).code;
      function sameUnit(h){return unitInfo(h).code===unit;}
      function isSelf(h){return inv.number&&h.invoiceNumber===inv.number
        &&normKey(h.supplier)===normKey(inv.supplier)&&String(h.date)===String(inv.date);}
      var same=hist.filter(function(h){return normKey(h.supplier)===normKey(inv.supplier)&&normKey(h.product)===normKey(it.product)&&sameUnit(h)&&!isSelf(h);});
      var prevEntry=latestPrice(same);
      var prev=prevEntry?+prevEntry.price:null;
      var avg=same.length?same.reduce(function(n,h){return n+ +h.price;},0)/same.length:null;
      var pct=prev?((it.price-prev)/prev*100):null;
      var other=latestPrice(hist.filter(function(h){return normKey(h.supplier)!==normKey(inv.supplier)&&normKey(h.product)===normKey(it.product)&&sameUnit(h);}));
      return {product:it.product,unit:unit,price:it.price,prev:prev,prevDate:prevEntry?prevEntry.date:null,avg:avg,pct:pct,alert:pct!==null&&pct>=8,other:other};
    });
  }
  function orderedQtyInfo(order,product){
    if(!order)return null;
    var stem=norm(product).split(/\s+/)[0].slice(0,6);
    for(var i=0;i<order.items.length;i++){
      var t=norm(order.items[i]);
      var hit=t.split(/[^a-zα-ω0-9]+/).some(function(w){return w.indexOf(stem)===0;});
      if(!hit)continue;
      var m=t.match(/(\d+(?:[.,]\d+)?)\s*(κιλα|κιλο|kg|kilo|κιβωτια|κιβωτιο|kisten|kiste|τεμαχια|τεμαχιο|stuck|μπουκαλια|μπουκαλι|flaschen|λιτρα|λιτρο|liter|ματσακια|ματσακι|bund|ταψια|ταψι|πακετα|πακετο|σακια|σακι)?/);
      if(!m)continue;
      var perCrate=t.match(/(?:κιβωτι\w*|kiste\w*)\s+(?:των|a|à|je)\s*(\d+(?:[.,]\d+)?)\s*(?:κιλ|kg)/);
      return {qty:parseFloat(m[1].replace(",",".")),unit:unitInfo({unit:m[2]||""}).code,
        unitLabel:m[2]||"",kgPerCrate:perCrate?parseFloat(perCrate[1].replace(",",".")):null,text:order.items[i]};
    }
    return null;
  }
  function orderedQty(order,product){
    var info=orderedQtyInfo(order,product);return info?info.qty:null;
  }
  function renderInvoiceArchive(){
    if(!el("invoiceArchive"))return;
    var invHtml=invoices.length?invoices.map(function(inv){
      var ord=inv.orderId?history.filter(function(o){return o.id===inv.orderId;})[0]:null;
      return '<article class="invoice-archive-item"><b>'+esc(inv.supplier)+'</b><small>'+esc(inv.date)+' · '+esc(inv.number)+' · '+money(inv.gross)+'</small><span>'+esc(inv.alerts&&inv.alerts.length?inv.alerts.join(" · "):"Χωρίς σημαντική αύξηση τιμής")+'</span>'
        +(ord?'<small>Παραγγελία: '+esc(ord.supplier)+' · '+esc(ord.expected||ord.time)+' · '+esc(ord.state)+'</small>':"")
        +'</article>';
    }).join(""):'<p class="orders-note">Κανένα τιμολόγιο ακόμα. Πάτα «Παράδειγμα τιμολογίου» για δοκιμή.</p>';
    /* latest known price per supplier/product/unit, reachable in this tab */
    var seen={},latest=[];
    priceHistory.slice().reverse().forEach(function(h){
      var k=normKey(h.supplier)+"|"+normKey(h.product)+"|"+unitInfo(h).code;
      if(seen[k])return;seen[k]=true;latest.push(h);
    });
    var priceHtml=latest.length?'<div class="invoice-price-history"><h4>Τελευταίες τιμές</h4>'
      +latest.slice(0,12).map(function(h){
        return '<p class="orders-note">'+esc(h.supplier)+' · '+esc(h.product)+': <b>'+money(h.price)+'/'+esc(unitInfo(h).label.replace(/α$/,""))+'</b> <small>('+esc(h.date||"")+")</small></p>";
      }).join("")+"</div>":"";
    el("invoiceArchive").innerHTML=invHtml+priceHtml;
  }
  function processInvoice(inv,sourceLabel,opts){
    opts=opts||{};var exampleOnly=!!opts.example;
    var comparisons=compareInvoice(inv);
    var order=history.filter(function(o){return normKey(o.supplier)===normKey(inv.supplier);})[0]||null;
    var alerts=[],notes=[];
    function round2(n){return Math.round((+n||0)*100)/100;}
    comparisons.forEach(function(c){
      var pl="€/"+unitInfo({unit:c.unit}).label.replace(/α$/,"");
      if(c.alert)alerts.push(c.product+" "+money(c.prev)+pl.replace("€","")+" → "+money(c.price)+pl.replace("€","")+" (+"+Math.round(c.pct)+"%)");
      else if(c.prev)notes.push(c.product+": "+money(c.prev)+pl.replace("€","")+" → "+money(c.price)+pl.replace("€","")+", χωρίς σημαντική αύξηση");
      if(c.other)notes.push(c.product+" σε άλλο προμηθευτή ("+c.other.supplier+"): "+money(c.other.price)+pl.replace("€",""));
    });
    inv.items.forEach(function(it){
      if(!isFinite(+it.qty)||+it.qty<0||!isFinite(+it.price)||+it.price<0){
        alerts.push(it.product+": ποσότητα/τιμή δεν διαβάστηκε σωστά — έλεγξε το τιμολόγιο.");
        return;
      }
      var info=orderedQtyInfo(order,it.product),ui=unitInfo(it);
      if(!info)return;
      var ordered=info.qty,comparable=true;
      if(info.unit!==ui.code){
        var per=it.kgPerCrate||info.kgPerCrate;
        if(info.unit==="crate"&&ui.code==="kg"&&per)ordered=info.qty*per;
        else if(info.unit==="kg"&&ui.code==="crate"&&per)ordered=info.qty/per;
        else comparable=false;
      }
      if(!comparable)notes.push(it.product+": παραγγείλαμε «"+info.text+"», τιμολόγιο "+it.qty+" "+ui.label+" — διαφορετικές μονάδες, δεν συγκρίνονται χωρίς βάρος κιβωτίου.");
      else if(Math.abs(ordered-it.qty)>0.001)
        alerts.push(it.product+": παραγγείλαμε "+ordered+" "+ui.label+", τιμολόγιο γράφει "+it.qty+" "+ui.label);
    });
    /* demo-safe money: cents rounding per line, discount before VAT,
       VAT grouped by rate, Pfand/fees after VAT, nothing invented. */
    var lines=inv.items.map(function(it){
      return {it:it,total:round2(Math.max(0,+it.qty||0)*Math.max(0,+it.price||0)),
        rate:it.vatRate!=null?+it.vatRate:(inv.vatRate!=null?+inv.vatRate:null)};
    });
    var netBeforeDiscount=round2(lines.reduce(function(n,l){return n+l.total;},0));
    var discount=round2(inv.discount!=null?+inv.discount
      :(inv.discountPct!=null?netBeforeDiscount*+inv.discountPct/100:0));
    if(discount<0)discount=0;if(discount>netBeforeDiscount)discount=netBeforeDiscount;
    var net=round2(netBeforeDiscount-discount);
    var vatByRate={},vatKnown=true;
    lines.forEach(function(l){
      if(l.rate===null||!isFinite(l.rate)||l.rate<0||l.rate>30){vatKnown=false;return;}
      var share=netBeforeDiscount?l.total/netBeforeDiscount:0;
      vatByRate[l.rate]=(vatByRate[l.rate]||0)+net*share*l.rate/100;
    });
    var vat=vatKnown?round2(Object.keys(vatByRate).reduce(function(n,k){return n+vatByRate[k];},0)):0;
    var pfand=round2(Math.max(0,+inv.pfand||+inv.deposit||0));
    var fees=round2(Math.max(0,+inv.fees||+inv.shipping||0));
    var gross=round2(net+vat+pfand+fees);
    var record=Object.assign({},inv,{net:net,netBeforeDiscount:netBeforeDiscount,discount:discount,
      vat:vat,vatKnown:vatKnown,pfand:pfand,fees:fees,gross:gross,alerts:alerts,notes:notes,
      orderId:order?order.id:null,source:sourceLabel,example:exampleOnly});
    var qtyMismatch=alerts.some(function(a){return /παραγγείλαμε/.test(a);});
    if(!exampleOnly){
      var existing=invoices.filter(function(x){
        return normKey(x.supplier)===normKey(inv.supplier)&&x.number===inv.number&&x.date===inv.date;
      })[0];
      if(existing)Object.assign(existing,record);
      else invoices.unshift(record);
      /* re-processing the same invoice replaces its price entries,
         never duplicates them and never overwrites another supplier */
      priceHistory=priceHistory.filter(function(h){
        return !(h.invoiceNumber===inv.number&&normKey(h.supplier)===normKey(inv.supplier)&&String(h.date)===String(inv.date));
      });
      inv.items.forEach(function(it){
        if(isFinite(+it.price)&&+it.price>=0)
          priceHistory.push({supplier:inv.supplier,product:it.product,unit:unitInfo(it).code,price:+it.price,date:inv.date,invoiceNumber:inv.number});
      });
      save("alazaniDemoPriceHistory",priceHistory);
      save("alazaniDemoInvoices",invoices);renderInvoiceArchive();
    }
    /* an example must never close/problem a real (or seed) order */
    if(!exampleOnly&&order&&(order.state==="waiting"||order.state==="silent"||order.state==="confirmed")){
      order.invoiceNumber=inv.number;
      if(qtyMismatch){order.prevState=order.state;order.state="problem";}
      else order.state="autoclosed";
      save("alazaniDemoOrders",history);renderHistory();
    }
    var rows=inv.items.map(function(it){
      var c=comparisons.filter(function(x){return x.product===it.product;})[0];
      var ui=unitInfo(it);return '<tr><td>'+esc(it.product)+'</td><td>'+it.qty+' '+esc(ui.label)+'</td><td>'+money(it.price)+'/'+esc(ui.label.replace(/α$/,""))+'</td><td>'+money(Math.round(it.qty*it.price*100)/100)+'</td><td>'+(c&&c.prev?money(c.prev)+'/'+esc(ui.label.replace(/α$/,"")):"—")+'</td></tr>';
    }).join("");
    el("invoiceResult").hidden=false;
    el("invoiceResult").innerHTML=
      (exampleOnly?'<div class="order-state warn"><b>ΠΑΡΑΔΕΙΓΜΑ ΤΙΜΟΛΟΓΙΟΥ — απομονωμένο.</b><span>Δεν αρχειοθετήθηκε, δεν άλλαξε καμία παραγγελία και δεν μπήκε στο ιστορικό τιμών. Είναι μόνο για να δεις πώς θα φαίνεται ο έλεγχος.</span></div>':"")+
      '<div class="order-state '+(alerts.length?"warn":"ok")+'"><b>'+(alerts.length?"Προσοχή στο τιμολόγιο":"Τιμολόγιο εντάξει")+(exampleOnly?" (παράδειγμα)":"")+'.</b><span>'+esc(sourceLabel)+' Στο πραγματικό σύστημα AI/OCR θα διαβάζει τη φωτογραφία στον server· εδώ είναι προσομοίωση.</span></div>'+
      '<p><b>'+esc(inv.supplier)+'</b> · '+esc(inv.date)+' · Αρ. '+esc(inv.number)+'</p>'+
      '<div class="invoice-table-wrap"><table class="invoice-table"><thead><tr><th>Είδος</th><th>Ποσότητα</th><th>Τιμή</th><th>Σύνολο</th><th>Προηγούμενη</th></tr></thead><tbody>'+rows+'</tbody></table></div>'+
      '<p>Καθαρό: <b>'+money(net)+'</b>'
      +(discount?' · Έκπτωση: <b>−'+money(discount)+'</b>':"")
      +(vatKnown?' · ΦΠΑ: <b>'+money(vat)+'</b>':' · ΦΠΑ δεν αναγράφεται — δεν υπολογίστηκε')
      +(pfand?' · Pfand: <b>'+money(pfand)+'</b>':"")
      +(fees?' · Χρεώσεις: <b>'+money(fees)+'</b>':"")
      +' · Σύνολο: <b>'+money(gross)+'</b> <small>(προσομοίωση demo)</small></p>'+
      (alerts.length?'<ul class="invoice-alerts">'+alerts.map(function(a){return '<li>⚠ '+esc(a)+'</li>';}).join("")+'</ul>':"")+
      (notes.length?'<ul class="invoice-notes">'+notes.map(function(n){return '<li>'+esc(n)+'</li>';}).join("")+'</ul>':"")+
      '<p class="orders-note">'+(exampleOnly
        ?"Στο παράδειγμα η σύγκριση ποσότητας έγινε υποθετικά με την τελευταία παραγγελία "+(order?esc(order.supplier):"—")+" χωρίς να αλλάξει η κατάστασή της. Δεν αρχειοθετήθηκε."
        :"Ταίριαξε με τελευταία παραγγελία "+(order?esc(order.supplier):"—")+". Αρχειοθετήθηκε στο αρχείο τιμολογίων.")
        +' Ειδοποίηση τιμής μόνο από +8% και πάνω, ίδιο προϊόν και ίδια μονάδα.</p>';
    el("invoiceResult").scrollIntoView({behavior:"smooth",block:"nearest"});
    if(!exampleOnly&&alerts.length&&typeof notify==="function")notify("Προσοχή στο τιμολόγιο "+inv.supplier+": "+alerts.join(" · "),true);
    return record;
  }
  if(el("invoiceDemoBtn"))el("invoiceDemoBtn").addEventListener("click",function(){
    processInvoice(demoInvoice(),"Παράδειγμα τιμολογίου χωρίς φωτογραφία.",{example:true});
  });
  var INVOICE_PHOTO_KEY="alazaniDemoInvoicePhoto";
  function showInvoicePhoto(dataUrl,note){
    if(!el("invoicePreview"))return;
    el("invoicePreview").src=dataUrl;el("invoicePreview").hidden=false;
    el("invoiceResult").hidden=false;
    el("invoiceResult").innerHTML='<div class="order-state warn"><b>Η φωτογραφία έμεινε μόνο στη συσκευή.</b><span>'+esc(note||"Εδώ δεν γίνεται πραγματική ανάγνωση OCR. Για να δεις πώς θα φαίνεται το αποτέλεσμα, πάτα «Παράδειγμα τιμολογίου». Στο πραγματικό σύστημα η φωτογραφία θα διαβάζεται στον server και θα ταιριάζει με την παραγγελία.")+'</span></div>'+
      '<div class="order-actions"><button type="button" class="oa-bigbtn ghost" id="invoicePhotoClear">Διαγραφή αποθηκευμένης φωτογραφίας</button></div>';
    var clr=el("invoicePhotoClear");
    if(clr)clr.addEventListener("click",function(){clearInvoicePhoto();});
  }
  function clearInvoicePhoto(){
    try{localStorage.removeItem(INVOICE_PHOTO_KEY);}catch(e){}
    if(el("invoicePreview")){el("invoicePreview").removeAttribute("src");el("invoicePreview").hidden=true;}
    if(el("invoicePhoto"))el("invoicePhoto").value="";
    if(el("invoiceResult")){el("invoiceResult").hidden=false;el("invoiceResult").innerHTML='<div class="order-state ok"><b>Η αποθηκευμένη φωτογραφία διαγράφηκε από τη συσκευή.</b></div>';}
  }
  function persistInvoicePhoto(file){
    var reader=new FileReader();
    reader.onload=function(){
      var original=String(reader.result||"");
      function store(dataUrl){
        var saved=true;
        try{localStorage.setItem(INVOICE_PHOTO_KEY,JSON.stringify({dataUrl:dataUrl,name:file.name||"",type:file.type||"",savedAt:new Date().toISOString()}));}
        catch(e){saved=false;}
        showInvoicePhoto(dataUrl,saved
          ?"Αποθηκεύτηκε μόνο σε αυτή τη συσκευή και θα ξαναφαίνεται όταν ανοίξεις τα Τιμολόγια. Δεν έγινε πραγματική ανάγνωση OCR· για παράδειγμα αποτελέσματος πάτα «Παράδειγμα τιμολογίου»."
          :"Φαίνεται τώρα, αλλά είναι πολύ μεγάλη για να αποθηκευτεί στη συσκευή. Δεν έγινε πραγματική ανάγνωση OCR.");
      }
      var img=new Image();
      var isHeic=/heic|heif/i.test(file.type||"")||/\.(heic|heif)$/i.test(file.name||"");
      if(isHeic){
        el("invoiceResult").hidden=false;
        el("invoiceResult").innerHTML='<div class="order-state warn"><b>Η φωτογραφία είναι HEIC/HEIF.</b><span>Αυτός ο browser δεν την δείχνει αξιόπιστα, οπότε δεν αποθηκεύτηκε σπασμένη προεπισκόπηση. Βγάλε την ξανά ως JPG ή διάλεξε JPG/PNG.</span></div>';
        return;
      }
      img.onload=function(){
        try{
          var max=1600,scale=Math.min(1,max/Math.max(img.width,img.height));
          if(scale>=1&&original.length<1500000){store(original);return;}
          var canvas=document.createElement("canvas");
          canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale));
          canvas.getContext("2d").drawImage(img,0,0,canvas.width,canvas.height);
          store(canvas.toDataURL("image/jpeg",0.82));
        }catch(e){store(original);}
      };
      img.onerror=function(){
        el("invoiceResult").hidden=false;
        el("invoiceResult").innerHTML='<div class="order-state warn"><b>Η φωτογραφία δεν άνοιξε.</b><span>Ίσως είναι HEIC ή κατεστραμμένη — δεν αποθηκεύτηκε. Δοκίμασε JPG/PNG.</span></div>';
      };
      img.src=original;
    };
    reader.onerror=function(){
      el("invoiceResult").hidden=false;
      el("invoiceResult").innerHTML='<div class="order-state warn"><b>Η φωτογραφία δεν διαβάστηκε.</b><span>Δοκίμασε ξανά την ίδια φωτογραφία ή άλλη.</span></div>';
    };
    reader.readAsDataURL(file);
  }
  if(el("invoicePhoto"))el("invoicePhoto").addEventListener("change",function(e){
    var f=e.target.files&&e.target.files[0];
    /* reset immediately so choosing the SAME file again fires change (reselect) */
    e.target.value="";
    if(!f)return;
    var okType=/^image\//.test(f.type||"")||/\.(jpe?g|png|webp|gif|heic|heif)$/i.test(f.name||"");
    if(!okType||f.size>15*1024*1024){
      el("invoiceResult").hidden=false;
      el("invoiceResult").innerHTML='<div class="order-state warn"><b>Αυτό το αρχείο δεν γίνεται δεκτό.</b><span>Διάλεξε φωτογραφία JPG/PNG έως 15 MB.</span></div>';
      return;
    }
    persistInvoicePhoto(f);
  });
  (function restoreInvoicePhoto(){
    var saved=load(INVOICE_PHOTO_KEY,null);
    if(saved&&typeof saved.dataUrl==="string"&&/^data:image\/(jpeg|png|webp|gif);/.test(saved.dataUrl))showInvoicePhoto(saved.dataUrl,"Αποθηκευμένη φωτογραφία τιμολογίου από προηγούμενη φορά, μόνο σε αυτή τη συσκευή. Δεν έγινε πραγματική ανάγνωση OCR· πάτα «Φωτογράφισε τιμολόγιο» για νέα ή «Παράδειγμα τιμολογίου» για παράδειγμα αποτελέσματος.");
  })();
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
    })[0]||null; /* unknown supplier: never fall back to the selected one */
  }
  var assistantContext="app";
  function supplierMatch(text){
    var t=" "+norm(text)+" ";
    var best=null,bestScore=0,tied=false;
    suppliers.forEach(function(s){
      var score=0;
      norm(s.name).replace(/\(demo\)/g,"").split(/[^a-zα-ω0-9]+/).filter(function(w){return w.length>2;}).forEach(function(w){
        if(t.indexOf(w)>-1)score+=3;
        else if(w.length>4&&t.indexOf(w.slice(0,w.length-1))>-1)score+=2;
      });
      norm(s.category).split(/[^a-zα-ω0-9]+/).filter(function(w){return w.length>4;}).forEach(function(w){
        if(t.indexOf(w.slice(0,6))>-1)score+=1;
      });
      var aliases={veg:["markos","markus","gemuse","obst"],meat:["nikos","fleisch","hahnchen"],drinks:["getranke","wasser"],fish:["giorgos","fisch","meeresfruchte"],sweets:["eleni","sussigkeiten","kuchen","eis"]}[s.id]||[];
      aliases.forEach(function(w){if(t.indexOf(w)>-1)score+=3;});
      if(score>bestScore){bestScore=score;best=s;tied=false;}
      else if(score&&score===bestScore&&best&&s.id!==best.id)tied=true;
    });
    return bestScore&&!tied?best:null;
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
  var DAY_WORDS=[["δευτερα","Δευτέρα",1],["τριτη","Τρίτη",2],["τεταρτη","Τετάρτη",3],["πεμπτη","Πέμπτη",4],["παρασκευη","Παρασκευή",5],["σαββατο","Σάββατο",6],["κυριακη","Κυριακή",0],
    ["montag","Δευτέρα",1],["dienstag","Τρίτη",2],["mittwoch","Τετάρτη",3],["donnerstag","Πέμπτη",4],["freitag","Παρασκευή",5],["samstag","Σάββατο",6],["sonnabend","Σάββατο",6],["sonntag","Κυριακή",0]];
  var MONTH_WORDS={ιανουαριου:0,φεβρουαριου:1,μαρτιου:2,απριλιου:3,μαιου:4,ιουνιου:5,ιουλιου:6,αυγουστου:7,σεπτεμβριου:8,οκτωβριου:9,νοεμβριου:10,δεκεμβριου:11,
    januar:0,februar:1,marz:2,april:3,mai:4,juni:5,juli:6,august:7,september:8,oktober:9,november:10,dezember:11};
  function parsePersons(t){
    var m=t.match(/(\d{1,3})\s*(?:ατομα|ατομων|ατομο|personen|person)(?![α-ωa-z])/);
    if(m)return +m[1];
    m=t.match(/(?:^|\s)(ενα|ενας|μια|δυο|τρια|τρεις|τεσσερα|τεσσερις|πεντε|εξι|επτα|εφτα|οκτω|εννια|εννεα|δεκα|εντεκα|δωδεκα)\s+(?:ατομα|ατομων|ατομο)(?![α-ω])/);
    if(m)return NUM_WORDS[m[1]];
    m=t.match(/(?:^|\s)(?:για|fur|für)\s+(\d{1,3})(?![\d:.])/);
    return m?+m[1]:null;
  }
  function parseTimeInfo(t,context){
    return window.AlazaniTime.parse(t,{context:context||"restaurant"});
  }
  function parseTime(t,context){
    var info=parseTimeInfo(t,context);
    return info&&!info.invalid&&!info.ambiguous?info.text:null;
  }
  function isoOf(d){return window.AlazaniDates?window.AlazaniDates.isoDate(d):d.getFullYear()+"-"+("0"+(d.getMonth()+1)).slice(-2)+"-"+("0"+d.getDate()).slice(-2);}
  function parseDayInfo(t){
    var today=new Date();today.setHours(12,0,0,0);
    function at(add,label,kind){var d=new Date(today);d.setDate(d.getDate()+add);return {label:label,dateIso:isoOf(d),kind:kind||"relative",weekday:d.getDay()};}
    if(/(?:^|\s)μεθαυριο(?![α-ω])|(?:^|\s)ubermorgen(?![a-z])/.test(t))return at(2,"Μεθαύριο");
    if(/(?:^|\s)αυριο(?![α-ω])|(?:^|\s)morgen(?![a-z])/.test(t))return at(1,"Αύριο");
    if(/(?:^|\s)(?:σημερα|αποψε)(?![α-ω])|(?:^|\s)heute(?![a-z])/.test(t))return at(0,"Σήμερα");
    var m=t.match(/(?:^|\s)(\d{1,2})\s+(ιανουαριου|φεβρουαριου|μαρτιου|απριλιου|μαιου|ιουνιου|ιουλιου|αυγουστου|σεπτεμβριου|οκτωβριου|νοεμβριου|δεκεμβριου|januar|februar|marz|april|mai|juni|juli|august|september|oktober|november|dezember)(?:\s+(\d{4}))?(?![α-ωa-z])/);
    if(!m)m=t.match(/(?:^|\s)(\d{1,2})[\/](\d{1,2})(?:[\/](\d{2,4}))?(?!\d)/);
    if(!m){var dm=t.match(/(?:^|\s)(\d{1,2})\.(\d{1,2})\.(\d{2,4})?(?!\d)/);if(dm&&+dm[2]>=1&&+dm[2]<=12)m=dm;}
    if(m){
      var isMonthName=isNaN(+m[2]);
      var month=isMonthName?MONTH_WORDS[m[2]]:+m[2]-1;
      var year=m[3]?(+m[3]<100?2000+ +m[3]:+m[3]):today.getFullYear();
      var target=new Date(year,month,+m[1],12);
      if(target.getDate()!==+m[1]||target.getMonth()!==month){var bad=at(0,"Σήμερα","explicit");bad.invalid=true;return bad;}
      if(!m[3]&&target<today)target.setFullYear(year+1);
      return {label:target.getDate()+"/"+(target.getMonth()+1),dateIso:isoOf(target),kind:"explicit",weekday:target.getDay()};
    }
    for(var i=0;i<DAY_WORDS.length;i++){
      if(new RegExp("(?:^|\\s)"+DAY_WORDS[i][0]+"(?![α-ωa-z])").test(t)){
        var add=(DAY_WORDS[i][2]-today.getDay()+7)%7;
        return at(add,DAY_WORDS[i][1],"weekday");
      }
    }
    return at(0,"Σήμερα","default");
  }
  function parseDay(t){return parseDayInfo(t).label;}
  function resolveDateIso(dayLabel){
    if(!dayLabel||dayLabel==="Σήμερα")return parseDayInfo("σημερα").dateIso;
    if(dayLabel==="Αύριο")return parseDayInfo("αυριο").dateIso;
    if(dayLabel==="Μεθαύριο")return parseDayInfo("μεθαυριο").dateIso;
    var w=DAY_WORDS.filter(function(x){return x[1]===dayLabel;})[0];
    if(w)return parseDayInfo(w[0]).dateIso;
    if(/^\d+\/\d+$/.test(dayLabel))return parseDayInfo(dayLabel).dateIso;
    return parseDayInfo("σημερα").dateIso;
  }
  function dateLabelOf(iso){return window.AlazaniDates?window.AlazaniDates.dateLabel(iso):iso;}
  function parseName(raw,t){
    var m=raw.match(/(?:όνομα|ονομα|στο όνομα|στο ονομα|auf den namen|name)\s*:?\s+([^,.;]+)/i);
    if(m)return m[1].trim().replace(/\s+(?:στις|για|um|für|fur)\s+.*$/i,"").trim();
    m=raw.match(/(?:^|\s)για\s+(?:τον|την|το)\s+([A-Za-zΑ-Ωα-ωΆ-ώ][^,.;]*?)(?=\s+(?:στις|αύριο|αυριο|σήμερα|σημερα|απόψε|αποψε|\d)|[,.;]|$)/i);
    if(m&&!/^\d/.test(m[1].trim()))return m[1].trim();
    return "";
  }
  function parseAssistantCommand(raw,context){
    var text=String(raw||"").trim(), t=norm(text);
    var ctx=context||assistantContext;
    if(!text)return {intent:"empty"};
    var bare=t.replace(/[.!\s]+$/,"").trim();
    if(/^(ναι|ναι καν'? ?το|ναι κανε το|ενταξει|οκ|ok|κανε το|καντο|στειλ'? ?το|στειλε το|στειλ'? ?την|στειλε την|προχωρα|ja|ja bitte|genau)$/.test(bare))return {intent:"confirm"};
    if(/^(οχι|ακυρο|ακυρωσε|ακυρωσε το|σταματα|μην το κανεις|nein|abbrechen)$/.test(bare))return {intent:"cancel"};
    var corr=t.match(/^(?:διορθωση|αλλαγη|αλλαξε το|korrektur)\s*[:,-]?\s*(.*)$/)||t.match(/^(?:οχι|nein)\s*[,·-]\s*(.+)$/)||t.match(/^ναι\s+αλλα\s+(.+)$/);
    if(corr){
      /* remainder from the ORIGINAL text so item names keep their accents */
      var orig=text.match(/^(?:διόρθωση|διορθωση|αλλαγή|αλλαγη|άλλαξε το|αλλαξε το|korrektur)\s*[:,-]?\s*(.*)$/i)
        ||text.match(/^(?:όχι|οχι|nein)\s*[,·-]\s*(.+)$/i)
        ||text.match(/^ναι\s+αλλά\s+(.+)$/i);
      return {intent:"correction",text:text,remainder:((orig&&orig[1])||corr[1]||"").trim()};
    }
    var nav=null;
    if(/(ανοιξε|πηγαινε|γυρνα|βαλε με|δειξε μου την καρτελα|δειξε την καρτελα)/.test(t)){
      if(/κρατησ/.test(t))nav="bookings";
      else if(/παραγγελ/.test(t))nav="orders";
      else if(/εγκρισ/.test(t))nav="approvals";
      else if(/(?:^|\s)αλλα(?![α-ω])|περισσοτερα/.test(t))nav="more";
      else if(/σημερα|αρχικη/.test(t))nav="bookings";
    }
    if(nav)return {intent:"navigate",screen:nav};
    if(/(επαναλαβε|ξαναστειλε|ιδια παραγγελια|τελευταια παραγγελια)/.test(t)&&!/^παραγγελ/.test(t))
      return {intent:"repeatOrder"};
    if(/(δεν ηρθε|προβλημα|καθυστερ|λειπει|χαλασμεν)/.test(t)&&/(παραγγελ|προμηθευτ|παραδοση|δεν ηρθε)/.test(t))
      return {intent:"orderProblem",text:text};
    if(/τιμολογ|αυξησ.*τιμ|τιμ.*αυξη|ακριβυν|κλειστηκε αυτοματα|αυτοματο κλεισιμο/.test(t))
      return {intent:"invoiceStatus"};
    if(/(τι|ποιες) παραγγελι.*(περιμεν|εκκρεμ)|παραγγελι.*(περιμενουμε|κατασταση|απαντησ|επιβεβαιωθ)|εκκρεμ.*παραγγελ|περιμενουμε απο προμηθευτ/.test(t))
      return {intent:"orderStatus"};
    if(/(βαλε|προσθεσε|νεο|νεα).{0,20}προμηθευτ|προμηθευτ.{0,10}(βαλε|προσθεσε)/.test(t))
      return {intent:"addSupplier",text:text};
    if(/(αλλαξε|διορθωσε|επεξεργασια).{0,25}προμηθευτ|προμηθευτ.{0,15}(αλλαξε|διορθωσε)/.test(t))
      return {intent:"editSupplier",text:text};
    if(/ποιος (φερνει|εχει|προμηθευει|πουλαει|παραδιδει)|ποιοι (ειναι οι προμηθευτες|φερνουν|παραδιδουν)|ποτε παραδιδει|μερες παραδοσης|ημερες παραδοσης|στοιχεια προμηθευτ|επαφη (του|της)|καναλι (του|της)/.test(t))
      return {intent:"supplierInfo",text:text};
    if(/(κλεινουμε|κλεισιμο|ωραριο)/.test(t)&&parseTimeInfo(t,"close")&&/(σημερα|αποψε|νωριτερα|κλεινουμε)/.test(t)){
      var hInfo=parseTimeInfo(t,"close");
      return {intent:"hours",time:hInfo.text||null,timeInfo:hInfo,
        hour:hInfo.h!=null?hInfo.h:null,minutes:hInfo.h!=null?hInfo.h*60+hInfo.min:null};
    }
    if(/(κλεισε|κλεισιμο|κλειστη|κλειστα|schliesse|schließe|geschlossen)/.test(t)&&/(ημερομηνια|μερα|δευτερα|τριτη|τεταρτη|πεμπτη|παρασκευη|σαββατο|κυριακη|montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag|αυριο|μεθαυριο|morgen|ubermorgen|\d{1,2}[\/.]\d{1,2}|\d{1,2}\s+(?:ιανουαριου|φεβρουαριου|μαρτιου|απριλιου|μαιου|ιουνιου|ιουλιου|αυγουστου|σεπτεμβριου|οκτωβριου|νοεμβριου|δεκεμβριου|januar|februar|marz|april|mai|juni|juli|august|september|oktober|november|dezember))/.test(t)){
      var cd=parseDayInfo(t);return {intent:"closeDay",day:cd.label,dateIso:cd.dateIso,dayKind:cd.kind,text:text};
    }
    if(((/(βαλε|προσθεσε|κλεισε τραπεζι|νεα κρατηση|κρατηση για|κρατηση αυριο|κρατηση σημερα|κρατηση αποψε|κρατηση μεθαυριο|κρατηση)/.test(t)&&/(κρατηση|τραπεζι)/.test(t))
      ||/(reservierung|tisch reservieren|reserviere)/.test(t))){
      var rd=parseDayInfo(t);
      return {intent:"addReservation",day:rd.label,dateIso:rd.dateIso,dayKind:rd.kind,dateInvalid:!!rd.invalid,time:parseTime(t),timeInfo:parseTimeInfo(t),persons:parsePersons(t),name:parseName(text,t),text:text};
    }
    if(/(ωραριο|ποτε ανοιγ|τι ωρα ανοιγ|τριτη κλειστα|κυριακη|αργι)/.test(t)&&!/βαλε|κρατηση για|κλεισε τραπεζι/.test(t))return {intent:"shopInfo",topic:"hours"};
    if(/(διευθυνση|που ειναι|που βρισκεται|u-bahn|ubahn|μετρο|parking|παρκινγκ|τηλεφωνο|email)/.test(t))return {intent:"shopInfo",topic:"address"};
    if(/(lounge|κυρια αιθουσα|βεραντα|χωροι|ποσα ατομα χωρα|γιορτη|ομαδα.*ατομα)/.test(t)&&!/εγκρισ/.test(t))return {intent:"shopInfo",topic:"rooms"};
    if(/(chatschapuri|chinkali|mtsvadi|phali|badridschani|tabaka|πιατα|μενου|vegan|χορτοφαγ|κρασι|qvevri|παιδικο μενου|τιμες)/.test(t))return {intent:"shopInfo",topic:"menu"};
    if(/εγκρισ|περιμενουν|περιμενει|ομαδα για/.test(t))return {intent:"approvals"};
    if(/πληροτητα|γεματ|ελευθερα τραπεζ|ποσα τραπεζια|χωραμε/.test(t)){
      var od=parseDayInfo(t);return {intent:"occupancy",day:od.label,dateIso:od.dateIso,time:parseTime(t),timeInfo:parseTimeInfo(t)};
    }
    if(/παραγγελ|bestellung|bestelle/.test(t)||/\d+(?:[.,]\d+)?\s*(κιλα|κιλο|kg|kilo|κιβωτ|kisten|τεμαχ|stuck|μπουκαλ|flaschen)/.test(t))return {intent:"supplierOrder",text:text};
    if(/κρατησ|reservierung|ποιοι ερχονται|λιστα βραδιας|αποψε|σημερα|αυριο|μεθαυριο|heute|morgen|ubermorgen/.test(t)){
      var ld=parseDayInfo(t);return {intent:"reservations",day:ld.label,dateIso:ld.dateIso};
    }
    return {intent:"unknown"};
  }
  function statusLabel(r){return r.status==="wait"?"για έγκριση":r.status==="imp"?"επιβεβαιωμένη, προσοχή":"επιβεβαιωμένη";}
  var ROOM_CAPS={main:62,lounge:26,terrace:null};
  var ROOM_LABELS={main:"κύρια αίθουσα",lounge:"Lounge",terrace:"βεράντα"};
  function roomOfNotes(notes){
    notes=notes||[];
    if(notes.indexOf("Lounge")>-1)return "lounge";
    if(notes.indexOf("Βεράντα")>-1)return "terrace";
    return "main";
  }
  function statusForReservation(persons,notes){
    if(persons>=9)return "wait"; /* group: owner approval, never auto-confirmed */
    if((notes||[]).some(function(n){return /αλλεργ/i.test(n);}))return "imp";
    return "ok";
  }
  function reservationCapacity(day,time,persons,room,dateIso){
    room=Object.prototype.hasOwnProperty.call(ROOM_CAPS,room)?room:"main";
    dateIso=dateIso||resolveDateIso(day);
    var cap=room==="main"&&typeof OCC_CAP!=="undefined"?OCC_CAP:ROOM_CAPS[room];
    var dow=new Date(dateIso+"T12:00:00").getDay();
    var duration=120; /* one duration everywhere: customer/manual/secretary/capacity */
    var start=typeof occMins==="function"&&time?occMins(time):0;
    var conf=0,pend=0;
    if(typeof reservations!=="undefined")reservations.forEach(function(r){
      if((r.date||resolveDateIso(r.day))!==dateIso)return;
      if((r.room||"main")!==room)return; if(r.status==="cancelled"||r.status==="noshow"||r.status==="rejected")return;
      var rs=typeof occMins==="function"?occMins(r.time):0;
      /* true overlap of [start,start+duration) with [rs,rs+duration):
         catches a booking that starts during ours, not only ours starting during theirs */
      if(start<rs+duration&&rs<start+duration){
        if(r.status==="wait")pend+=r.persons;else conf+=r.persons;
      }
    });
    var used=conf+pend;
    return {used:used,conf:conf,pend:pend,cap:cap,free:cap==null?null:Math.max(0,cap-used),ok:cap==null?true:used+(persons||0)<=cap,room:room,dateIso:dateIso,duration:duration,capUnknown:cap==null};
  }
  function occupancyAll(dateIso,time){
    return ["main","lounge","terrace"].map(function(room){
      var c=reservationCapacity(null,time,0,room,dateIso);
      c.label=ROOM_LABELS[room];c.pct=c.cap?Math.round(c.used/c.cap*100):0;return c;
    });
  }
  function syncConfirmUI(){
    var box=el("assistantConfirm");if(box)box.hidden=!pendingAction;
    ["assistantYes","assistantNo"].forEach(function(id){var b=el(id);if(b)b.disabled=!pendingAction;});
  }
  function askConfirm(action,question){
    action.createdAt=Date.now();
    pendingAction=action;pendingVoiceDraft=action.type==="supplierOrder";
    syncConfirmUI();
    assistantReply(question+" Πες ναι ή πάτα «Ναι, κάν' το».");
  }
  function clearPending(){pendingAction=null;pendingVoiceDraft=false;syncConfirmUI();}
  function askSupplierOrderConfirm(prefix){
    var problem=draftProblem();
    if(problem){assistantReply(problem);return false;}
    var message=buildMessage(draft.supplier,draft.items,draft.deliveryText);
    var exp=expectedDelivery(draft.supplier,draft.items,draft.deliveryText);
    askConfirm({type:"supplierOrder",message:message},
      prefix+" "+destinationText(draft.supplier)+". Αναμενόμενη παράδοση: "+exp.expected+" (έλεγχος "+exp.checkTime+")."
      +(deliveryDayWarning(draft.supplier,exp)?" ⚠ "+deliveryDayWarning(draft.supplier,exp):"")+" Ακριβές μήνυμα που θα ετοιμαστεί (προσομοίωση demo, δεν φεύγει πραγματικά):\n«"+message+"»\nΝα το στείλω;");
    return true;
  }
  var executingPending=false;
  function executePending(){
    if(executingPending)return;
    if(!pendingAction){syncConfirmUI();assistantReply("Δεν υπάρχει κάτι που περιμένει επιβεβαίωση. Το «ναι» δεν έκανε τίποτα.");return;}
    var a=pendingAction;clearPending();
    if(a.createdAt&&Date.now()-a.createdAt>10*60*1000){
      assistantReply("Αυτό που περίμενε επιβεβαίωση είναι παλιό (πάνω από 10 λεπτά), οπότε το ακύρωσα για ασφάλεια. Πες το ξανά από την αρχή.");
      syncConfirmUI();return;
    }
    if(a.type==="supplierOrder"&&(!draft||buildMessage(draft.supplier,draft.items,draft.deliveryText)!==a.message)){
      invalidateDraft();
      assistantReply("Η παραγγελία άλλαξε από τότε που σου διάβασα το ακριβές μήνυμα, οπότε το «ναι» δεν στάλθηκε. Ζήτα ξανά αποστολή για να ακούσεις το νέο μήνυμα.");
      syncConfirmUI();return;
    }
    executingPending=true;
    try{
      if(a.type==="supplierOrder"){
        if(orderSending){assistantReply("Η παραγγελία ήδη ετοιμάζεται (προσομοίωση). Δεν την έστειλα δεύτερη φορά.");return;}
        var problem=draftProblem();
        if(problem){unlockOrderApprove();assistantReply(problem+" Η πρόχειρη λίστα έμεινε για διόρθωση· ζήτα ξανά αποστολή όταν είναι σωστή.");return;}
        var sent=approveDraft();
        assistantReply(sent?"Προσομοίωση αποστολής με "+sent.channel+" προς "+sent.supplier+(sent.contact?" ("+sent.contact+")":"")+" — δεν στάλθηκε πραγματικά. Περιμένει απάντηση ή παράδοση "+sent.expected+"· δεν είναι επιβεβαιωμένη. Μετά τις "+sent.checkTime+" κλείνει αυτόματα αν δεν δηλωθεί πρόβλημα.":"Δεν υπάρχει παραγγελία για αποστολή.");
      }else if(a.type==="orderProblem"){
        var po=history.filter(function(o){return o.id===a.orderId;})[0];
        if(!po||po.state==="problem"){assistantReply("Δεν βρήκα ανοιχτή παραγγελία για πρόβλημα.");return;}
        po.prevState=po.state;po.state="problem";po.problemAt=nowTime();
        save("alazaniDemoOrders",history);renderHistory();
        assistantReply("Δηλώθηκε πρόβλημα για "+po.supplier+" — η παραγγελία ξανάνοιξε για έλεγχο και δεν θα κλείσει αυτόματα. Τηλέφωνο: "+(po.contact||"χωρίς αποθηκευμένη επαφή")+".");
      }else if(a.type==="addReservation"){
        var room=a.room||roomOfNotes(a.notes);
        var status=a.status||statusForReservation(a.persons,a.notes);
        addReservation({date:a.dateIso,room:room,day:dateLabelOf(a.dateIso),time:a.time,name:a.name,persons:a.persons,
          note:[(a.notes||[]).join(", "),"Χειροκίνητη — μέσω γραμματέα ιδιοκτήτριας"].filter(Boolean).join(" · "),status:status,important:status==="imp"});
        assistantReply("Μπήκε η κράτηση: "+a.name+", "+dateLabelOf(a.dateIso)+" "+a.time+", "+a.persons+" άτομα, "+ROOM_LABELS[room]+". "+
          (status==="wait"?"Βεράντα ομάδα 9+: περιμένει έγκριση, χωρητικότητα άγνωστη.":
           status==="imp"?"Είναι επιβεβαιωμένη στη λίστα με σημείωση προσοχής (αλλεργία).":"Είναι επιβεβαιωμένη στη λίστα."));
      }else if(a.type==="closeDay"){
        OA.closed[a.id]=true;
        notify("Κλείστηκε ημερομηνία: "+a.label+" ("+a.why+").",false);
        if(typeof oaRender==="function")oaRender();
        assistantReply("Έκλεισα "+a.label+". Ο γραμματέας δεν θα κλείνει κρατήσεις για τότε.");
      }else if(a.type==="addSupplier"){
        suppliers.push(a.supplier);suppliers=dedupeSuppliers(suppliers);
        selected=suppliers.filter(function(x){return normKey(x.name)===normKey(a.supplier.name);})[0]||suppliers[0];
        save("alazaniDemoSuppliers",suppliers);renderSuppliers();
        assistantReply("Μπήκε ο προμηθευτής "+selected.name+" ("+selected.category+", "+selected.channel+" "+selected.contact+(selected.days?", παράδοση "+selected.days:"")+"). Τον βλέπεις στη λίστα Παραγγελιών.");
      }else if(a.type==="hours"){
        var closeMin=a.minutes!=null?a.minutes:a.hour*60;
        var closeTxt=("0"+Math.floor(closeMin/60)).slice(-2)+":"+("0"+(closeMin%60)).slice(-2);
        var lastTxt=("0"+Math.floor((closeMin-60)/60)).slice(-2)+":"+("0"+((closeMin-60)%60)).slice(-2);
        OA.closeHour=Math.floor(closeMin/60);OA.appliedHour=Math.floor(closeMin/60);
        OA.appliedMinutes=closeMin;OA.closeMinutes=closeMin;
        if(window.OAStateSave)window.OAStateSave();
        notify("Ωράριο σήμερα: κλείνουμε "+closeTxt+" (μέσω γραμματέα).",false);
        if(typeof oaRender==="function")oaRender();
        assistantReply("Έγινε. Σήμερα κλείνουμε στις "+closeTxt+". Τελευταία κράτηση "+lastTxt+".");
      }
    }finally{executingPending=false;syncConfirmUI();}
  }
  function handleCommand(raw){
    var text=String(raw||"").trim();if(!text)return;
    el("assistantTranscript").textContent="Εσύ: «"+text+"»";
    if(window.AlazaniI18n)text=window.AlazaniI18n.normalizeInput(text);
    var cmd=parseAssistantCommand(text), t=norm(text);
    if(cmd.intent==="confirm"){
      if(!pendingAction){syncConfirmUI();assistantReply("Δεν υπάρχει κάτι που περιμένει επιβεβαίωση, οπότε το «ναι» δεν έκανε τίποτα.");return;}
      executePending();return;
    }
    if(cmd.intent==="cancel"){
      var had=pendingAction;clearPending();
      if(had&&had.type==="supplierOrder")invalidateDraft();
      assistantReply(had?"Εντάξει, ακυρώθηκε αυτό που περίμενε επιβεβαίωση. Δεν έγινε καμία αλλαγή. Διόρθωσέ το και πες το ξανά.":"Δεν υπήρχε κάτι για ακύρωση.");
      return;
    }
    if(cmd.intent==="correction"){
      var prev=pendingAction,prevSupplier=draft?draft.supplier:null;
      clearPending();
      if(prev&&prev.type==="supplierOrder")invalidateDraft();
      var rest=(cmd.remainder||"").trim();
      if(!rest){assistantReply(prev?"Ακύρωσα το προηγούμενο. Πες μου τη διόρθωση ολόκληρη.":"Πες μου τι να διορθώσω ολόκληρο.");return;}
      var restCmd=parseAssistantCommand(rest);
      if(prev&&prev.type==="supplierOrder"&&prevSupplier&&(restCmd.intent==="unknown"||restCmd.intent==="supplierOrder")){
        var parsedRest=parseOrderDetails(rest.replace(/^.*?παραγγελ\S*\s*/i,""));
        if(parsedRest.items.length){
          selected=prevSupplier;renderSuppliers();makeDraft(prevSupplier,parsedRest.items,parsedRest.deliveryText);
          askSupplierOrderConfirm("Διόρθωση — ακύρωσα το προηγούμενο «ναι». Ετοίμασα νέα παραγγελία.");
          return;
        }
      }
      if(prev&&prev.type==="addReservation"&&restCmd.intent==="unknown"){
        var rt=norm(rest),rDay=parseDayInfo(rt),keepDay=rDay.kind==="default";
        cmd={intent:"addReservation",day:keepDay?prev.day:rDay.label,dateIso:keepDay?prev.dateIso:rDay.dateIso,dayKind:keepDay?"correction":rDay.kind,dateInvalid:!!rDay.invalid,
          time:parseTime(rt)||prev.time,persons:parsePersons(rt)||prev.persons,name:parseName(rest,rt)||prev.name,text:rest};
        t=rt;text=rest;
      }else{
        /* process the corrected instruction as a fresh command */
        handleCommand(rest);return;
      }
    }
    /* a new action instruction replaces/cancels whatever was waiting for Yes;
       a pure question/navigation leaves the pending confirmation untouched */
    if(pendingAction&&["supplierOrder","repeatOrder","addReservation","addSupplier","editSupplier","closeDay","hours"].indexOf(cmd.intent)>-1){
      var stale=pendingAction;clearPending();
      if(stale.type==="supplierOrder"&&cmd.intent!=="supplierOrder")invalidateDraft();
    }
    if(cmd.intent==="navigate"){
      var labels={bookings:"Κρατήσεις",orders:"Παραγγελίες",approvals:"Εγκρίσεις",more:"Άλλα"};
      assistantReply("Ανοίγω "+labels[cmd.screen]+".");
      if(window.openOwnerTab)window.openOwnerTab(cmd.screen);
      return;
    }
    if(assistantContext==="orders"&&["approvals","occupancy","addReservation","closeDay","hours","reservations","shopInfo"].indexOf(cmd.intent)>-1){
      assistantReply("Εδώ είμαι γραμματέας παραγγελιών: παραγγελίες και προμηθευτές μόνο. Για κρατήσεις, πληρότητα και εγκρίσεις πήγαινε «Κρατήσεις» και πάτα «Γραμματέας» εκεί.");
      return;
    }
    if(cmd.intent==="orderProblem"){
      var named=supplierMatch(text);
      var open=history.filter(function(o){
        return o.state!=="problem"&&o.state!=="autoclosed"&&(!named||normKey(o.supplier)===normKey(named.name));
      });
      if(!open.length){
        assistantReply(named
          ?"Δεν έχουμε ανοιχτή παραγγελία για "+named.name+" να δηλώσω πρόβλημα."
          :"Δεν έχουμε ανοιχτή παραγγελία για να δηλώσω πρόβλημα.");
        return;
      }
      var target=open[0];
      askConfirm({type:"orderProblem",orderId:target.id},
        "Να δηλώσω πρόβλημα / δεν ήρθε για την παραγγελία "+target.supplier+" ("+target.items.join(", ")+", αναμενόμενη παράδοση "+target.expected+"); Θα ξανανοίξει και δεν θα κλείσει αυτόματα.");
      return;
    }
    if(cmd.intent==="invoiceStatus"){
      var inv=invoices[0],closed=history.filter(function(o){return o.state==="autoclosed";});
      var prob=history.filter(function(o){return o.state==="problem";});
      var msg=[];
      if(inv)msg.push("Τελευταίο τιμολόγιο "+inv.supplier+", "+inv.date+", σύνολο "+money(inv.gross)+". "+(inv.alerts&&inv.alerts.length?"Προσοχή: "+inv.alerts.join(" · ")+".":"Καμία σημαντική αύξηση τιμής από +8% και πάνω."));
      else msg.push("Δεν έχουμε σκαναρισμένο τιμολόγιο ακόμα. Στις Παραγγελίες πάτα «Φωτογράφισε τιμολόγιο» ή «Παράδειγμα τιμολογίου».");
      if(closed.length)msg.push("Στην προσομοίωση κλεισμένες αυτόματα χωρίς αναφορά προβλήματος: "+closed.map(function(o){return o.supplier;}).join(", ")+".");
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
      if(confirmed.length)parts.push("στην προσομοίωση επιβεβαιωμένες από προμηθευτή: "+confirmed.map(function(o){return o.supplier+" ("+o.time+")";}).join(" · "));
      if(closed.length)parts.push("κλεισμένες αυτόματα χωρίς αναφορά προβλήματος: "+closed.map(function(o){return o.supplier;}).join(", "));
      if(problem.length)parts.push("πρόβλημα / δεν ήρθε: "+problem.map(function(o){return o.supplier;}).join(", "));
      assistantReply(parts.length?"Παραγγελίες (προσομοίωση demo, τίποτα δεν στάλθηκε πραγματικά) — "+parts.join(". ")+".":"Δεν έχουμε καμία παραγγελία ακόμα.");
      return;
    }
    if(cmd.intent==="supplierInfo"){
      var sup=supplierMatch(text);
      var wd=parseDayInfo(t);
      if(!sup&&wd.kind==="weekday"&&/παραδιδ/.test(t)){
        var delivering=suppliers.filter(function(x){
          var ds=supplierDeliveryDays(x);return ds&&ds[wd.weekday];
        });
        assistantReply(delivering.length
          ?wd.label+" παραδίδουν: "+delivering.map(function(x){return x.name+" ("+x.days+")";}).join(" · ")+"."
          :"Κανένας προμηθευτής δεν έχει δηλωμένη παράδοση "+wd.label+". Οι ημέρες τους: "
            +suppliers.map(function(x){return x.name+" "+(x.days||"—");}).join(" · ")+".");
        return;
      }
      if(!sup&&/φερν|προμηθευει|πουλαει/.test(t)){
        var byCat=suppliers.filter(function(x){
          return norm(x.category).split(/[^a-zα-ω]+/).filter(function(w){return w.length>4;})
            .some(function(w){return t.indexOf(w.slice(0,6))>-1;});
        });
        if(byCat.length){
          assistantReply(byCat.map(function(x){return x.name+" φέρνει "+x.category+", "+x.channel+" "+x.contact+(x.days?", παράδοση "+x.days:"");}).join(" · ")+".");
          return;
        }
      }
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
      if(!last.items||!last.items.length){assistantReply("Η τελευταία παραγγελία δεν έχει είδη για επανάληψη.");return;}
      selected=rsup;renderSuppliers();makeDraft(rsup,last.items.slice(),last.deliveryText||"");
      askSupplierOrderConfirm("Επαναλαμβάνω την τελευταία παραγγελία.");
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
      var dup=suppliers.filter(function(x){return normKey(x.name)===normKey(name)&&normKey(x.contact)===normKey(contact);})[0];
      if(dup){assistantReply("Ο προμηθευτής "+dup.name+" ("+dup.channel+" "+dup.contact+") υπάρχει ήδη. Δεν τον έβαλα δεύτερη φορά.");return;}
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
      var pending=(typeof reservations!=="undefined"?reservations:[]).filter(function(r){return r.status==="wait";})
        .slice().sort(function(a,b){var da=a.date||resolveDateIso(a.day),db=b.date||resolveDateIso(b.day);return da<db?-1:da>db?1:(a.time<b.time?-1:1);});
      assistantReply(pending.length?
        "Έχουμε "+pending.length+(pending.length===1?" κράτηση":" κρατήσεις")+" για έγκριση (ομάδες 9+ δεν επιβεβαιώνονται αυτόματα): "+
          pending.map(function(r){return r.name+", "+dateLabelOf(r.date||resolveDateIso(r.day))+" "+r.time+", "+r.persons+" άτομα, "+ROOM_LABELS[r.room||"main"];}).join(" · ")+".":
        "Δεν έχουμε τίποτα για έγκριση αυτή τη στιγμή.");
      return;
    }
    if(cmd.intent==="occupancy"){
      var occDate=cmd.dateIso||resolveDateIso("Σήμερα"),occTime=cmd.time||"20:00";
      var rooms=occupancyAll(occDate,occTime);
      var occDow=new Date(occDate+"T12:00:00").getDay();
      assistantReply((occDow===2?"Τρίτη είναι κλειστά. ":"")+
        "Πληρότητα από κρατήσεις "+dateLabelOf(occDate)+" γύρω στις "+occTime+" (επικάλυψη "+rooms[0].duration+" λεπτών, walk-in δεν μετριούνται): "+
        rooms.map(function(c){return c.capUnknown?c.label+" "+c.used+" άτομα (χωρητικότητα προς επιβεβαίωση, επιβεβαιωμένα "+c.conf+", για έγκριση "+c.pend+")":c.label+" "+c.used+"/"+c.cap+" ("+c.pct+"%, επιβεβαιωμένα "+c.conf+", για έγκριση "+c.pend+", ελεύθερες ~"+c.free+")";}).join(" · ")+
        ". Οι χώροι μετριούνται ξεχωριστά, δεν προστίθενται τυφλά.");
      return;
    }
    if(cmd.intent==="addReservation"){
      if(cmd.timeInfo&&cmd.timeInfo.ambiguous){assistantReply("Για να μην κάνω λάθος στην ώρα: εννοείς "+cmd.timeInfo.options[0]+" ή "+cmd.timeInfo.options[1]+"; Πες το ξανά με πρωί/βράδυ.");return;}
      if(cmd.timeInfo&&cmd.timeInfo.invalid){assistantReply("Η ώρα «"+cmd.timeInfo.raw+"» δεν υπάρχει. Πες π.χ. 6:30, 18:30 ή εξίμισι.");return;}
      var missing=[];
      if(!cmd.time)missing.push("ώρα");
      if(!cmd.persons)missing.push("πόσα άτομα");
      if(!cmd.name)missing.push("όνομα");
      if(missing.length){
        assistantReply("Για να βάλω την κράτηση μου λείπει: "+missing.join(", ")+". Πες το όλο μαζί, π.χ. «Βάλε κράτηση αύριο 20:00 για 4 άτομα, όνομα Παπαδόπουλος».");
        return;
      }
      var dateIso=cmd.dateIso||resolveDateIso(cmd.day);
      if(cmd.dateInvalid){assistantReply("Η ημερομηνία που είπες δεν υπάρχει (π.χ. 31/02). Πες σωστή ημερομηνία.");return;}
      var nowD=new Date();
      /* named weekday that is today but whose time already passed means next week */
      if(cmd.dayKind==="weekday"&&dateIso===isoOf(nowD)&&typeof occMins==="function"&&occMins(cmd.time)<=nowD.getHours()*60+nowD.getMinutes()){
        var nd=new Date(dateIso+"T12:00:00");nd.setDate(nd.getDate()+7);dateIso=isoOf(nd);
      }
      if(dateIso<isoOf(nowD)){assistantReply("Η ημερομηνία "+dateLabelOf(dateIso)+" πέρασε. Διάλεξε μελλοντική ημερομηνία.");return;}
      if(dateIso===isoOf(nowD)&&typeof occMins==="function"&&occMins(cmd.time)<=nowD.getHours()*60+nowD.getMinutes()){
        assistantReply("Η ώρα "+cmd.time+" σήμερα πέρασε. Διάλεξε μεταγενέστερη ώρα ή άλλη μέρα.");return;
      }
      var dow=new Date(dateIso+"T12:00:00").getDay();
      if(dow===2){
        assistantReply(dateLabelOf(dateIso)+" είναι Τρίτη και το Alazani είναι κλειστά, κανονική κράτηση δεν μπαίνει. Κλειστή εκδήλωση Τρίτη μόνο κατόπιν συνεννόησης με την ιδιοκτήτρια. Διάλεξε άλλη μέρα, π.χ. Τετάρτη.");
        return;
      }
      if(typeof OA!=="undefined"&&OA.closed&&OA.closed[dateIso]){
        assistantReply(dateLabelOf(dateIso)+" έχει κλειστεί (αργία/ιδιωτική εκδήλωση), κράτηση δεν μπαίνει. Διάλεξε άλλη ημερομηνία.");return;
      }
      var openHour=dow===0?14:17;
      if(+cmd.time.slice(0,2)<openHour){
        assistantReply(dateLabelOf(dateIso)+" ανοίγουμε στις "+openHour+":00. Διάλεξε ώρα από "+openHour+":00 και μετά.");
        return;
      }
      var lastSeatingMin=(dateIso===isoOf(nowD)&&typeof OA!=="undefined"&&(OA.appliedMinutes||OA.appliedHour))?((OA.appliedMinutes||OA.appliedHour*60)-60):22*60;
      if(typeof occMins==="function"&&occMins(cmd.time)>lastSeatingMin){
        assistantReply("Τελευταία κράτηση "+dateLabelOf(dateIso)+" είναι στις "+("0"+Math.floor(lastSeatingMin/60)).slice(-2)+":"+("0"+(lastSeatingMin%60)).slice(-2)+". Διάλεξε νωρίτερη ώρα.");return;
      }
      var cmdNorm=norm(cmd.text||"");
      var resNotes=[];
      [[/lounge/,"Lounge"],[/κυρια αιθουσα|hauptraum/,"Κύρια αίθουσα"],[/βεραντα|terrasse/,"Βεράντα"],[/γενεθλια|geburtstag/,"Γενέθλια"],[/γιορτη|feier/,"Γιορτή"],[/μενου μοιρασματος|sharing/,"Μενού μοιράσματος"],[/vegan/,"Vegan"],[/χορτοφαγ|vegetarisch/,"Χορτοφαγικό"],[/αλλεργ|allergie/,"Αλλεργία"],[/παιδικο μενου|kindermenu/,"Παιδικό μενού"]].forEach(function(pair){if(pair[0].test(cmdNorm))resNotes.push(pair[1]);});
      cmd.notes=resNotes;
      var room=roomOfNotes(resNotes),status=room==="terrace"&&cmd.persons>=9?"wait":(resNotes.some(function(n){return /αλλεργ/i.test(n);})?"imp":"ok"); /* owner-entered via secretary: owner Yes is the approval, like manual */
      var capCheck=reservationCapacity(cmd.day,cmd.time,cmd.persons,room,dateIso);
      if(!capCheck.ok){
        var alt=room==="main"?reservationCapacity(cmd.day,cmd.time,cmd.persons,"lounge",dateIso):null;
        assistantReply("Δεν τη βάζω: "+dateLabelOf(dateIso)+" "+cmd.time+" στην "+ROOM_LABELS[room]+" είναι ήδη κλεισμένα "+capCheck.used+" άτομα (επιβεβαιωμένα "+capCheck.conf+", για έγκριση "+capCheck.pend+", επικάλυψη "+capCheck.duration+" λεπτών) και με "+cmd.persons+" ακόμα ξεπερνάμε τις "+capCheck.cap+" θέσεις (ελεύθερες ~"+capCheck.free+"). "+
          (alt&&alt.ok?"Στο Lounge χωράει ("+alt.used+"/"+alt.cap+"). Πες «στο Lounge» αν το θέλεις εκεί, αλλιώς άλλη ώρα.":"Διάλεξε άλλη ώρα ή άλλο χώρο."));
        return;
      }
      cmd.dateIso=dateIso;
      askConfirm({type:"addReservation",day:cmd.day,dateIso:dateIso,time:cmd.time,persons:cmd.persons,name:cmd.name,notes:cmd.notes,room:room,status:status},
        "Να βάλω κράτηση "+cmd.name+", "+dateLabelOf(dateIso)+" "+cmd.time+", "+cmd.persons+" άτομα, "+ROOM_LABELS[room]+(cmd.notes.length?" ("+cmd.notes.join(", ")+")":"")+
        (status==="wait"?". Βεράντα ομάδα 9+: χωρητικότητα άγνωστη, θα μπει για έγκριση":status==="imp"?". Θα μπει επιβεβαιωμένη με σημείωση προσοχής (αλλεργία)":". Θα μπει επιβεβαιωμένη")+";");
      return;
    }
    if(cmd.intent==="closeDay"){
      var list=(typeof OA_CLOSED_DAYS!=="undefined"?OA_CLOSED_DAYS:[]);
      var match=list.filter(function(d){return d.id===cmd.dateIso;})[0];
      if(!cmd.dateIso||cmd.dayKind==="relative"&&cmd.day==="Σήμερα"){
        assistantReply("Πες μου ποια ημερομηνία να κλείσω, π.χ. «Κλείσε "+(list[0]?list[0].label:"την Παρασκευή")+"» ή «Κλείσε 28 Δεκεμβρίου».");
        return;
      }
      if(cmd.dateIso<isoOf(new Date())){assistantReply("Η ημερομηνία "+dateLabelOf(cmd.dateIso)+" πέρασε, δεν κλείνεται εκ των υστέρων.");return;}
      if(new Date(cmd.dateIso+"T12:00:00").getDay()===2){assistantReply(dateLabelOf(cmd.dateIso)+" είναι Τρίτη, ήδη κλειστά κάθε εβδομάδα.");return;}
      var label=match?match.label:dateLabelOf(cmd.dateIso),why=match?match.why:"μέσω γραμματέα";
      if(typeof OA!=="undefined"&&OA.closed[cmd.dateIso]){assistantReply(label+" είναι ήδη κλειστά.");return;}
      askConfirm({type:"closeDay",id:cmd.dateIso,label:label,why:why},
        "Να κλείσω "+label+" ("+why+");");
      return;
    }
    if(cmd.intent==="hours"){
      if(cmd.timeInfo&&cmd.timeInfo.ambiguous){assistantReply("Για να μην κάνω λάθος: κλείσιμο "+cmd.timeInfo.options[0]+" ή "+cmd.timeInfo.options[1]+"; Πες το με πρωί/βράδυ.");return;}
      if(cmd.timeInfo&&cmd.timeInfo.invalid){assistantReply("Η ώρα «"+cmd.timeInfo.raw+"» δεν υπάρχει. Πες π.χ. «κλείνουμε 8:30» ή «κλείνουμε οκτώμισι».");return;}
      if(cmd.minutes<19*60||cmd.minutes>23*60){assistantReply("Η ώρα κλεισίματος μπαίνει από 19:00 έως 23:00.");return;}
      askConfirm({type:"hours",hour:cmd.hour,minutes:cmd.minutes},"Να βάλω για σήμερα κλείσιμο στις "+cmd.time+";");
      return;
    }
    if(cmd.intent==="supplierOrder"){
      var supplier=supplierMatch(text)||findSupplier(text);
      if(!supplier){
        assistantReply("Δεν κατάλαβα σε ποιον προμηθευτή να την στείλω — δεν διάλεξα κάποιον από μόνος μου. Οι προμηθευτές μας: "
          +suppliers.map(function(x){return x.name+" ("+x.category+")";}).join(" · ")
          +". Πες π.χ. «Παραγγελία στον Μάρκο: 10 κιλά ντομάτες, παράδοση αύριο πρωί».");
        return;
      }
      selected=supplier;renderSuppliers();
      var body=text.replace(/^.*?παραγγελ\S*\s*/i,"").replace(/^.*?bestellung\s*/i,"").replace(/^bestelle\s+/i,"");
      if(body.indexOf(":")>-1&&body.indexOf(":")<40)body=body.slice(body.indexOf(":")+1);
      body=body.replace(/^[:\-]\s*/,"");
      /* drop leading address/category words: "στον Μάρκο 10 κιλά…", "λαχανικών 10 κιλά…", "bei Markos 2,5 kg…" */
      var dropWords={στον:1,στην:1,στο:1,για:1,τον:1,την:1,το:1,bei:1,an:1,von:1,fur:1};
      norm(supplier.name).split(/[^a-zα-ω0-9]+/).forEach(function(w){if(w.length>2)dropWords[w]=1;});
      norm(supplier.category).split(/[^a-zα-ω0-9]+/).forEach(function(w){if(w.length>2)dropWords[w]=1;});
      var tokens=body.split(/\s+/);
      while(tokens.length>1){
        var first=norm(tokens[0]).replace(/[^a-zα-ω0-9]/g,"");
        var stem=Object.keys(dropWords).some(function(w){return first===w||(w.length>4&&first.indexOf(w.slice(0,w.length-1))===0);});
        if(!stem)break;
        tokens.shift();
      }
      body=tokens.join(" ").replace(/^[:\-]\s*/,"");
      var parsedOrder=parseOrderDetails(body);
      if(!parsedOrder.items.length){assistantReply("Σε ποιον προμηθευτή και τι ακριβώς να παραγγείλω; Πες το όπως: «Παραγγελία στον Μάρκο: 10 κιλά ντομάτες, 5 κιλά αγγούρια, παράδοση αύριο πρωί». Η φράση παράδοσης μόνη της δεν είναι είδος.");return;}
      makeDraft(supplier,parsedOrder.items,parsedOrder.deliveryText);
      askSupplierOrderConfirm("Ετοίμασα παραγγελία.");
      return;
    }
    if(cmd.intent==="reservations"){
      var targetIso=cmd.dateIso||resolveDateIso(cmd.day);
      var list=(typeof reservations!=="undefined"?reservations:[])
        .filter(function(r){return (r.date||resolveDateIso(r.day))===targetIso;})
        .slice().sort(function(a,b){return a.time<b.time?-1:1;});
      var persons=list.reduce(function(n,r){return n+r.persons;},0);
      var waitPersons=list.filter(function(r){return r.status==="wait";}).reduce(function(n,r){return n+r.persons;},0);
      assistantReply(list.length?
        dateLabelOf(targetIso)+" έχουμε "+list.length+(list.length===1?" κράτηση":" κρατήσεις")+", "+persons+" άτομα"+(waitPersons?" ("+waitPersons+" για έγκριση)":"")+": "+
          list.map(function(r){return r.time+" "+r.name+" "+r.persons+" άτομα, "+ROOM_LABELS[r.room||"main"]+" ("+statusLabel(r)+")";}).join(" · ")+".":
        dateLabelOf(targetIso)+" δεν βλέπω κρατήσεις στη λίστα.");
      return;
    }
    if(assistantContext==="orders"){
      assistantReply("Εδώ βοηθάω μόνο σε παραγγελίες και προμηθευτές. Δοκίμασε: «Παραγγελία στον Μάρκο: 10 κιλά ντομάτες, παράδοση αύριο πρωί», «Ποιος φέρνει κρέας;», «Τι παραγγελίες περιμένουμε;» ή «Επανάλαβε την τελευταία παραγγελία».");
    }else{
      assistantReply("Ο γραμματέας βοηθάει σε όλη την εφαρμογή: κρατήσεις απόψε, πληρότητα, εγκρίσεις, νέα κράτηση, κλείσιμο ημέρας ή ωραρίου, άνοιγμα καρτέλας και παραγγελίες προμηθευτών. Δοκίμασε: «Τι κρατήσεις έχουμε απόψε;»");
    }
  }
  var voiceLang=load("alazaniDemoVoiceLang","el-GR")==="de-DE"?"de-DE":"el-GR";
  var activeRecognition=null;
  function setVoiceLang(lang){
    voiceLang=lang==="de-DE"||lang==="de"?"de-DE":"el-GR";
    save("alazaniDemoVoiceLang",voiceLang);
    ["voiceLang","assistantVoiceLang","orderVoiceLang"].forEach(function(id){var n=el(id);if(n&&n.value!==voiceLang)n.value=voiceLang;});
    document.querySelectorAll("[data-voice-lang]").forEach(function(b){
      var on=(b.getAttribute("data-voice-lang")==="de-DE"||b.getAttribute("data-voice-lang")==="de")?(voiceLang==="de-DE"):(voiceLang==="el-GR");
      b.classList.toggle("on",on);b.setAttribute("aria-pressed",on?"true":"false");
    });
    return voiceLang;
  }
  ["voiceLang","assistantVoiceLang","orderVoiceLang"].forEach(function(id){
    var n=el(id);if(n)n.addEventListener("change",function(){setVoiceLang(n.value);});
  });
  document.querySelectorAll("[data-voice-lang]").forEach(function(b){
    b.addEventListener("click",function(){setVoiceLang(b.getAttribute("data-voice-lang"));});
  });
  setVoiceLang(voiceLang);
  function listen(onText,statusEl,lang){
    var SR=window.SpeechRecognition||window.webkitSpeechRecognition;
    if(!SR){statusEl.textContent="Η φωνητική αναγνώριση δεν υποστηρίζεται εδώ. Γράψε την εντολή από κάτω.";return false;}
    if(activeRecognition){statusEl.textContent="Ήδη ακούω — περίμενε να τελειώσω ή πάτα ξανά σε λίγο.";return false;}
    var rec=new SR();rec.lang=lang==="de-DE"||lang==="de"?"de-DE":lang==="el-GR"||lang==="el"?"el-GR":voiceLang;
    rec.interimResults=true;rec.maxAlternatives=1;rec.continuous=false;
    var finalText="",delivered=false,finished=false;
    var micBtns=[el("orderVoice"),el("assistantMic")].filter(Boolean);
    function finish(){
      if(finished)return;finished=true;
      if(activeRecognition===rec)activeRecognition=null;
      micBtns.forEach(function(b){b.disabled=false;b.classList.remove("listening");});
    }
    activeRecognition=rec;
    micBtns.forEach(function(b){b.disabled=true;b.classList.add("listening");});
    statusEl.textContent=rec.lang==="de-DE"?"Ich höre zu… sprich deutlich.":"Ακούω… μίλα καθαρά.";
    rec.onresult=function(e){
      var interim="";
      for(var i=e.resultIndex;i<e.results.length;i++){
        if(e.results[i].isFinal)finalText+=e.results[i][0].transcript;
        else interim+=e.results[i][0].transcript;
      }
      statusEl.textContent="Ακούω: «"+(finalText+interim)+"»";
    };
    rec.onerror=function(e){
      finish();
      if(e.error!=="aborted")statusEl.textContent="Δεν άκουσα σωστά ("+(e.error||"σφάλμα")+"). Δοκίμασε ξανά ή γράψε την εντολή.";
    };
    rec.onend=function(){
      finish();
      if(delivered)return;delivered=true;
      if(finalText.trim())onText(finalText.trim());
      else if(statusEl.textContent.indexOf("Ακούω")===0||statusEl.textContent.indexOf("Ich höre")===0||statusEl.textContent.indexOf("Listening")===0||statusEl.textContent.indexOf("Слушаю")===0)statusEl.textContent="Δεν άκουσα κάτι. Δοκίμασε ξανά ή γράψε την εντολή.";
    };
    try{rec.start();}catch(e){finish();statusEl.textContent="Η φωνή δεν ξεκίνησε. Γράψε την εντολή από κάτω.";return false;}
    return true;
  }
  el("orderVoice").addEventListener("click",function(){
    listen(function(text){
      el("orderText").value=(el("orderText").value?el("orderText").value+", ":"")+text;
      el("orderVoiceStatus").textContent="Άκουσα: «"+text+"». Έλεγξέ το και πάτα «Φτιάξε καθαρή λίστα».";
    },el("orderVoiceStatus"));
  });
  el("assistantMic").addEventListener("click",function(){listen(handleCommand,el("assistantTranscript"));});
  el("assistantSend").addEventListener("click",function(){handleCommand(el("assistantText").value);el("assistantText").value="";});
  el("assistantYes").addEventListener("click",function(){
    if(!pendingAction){syncConfirmUI();assistantReply("Δεν υπάρχει κάτι που περιμένει επιβεβαίωση, οπότε το «Ναι» δεν έκανε τίποτα.");return;}
    handleCommand("ναι κάν' το");
  });
  el("assistantNo").addEventListener("click",function(){
    if(!pendingAction){syncConfirmUI();assistantReply("Δεν υπάρχει κάτι που περιμένει επιβεβαίωση, οπότε το «Όχι» δεν έκανε τίποτα.");return;}
    handleCommand("όχι");
  });
  document.querySelectorAll("[data-assistant-context]").forEach(function(b){
    b.addEventListener("click",function(){setAssistantContext(b.getAttribute("data-assistant-context"));});
  });
  window.AlazaniAssistant={handleCommand:handleCommand,parseOrder:parseOrder,parseOrderDetails:parseOrderDetails,expectedDelivery:expectedDelivery,buildMessage:buildMessage,parseCommand:parseAssistantCommand,parseDayInfo:parseDayInfo,reservationCapacity:reservationCapacity,occupancyAll:occupancyAll,statusForReservation:statusForReservation,setContext:setAssistantContext,getContext:function(){return assistantContext;},supplierMatch:supplierMatch,compareInvoice:compareInvoice,demoInvoice:demoInvoice,processInvoice:processInvoice,getOrders:function(){return history;},getInvoices:function(){return invoices;},getSuppliers:function(){return suppliers;},deleteSupplier:deleteSupplier,clearInvoicePhoto:clearInvoicePhoto,setVoiceLang:setVoiceLang,getVoiceLang:function(){return voiceLang;},listen:listen,hasPending:function(){return !!pendingAction;},showOrderTab:showOrderTab,getOrderTab:function(){return orderTab;},channelLabel:channelLabel,validContact:validContact,itemQuantityProblem:itemQuantityProblem,
    supplierDeliveryDays:supplierDeliveryDays,deliveryDayWarning:deliveryDayWarning,unitInfo:unitInfo,
    orderedQtyInfo:orderedQtyInfo,autoCloseDueOrders:autoCloseDueOrders,findSupplier:findSupplier};
  syncConfirmUI();
  renderSuppliers();renderHistory();
})();
