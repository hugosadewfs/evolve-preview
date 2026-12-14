/* Evolve Home v320: arc gauge, macro tiles and "Dagens måltider" cards on Hem. Dark mode only (html.ev3).
 * - Reads the canonical store (read-only). All logging goes through the existing v38OpenFood / v38MealDetails functions.
 * - The legacy hero ring and meal list stay in the DOM (older modules rewrite them) but are hidden by home-v320.css.
 * - Nodes are created once and re-appended if a legacy module wipes #dashboard, so the gauge can animate between values.
 */
(function(root){
'use strict';
if(root.EvolvHomeV320)return;
const doc=root.document;
const release=doc.querySelector('meta[name="evolv-release"]')?.content;
const link=doc.createElement('link');link.rel='stylesheet';link.id='evHomeV320';link.href='home-v320.css'+(release?'?release='+release:'');
doc.head.append(link);

const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=v=>Number(v||0).toLocaleString('sv-SE',{maximumFractionDigits:0});
const iso=d=>{const x=new Date(d);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0')};
const store=()=>{try{return root.Evolv?.store?.get()||null}catch(e){return null}};
const MON=['jan','feb','mar','apr','maj','jun','jul','aug','sep','okt','nov','dec'],DAY=['sön','mån','tis','ons','tors','fre','lör'];
const KEY='evolv-e3-gauge';
const getMode=()=>{try{return localStorage.getItem(KEY)==='eaten'?'eaten':'left'}catch(e){return 'left'}};
const setMode=m=>{try{localStorage.setItem(KEY,m)}catch(e){}};

/* ---------- meal slots (same names the app already stores) ---------- */
const SLOTS=[
  {id:'Breakfast',name:'Frukost',share:.25,ico:'<path d="M3.5 18h17M7.5 18a4.5 4.5 0 0 1 9 0M12 6.5v2M5.2 10.2l1.4 1.4M18.8 10.2l-1.4 1.4"/>'},
  {id:'Lunch',name:'Lunch',share:.35,ico:'<path d="M4 11.5h16a8 8 0 0 1-16 0zM9 7.5c0-1.2 1-1.8 1-3M14 7.5c0-1.2 1-1.8 1-3"/>'},
  {id:'Dinner',name:'Middag',share:.3,ico:'<path d="M7 3v8M4.5 3v4.5a2.5 2.5 0 0 0 5 0V3M7 11v10M17 21V3c-2.6 1.5-3.5 4.2-3.5 7H17"/>'},
  {id:'Snack',name:'Mellanmål',share:.1,ico:'<path d="M12 8.4c-1.5-1-3.4-1.3-4.9-.6C4.9 8.8 3.8 11.5 4.3 14.2c.5 3 2.5 6.3 4.7 6.3 1.1 0 1.8-.6 3-.6s1.9.6 3 .6c2.2 0 4.2-3.3 4.7-6.3.5-2.7-.6-5.4-2.8-6.4-1.5-.7-3.4-.4-4.9.6zM12 8.4c0-2 1-3.6 2.8-4.5"/>'}
];
const ALIAS={Frukost:'Breakfast',Middag:'Dinner','Mellanmål':'Snack'};
const canon=m=>SLOTS.some(s=>s.id===m)?m:(ALIAS[m]||'Snack');
const svg=(inner,cls)=>'<svg class="h2-ic '+(cls||'')+'" viewBox="0 0 24 24" aria-hidden="true" focusable="false">'+inner+'</svg>';

/* ---------- data for the selected day ---------- */
const selDate=()=>{try{return root.EvolvHomeDate?.get?.()||iso(new Date())}catch(e){return iso(new Date())}};
function dayData(s,date){
  const meals=(Array.isArray(s.meals)?s.meals:[]).map((m,i)=>({m,i})).filter(x=>x.m&&(x.m.date||iso(new Date()))===date);
  const sum=k=>Math.round(meals.reduce((a,x)=>a+(Number(x.m[k])||0),0));
  const target=Number(s.target)||0;
  const t={cal:target,p:Number(s.proteinTarget)||0,c:Number(s.carbsTarget||s.carbTarget)||(target?Math.round(target*.5/4):0),f:Number(s.fatTarget)||(target?Math.round(target*.28/9):0)};
  /* "Bränt" only from real data: a logged burned/exercise-kcal value on that day's workouts */
  const burned=Math.round((Array.isArray(s.workoutLogs)?s.workoutLogs:[]).filter(w=>w&&w.date===date).reduce((a,w)=>a+(Number(w.kcal??w.calories??w.burnedKcal)||0),0));
  return {meals,eaten:sum('cal'),p:sum('p'),c:sum('c'),f:sum('f'),t,burned};
}
function dayLabel(date){
  const t=new Date();t.setHours(0,0,0,0);const d=new Date(date+'T12:00:00');d.setHours(0,0,0,0);
  const diff=Math.round((t-d)/864e5);
  return diff===0?'Idag':diff===1?'Igår':DAY[d.getDay()]+' '+d.getDate()+' '+MON[d.getMonth()];
}

/* ---------- gauge ---------- */
let gauge,macros,meals,sig='';
function buildGauge(){
  const el=doc.createElement('section');el.id='e3Gauge';el.className='h2-gauge';
  el.innerHTML='<div class="h2-day"><button type="button" class="h2-dbtn" data-h2="prev" aria-label="Föregående dag">'+svg('<path d="m15 6-6 6 6 6"/>')+'</button><strong class="h2-dlabel" aria-live="polite"></strong><button type="button" class="h2-dbtn" data-h2="next" aria-label="Nästa dag">'+svg('<path d="m9 6 6 6-6 6"/>')+'</button></div>'
  +'<div class="h2-stage"><div class="h2-side h2-l"><small></small><b></b></div>'
  +'<div class="h2-arc"><svg viewBox="0 0 200 172" aria-hidden="true"><circle class="h2-track" cx="100" cy="98" r="84" pathLength="100" transform="rotate(135 100 98)"/><circle class="h2-fill" cx="100" cy="98" r="84" pathLength="100" transform="rotate(135 100 98)"/></svg>'
  +'<div class="h2-mid"><small class="h2-mlab"></small><b class="h2-mnum"></b><span class="h2-msub"></span></div></div>'
  +'<div class="h2-side h2-r"><small></small><b></b></div></div>'
  +'<div class="h2-seg" role="group" aria-label="Visa i mitten"><button type="button" data-h2="mode-left">Kvar</button><button type="button" data-h2="mode-eaten">Intaget</button></div>';
  return el;
}
function buildMacros(){const el=doc.createElement('section');el.id='e3Macros';el.className='h2-macros';return el}
function buildMeals(){const el=doc.createElement('section');el.id='e3Meals';el.className='h2-meals';return el}

function paintGauge(d,date){
  const g=gauge,T=d.t.cal,left=T-d.eaten,over=T>0&&left<0,mode=getMode();
  g.querySelector('.h2-dlabel').textContent=dayLabel(date);
  const today=iso(new Date());
  g.querySelector('[data-h2=next]').disabled=date>=today;
  let lab,val,sub='';
  if(!T){lab='Intaget';val=d.eaten;sub='Sätt ett kalorimål i Profil'}
  else if(mode==='left'){lab=over?'Över':'Kvar';val=Math.abs(left)}
  else{lab='Intaget';val=d.eaten}
  g.querySelector('.h2-mlab').textContent=lab;
  g.querySelector('.h2-mnum').textContent=num(val);
  if(T){sub=d.burned>0?'Mål '+num(T)+' kcal':num(Math.round(d.eaten/T*100))+' % av målet'}
  g.querySelector('.h2-msub').textContent=sub;
  const L=g.querySelector('.h2-l'),R=g.querySelector('.h2-r');
  const showLeftSide=T&&mode==='eaten';
  L.querySelector('small').textContent=showLeftSide?(over?'Över':'Kvar'):'Intaget';
  L.querySelector('b').textContent=num(showLeftSide?Math.abs(left):d.eaten);
  R.querySelector('small').textContent=d.burned>0?'Bränt':'Mål';
  R.querySelector('b').textContent=d.burned>0?num(d.burned):(T?num(T):'–');
  g.classList.toggle('is-over',over&&mode==='left');
  g.classList.toggle('is-over-any',over);
  const frac=T?Math.max(0,Math.min(1,d.eaten/T)):0;
  const fill=g.querySelector('.h2-fill');
  if(!g.__p){g.__p=1;fill.style.strokeDasharray='0 100';void fill.getBoundingClientRect()}
  fill.style.strokeDasharray=(frac*75).toFixed(2)+' 100';
  fill.style.strokeOpacity=frac>0?'1':'0';
  g.querySelectorAll('.h2-seg button').forEach(b=>{const on=b.dataset.h2==='mode-'+mode;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});
}
function paintMacros(d){
  const list=[['Protein',d.p,d.t.p,'p'],['Kolhydrater',d.c,d.t.c,'c'],['Fett',d.f,d.t.f,'f']];
  macros.innerHTML=list.map(([n,v,t,k])=>{const pct=t?Math.min(100,v/t*100):0,over=t&&v>t;return '<div class="h2-mac '+k+(over?' over':'')+'"><span>'+n+'</span><b>'+num(v)+'<small> / '+(t?num(t):'–')+' g</small></b><i class="h2-bar"><u style="width:'+pct.toFixed(1)+'%"></u></i></div>'}).join('');
}
function range(target,share){if(!target)return '';const a=Math.round(target*share*.85/5)*5,b=Math.round(target*share*1.15/5)*5;return 'Förslag: '+num(a)+'–'+num(b)+' kcal'}
function paintMeals(d,date){
  const today=iso(new Date());
  const head='<div class="h2-mhead"><h2>'+(date===today?'Dagens måltider':'Måltider · '+dayLabel(date))+'</h2></div>';
  const cards=SLOTS.map(s=>{
    const items=d.meals.filter(x=>canon(x.m.m)===s.id),cal=Math.round(items.reduce((a,x)=>a+(Number(x.m.cal)||0),0));
    const sub=items.length?items.map(x=>esc(x.m.n||'Måltid')).join(', '):(range(d.t.cal,s.share)||'Inget loggat');
    return '<div class="h2-meal'+(items.length?' has':'')+'" role="button" tabindex="0" data-h2="meal" data-slot="'+s.id+'" aria-label="'+s.name+(items.length?', '+cal+' kcal loggat':', inget loggat')+'">'
     +'<span class="h2-mico">'+svg(s.ico)+'</span><span class="h2-mtx"><b>'+s.name+'</b><small>'+sub+'</small></span>'
     +(items.length?'<span class="h2-mkcal"><b>'+num(cal)+'</b><small>kcal</small></span>':'')
     +'<button type="button" class="h2-add" data-h2="add" data-slot="'+s.id+'" aria-label="Lägg till i '+s.name.toLowerCase()+'">'+svg('<path d="M12 5v14M5 12h14"/>')+'</button></div>';
  }).join('');
  meals.innerHTML=head+'<div class="h2-mlist">'+cards+'</div>';
}

function render(force){
  const dash=doc.getElementById('dashboard'),s=store();
  if(!dash||!s||!doc.documentElement.classList.contains('ev3'))return;
  if(!dash.querySelector('.v30-hero'))return; /* legacy home not rendered yet */
  const date=selDate(),d=dayData(s,date);
  if(!gauge){gauge=buildGauge();macros=buildMacros();meals=buildMeals()}
  [gauge,macros,meals].forEach(el=>{if(el.parentNode!==dash){dash.append(el);sig=''}});
  const next=JSON.stringify([date,d.eaten,d.p,d.c,d.f,d.t,d.burned,d.meals.map(x=>[x.i,x.m.m,x.m.n,x.m.cal]),getMode()]);
  if(next===sig&&!force)return;
  sig=next;paintGauge(d,date);paintMacros(d);paintMeals(d,date);
}

/* ---------- events ---------- */
doc.addEventListener('click',e=>{
  const t=e.target.closest('[data-h2]');if(!t)return;
  const k=t.dataset.h2,date=selDate();
  if(k==='prev'){root.EvolvHomeDate?.shift?.(-1);sched();return}
  if(k==='next'){if(!t.disabled)root.EvolvHomeDate?.shift?.(1);sched();return}
  if(k==='mode-left'||k==='mode-eaten'){setMode(k==='mode-left'?'left':'eaten');render(true);return}
  if(k==='add'){e.stopPropagation();try{root.v38OpenFood?.(t.dataset.slot,null,date)}catch(err){console.warn(err)}return}
  if(k==='meal'){
    const slot=t.dataset.slot,has=t.classList.contains('has');
    try{if(has&&root.v38MealDetails)root.v38MealDetails(slot,date);else root.v38OpenFood?.(slot,null,date)}catch(err){console.warn(err)}
  }
});
doc.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches?.('.h2-meal')){e.preventDefault();e.target.click()}});

/* ---------- wiring ---------- */
let q=false;
function sched(){if(q)return;q=true;requestAnimationFrame(()=>{q=false;try{render()}catch(e){console.warn('home-v320',e)}})}
function start(){
  render();
  const dash=doc.getElementById('dashboard');
  if(dash)new MutationObserver(sched).observe(dash,{childList:true}); /* legacy modules re-render with innerHTML */
  new MutationObserver(sched).observe(doc.documentElement,{attributes:true,attributeFilter:['class']});
  try{root.Evolv?.store?.subscribe?.(sched)}catch(e){}
  root.addEventListener('storage',sched);
  setInterval(sched,1000);
}
if(doc.readyState==='loading')doc.addEventListener('DOMContentLoaded',start);else start();
root.EvolvHomeV320=Object.freeze({version:320,refresh:()=>render(true)});
})(window);
