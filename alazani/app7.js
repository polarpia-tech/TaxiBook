"use strict";
(function(){
  window.currentCustomerChannel="WhatsApp";
  var greeted={};
  function el(id){return document.getElementById(id);}
  function add(thread,who,text){
    var d=document.createElement("div");d.className="msg "+who;
    var tag=document.createElement("span");tag.className="who";tag.textContent=who==="ai"?"AI γραμματέας Alazani":"Πελάτης";d.appendChild(tag);
    d.appendChild(document.createTextNode(text));thread.appendChild(d);requestAnimationFrame(function(){d.scrollIntoView({block:"end",behavior:"smooth"});});
  }
  function greet(channel){
    if(greeted[channel])return;greeted[channel]=true;
    if(channel==="SMS")add(el("smsThread"),"ai","Καλησπέρα! Είμαι ο AI γραμματέας του Alazani Valley. Γράψτε μου για κράτηση, π.χ. «Σάββατο 19:30 για 4 άτομα».");
    if(channel==="Email")add(el("emailThread"),"ai","Καλησπέρα! Είμαι ο AI γραμματέας του Alazani Valley. Στείλτε μου ημέρα, ώρα, άτομα και όνομα για κράτηση.");
    if(channel==="Κλήση")add(el("callThread"),"ai","Καλησπέρα, Alazani Valley. Είμαι ο AI γραμματέας του εστιατορίου. Η κλήση δεν καταγράφεται. Πώς μπορώ να βοηθήσω;");
  }
  function switchChannel(channel){
    window.currentCustomerChannel=channel;
    ["input","smsInput","emailSubject","emailInput","callInput"].forEach(function(id){var f=el(id);if(f)f.addEventListener("focus",function(){setTimeout(function(){f.closest("form").scrollIntoView({block:"end",behavior:"smooth"});},300);});});
  if(window.visualViewport)window.visualViewport.addEventListener("resize",function(){var a=document.activeElement;if(a&&a.closest&&a.closest(".pres-screen form"))setTimeout(function(){a.closest("form").scrollIntoView({block:"end"});},50);});
  document.querySelectorAll("[data-channel]").forEach(function(b){
      var on=b.getAttribute("data-channel")===channel;b.classList.toggle("on",on);b.setAttribute("aria-selected",on?"true":"false");
    });
    document.querySelectorAll("[data-channel-panel]").forEach(function(p){p.hidden=p.getAttribute("data-channel-panel")!==channel;});
    if(channel!=="Κλήση")greet(channel);
  }
  document.querySelectorAll("[data-channel]").forEach(function(b){b.addEventListener("click",function(){switchChannel(b.getAttribute("data-channel"));});});
  function send(channel,thread,text,subject){
    text=(text||"").trim();if(!text)return;
    window.currentCustomerChannel=channel;
    add(thread,"me",(subject?"Θέμα: "+subject+"\n":"")+text);
    var reply=engineReply(text);
    setTimeout(function(){add(thread,"ai",reply);if(channel==="Κλήση"&&callActive)speakCall(reply,function(){if(callActive)listen();});},350);
  }
  el("smsForm").addEventListener("submit",function(e){e.preventDefault();var v=el("smsInput").value;el("smsInput").value="";send("SMS",el("smsThread"),v);});
  el("emailForm").addEventListener("submit",function(e){e.preventDefault();var v=el("emailInput").value,sub=el("emailSubject").value;el("emailInput").value="";send("Email",el("emailThread"),v,sub);});
  el("callForm").addEventListener("submit",function(e){e.preventDefault();var v=el("callInput").value;el("callInput").value="";send("Κλήση",el("callThread"),v);});
  var timer=null,seconds=0,callActive=false,rec=null;
  function fmt(){return ("0"+Math.floor(seconds/60)).slice(-2)+":"+("0"+seconds%60).slice(-2);}
  function showFallback(msg){
    el("callMicStatus").hidden=false;el("callMicStatus").textContent=msg;
    el("callForm").hidden=false;
  }
  function speakCall(text,done){
    if(!("speechSynthesis" in window)){if(done)done();return;}
    var u=new SpeechSynthesisUtterance(text);u.lang=(typeof isGreek==="function"&&isGreek(text))?"el-GR":"de-DE";
    var v=speechSynthesis.getVoices().filter(function(x){return x.lang&&x.lang.indexOf(u.lang.slice(0,2))===0;})[0];if(v)u.voice=v;
    u.onend=function(){if(done)done();};u.onerror=function(){if(done)done();};
    speechSynthesis.cancel();speechSynthesis.speak(u);
  }
  function listen(){
    if(!callActive)return;
    var SR=window.SpeechRecognition||window.webkitSpeechRecognition;
    if(!SR){showFallback("Το μικρόφωνο δεν υποστηρίζεται σε αυτόν τον browser. Γράψε αυτό που θα έλεγες:");return;}
    try{
      rec=new SR();rec.lang="el-GR";rec.interimResults=false;rec.maxAlternatives=1;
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
  el("callStart").addEventListener("click",function(){
    callActive=true;seconds=0;
    el("callThread").innerHTML="";el("callThread").hidden=false;
    el("callForm").hidden=true;el("callMicStatus").hidden=true;
    el("callStart").hidden=true;el("callEnd").hidden=false;el("callEnd").disabled=false;
    el("callState").textContent="Κλήση σε εξέλιξη · 00:00 · demo";
    clearInterval(timer);timer=setInterval(function(){seconds++;el("callState").textContent="Κλήση σε εξέλιξη · "+fmt()+" · demo";},1000);
    var greeting="Καλησπέρα, Alazani Valley. Είμαι ο AI γραμματέας του εστιατορίου. Η κλήση δεν καταγράφεται. Πώς μπορώ να βοηθήσω;";
    add(el("callThread"),"ai",greeting);
    speakCall(greeting,function(){if(callActive)listen();});
  });
  el("callEnd").addEventListener("click",function(){
    callActive=false;clearInterval(timer);
    if(rec){try{rec.abort();}catch(e){}rec=null;}
    if("speechSynthesis" in window)speechSynthesis.cancel();
    el("callState").textContent="Έτοιμο για demo κλήση";
    el("callStart").hidden=false;el("callEnd").hidden=true;el("callEnd").disabled=true;
    el("callThread").hidden=true;el("callThread").innerHTML="";
    el("callForm").hidden=true;el("callMicStatus").hidden=true;
  });
  switchChannel("WhatsApp");
})();
