"use strict";
/* Owner PIN gate (demo): default 1234, changed PIN stored obfuscated locally. */
(function(){
  var KEY="alazaniOwnerPinHashV1";
  function hash(pin){var h=2166136261;var s="alazani-demo:"+pin;for(var i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return "fnv"+(h>>>0).toString(16);}
  function stored(){try{return localStorage.getItem(KEY)||hash("1234");}catch(e){return hash("1234");}}
  var entered="", fails=0, lockedUntil=0;
  window.ownerUnlocked=false;
  var lock=document.getElementById("pinLock"), dots=document.getElementById("pinDots"), msg=document.getElementById("pinMsg");
  function render(){
    dots.textContent=[0,1,2,3].map(function(i){return i<entered.length?"●":"○";}).join(" ");
  }
  function showLock(){
    entered="";render();
    msg.innerHTML=fails>=3?"Πολλές λάθος προσπάθειες. Περίμενε λίγο. Demo κωδικός: <b>1234</b>":"Demo κωδικός: <b>1234</b>";
    lock.hidden=false;
    var owner=document.getElementById("ownerApp"); if(owner)owner.hidden=true;
  }
  function hideLock(){lock.hidden=true;}
  window.showOwnerLock=showLock;
  window.lockOwner=function(show){
    window.ownerUnlocked=false;
    if(window.stopApprovalAlert)window.stopApprovalAlert();
    if(show)showLock(); else hideLock();
  };
  function unlock(){
    window.ownerUnlocked=true;fails=0;entered="";hideLock();
    if(window.setAppMode)window.setAppMode("owner");
  }
  function press(v){
    if(Date.now()<lockedUntil){msg.textContent="Κλειδωμένο για λίγα δευτερόλεπτα. Demo κωδικός: 1234";return;}
    if(v==="clear")entered="";
    else if(v==="back")entered=entered.slice(0,-1);
    else if(/^[0-9]$/.test(v)&&entered.length<4)entered+=v;
    render();
    if(entered.length===4){
      if(hash(entered)===stored()){msg.textContent="Σωστός κωδικός.";setTimeout(unlock,180);}
      else{
        fails++;entered="";render();
        if(fails>=3){lockedUntil=Date.now()+8000;msg.textContent="Λάθος κωδικός. Κλειδωμένο 8 δευτερόλεπτα. Demo κωδικός: 1234";}
        else msg.textContent="Λάθος κωδικός. Δοκίμασε ξανά. Demo κωδικός: 1234";
        if(navigator.vibrate)navigator.vibrate(160);
      }
    }
  }
  document.getElementById("pinPad").addEventListener("click",function(e){
    var b=e.target.closest("[data-pin]");if(b)press(b.getAttribute("data-pin"));
  });
  document.addEventListener("keydown",function(e){
    if(lock.hidden)return;
    if(/^[0-9]$/.test(e.key))press(e.key);
    else if(e.key==="Backspace")press("back");
    else if(e.key==="Escape")press("clear");
  });
  document.getElementById("pinToCustomer").addEventListener("click",function(){
    window.lockOwner(false);
    var b=document.getElementById("modePres");if(b)b.click();
  });
  var lockBtn=document.getElementById("lockOwnerBtn");
  if(lockBtn)lockBtn.addEventListener("click",function(){window.lockOwner(true);});
  var soundBtn=document.getElementById("testSoundBtn");
  if(soundBtn)soundBtn.addEventListener("click",function(){if(window.testAlertSound)window.testAlertSound();});
  var changeBtn=document.getElementById("changePinBtn"), form=document.getElementById("pinChangeForm");
  if(changeBtn&&form)changeBtn.addEventListener("click",function(){form.hidden=!form.hidden;});
  if(form)form.addEventListener("submit",function(e){
    e.preventDefault();
    var cur=document.getElementById("pinCurrent").value.trim();
    var next=document.getElementById("pinNew").value.trim();
    var out=document.getElementById("pinChangeMsg");
    if(hash(cur)!==stored()){out.textContent="Λάθος τωρινός κωδικός.";return;}
    if(!/^[0-9]{4}$/.test(next)){out.textContent="Ο νέος κωδικός πρέπει να είναι 4 ψηφία.";return;}
    try{localStorage.setItem(KEY,hash(next));}catch(err){}
    out.textContent="Ο κωδικός άλλαξε. Να τον θυμάσαι: "+next;
    document.getElementById("pinCurrent").value="";document.getElementById("pinNew").value="";
  });
  /* Initial state: owner locked until PIN entered. */
  showLock();
})();
