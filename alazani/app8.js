"use strict";
/* Owner PIN gate (demo): default 1234 only until changed.
   Changed PIN is stored obfuscated locally, never shown back in plaintext.
   If a custom PIN is set, the lock/checklist stop advertising 1234 and
   recovery is the presentation reset, reachable from the lock screen. */
(function(){
  var KEY="alazaniOwnerPinHashV1";
  var FINGER_KEY="alazaniOwnerWebAuthnV1";
  function hash(pin){var h=2166136261;var s="alazani-demo:"+pin;for(var i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return "fnv"+(h>>>0).toString(16);}
  function storedRaw(){try{return localStorage.getItem(KEY);}catch(e){return null;}}
  function stored(){return storedRaw()||hash("1234");}
  function isCustom(){var v=storedRaw();return !!v&&v!==hash("1234");}
  var entered="", fails=0, lockedUntil=0, unlocking=false, lastFocus=null, autoFingerState="idle", fingerMsg="";
  /* demo-safe only: this is a presentation gate on this device, not real
     security — the hash is obfuscation, recovery is the reset below. */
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

  function b64url(buf){var b=new Uint8Array(buf),x="";b.forEach(function(v){x+=String.fromCharCode(v);});return btoa(x).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");}
  function b64urlBuf(x){x=String(x).replace(/-/g,"+").replace(/_/g,"/");while(x.length%4)x+="=";var bin=atob(x),b=new Uint8Array(bin.length);for(var i=0;i<bin.length;i++)b[i]=bin.charCodeAt(i);return b.buffer;}
  function fingerSupported(){return !!(window.PublicKeyCredential&&navigator.credentials&&navigator.credentials.create&&navigator.credentials.get);}
  function fingerCred(){try{var v=JSON.parse(localStorage.getItem(FINGER_KEY)||"null");return v&&v.id?v:null;}catch(e){return null;}}
  function syncFingerprint(){
    var cred=fingerCred(),setup=document.getElementById("fingerSetupBtn"),
        remove=document.getElementById("fingerRemoveBtn"),status=document.getElementById("fingerStatus");
    if(setup)setup.hidden=!!cred;
    if(remove)remove.hidden=!cred;
    if(status)status.textContent=fingerMsg||(cred
      ?"Ενεργό σε αυτή τη συσκευή. Στο άνοιγμα ζητείται αυτόματα· ο κωδικός μένει εφεδρεία."
      :"Γράψε πρώτα τον τωρινό κωδικό παραπάνω. Μετά, στο άνοιγμα θα ζητείται αυτόματα· ο κωδικός μένει εφεδρεία.");
  }
  async function registerFingerprint(){
    if(!fingerSupported())throw new Error("unsupported");
    if(PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable&&!(await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()))throw new Error("unsupported");
    var cred=await navigator.credentials.create({publicKey:{
      challenge:crypto.getRandomValues(new Uint8Array(32)),
      rp:{name:"Restaurant Alazani Valley"},
      user:{id:crypto.getRandomValues(new Uint8Array(16)),name:"owner",displayName:"Ιδιοκτήτρια"},
      pubKeyCredParams:[{type:"public-key",alg:-7},{type:"public-key",alg:-257}],
      authenticatorSelection:{authenticatorAttachment:"platform",userVerification:"required",residentKey:"preferred"},
      timeout:60000,attestation:"none"}});
    if(!cred)throw new Error("cancelled");
    localStorage.setItem(FINGER_KEY,JSON.stringify({id:b64url(cred.rawId),createdAt:new Date().toISOString()}));
  }
  function scheduleAutoFingerprint(){
    var cred=fingerCred();
    if(window.ownerUnlocked||lock.hidden||!cred||!fingerSupported()||autoFingerState!=="idle")return;
    autoFingerState="pending";
    setTimeout(async function(){
      if(window.ownerUnlocked||lock.hidden){autoFingerState="idle";return;}
      msg.textContent="👆 Δακτυλικό αποτύπωμα…";
      try{
        var got=await navigator.credentials.get({publicKey:{
          challenge:crypto.getRandomValues(new Uint8Array(32)),
          allowCredentials:[{type:"public-key",id:b64urlBuf(cred.id)}],
          userVerification:"required",timeout:60000}});
        if(!got)throw new Error("cancelled");
        if(window.ownerUnlocked||lock.hidden)return;
        autoFingerState="idle";unlocking=true;msg.textContent="Σωστό δακτυλικό.";
        setTimeout(unlock,180);
      }catch(e){
        if(window.ownerUnlocked||lock.hidden)return;
        autoFingerState="failed";
        msg.textContent="Το δακτυλικό δεν δούλεψε. Βάλε τον κωδικό. "+pinHint();
      }
    },60);
  }
  document.querySelectorAll("#pinPad [data-pin]").forEach(function(b){
    var v=b.getAttribute("data-pin");
    b.setAttribute("aria-label",v==="clear"?"Καθαρισμός κωδικού":v==="back"?"Διαγραφή τελευταίου ψηφίου":"Ψηφίο "+v);
  });
  dots.setAttribute("role","status");dots.setAttribute("aria-live","polite");
  msg.setAttribute("aria-live","polite");
  ["pinCurrent","pinNew","pinConfirm"].forEach(function(id){
    var f=document.getElementById(id);
    if(f){f.setAttribute("aria-describedby","pinChangeMsg");f.setAttribute("inputmode","numeric");}
  });
  function lockFocusables(){
    return Array.prototype.filter.call(
      lock.querySelectorAll("button:not([disabled]),input:not([disabled]),[tabindex]"),
      function(n){return !n.hidden&&n.offsetParent!==null;});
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
    fingerMsg="";syncFingerprint();
  }
  window.closePinChangeForm=closePinForm;
  function showLock(){
    entered="";unlocking=false;autoFingerState="idle";render();syncChecklist();closePinForm();
    msg.textContent=fails>=3?"Πολλές λάθος προσπάθειες. Περίμενε λίγο. "+pinHint():pinHint();
    if(lock.hidden)lastFocus=document.activeElement;
    lock.hidden=false;
    var owner=document.getElementById("ownerApp"); if(owner)owner.hidden=true;
    scheduleAutoFingerprint();
  }
  function hideLock(){
    lock.hidden=true;entered="";render();
    if(lastFocus&&document.contains(lastFocus)&&lastFocus.focus)lastFocus.focus();
    lastFocus=null;
  }
  window.showOwnerLock=showLock;
  window.lockOwner=function(show){
    window.ownerUnlocked=false;
    if(window.stopApprovalAlert)window.stopApprovalAlert();
    closePinForm();
    if(window.onOwnerLocked)window.onOwnerLocked();
    if(show)showLock(); else hideLock();
  };
  function unlock(){
    window.ownerUnlocked=true;fails=0;entered="";unlocking=false;autoFingerState="idle";hideLock();closePinForm();
    if(window.onOwnerUnlocked)window.onOwnerUnlocked();
    else if(window.setAppMode)window.setAppMode("owner");
  }
  function press(v){
    if(unlocking)return;
    if(Date.now()<lockedUntil){msg.textContent="Κλειδωμένο για λίγα δευτερόλεπτα. "+pinHint();return;}
    if(v==="clear")entered="";
    else if(v==="back")entered=entered.slice(0,-1);
    else if(/^[0-9]$/.test(v)&&entered.length<4)entered+=v;
    render();
    if(entered.length===4){
      if(hash(entered)===stored()){unlocking=true;msg.textContent="Σωστός κωδικός.";setTimeout(unlock,180);}
      else{
        fails++;entered="";render();
        if(fails>=3){
          var waitSec=Math.min(60,8*Math.pow(2,fails-3));
          lockedUntil=Date.now()+waitSec*1000;
          msg.textContent="Λάθος κωδικός. Κλειδωμένο "+waitSec+" δευτερόλεπτα. "+pinHint();
        }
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
    if(e.key==="Tab"){
      var items=lockFocusables();if(!items.length)return;
      var first=items[0],last=items[items.length-1];
      if(e.shiftKey&&(document.activeElement===first||!lock.contains(document.activeElement))){
        e.preventDefault();last.focus();
      }else if(!e.shiftKey&&(document.activeElement===last||!lock.contains(document.activeElement))){
        e.preventDefault();first.focus();
      }
      return;
    }
    if(e.metaKey||e.ctrlKey||e.altKey)return;
    if(/^[0-9]$/.test(e.key))press(e.key);
    else if(e.key==="Backspace"){e.preventDefault();press("back");}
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
  var fingerSetup=document.getElementById("fingerSetupBtn");
  if(fingerSetup)fingerSetup.addEventListener("click",async function(){
    var cur=document.getElementById("pinCurrent").value.trim();
    if(hash(cur)!==stored()){fingerMsg="Γράψε πρώτα τον σωστό τωρινό κωδικό παραπάνω.";syncFingerprint();return;}
    try{await registerFingerprint();fingerMsg="✓ Το δακτυλικό ενεργοποιήθηκε. Στο επόμενο άνοιγμα θα ζητηθεί αυτόματα.";}
    catch(e){fingerMsg="Δεν ενεργοποιήθηκε εδώ. Ίσως το κινητό/browser δεν το υποστηρίζει ή ακυρώθηκε. Ο κωδικός δουλεύει κανονικά.";}
    syncFingerprint();
  });
  var fingerRemove=document.getElementById("fingerRemoveBtn");
  if(fingerRemove)fingerRemove.addEventListener("click",function(){
    var cur=document.getElementById("pinCurrent").value.trim();
    if(hash(cur)!==stored()){fingerMsg="Γράψε πρώτα τον σωστό τωρινό κωδικό παραπάνω.";syncFingerprint();return;}
    try{localStorage.removeItem(FINGER_KEY);}catch(e){}
    fingerMsg="Το δακτυλικό απενεργοποιήθηκε.";syncFingerprint();
  });
  if(form)form.addEventListener("submit",function(e){
    e.preventDefault();
    var cur=document.getElementById("pinCurrent").value.trim();
    var next=document.getElementById("pinNew").value.trim();
    var confirmPin=document.getElementById("pinConfirm").value.trim();
    var out=document.getElementById("pinChangeMsg");
    if(hash(cur)!==stored()){out.textContent="Λάθος τωρινός κωδικός. Δεν άλλαξε τίποτα.";return;}
    if(!/^[0-9]{4}$/.test(next)){out.textContent="Ο νέος κωδικός πρέπει να είναι ακριβώς 4 ψηφία.";return;}
    if(next!==confirmPin){out.textContent="Ο νέος κωδικός και η επιβεβαίωση δεν ταιριάζουν. Δεν άλλαξε τίποτα.";return;}
    if(hash(next)===stored()){out.textContent="Ο νέος κωδικός είναι ίδιος με τον τωρινό. Διάλεξε άλλον.";return;}
    try{localStorage.setItem(KEY,hash(next));}catch(err){
      out.textContent="Δεν αποθηκεύτηκε ο κωδικός σε αυτή τη συσκευή.";return;
    }
    closePinForm();syncChecklist();
    if(typeof notify==="function")notify("Ο κωδικός ιδιοκτήτριας άλλαξε. Να τον θυμάσαι — δεν εμφανίζεται πουθενά.",false);
  });
  syncChecklist();syncFingerprint();
  /* Initial state: owner locked until PIN entered. */
  showLock();
})();
