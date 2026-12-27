"use strict";
(function(){
  window.currentCustomerChannel="WhatsApp";
  var greeted={};
  function el(id){return document.getElementById(id);}
  function add(thread,who,text){
    var d=document.createElement("div");d.className="msg "+who;
    var tag=document.createElement("span");tag.className="who";tag.textContent=who==="ai"?"AI γραμματέας Alazani":"Πελάτης";d.appendChild(tag);
    d.appendChild(document.createTextNode(text));thread.appendChild(d);thread.scrollTop=thread.scrollHeight;
  }
  function greet(channel){
    if(greeted[channel])return;greeted[channel]=true;
    if(channel==="SMS")add(el("smsThread"),"ai","Καλησπέρα! Είμαι ο AI γραμματέας του Alazani Valley. Γράψτε μου για κράτηση, π.χ. «Σάββατο 19:30 για 4 άτομα».");
    if(channel==="Email")add(el("emailThread"),"ai","Καλησπέρα! Είμαι ο AI γραμματέας του Alazani Valley. Στείλτε μου ημέρα, ώρα, άτομα και όνομα για κράτηση.");
    if(channel==="Κλήση")add(el("callThread"),"ai","Καλησπέρα, Alazani Valley. Είμαι ο AI γραμματέας του εστιατορίου. Η κλήση δεν καταγράφεται. Πώς μπορώ να βοηθήσω;");
  }
  function switchChannel(channel){
    window.currentCustomerChannel=channel;
    document.querySelectorAll("[data-channel]").forEach(function(b){
      var on=b.getAttribute("data-channel")===channel;b.classList.toggle("on",on);b.setAttribute("aria-selected",on?"true":"false");
    });
    document.querySelectorAll("[data-channel-panel]").forEach(function(p){p.hidden=p.getAttribute("data-channel-panel")!==channel;});
    greet(channel);
  }
  document.querySelectorAll("[data-channel]").forEach(function(b){b.addEventListener("click",function(){switchChannel(b.getAttribute("data-channel"));});});
  function send(channel,thread,text,subject){
    text=(text||"").trim();if(!text)return;
    window.currentCustomerChannel=channel;
    add(thread,"me",(subject?"Θέμα: "+subject+"\n":"")+text);
    var reply=engineReply(text);
    setTimeout(function(){add(thread,"ai",reply);if(channel==="Κλήση")speakCall(reply);},350);
  }
  el("smsForm").addEventListener("submit",function(e){e.preventDefault();var v=el("smsInput").value;el("smsInput").value="";send("SMS",el("smsThread"),v);});
  el("emailForm").addEventListener("submit",function(e){e.preventDefault();var v=el("emailInput").value,sub=el("emailSubject").value;el("emailInput").value="";send("Email",el("emailThread"),v,sub);});
  el("callForm").addEventListener("submit",function(e){e.preventDefault();var v=el("callInput").value;el("callInput").value="";send("Κλήση",el("callThread"),v);});
  var timer=null,seconds=0;
  function fmt(){return ("0"+Math.floor(seconds/60)).slice(-2)+":"+("0"+seconds%60).slice(-2);}
  el("callStart").addEventListener("click",function(){
    greet("Κλήση");seconds=0;el("callState").textContent="Κλήση σε εξέλιξη · 00:00 · demo";
    el("callStart").disabled=true;el("callEnd").disabled=false;
    clearInterval(timer);timer=setInterval(function(){seconds++;el("callState").textContent="Κλήση σε εξέλιξη · "+fmt()+" · demo";},1000);
  });
  el("callEnd").addEventListener("click",function(){
    clearInterval(timer);el("callState").textContent="Η κλήση τερματίστηκε · "+fmt();
    el("callStart").disabled=false;el("callEnd").disabled=true;
    if("speechSynthesis" in window)speechSynthesis.cancel();
  });
  function speakCall(text){
    if(!("speechSynthesis" in window)){el("callMicStatus").textContent="Η φωνητική απάντηση δεν υποστηρίζεται εδώ. Η απάντηση φαίνεται γραπτά.";return;}
    var u=new SpeechSynthesisUtterance(text);u.lang=isGreek(text)?"el-GR":"de-DE";
    var v=speechSynthesis.getVoices().filter(function(x){return x.lang&&x.lang.indexOf(u.lang.slice(0,2))===0;})[0];if(v)u.voice=v;
    speechSynthesis.cancel();speechSynthesis.speak(u);
  }
  el("callMic").addEventListener("click",function(){
    var SR=window.SpeechRecognition||window.webkitSpeechRecognition;
    if(!SR){el("callMicStatus").textContent="Το μικρόφωνο δεν υποστηρίζεται εδώ. Γράψε αυτό που θα έλεγες.";el("callInput").focus();return;}
    var rec=new SR();rec.lang="el-GR";rec.interimResults=false;rec.maxAlternatives=1;
    el("callMicStatus").textContent="Ακούω… μίλα καθαρά.";
    rec.onresult=function(e){var t=e.results[0][0].transcript;el("callMicStatus").textContent="Σε άκουσα: «"+t+"»";send("Κλήση",el("callThread"),t);};
    rec.onerror=function(){el("callMicStatus").textContent="Δεν άκουσα σωστά. Δοκίμασε ξανά ή γράψε από πάνω.";};
    try{rec.start();}catch(e){el("callMicStatus").textContent="Το μικρόφωνο δεν ξεκίνησε. Γράψε από πάνω.";}
  });
  switchChannel("WhatsApp");
})();
