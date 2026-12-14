/* Evolve main app v300 (JS half): design layer for every screen after onboarding.
 * - Loads main-v300.css (release-stamped) and adds html.ev3 in dark mode only.
 * - Home: weekly calorie bars, weight trend card (dots = weigh-ins, line = trend) and a next-workout card, rendered from the store (read-only).
 * - Copy hygiene: Swedish labels, no emoji/glyph prefixes, no ALL-CAPS eyebrows, readable dates. Text only: no handlers, IDs or data are changed.
 * - Recovery moves out of the tab bar into Training (still reachable via go('recovery')).
 * Never touches purchase logic (premium-iap-v180.js) or stored data.
 */
(function(root){
'use strict';
if(root.EvolvMainV300)return;
const doc=root.document;
const release=doc.querySelector('meta[name="evolv-release"]')?.content;
const link=doc.createElement('link');link.rel='stylesheet';link.id='evMainV300';link.href='main-v300.css'+(release?'?release='+release:'');
doc.head.append(link);

const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=(v,d=0)=>Number(v||0).toLocaleString('sv-SE',{minimumFractionDigits:d,maximumFractionDigits:d});
const iso=d=>{const x=new Date(d);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0')};
const MONTHS=['jan','feb','mar','apr','maj','jun','jul','aug','sep','okt','nov','dec'];
const DAYS=['Sön','Mån','Tis','Ons','Tor','Fre','Lör'];
const DAYS_LONG=['söndag','måndag','tisdag','onsdag','torsdag','fredag','lördag'];
function relDate(s){
  const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(s);if(!m)return s;
  const d=new Date(+m[1],+m[2]-1,+m[3]),t=new Date();t.setHours(0,0,0,0);
  const diff=Math.round((t-d)/864e5);
  if(diff===0)return 'idag';if(diff===1)return 'igår';if(diff>1&&diff<7)return DAYS_LONG[d.getDay()];
  return d.getDate()+' '+MONTHS[d.getMonth()]+(d.getFullYear()!==t.getFullYear()?' '+d.getFullYear():'');
}
function store(){try{return root.Evolv?.store?.get()||null}catch(e){return null}}
const icon={
  chev:'<svg viewBox="0 0 24 24"><path d="m9 6 6 6-6 6"/></svg>',
  back:'<svg viewBox="0 0 24 24"><path d="m15 6-6 6 6 6"/></svg>',
  bar:'<svg viewBox="0 0 24 24"><path d="M6 8v8M18 8v8M3.5 10v4M20.5 10v4M6 12h12"/></svg>',
  heart:'<svg viewBox="0 0 24 24"><path d="M12 20s-7-4.2-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.8-7 10-7 10Z"/><path d="m7.5 12 2.2 0 1.3-2.4 2 5 1.3-2.6h2.2"/></svg>',
  barcode:'<svg viewBox="0 0 24 24"><path d="M4 7V5h3M17 5h3v2M20 17v2h-3M7 19H4v-2M7 9v6M10 9v6M13 9v6M16.5 9v6"/></svg>',
  camera:'<svg viewBox="0 0 24 24"><path d="M4 8.5A1.5 1.5 0 0 1 5.5 7h2l1.5-2h6l1.5 2h2A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5z"/><circle cx="12" cy="13" r="3.5"/></svg>',
  pot:'<svg viewBox="0 0 24 24"><path d="M4 11h16v3a6 6 0 0 1-6 6h-4a6 6 0 0 1-6-6zM2.5 11h19M9 7c0-1 1-1.5 1-2.5M13 7c0-1 1-1.5 1-2.5"/></svg>',
  list:'<svg viewBox="0 0 24 24"><path d="M9 7h11M9 12h11M9 17h11M4.5 7h.01M4.5 12h.01M4.5 17h.01"/></svg>',
  sun:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4"/></svg>',
  bowl:'<svg viewBox="0 0 24 24"><path d="M3.5 11h17a8.5 8.5 0 0 1-17 0ZM8 7.5c0-1.2 1-1.8 1-3M12 7.5c0-1.2 1-1.8 1-3M16 7.5c0-1.2 1-1.8 1-3"/></svg>',
  moon:'<svg viewBox="0 0 24 24"><path d="M19 14.5A7.5 7.5 0 1 1 9.5 5 6 6 0 0 0 19 14.5Z"/></svg>',
  apple:'<svg viewBox="0 0 24 24"><path d="M12 7.5c-1.5-1.2-5-1.5-6.3 1.6-1.4 3.4.8 9.4 3.3 9.9 1.2.2 1.8-.5 3-.5s1.8.7 3 .5c2.5-.5 4.7-6.5 3.3-9.9C17 6 13.5 6.3 12 7.5ZM12 7.5c0-2 1-3.5 2.5-4"/></svg>'
};
const mealIcon=label=>{const t=String(label||'').toLowerCase();if(/frukost|break/.test(t))return icon.sun;if(/lunch/.test(t))return icon.bowl;if(/middag|dinner/.test(t))return icon.moon;return icon.apple};

/* ---------- dark-mode gate ---------- */
function gate(){doc.documentElement.classList.toggle('ev3',doc.body?.dataset.mode!=='light')}

/* ---------- weight helpers ---------- */
function weights(s){
  return (Array.isArray(s?.weightHistory)?s.weightHistory:[]).map(e=>Array.isArray(e)?{d:String(e[0]),v:Number(e[1])}:{d:String(e?.date||''),v:Number(e?.value??e?.kg)}).filter(e=>/^\d{4}-\d{2}-\d{2}$/.test(e.d)&&e.v>20&&e.v<400).sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:0);
}
/* v330: one trend definition for Hem and Framsteg (time-aware EMA in progress-math-v330.js); fallback = the old per-entry EMA */
function trend(list){const M=root.EvolvProgressMath;if(M){const map=new Map(M.trendSeries(list.map(e=>[e.d,e.v])).map(p=>[p.d,p.t]));return list.map(e=>({...e,t:map.get(e.d)??e.v}))}let t=null;return list.map(e=>{t=t==null?e.v:t+0.25*(e.v-t);return{...e,t}})}

/* ---------- Home cards ---------- */
function weekHTML(s){
  const today=new Date();today.setHours(0,0,0,0);
  const mon=new Date(today);mon.setDate(today.getDate()-((today.getDay()+6)%7));
  const plan=Array.isArray(s.macroPlan?.days)?s.macroPlan.days:[];
  const trainDays=new Set(s.trainingProfile?.trainingDays||[]);
  const meals=Array.isArray(s.meals)?s.meals:[];
  const days=[];
  for(let i=0;i<7;i++){
    const d=new Date(mon);d.setDate(mon.getDate()+i);const key=iso(d);
    const eaten=meals.filter(m=>m&&m.date===key).reduce((a,m)=>a+(Number(m.cal)||0),0);
    const target=Number(plan[i]?.kcal)||Number(s.target)||0;
    days.push({key,label:DAYS[d.getDay()],eaten,target,today:key===iso(today),future:d>today,train:trainDays.has(DAYS[d.getDay()])||!!plan[i]?.training&&!trainDays.size});
  }
  const max=Math.max(1,...days.map(d=>Math.max(d.eaten,d.target)))*1.08;
  const logged=days.filter(d=>d.eaten>0&&!d.future);
  const avg=logged.length?Math.round(logged.reduce((a,d)=>a+d.eaten,0)/logged.length):0;
  const cols=days.map(d=>'<div class="e3-day'+(d.today?' today':'')+(d.future?' future':'')+(d.train?' train':'')+'" title="'+esc(d.label+': '+num(d.eaten)+' av '+num(d.target)+' kcal')+'"><div class="e3-col"><i style="--v:'+(d.eaten/max).toFixed(3)+'"></i>'+(d.target?'<u style="--t:'+(d.target/max*100).toFixed(1)+'%"></u>':'')+'</div><b>'+d.label+'</b><em></em></div>').join('');
  return '<div class="e3-head"><h2>Veckan</h2><span>'+(avg?'Snitt '+num(avg)+' kcal':'Inget loggat än')+'</span></div><div class="e3-week" role="img" aria-label="Kalorier per dag den här veckan">'+cols+'</div><div class="e3-legend"><span><i></i>Mål</span><span><i class="dot"></i>Träningsdag</span></div>';
}
const MORE='<div class="e3-more"><span>Se framsteg</span>'+icon.chev+'</div>';
function weightHTML(s){
  const list=trend(weights(s));
  if(list.length<2){
    return '<div class="e3-head"><h2>Vikttrend</h2>'+(list.length?'<span>'+num(list[0].v,1)+' kg</span>':'')+'</div><div class="e3-empty"><p class="muted">Väg dig några morgnar i rad, så räknar vi ut din trend. Den är mer pålitlig än en enskild vägning.</p><button type="button" class="e3-btn" data-e3="weigh">Logga vikt</button></div>';
  }
  const last=list[list.length-1],cut=iso(Date.now()-7*864e5);
  const ref=[...list].reverse().find(e=>e.d<=cut)||list[0];
  const delta=last.t-ref.t,goal=Number(s.goalWeight)||0;
  const pts=list.slice(-30),vals=pts.flatMap(p=>[p.v,p.t]);
  let lo=Math.min(...vals),hi=Math.max(...vals);if(hi-lo<1){const m=(hi+lo)/2;lo=m-.5;hi=m+.5}
  const W=320,H=72,pad=6,x=i=>pts.length===1?W/2:pad+i*(W-2*pad)/(pts.length-1),y=v=>pad+(hi-v)/(hi-lo)*(H-2*pad);
  const line=pts.map((p,i)=>(i?'L':'M')+x(i).toFixed(1)+' '+y(p.t).toFixed(1)).join(' ');
  const dots=pts.map((p,i)=>'<circle class="raw" cx="'+x(i).toFixed(1)+'" cy="'+y(p.v).toFixed(1)+'" r="2.2"/>').join('');
  const sign=delta>0.04?'+':delta<-0.04?'−':'±';
  return '<div class="e3-head"><h2>Vikttrend</h2><span>Senaste '+pts.length+' vägningarna</span></div>'
   +'<div class="e3-stats"><div class="e3-stat"><small>Trend</small><b>'+num(last.t,1)+'<small>kg</small></b></div><div class="e3-stat"><small>7 dagar</small><b>'+sign+num(Math.abs(delta),1)+'<small>kg</small></b></div><div class="e3-stat"><small>Mål</small><b>'+(goal?num(goal,1)+'<small>kg</small>':'–')+'</b></div></div>'
   +'<svg class="e3-spark" viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="none" aria-hidden="true">'+dots+'<path class="trend" d="'+line+'"/></svg>'+MORE;
}
function nextHTML(s){
  const logs=Array.isArray(s.workoutLogs)?s.workoutLogs:[];
  const days=s.trainingProfile?.trainingDays||[];
  const today=new Date(),todayKey=iso(today),doneToday=logs.some(l=>l?.date===todayKey);
  let when='';
  if(days.length){for(let i=doneToday?1:0;i<8;i++){const d=new Date(today);d.setDate(today.getDate()+i);if(days.includes(DAYS[d.getDay()])){when=i===0?'Idag':i===1?'Imorgon':DAYS_LONG[d.getDay()].replace(/^./,c=>c.toUpperCase());break}}}
  const last=logs[0];
  const sets=last?(last.exercises||[]).reduce((a,e)=>a+((e?.sets||[]).length),0):0;
  const sub=last?'Senast: '+esc(last.name||'Pass')+' · '+relDate(last.date)+' · '+sets+' set':'Välj ett färdigt pass eller bygg ditt eget.';
  return '<div class="e3-row"><span class="e3-ico">'+icon.bar+'</span><div class="grow"><b>'+(doneToday?'Dagens pass är klart':'Nästa pass')+'</b><small>'+sub+'</small></div>'+(when?'<span class="e3-pill">'+when+'</span>':'')+'<span class="e3-chev">'+icon.chev+'</span></div>';
}

/* ---------- first-day task (set by onboarding v220 for new users only) ---------- */
function taskHTML(s){
  const t=s.firstTask,today=iso(new Date());
  const ate=(Array.isArray(s.meals)?s.meals:[]).some(m=>m&&m.date===today);
  const done=!!t.done||ate;
  return '<div class="e3-row"><button type="button" class="e3-check'+(done?' on':'')+'" data-e3="task-check" aria-pressed="'+done+'" aria-label="'+(done?'Klar':'Markera som klar')+'"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7"/></svg></button><div class="grow"><small class="e3-k">Dagens uppgift</small><b>Logga din första måltid</b><small>'+(done?'Klart. Bra start!':'Fota maten, skanna en streckkod eller sök fram den.')+'</small></div><button type="button" class="e3-x" data-e3="task-dismiss" aria-label="Dölj uppgiften"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7 7 17"/></svg></button></div>'+(done?'':'<button type="button" class="e3-btn primary block" data-e3="task-do">Logga måltid</button>');
}
function renderTask(dash,s){
  let el=doc.getElementById('e3Task');const t=s.firstTask;
  const stale=t&&t.done&&t.createdAt&&t.createdAt<iso(new Date());
  if(!t||t.dismissed||stale){if(el)el.remove();return}
  if(!el){el=card('e3Task','e3-taskcard','')}
  if(el.parentNode!==dash)dash.append(el);
  setHTML(el,taskHTML(s));
}
function updateTask(patch,reason){try{root.Evolv?.store?.update?.(n=>{n.firstTask=Object.assign({},n.firstTask||{},patch)},reason)}catch(e){}}
function card(id,cls,html){const el=doc.createElement('section');el.id=id;el.className='e3-card '+cls;el.innerHTML=html;return el}
function setHTML(el,html){if(el&&el.__e3!==html){el.__e3=html;el.innerHTML=html}}
function renderHome(){
  const dash=doc.getElementById('dashboard'),s=store();if(!dash||!s)return;
  const hero=dash.querySelector('.v30-hero');if(!hero)return;
  let week=doc.getElementById('e3Week'),wt=doc.getElementById('e3Weight'),nx=doc.getElementById('e3Next');
  if(!week){week=card('e3Week','e3-weekcard','')}
  if(!wt){wt=card('e3Weight','e3-weightcard e3-tap','');wt.setAttribute('role','button');wt.tabIndex=0;wt.setAttribute('aria-label','Öppna vikttrend i Framsteg')}
  if(!nx){nx=card('e3Next','e3-nextcard e3-tap','');nx.setAttribute('role','button');nx.tabIndex=0}
  const meals=dash.querySelector('.v38-meals');
  // older modules re-append their own nodes every frame, so never reorder: append once, CSS flex "order" sets the visual order
  void meals;[week,wt,nx].forEach(el=>{if(el.parentNode!==dash)dash.append(el)});
  setHTML(week,weekHTML(s));setHTML(wt,weightHTML(s));setHTML(nx,nextHTML(s));renderTask(dash,s);
  // ring: add "kvar" line from what the ring already shows (works for any day the date nav picks)
  const ring=hero.querySelector('.v30-ring');
  if(ring){const eaten=Number((ring.querySelector('b')?.textContent||'').replace(/[^\d]/g,'')),tgt=Number(((ring.querySelector('small')?.textContent||'').match(/[\d\s\u00a0]+/)||[''])[0].replace(/\D/g,''));
    let em=ring.querySelector('.e3-left');const txt=tgt?(eaten<=tgt?num(tgt-eaten)+' kvar':num(eaten-tgt)+' över'):'';
    if(txt){if(!em){em=doc.createElement('em');em.className='e3-left';ring.append(em)}if(em.textContent!==txt)em.textContent=txt}else if(em)em.remove()}
}
function openWeigh(){try{if(root.EvolvProgressV330?.weigh){root.EvolvProgressV330.weigh();return}}catch(e){}try{if(typeof root.v30WeightModal==='function'){root.v30WeightModal();return}}catch(e){}try{root.go?.('progress')}catch(e){}}

/* ---------- Training: recovery entry (recovery left the tab bar) ---------- */
function renderTraining(){
  const t=doc.getElementById('training');if(!t)return;
  const anchor=t.querySelector('.v37-start');if(!anchor)return;
  let r=doc.getElementById('e3RecoveryLink');
  if(!r||r.parentNode!==t){r=card('e3RecoveryLink','e3-tap','<div class="e3-row"><span class="e3-ico">'+icon.heart+'</span><div class="grow"><b>Återhämtning</b><small>Belastning per muskelgrupp</small></div><span class="e3-chev">'+icon.chev+'</span></div>');r.setAttribute('role','button');r.tabIndex=0;r.dataset.e3='recovery';const hub=t.querySelector('#v110TrainingHub');(hub||anchor).after(r)}
  const rec=doc.getElementById('recovery'),nav=rec?.querySelector('.nav-title');
  if(nav&&!nav.querySelector('.e3-back')){const b=doc.createElement('button');b.type='button';b.className='e3-back';b.dataset.e3='training';b.innerHTML=icon.back+'Träning';nav.prepend(b)}
}
function renderCoach(){
  const pw=doc.querySelector('#coach .v30-paywall');
  if(pw&&!pw.querySelector('.e3-mark')){const m=doc.createElement('div');m.className='e3-mark';m.innerHTML='<img src="evolv_logo_mark.svg" alt="">';pw.prepend(m)}
}

/* ---------- copy hygiene (text nodes only) ---------- */
const EXACT=new Map(Object.entries({
  'Redo att utvecklas?':'Översikt','Ready to progress?':'Översikt',
  'Upper Body':'Överkropp','Lower Body':'Underkropp','Legs':'Ben','Full Body':'Helkropp',
  'Logbook':'Logg','Shopping list':'Inköpslista','Återhämtningszon':'Återhämtning',
  'Coach är en Premium-funktion':'Coachen ingår i Premium','AI Coach är Premium':'Coachen ingår i Premium',
  'Din personliga EVOLV-hubb':'Konto, mål och inställningar','EVOLV Free':'Evolve Free','EVOLV Premium':'Evolve Premium',
  'Skanna streckkod':'Streckkod','Ta bild på mat':'Foto','Laga från mitt kylskåp':'Kylskåp',
  'Mest loggade och senaste':'Logga igen','‹ Tillbaka':'Tillbaka','Tillbaka':'Tillbaka',
  'Välj ett färdigt pass':'Färdiga pass'
}));
const SCOPED=[['#profile .v31-modes b',{'Performance':'Prestation','Balanced Health':'Balanserad hälsa'}]];
const GLYPH=/^[\s\u00a0]*[＋+✎▥▣✦☷⌁⚖◈☾☀◐◑◌◇⌂⌕★☆✓⚡↻⟳•·]+[\s\u00a0]+(?=\S)/;
const ARROW=/[\s\u00a0]+[→›»]$/;
const SKIP='input,textarea,select,script,style,[contenteditable="true"],#exerciseList,.exercise,#messages,.set-grid,.set-stepper,svg';
function fixText(scope){
  const w=doc.createTreeWalker(scope,NodeFilter.SHOW_TEXT,{acceptNode:n=>n.parentElement&&!n.parentElement.closest(SKIP)&&n.nodeValue.trim()?1:2});
  const edits=[];let n;
  while((n=w.nextNode())){
    const raw=n.nodeValue,tr=raw.trim();let next=raw;
    if(EXACT.has(tr))next=raw.replace(tr,EXACT.get(tr));
    const el=n.parentElement,btn=el.closest('button,.button,.text-btn,summary,label');
    if(btn){next=next.replace(GLYPH,'').replace(ARROW,'')}
    if(el.closest('.eyebrow')&&next.trim().length>3&&next===next.toUpperCase()&&/[A-ZÅÄÖ]/.test(next)){const t=next.trim().toLowerCase().replace(/evolv\b/g,'Evolve');next=t.charAt(0).toUpperCase()+t.slice(1)}
    next=next.replace(/^(\s*)1 registreringar/,'$11 registrering');
    if(el.closest('.v110-food-row small,.v110-log-row small,.v30-log summary span,.v110-chart-footer strong'))next=next.replace(/\b(\d{4}-\d{2}-\d{2})\b/g,(m,d)=>relDate(d));
    if(next!==raw)edits.push([n,next]);
  }
  edits.forEach(([node,v])=>{node.nodeValue=v});
  SCOPED.forEach(([sel,map])=>scope.querySelectorAll?.(sel).forEach(el=>{const t=el.textContent.trim();if(map[t]&&el.childElementCount===0)el.textContent=map[t]}));
  // replace glyph meal icons and tool buttons with line icons
  scope.querySelectorAll?.('#nutrition .meal-icon').forEach(el=>{if(el.querySelector('svg'))return;const label=el.parentElement?.querySelector('.grow b')?.textContent;el.innerHTML=mealIcon(label)});
  const tools=[['openBarcodeScanner',icon.barcode],['openFoodPhoto',icon.camera],['openPantryAI',icon.pot],['openShoppingList',icon.list]];
  scope.querySelectorAll?.('#nutrition .v30-toolrow button,#nutrition .v30-shopping-link').forEach(b=>{if(b.querySelector('svg'))return;const on=b.getAttribute('onclick')||'';const t=tools.find(x=>on.includes(x[0]));if(t)b.insertAdjacentHTML('afterbegin',t[1])});
  scope.querySelectorAll?.('.v24-meal-choices button>span:first-child').forEach(sp=>{if(sp.querySelector('svg'))return;sp.innerHTML=mealIcon(sp.parentElement?.querySelector('b')?.textContent)});
  scope.querySelectorAll?.('#training .empty').forEach(el=>{if(/Inte tillräckligt med data/.test(el.textContent)&&el.closest('.card')?.querySelector('.v30-workout-name'))el.textContent='Inga övningar än. Välj ett färdigt pass ovan eller lägg till en övning.'});
}

/* ---------- wiring ---------- */
let queued=false,busy=false,dirty=false,streak=0;
function pass(){
  queued=false;if(busy)return;busy=true;
  try{gate();if(doc.documentElement.classList.contains('ev3')){renderHome();renderTraining();renderCoach();const m=doc.querySelector('main.phone');if(m)fixText(m);doc.querySelectorAll('.modal-wrap.open').forEach(fixText)}}
  catch(e){console.warn('main-v300',e)}
  finally{setTimeout(()=>{busy=false;if(dirty&&streak<4){dirty=false;streak++;schedule()}else{dirty=false;streak=0}},0)}
}
let last=0;
// older modules mutate the DOM every frame, so passes are rate-limited (first one runs on the next frame)
function schedule(){if(queued)return;queued=true;const wait=Math.max(0,140-(performance.now()-last));setTimeout(()=>requestAnimationFrame(()=>{last=performance.now();pass()}),wait)}
doc.addEventListener('click',e=>{
  const t=e.target.closest('[data-e3],#e3Weight,#e3Next');if(!t)return;
  if(t.dataset.e3==='weigh'){e.stopPropagation();openWeigh();return}
  if(t.dataset.e3==='task-check'){const on=t.classList.contains('on');updateTask({done:!on},'task:check');return}
  if(t.dataset.e3==='task-dismiss'){updateTask({dismissed:true},'task:dismiss');return}
  if(t.dataset.e3==='task-do'){try{if(typeof root.v30OpenMeal==='function')root.v30OpenMeal();else root.showFoodModal?.()}catch(err){}return}
  if(t.dataset.e3==='recovery'){root.go?.('recovery');root.scrollTo?.(0,0);return}
  if(t.dataset.e3==='training'){root.go?.('training');return}
  if(t.id==='e3Weight'){root.go?.('progress');return}
  if(t.id==='e3Next'){root.go?.('training')}
});
doc.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches?.('.e3-tap[role=button]')){e.preventDefault();e.target.click()}});
function start(){
  gate();pass();
  new MutationObserver(()=>{if(busy)dirty=true;else{streak=0;schedule()}}).observe(doc.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['class','data-mode']});
  try{root.Evolv?.store?.subscribe?.(()=>schedule())}catch(e){}
}
if(doc.readyState==='loading')doc.addEventListener('DOMContentLoaded',start);else start();
root.EvolvMainV300=Object.freeze({version:300,refresh:schedule});
})(window);
