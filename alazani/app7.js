"use strict";
/* Customer channels — all simulation inside this device.
   WhatsApp = basic package, call = Plus, SMS/email = next phase/extra.
   Nothing here sends a real WhatsApp/SMS/email or places a real call. */
(function(){
  window.currentCustomerChannel="WhatsApp";
  var greeted={},generation={},sendInFlight={},sendQueue={};
  function clearHalf(channel){
    if(window.clearPendingBooking)window.clearPendingBooking(channel,window.currentCustomerId||null);
  }
  function el(id){return document.getElementById(id);}
  function add(thread,who,text){
    if(!thread)return;
    var d=document.createElement("div");d.className="msg "+who;
    var tag=document.createElement("span");tag.className="who";tag.textContent=who==="ai"?"AI γραμματέας Alazani":"Πελάτης";d.appendChild(tag);
    d.appendChild(document.createTextNode(text));thread.appendChild(d);
    requestAnimationFrame(function(){d.scrollIntoView({block:"end",behavior:"smooth"});});
  }
  function greetWord(lang){var h=new Date().getHours();return lang==="de"?(h<11?"Guten Morgen":h<18?"Guten Tag":"Guten Abend"):(h<12?"Καλημέρα":"Καλησπέρα");}
  function greet(channel){
    if(greeted[channel])return;greeted[channel]=true;
    if(channel==="SMS")add(el("smsThread"),"ai",greetWord()+"! Είμαι ο AI γραμματέας του Alazani Valley. Γράψτε μου για κράτηση, π.χ. «Σάββατο 19:30 για 4 άτομα».");
    if(channel==="Email")add(el("emailThread"),"ai",greetWord()+"! Είμαι ο AI γραμματέας του Alazani Valley. Στείλτε μου θέμα και κείμενο με ημέρα, ώρα, άτομα και όνομα για κράτηση.");
  }
  var timer=null,seconds=0,callActive=false,rec=null,callLang="el-GR",callBookingFinal=false,callHangupTimer=null;
  function speakCall(text,done){
    if(!("speechSynthesis" in window)){if(done)done();return;}
    var u=new SpeechSynthesisUtterance(text);
    u.lang=(typeof isGreek==="function"&&isGreek(text))?"el-GR":callLang;
    var v=speechSynthesis.getVoices().filter(function(x){return x.lang&&x.lang.indexOf(u.lang.slice(0,2))===0;})[0];if(v)u.voice=v;
    u.onend=function(){if(done)done();};u.onerror=function(){if(done)done();};
    speechSynthesis.cancel();speechSynthesis.speak(u);
  }
  function scheduleCallHangup(){
    if(callHangupTimer)clearTimeout(callHangupTimer);
    callHangupTimer=setTimeout(function(){
      callHangupTimer=null;
      if(callActive)el("callEnd").click();
    },800);
  }
  window.addEventListener("alazani:reservation-added",function(e){
    var r=e&&e.detail&&e.detail.reservation;
    if(callActive&&r&&r.channel==="Κλήση")callBookingFinal=true;
  });
  function listen(){
    if(!callActive)return;
    var SR=window.SpeechRecognition||window.webkitSpeechRecognition;
    if(!SR){showFallback("Το μικρόφωνο δεν υποστηρίζεται σε αυτόν τον browser. Γράψε αυτό που θα έλεγες:");return;}
    try{
      rec=new SR();rec.lang=callLang;rec.interimResults=false;rec.maxAlternatives=1;
      el("callMicStatus").hidden=false;el("callMicStatus").textContent="Ακούω… μίλα κανονικά.";
      rec.onresult=function(e){
        var t=e.results[0][0].transcript;
        el("callMicStatus").textContent="Σε άκουσα: «"+t+"»";
        send("Κλήση",el("callThread"),t);
      };
      rec.onerror=function(e){
        if(!callActive)return;
        if(e&&e.error==="aborted")return;
        showFallback("Δεν άκουσα σωστά ή δεν δόθηκε άδεια μικροφώνου. Γράψε αυτό που θα έλεγες:");
      };
      rec.start();
    }catch(e){showFallback("Το μικρόφωνο δεν ξεκίνησε. Γράψε αυτό που θα έλεγες:");}
  }
  window.sendChannelReply=function(channel,text){
    channel=channel||"WhatsApp";
    if(channel==="SMS"){greet("SMS");add(el("smsThread"),"ai",text);}
    else if(channel==="Email"){greet("Email");add(el("emailThread"),"ai",text);}
    else if(channel==="Κλήση"){add(el("callThread"),"ai",text);var finalReply=/Εγκρίθηκε|Απορρίφθηκε|bestätigt|abgelehnt/i.test(text);if(callActive)speakCall(text,function(){if(!callActive)return;if(finalReply)scheduleCallHangup();else listen();});}
    else if(typeof addMsg==="function")addMsg("ai",text);
  };
  window.resetAllConversations=function(){
    ["WhatsApp","Κλήση","SMS","Email"].forEach(function(c){generation[c]=(generation[c]||0)+1;});
    sendInFlight={};sendQueue={};
    if(callActive&&el("callEnd"))el("callEnd").click();
    ["WhatsApp","Κλήση","SMS","Email"].forEach(clearHalf);
    ["chat","smsThread","emailThread","callThread"].forEach(function(id){if(el(id))el(id).innerHTML="";});
    ["input","smsInput","emailSubject","emailInput","callInput"].forEach(function(id){if(el(id))el(id).value="";});
    var fb=el("emailFeedback");if(fb){fb.hidden=true;fb.textContent="";}
    greeted={};
    if(typeof pending!=="undefined"){pending=null;}
    if(typeof pendingByChannel!=="undefined"){Object.keys(pendingByChannel).forEach(function(k){delete pendingByChannel[k];});}
    if(typeof greet==="function")greet();
    greet("SMS");greet("Email");
  };
  /* focus scroll helpers — bound once, not on every channel switch */
  ["input","smsInput","emailSubject","emailInput","callInput"].forEach(function(id){
    var f=el(id);if(!f)return;
    f.addEventListener("focus",function(){setTimeout(function(){
      var form=f.closest("form");if(form)form.scrollIntoView({block:"end",behavior:"smooth"});
    },300);});
  });
  if(window.visualViewport)window.visualViewport.addEventListener("resize",function(){
    var a=document.activeElement;
    if(a&&a.closest&&a.closest(".pres-screen form"))setTimeout(function(){a.closest("form").scrollIntoView({block:"end"});},50);
  });
  function switchChannel(channel){
    if(channel!=="Κλήση"&&window.endChannelCall)window.endChannelCall("channel-change");
    if(window.onCustomerChannelChange)window.onCustomerChannelChange(channel,window.currentCustomerId||null);
    window.currentCustomerChannel=channel;
    document.querySelectorAll("[data-channel]").forEach(function(b){
      var on=b.getAttribute("data-channel")===channel;b.classList.toggle("on",on);b.setAttribute("aria-selected",on?"true":"false");
    });
    document.querySelectorAll("[data-channel-panel]").forEach(function(p){p.hidden=p.getAttribute("data-channel-panel")!==channel;});
    if(channel!=="Κλήση")greet(channel);
  }
  document.querySelectorAll("[data-channel]").forEach(function(b){
    b.addEventListener("click",function(){switchChannel(b.getAttribute("data-channel"));});
  });
  function send(channel,thread,text,subject){
    text=(text||"").trim();if(!text)return;
    if(sendInFlight[channel]){(sendQueue[channel]=sendQueue[channel]||[]).push({thread:thread,text:text,subject:subject});return;}
    sendInFlight[channel]=true;
    window.currentCustomerChannel=channel;
    add(thread,"me",(subject?"Θέμα: "+subject+"\n":"")+text);
    /* channel+subject go to the engine separately: an Email half-booking
       must never conflict/leak into WhatsApp/SMS/call pending state. */
    var reply;
    if(channel==="Κλήση")callBookingFinal=false;
    try{reply=engineReply(text,{channel:channel,customerId:window.currentCustomerId||null,subject:subject||undefined});}
    catch(e){reply="Συγγνώμη, κάτι πήγε στραβά στην προσομοίωση. Δοκίμασε ξανά.";}
    var gen=generation[channel]||0,wasCall=channel==="Κλήση";
    setTimeout(function(){
      sendInFlight[channel]=false;
      if(gen!==(generation[channel]||0))return;
      if(wasCall&&!callActive){var nq=(sendQueue[channel]||[]).shift();if(nq)send(channel,nq.thread,nq.text,nq.subject);return;}
      var finalCall=wasCall&&callBookingFinal;
      if(finalCall){
        reply+=/[Ͱ-Ͽ]/.test(reply)
          ?" Ευχαριστούμε πολύ. Γεια σας!"
          :" Vielen Dank. Auf Wiederhören!";
        callBookingFinal=false;
      }
      add(thread,"ai",reply);
      if(wasCall&&callActive)speakCall(reply,function(){
        if(!callActive)return;
        if(finalCall)scheduleCallHangup();else listen();
      });
      var next=(sendQueue[channel]||[]).shift();if(next)send(channel,next.thread,next.text,next.subject);
    },350);
  }
  el("smsForm").addEventListener("submit",function(e){
    e.preventDefault();
    var v=el("smsInput").value.trim();
    if(!v){greet("SMS");add(el("smsThread"),"ai","Γράψε πρώτα το SMS — δεν στάλθηκε τίποτα. Π.χ. «Σάββατο 19:30 για 4 άτομα».");el("smsInput").focus();return;}
    el("smsInput").value="";send("SMS",el("smsThread"),v);
  });
  el("emailForm").addEventListener("submit",function(e){
    e.preventDefault();
    var sub=el("emailSubject").value.trim(),v=el("emailInput").value.trim();
    var fb=el("emailFeedback");
    function fail(msg,field){
      if(fb){fb.hidden=false;fb.textContent=msg;}
      greet("Email");add(el("emailThread"),"ai",msg);
      if(field)field.focus();
    }
    if(!sub&&!v){fail("Το email είναι άδειο: γράψε θέμα και κείμενο — δεν στάλθηκε τίποτα.",el("emailSubject"));return;}
    if(!sub){fail("Λείπει το θέμα του email. Γράψε π.χ. «Θέμα: Κράτηση Σάββατο» — το κείμενό σου κρατήθηκε, δεν στάλθηκε τίποτα.",el("emailSubject"));return;}
    if(!v){fail("Λείπει το κείμενο του email. Γράψε ημέρα, ώρα, άτομα και όνομα — το θέμα κρατήθηκε, δεν στάλθηκε τίποτα.",el("emailInput"));return;}
    if(fb){fb.hidden=true;fb.textContent="";}
    el("emailSubject").value="";el("emailInput").value="";
    send("Email",el("emailThread"),v,sub);
  });
  el("callForm").addEventListener("submit",function(e){
    e.preventDefault();
    var v=el("callInput").value.trim();
    if(!v){el("callMicStatus").hidden=false;el("callMicStatus").textContent="Γράψε πρώτα αυτό που θα έλεγες — δεν στάλθηκε τίποτα.";el("callInput").focus();return;}
    el("callInput").value="";send("Κλήση",el("callThread"),v);
  });
  document.querySelectorAll("[data-call-lang]").forEach(function(b){
    b.setAttribute("aria-pressed",b.classList.contains("on")?"true":"false");
    b.addEventListener("click",function(){
      callLang=b.getAttribute("data-call-lang");
      document.querySelectorAll("[data-call-lang]").forEach(function(x){
        x.classList.toggle("on",x===b);x.setAttribute("aria-pressed",x===b?"true":"false");
      });
      if(callActive){
        el("callMicStatus").hidden=false;
        el("callMicStatus").textContent=callLang==="de-DE"
          ?"Sprache: Deutsch — ich höre ab jetzt auf Deutsch zu."
          :"Γλώσσα: Ελληνικά — ακούω από εδώ και πέρα στα ελληνικά.";
      }
    });
  });
  function fmt(){return ("0"+Math.floor(seconds/60)).slice(-2)+":"+("0"+seconds%60).slice(-2);}
  function showFallback(msg){
    el("callMicStatus").hidden=false;el("callMicStatus").textContent=msg;
    el("callForm").hidden=false;
  }
  el("callStart").addEventListener("click",function(){
    if(callActive)return;
    clearHalf("Κλήση"); /* a half-booking never leaks into the next call */
    generation["Κλήση"]=(generation["Κλήση"]||0)+1;
    callActive=true;seconds=0;callBookingFinal=false;if(callHangupTimer){clearTimeout(callHangupTimer);callHangupTimer=null;}
    el("callThread").innerHTML="";el("callThread").hidden=false;
    el("callForm").hidden=true;el("callMicStatus").hidden=true;
    el("callStart").hidden=true;el("callEnd").hidden=false;el("callEnd").disabled=false;
    el("callState").textContent="Κλήση · 00:00";
    clearInterval(timer);timer=setInterval(function(){seconds++;el("callState").textContent="Κλήση · "+fmt();},1000);
    var greeting=callLang==="de-DE"
      ? greetWord("de")+", Alazani Valley. Ich bin der AI-Sekretär des Restaurants. Dies ist eine Simulation, kein echter Anruf, und es wird nichts aufgezeichnet. Wie kann ich helfen?"
      : greetWord()+", Alazani Valley. Είμαι ο AI γραμματέας του εστιατορίου. Αυτή είναι προσομοίωση, όχι πραγματική κλήση, και δεν καταγράφεται τίποτα. Πώς μπορώ να βοηθήσω;";
    add(el("callThread"),"ai",greeting);
    speakCall(greeting,function(){if(callActive)listen();});
  });
  window.endChannelCall=function(){if(!callActive&&el("callStart")&&!el("callStart").hidden)return;el("callEnd").click();};
  el("callEnd").addEventListener("click",function(){
    callActive=false;callBookingFinal=false;if(callHangupTimer){clearTimeout(callHangupTimer);callHangupTimer=null;}
    generation["Κλήση"]=(generation["Κλήση"]||0)+1;clearInterval(timer);
    clearHalf("Κλήση");
    if(el("callInput"))el("callInput").value="";
    if(rec){try{rec.abort();}catch(e){}rec=null;}
    if("speechSynthesis" in window)speechSynthesis.cancel();
    el("callState").textContent="Έτοιμο για κλήση";
    el("callStart").hidden=false;el("callEnd").hidden=true;el("callEnd").disabled=true;
    el("callThread").hidden=true;el("callThread").innerHTML="";
    el("callForm").hidden=true;el("callMicStatus").hidden=true;
  });
  switchChannel("WhatsApp");
})();
