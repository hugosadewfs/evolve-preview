/* EVOLV app-wide polish v210 (JS half)
 *  - WKWebView input hygiene: inputmode, enterkeyhint, autocomplete/autocapitalize for fields the older modules create at runtime.
 *  - Shake + red state on validation errors (EvolvMotion.shake, and wraps toast() for error-looking messages).
 *  - Instant theme switch (temporary .ev-no-transition class).
 *  - Rubber-band resistance + spring release on horizontal carousels (EvolvMotion.rubberBand), skipped where the browser already bounces natively.
 */
(function(root){
'use strict';
if(root.EvolvMotion)return;
const doc=root.document,reduced=()=>root.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const DECIMAL=/weight|kg|cal|kcal|protein|carb|fat|qty|quantity|amount|gram|waist|arm|chest|sleep|rir|height|fiber|sugar|water|hips|thigh/i,INT=/(^|[^a-z])(age|reps?|sets?|days|activity|barcode|steps|minutes|mins)([^a-z]|$)/i;
function enhance(scope){
  const list=(scope.querySelectorAll?scope.querySelectorAll('input,textarea,select'):[]);
  list.forEach(el=>{
    if(el.dataset.evPolish)return;el.dataset.evPolish='1';
    const tag=el.tagName,type=(el.type||'').toLowerCase(),key=[el.id,el.name,el.placeholder,el.getAttribute('aria-label')].join(' ');
    if(tag==='SELECT'||['checkbox','radio','range','file','button','submit'].includes(type))return;
    if(type==='email'||/e-?mail/i.test(key)){el.setAttribute('type','email');setIf(el,'inputmode','email');setIf(el,'autocomplete','email');el.setAttribute('autocapitalize','off');el.setAttribute('autocorrect','off');el.setAttribute('spellcheck','false');setIf(el,'enterkeyhint','done');return}
    if(/otp|one.?time|verification.?code|sms.?code/i.test(key)){setIf(el,'autocomplete','one-time-code');setIf(el,'inputmode','numeric');setIf(el,'enterkeyhint','done');return}
    if(type==='number'||el.getAttribute('inputmode')==='numeric'||el.getAttribute('inputmode')==='decimal'){
      if(!el.hasAttribute('inputmode')){const stepDec=/\./.test(el.getAttribute('step')||'')||!el.getAttribute('step');setIf(el,'inputmode',INT.test(key)&&!/\./.test(el.getAttribute('step')||'')?'numeric':(stepDec||DECIMAL.test(key)?'decimal':'numeric'))}
      setIf(el,'enterkeyhint','done');return}
    if(tag==='TEXTAREA'){setIf(el,'enterkeyhint',/chat|coach|ask/i.test(key)?'send':'enter');return}
    if(/search|sök/i.test(key)||type==='search'){setIf(el,'enterkeyhint','search');el.setAttribute('autocorrect','off');return}
    if(/first.?name|förnamn|user.?name|^name$/i.test(key)||el.id==='userName'){setIf(el,'autocomplete','given-name');setIf(el,'autocapitalize','words')}
    setIf(el,'enterkeyhint','done');
  });
}
function setIf(el,a,v){if(!el.hasAttribute(a))el.setAttribute(a,v)}
let pending=false;
function schedule(){if(pending)return;pending=true;requestAnimationFrame(()=>{pending=false;enhance(doc);wireCarousels()})}

/* ---------- shake ---------- */
function shake(node){
  if(!node)return;node.classList.add('ev-invalid');
  if(!reduced()){node.classList.remove('ev-shake');void node.offsetWidth;node.classList.add('ev-shake');setTimeout(()=>node.classList.remove('ev-shake'),400)}
  setTimeout(()=>node.classList.remove('ev-invalid'),1800);
}
const ERR=/realistic|enter (a|an|your|valid|the)|invalid|required|must |please enter|fill in|ange |fyll i|ogiltig|välj |kontrollera/i;
function hookToast(){
  const orig=root.toast;if(typeof orig!=='function'||orig.evPolish)return;
  const w=function(msg){
    try{if(ERR.test(String(msg||''))){const a=doc.activeElement;const f=(a&&/INPUT|TEXTAREA|SELECT/.test(a.tagName)?a:doc.querySelector('.modal-wrap.open input:not([type=checkbox]),.ev-sheet input'));shake(f)}}catch(e){}
    return orig.apply(this,arguments);
  };
  w.evPolish=true;root.toast=w;
}

/* ---------- instant theme switch ---------- */
function hookTheme(){
  for(const n of['setTheme','applyTheme']){
    const f=root[n];if(typeof f!=='function'||f.evPolish)continue;
    const w=function(){const h=doc.documentElement;h.classList.add('ev-no-transition');try{return f.apply(this,arguments)}finally{requestAnimationFrame(()=>requestAnimationFrame(()=>h.classList.remove('ev-no-transition')))}};
    w.evPolish=true;try{root[n]=w}catch(e){}
  }
}

/* ---------- rubber band for horizontal scrollers ---------- */
const RB=pull=>{const over=Math.max(0,pull-12);return 64*over/(over+150)};
function rubberBand(el,targets){
  if(el.dataset.evRb)return;el.dataset.evRb='1';
  const T=()=>targets?targets():[...el.children];
  let sx=0,s0=0,off=0,lastOff=0,lastT=0,vel=0,raf=0,on=false;
  const apply=o=>{off=o;const v=o?o.toFixed(2)+'px':'';T().forEach(t=>{t.style.translate=v})};
  const max=()=>el.scrollWidth-el.clientWidth;
  const stop=()=>{cancelAnimationFrame(raf);raf=0};
  el.addEventListener('touchstart',e=>{stop();on=true;sx=e.touches[0].clientX;s0=el.scrollLeft;lastOff=0;lastT=performance.now();vel=0},{passive:true});
  el.addEventListener('touchmove',e=>{
    if(!on)return;if(el.scrollLeft<0||el.scrollLeft>max()+1)return; // native bounce is already active (iOS)
    const desired=s0-(e.touches[0].clientX-sx),m=max();let o=0;
    if(desired<0)o=RB(-desired);else if(desired>m)o=-RB(desired-m);
    const n=performance.now();if(n>lastT){vel=(o-lastOff)/(n-lastT)*1000;lastOff=o;lastT=n}
    apply(o);
  },{passive:true});
  const end=()=>{
    on=false;if(!off)return;
    if(reduced()){apply(0);return}
    let x=off,v=vel,t0=performance.now();const k=190,c=2*Math.sqrt(k)*.78;
    const loop=now=>{const dt=Math.min(.04,(now-t0)/1000);t0=now;const a=-k*x-c*v;v+=a*dt;x+=v*dt;if(Math.abs(x)<.25&&Math.abs(v)<6){apply(0);raf=0;return}apply(x);raf=requestAnimationFrame(loop)};
    raf=requestAnimationFrame(loop);
  };
  el.addEventListener('touchend',end,{passive:true});el.addEventListener('touchcancel',end,{passive:true});
}
function wireCarousels(){doc.querySelectorAll('.coach-prompts,.v27-food-chips,.v110-progress-tabs').forEach(el=>rubberBand(el))}

root.EvolvMotion=Object.freeze({shake,rubberBand,enhance,rubberBandOffset:RB});
function boot(){
  enhance(doc);hookToast();hookTheme();wireCarousels();
  try{new MutationObserver(schedule).observe(doc.body,{childList:true,subtree:true})}catch(e){}
  root.addEventListener('load',()=>{hookToast();hookTheme()});
  setTimeout(()=>{hookToast();hookTheme()},1500);
}
if(doc.readyState==='loading')doc.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})(window);
