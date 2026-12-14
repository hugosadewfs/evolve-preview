/* Evolve navigation v310: Lifesum-style tab bar + quick-add, profile avatar in headers.
 * - Own <nav id="e3Tabs"> (Hem, Framsteg, [+], Träning, Coach). v330: Framsteg (#progress) replaced Kost; the old #nutrition screen is still reachable via go('nutrition'). The legacy .tabs bar stays in the DOM (go() still toggles it) but is hidden in dark mode.
 * - Custom 24px icon set, 1.75 stroke, round caps/joins. Outline = inactive, filled = active.
 * - "+" opens a blurred quick-add overlay. Every action is wired to an existing global function; actions without one are hidden.
 * - Profile avatar (+ progress icon on Home) sit in the header of the five main screens.
 * Dark mode only (html.ev3). Never touches purchase logic or stored data.
 */
(function(root){
'use strict';
if(root.EvolvNavV310)return;
const doc=root.document;
const release=doc.querySelector('meta[name="evolv-release"]')?.content;
const link=doc.createElement('link');link.rel='stylesheet';link.id='evNavV310';link.href='nav-v310.css'+(release?'?release='+release:'');
doc.head.append(link);

/* ---------- icon set: 24px grid, 1.75 stroke, round caps and joins ---------- */
/* b = body (filled when active), d = detail stroke (cut out of the fill when active), s = stroke that stays visible */
const P={
  home:{b:'<path class="b" d="M4 11 11.1 4.6a1.3 1.3 0 0 1 1.8 0L20 11v8a1.5 1.5 0 0 1-1.5 1.5H15v-5a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v5H5.5A1.5 1.5 0 0 1 4 19z"/>',d:''},
  food:{b:'<path class="b" d="M12 8.4c-1.5-1-3.4-1.3-4.9-.6C4.9 8.8 3.8 11.5 4.3 14.2c.5 3 2.5 6.3 4.7 6.3 1.1 0 1.8-.6 3-.6s1.9.6 3 .6c2.2 0 4.2-3.3 4.7-6.3.5-2.7-.6-5.4-2.8-6.4-1.5-.7-3.4-.4-4.9.6z"/>',s:'<path class="s" d="M12 8.4c0-2 1-3.6 2.8-4.5"/>'},
  train:{b:'<rect class="b" x="4.8" y="6.5" width="3.6" height="11" rx="1.4"/><rect class="b" x="15.6" y="6.5" width="3.6" height="11" rx="1.4"/>',s:'<path class="s" d="M8.4 12h7.2M2.5 9.8v4.4M21.5 9.8v4.4"/>'},
  chart:{b:'<rect class="b" x="4" y="12.5" width="4.2" height="7.5" rx="1.4"/><rect class="b" x="9.9" y="8" width="4.2" height="12" rx="1.4"/><rect class="b" x="15.8" y="4" width="4.2" height="16" rx="1.4"/>',d:''},
  coach:{b:'<path class="b" d="M6.5 4h11A3.5 3.5 0 0 1 21 7.5v6a3.5 3.5 0 0 1-3.5 3.5H12l-4 3.4a.5.5 0 0 1-.8-.4V17h-.7A3.5 3.5 0 0 1 3 13.5v-6A3.5 3.5 0 0 1 6.5 4z"/>',d:'<path class="d" d="M12 7.2c.3 2.1 1.2 3 3.3 3.3-2.1.3-3 1.2-3.3 3.3-.3-2.1-1.2-3-3.3-3.3C10.8 10.2 11.7 9.3 12 7.2z"/>'}
};
const svg=(inner,cls)=>'<svg class="e3-ic '+(cls||'')+'" viewBox="0 0 24 24" aria-hidden="true" focusable="false">'+inner+'</svg>';
const tabIcon=k=>svg((P[k].b||'')+(P[k].s||'')+(P[k].d||''),'o')+svg((P[k].b||'')+(P[k].s||'')+(P[k].d||''),'f');
const L={ /* line-only icons used in headers and the quick-add overlay */
  user:'<circle cx="12" cy="8.5" r="3.6"/><path d="M5 20c.5-3.7 3.4-5.5 7-5.5s6.5 1.8 7 5.5"/>',
  chart:'<path d="M4 4.5V18a2 2 0 0 0 2 2h14.5"/><path d="m8 15 3.4-4.2 3 2.4 4.6-6"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  apple:'<path d="M12 8.4c-1.5-1-3.4-1.3-4.9-.6C4.9 8.8 3.8 11.5 4.3 14.2c.5 3 2.5 6.3 4.7 6.3 1.1 0 1.8-.6 3-.6s1.9.6 3 .6c2.2 0 4.2-3.3 4.7-6.3.5-2.7-.6-5.4-2.8-6.4-1.5-.7-3.4-.4-4.9.6z"/><path d="M12 8.4c0-2 1-3.6 2.8-4.5"/>',
  barcode:'<path d="M4 7.5V6a2 2 0 0 1 2-2h1.5M16.5 4H18a2 2 0 0 1 2 2v1.5M20 16.5V18a2 2 0 0 1-2 2h-1.5M7.5 20H6a2 2 0 0 1-2-2v-1.5M8 9v6M11 9v6M14 9v6M17 9v6"/>',
  scale:'<rect x="4" y="4" width="16" height="16" rx="4.5"/><path d="M8.5 10.3a4.8 4.8 0 0 1 7 0"/><path d="m12 13.3 1.6-2.4"/>',
  drop:'<path d="M12 3.5c3.4 3.9 5.5 6.8 5.5 9.8a5.5 5.5 0 0 1-11 0c0-3 2.1-5.9 5.5-9.8z"/>',
  dumbbell:'<rect x="4.8" y="6.5" width="3.6" height="11" rx="1.4"/><rect x="15.6" y="6.5" width="3.6" height="11" rx="1.4"/><path d="M8.4 12h7.2M2.5 9.8v4.4M21.5 9.8v4.4"/>',
  back:'<path d="m15 6-6 6 6 6"/>',chev:'<path d="m9 6 6 6-6 6"/>'
};
const line=(k,cls)=>svg(L[k],'l '+(cls||''));

/* ---------- helpers ---------- */
const store=()=>{try{return root.Evolv?.store?.get()||null}catch(e){return null}};
const fn=name=>typeof root[name]==='function'?root[name]:null;
function haptic(kind){try{const H=root.Capacitor?.Plugins?.Haptics;if(H){if(kind==='sel'&&H.selectionChanged){H.selectionChanged();return}H.impact?.({style:kind==='heavy'?'MEDIUM':'LIGHT'});return}root.navigator?.vibrate?.(kind==='sel'?6:10)}catch(e){}}
const reduce=()=>root.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const activeScreen=()=>doc.querySelector('.screen.active')?.id||'';
const TABS=[['dashboard','Hem','home'],['progress','Framsteg','chart'],null,['training','Träning','train'],['coach','Coach','coach']];
const MAIN=['dashboard','nutrition','training','coach','progress'];

/* ---------- tab bar ---------- */
let nav,plus;
function buildNav(){
  nav=doc.createElement('nav');nav.id='e3Tabs';nav.className='e3-tabs';nav.setAttribute('aria-label','Huvudmeny');
  nav.innerHTML=TABS.map(t=>t?'<button type="button" class="e3-tab" data-go="'+t[0]+'"><span class="e3-ti">'+tabIcon(t[2])+'</span><span class="e3-tl">'+t[1]+'</span></button>':'<div class="e3-plus-slot"><button type="button" class="e3-plus" id="e3Plus" aria-label="Snabbregistrera" aria-haspopup="dialog" aria-expanded="false">'+line('plus')+'</button></div>').join('');
  doc.body.append(nav);plus=nav.querySelector('#e3Plus');
  nav.addEventListener('click',e=>{
    const b=e.target.closest('.e3-tab');
    if(b){const id=b.dataset.go;haptic('sel');if(activeScreen()===id){const s=doc.getElementById(id);s?.scrollTo?.({top:0});root.scrollTo?.(0,0)}else root.go?.(id);syncTabs();return}
    if(e.target.closest('#e3Plus')){haptic('light');openQuick()}
  });
}
function syncTabs(){
  if(!nav)return;
  const cur=activeScreen(),legacyHidden=doc.querySelector('.tabs')?.classList.contains('hidden');
  const show=!legacyHidden&&cur&&cur!=='auth'&&cur!=='profile'&&!doc.getElementById('auth')?.classList.contains('active');
  nav.classList.toggle('is-off',!show);
  const here=cur==='recovery'?'training':cur;
  nav.querySelectorAll('.e3-tab').forEach(b=>{const on=b.dataset.go===here;if(b.classList.contains('on')!==on)b.classList.toggle('on',on);if(on)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
  if(!show&&quick)closeQuick(true);
}

/* ---------- quick-add overlay ---------- */
let quick=null,lastFocus=null;
function actions(){
  const out=[];
  const meal=fn('v30OpenMeal')||fn('showFoodModal');
  if(meal)out.push({k:'apple',label:'Logga mat',run:()=>meal()});
  const scan=fn('openBarcodeScanner');
  if(scan)out.push({k:'barcode',label:'Skanna streckkod',run:()=>scan()});
  const weigh=root.EvolvProgressV330?.weigh||fn('v30WeightModal');
  if(weigh)out.push({k:'scale',label:'Vikt',run:()=>weigh()});
  const water=fn('v38Water')||fn('v30Water')||fn('updateWaterV17');
  if(water)out.push({k:'drop',label:'Vatten',sub:'+1 glas',run:()=>water(250)});
  if(fn('go'))out.push({k:'dumbbell',label:'Träningspass',run:()=>{root.go('training')}});
  return out;
}
function openQuick(){
  if(quick)return;
  const list=actions();if(!list.length)return;
  lastFocus=doc.activeElement;
  quick=doc.createElement('div');quick.id='e3Quick';quick.className='e3-quick';quick.setAttribute('role','dialog');quick.setAttribute('aria-modal','true');quick.setAttribute('aria-label','Snabbregistrera');
  quick.innerHTML='<div class="e3-q-list">'+list.map((a,i)=>'<button type="button" class="e3-q-item" style="--i:'+i+'" data-i="'+i+'"><span class="e3-q-ic">'+line(a.k)+'</span><span class="e3-q-tx">'+a.label+(a.sub?'<small>'+a.sub+'</small>':'')+'</span></button>').join('')+'</div><button type="button" class="e3-plus e3-q-close" aria-label="Stäng">'+line('plus')+'</button>';
  quick.__list=list;
  doc.body.append(quick);
  plus?.setAttribute('aria-expanded','true');
  doc.documentElement.classList.add('e3-quick-open');
  requestAnimationFrame(()=>{quick&&quick.classList.add('open');quick.querySelector('.e3-q-item')?.focus({preventScroll:true})});
  quick.addEventListener('click',e=>{
    const it=e.target.closest('.e3-q-item');
    if(it){const a=quick.__list[+it.dataset.i];haptic('light');closeQuick(true);try{a.run()}catch(err){console.warn('e3 quick',err)}return}
    if(e.target.closest('.e3-q-close')||e.target===quick||e.target.classList.contains('e3-q-list')){haptic('sel');closeQuick()}
  });
}
function closeQuick(instant){
  if(!quick)return;
  const q=quick;quick=null;
  plus?.setAttribute('aria-expanded','false');
  doc.documentElement.classList.remove('e3-quick-open');
  q.classList.remove('open');
  const done=()=>{q.remove()};
  if(instant||reduce())done();else setTimeout(done,180);
  try{if(lastFocus&&doc.contains(lastFocus)&&!instant)lastFocus.focus({preventScroll:true})}catch(e){}
}
doc.addEventListener('keydown',e=>{
  if(!quick)return;
  if(e.key==='Escape'){e.preventDefault();closeQuick();return}
  if(e.key==='Tab'){const f=[...quick.querySelectorAll('button')];if(!f.length)return;const i=f.indexOf(doc.activeElement);e.preventDefault();f[(i+(e.shiftKey?-1:1)+f.length)%f.length].focus()}
});

/* ---------- header: profile avatar (+ progress icon on Home) ---------- */
function initial(){const n=String(store()?.name||'').trim();const ch=[...n][0];return ch&&/\S/.test(ch)?ch.toLocaleUpperCase('sv-SE'):''}
function avatarHTML(){const i=initial();return '<button type="button" class="e3-avatar" data-e4="profile" aria-label="Profil och inställningar">'+(i?'<span>'+i.replace(/[<>&]/g,'')+'</span>':line('user'))+'</button>'}
function renderHeaders(){
  const ini=initial();
  MAIN.forEach(id=>{
    const head=doc.querySelector('#'+id+'>.nav-title');if(!head)return;
    let acts=head.querySelector(':scope>.e3-acts');
    const wantChart=id==='dashboard';
    if(!acts){acts=doc.createElement('div');acts.className='e3-acts';head.append(acts)}
    const sig=(wantChart?'c':'')+'|'+ini;
    if(acts.__sig!==sig){acts.__sig=sig;acts.innerHTML=(wantChart?'<button type="button" class="e3-iconbtn" data-e4="progress" aria-label="Framsteg">'+line('chart')+'</button>':'')+avatarHTML()}
  });
  /* v330: Framsteg (#progress) is a tab again, so it has no back button */
  doc.querySelector('#progress>.nav-title>.e3-back')?.remove();
}
let from='dashboard';
function remember(){const c=activeScreen();if(c&&c!=='profile'&&c!=='auth')from=c==='recovery'?'training':c}
doc.addEventListener('click',e=>{
  const t=e.target.closest('[data-e4]');if(!t)return;
  const k=t.dataset.e4;
  if(k==='profile'){remember();haptic('sel');root.go?.('profile');root.scrollTo?.(0,0)}
  else if(k==='progress'){root.go?.('progress')}
  else if(k==='back'){root.go?.('dashboard')}
});
/* profile: back returns to where you came from */
doc.addEventListener('click',e=>{
  const b=e.target.closest('#profile>.nav-title .text-btn');if(!b)return;
  e.preventDefault();e.stopImmediatePropagation();root.go?.(from||'dashboard')
},true);

/* ---------- wiring ---------- */
let q=false;
function refresh(){q=false;try{const on=doc.documentElement.classList.contains('ev3');if(on){if(!nav)buildNav();renderHeaders();syncTabs()}}catch(e){console.warn('nav-v310',e)}}
function schedule(){if(q)return;q=true;requestAnimationFrame(refresh)}
function hook(){
  const og=root.go;
  if(typeof og==='function'&&!og.__e3){const w=function(id){remember();closeQuick(true);const r=og.apply(this,arguments);schedule();syncTabs();return r};w.__e3=1;root.go=w}
}
function start(){
  hook();refresh();
  /* cheap observers: class changes on the legacy tab bar and screens, header child lists. (no subtree observer: legacy modules mutate the page constantly) */
  const mo=new MutationObserver(schedule);
  const watch=()=>{[doc.querySelector('.tabs'),...doc.querySelectorAll('.screen')].forEach(el=>{if(el&&!el.__e3w){el.__e3w=1;mo.observe(el,{attributes:true,attributeFilter:['class']})}});doc.querySelectorAll('.screen>.nav-title').forEach(el=>{if(!el.__e3w){el.__e3w=1;mo.observe(el,{childList:true})}})};
  watch();
  new MutationObserver(()=>{hook();watch();schedule()}).observe(doc.getElementById('app')||doc.querySelector('main')||doc.body,{childList:true});
  new MutationObserver(schedule).observe(doc.documentElement,{attributes:true,attributeFilter:['class']});
  try{root.Evolv?.store?.subscribe?.(schedule)}catch(e){}
  setInterval(()=>{hook();watch();schedule()},1500);
}
if(doc.readyState==='loading')doc.addEventListener('DOMContentLoaded',start);else start();
root.EvolvNavV310=Object.freeze({version:310,icons:{tab:P,line:L},open:openQuick,close:closeQuick,refresh:schedule});
})(window);
