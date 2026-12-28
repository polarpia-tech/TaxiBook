
/* premium micro-motion: island pop on live event, occupancy number pop on change */
(function(){
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  function pop(el, cls){
    if (!el) return;
    el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls);
    setTimeout(function(){ el.classList.remove(cls); }, 700);
  }
  var bar = document.getElementById("livebar");
  if (bar && "MutationObserver" in window) {
    var wasEvent = bar.classList.contains("event");
    new MutationObserver(function(){
      var isEvent = bar.classList.contains("event");
      if (isEvent && !wasEvent) pop(bar, "island-pop");
      wasEvent = isEvent;
    }).observe(bar, {attributes:true, attributeFilter:["class"]});
  }
  var pct = document.getElementById("occPct");
  if (pct && "MutationObserver" in window) {
    var last = pct.textContent;
    new MutationObserver(function(){
      if (pct.textContent !== last) { last = pct.textContent; pop(pct, "pop"); }
    }).observe(pct, {childList:true, characterData:true, subtree:true});
  }
})();
