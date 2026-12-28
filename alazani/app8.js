"use strict";
/* Owner PIN gate (demo): default 1234 only until changed.
   Changed PIN is stored obfuscated locally, never shown back in plaintext.
   If a custom PIN is set, the lock/checklist stop advertising 1234 and
   recovery is the presentation reset, reachable from the lock screen. */
(function(){
  var KEY="alazaniOwnerPinHashV1";
  function hash(pin){var h=2166136261;var s="alazani-demo:"+pin;for(var i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return "fnv"+(h>>>0).toString(16);}
  function storedRaw(){try{return localStorage.getItem(KEY);}catch(e){return null;}}
  function stored(){return storedRaw()||hash("1234");}
  function isCustom(){var v=storedRaw();return !!v&&v!==hash("1234");}
  var entered="", fails=0, lockedUntil=0;
  window.ownerUnlocked=false;
  var lock=document.getElementById("pinLock"), dots=document.getElementById("pinDots"), msg=document.getElementById("pinMsg");
  function pinHint(){
    return isCustom()
      ? "Βάλε τον κωδικό που όρισες. Αν τον ξέχασες, πάτα «επαναφορά παρουσίασης» παρακάτω."
      : "Demo κωδικός: 1234";
  }
  function syncChecklist(){
    var el=document.getElementById("checklistPin");
    if(el)el.textContent=isCustom()
      ? "2. PIN: ο κωδικός που όρισες (όχι πια 1234 — επαναφορά για demo PIN)"
      : "2. PIN 1234";
  }
  function render(){
    dots.textContent=[0,1,2,3].map(function(i){return i<entered.length?"●":"○";}).join(" ");
    dots.setAttribute("aria-label","Κωδικός: "+entered.length+" από 4 ψηφία");
  }
  function closePinForm(){
    var form=document.getElementById("pinChangeForm");
    if(form)form.hidden=true;
    ["pinCurrent","pinNew","pinConfirm"].forEach(function(id){
      var f=document.getElementById(id);if(f)f.value="";
    });
    var out=document.getElementById("pinChangeMsg");if(out)out.textContent="";
  }
  window.closePinChangeForm=closePinForm;
  function showLock(){
    entered="";render();syncChecklist();closePinForm();
    msg.textContent=fails>=3?"Πολλές λάθος προσπάθειες. Περίμενε λίγο. "+pinHint():pinHint();
    lock.hidden=false;
    var owner=document.getElementById("ownerApp"); if(owner)owner.hidden=true;
  }
  function hideLock(){lock.hidden=true;}
  window.showOwnerLock=showLock;
  window.lockOwner=function(show){
    window.ownerUnlocked=false;
    if(window.stopApprovalAlert)window.stopApprovalAlert();
    closePinForm();
    if(window.onOwnerLocked)window.onOwnerLocked();
    if(show)showLock(); else hideLock();
  };
  function unlock(){
    window.ownerUnlocked=true;fails=0;entered="";hideLock();closePinForm();
    if(window.onOwnerUnlocked)window.onOwnerUnlocked();
    else if(window.setAppMode)window.setAppMode("owner");
  }
  function press(v){
    if(Date.now()<lockedUntil){msg.textContent="Κλειδωμένο για λίγα δευτερόλεπτα. "+pinHint();return;}
    if(v==="clear")entered="";
    else if(v==="back")entered=entered.slice(0,-1);
    else if(/^[0-9]$/.test(v)&&entered.length<4)entered+=v;
    render();
    if(entered.length===4){
      if(hash(entered)===stored()){msg.textContent="Σωστός κωδικός.";setTimeout(unlock,180);}
      else{
        fails++;entered="";render();
        if(fails>=3){lockedUntil=Date.now()+8000;msg.textContent="Λάθος κωδικός. Κλειδωμένο 8 δευτερόλεπτα. "+pinHint();}
        else msg.textContent="Λάθος κωδικός. Δοκίμασε ξανά. "+pinHint();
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
  var recovery=document.getElementById("pinRecoveryBtn");
  if(recovery)recovery.addEventListener("click",function(){
    if(window.resetPresentation)window.resetPresentation();
    else msg.textContent="Η επαναφορά δεν είναι διαθέσιμη αυτή τη στιγμή.";
  });
  var lockBtn=document.getElementById("lockOwnerBtn");
  if(lockBtn)lockBtn.addEventListener("click",function(){window.lockOwner(true);});
  var soundBtn=document.getElementById("testSoundBtn");
  if(soundBtn)soundBtn.addEventListener("click",function(){if(window.testAlertSound)window.testAlertSound();});
  var changeBtn=document.getElementById("changePinBtn"), form=document.getElementById("pinChangeForm");
  if(changeBtn&&form)changeBtn.addEventListener("click",function(){
    var opening=form.hidden;
    closePinForm();
    form.hidden=!opening;
    if(opening){var f=document.getElementById("pinCurrent");if(f)f.focus();}
  });
  var cancelBtn=document.getElementById("pinChangeCancel");
  if(cancelBtn)cancelBtn.addEventListener("click",closePinForm);
  if(form)form.addEventListener("submit",function(e){
    e.preventDefault();
    var cur=document.getElementById("pinCurrent").value.trim();
    var next=document.getElementById("pinNew").value.trim();
    var confirmPin=document.getElementById("pinConfirm").value.trim();
    var out=document.getElementById("pinChangeMsg");
    if(hash(cur)!==stored()){out.textContent="Λάθος τωρινός κωδικός. Δεν άλλαξε τίποτα.";return;}
    if(!/^[0-9]{4}$/.test(next)){out.textContent="Ο νέος κωδικός πρέπει να είναι ακριβώς 4 ψηφία.";return;}
    if(next!==confirmPin){out.textContent="Ο νέος κωδικός και η επιβεβαίωση δεν ταιριάζουν. Δεν άλλαξε τίποτα.";return;}
    try{localStorage.setItem(KEY,hash(next));}catch(err){
      out.textContent="Δεν αποθηκεύτηκε ο κωδικός σε αυτή τη συσκευή.";return;
    }
    closePinForm();syncChecklist();
    if(typeof notify==="function")notify("Ο κωδικός ιδιοκτήτριας άλλαξε. Να τον θυμάσαι — δεν εμφανίζεται πουθενά.",false);
  });
  syncChecklist();
  /* Initial state: owner locked until PIN entered. */
  showLock();
})();
