/* Evolve food logger v330: Lifesum-style full-screen "Lägg till" sheet in our blue look. Dark mode only (html.ev3).
 * - Replaces the v41 sheet in dark mode; light mode and "edit an entry" keep the old flows (v41 / v38).
 * - Same food database, nutrition calc and Open Food Facts retention as v41 (window.EvolvMealLoggerV41), same barcode scanner, same store (Evolv.store.nutrition).
 * - Senaste = foods you actually logged, Favoriter = state.favoriteFoodIds (shared with v41 and the barcode sheet), Mina måltider = state.savedMeals.
 * - No fixed/sticky elements at the bottom, sheet height follows visualViewport so nothing overlaps the iOS keyboard.
 * - Also adds a small "Mer mat" row on Hem (Recept, Inköpslista, Laga från kylskåpet) because the old Kost tab is gone.
 * Never touches purchase logic. All copy is Swedish.
 */
(function(root){
'use strict';
if(root.EvolvLoggerV330)return;
const doc=root.document;
const release=doc.querySelector('meta[name="evolv-release"]')?.content;
const link=doc.createElement('link');link.rel='stylesheet';link.id='evLoggerV330';link.href='logger-v330.css'+(release?'?release='+release:'');
doc.head.append(link);

const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nf=(v,d=0)=>Number(v||0).toLocaleString('sv-SE',{minimumFractionDigits:0,maximumFractionDigits:d});
const n0=v=>Number(v)||0;
const pad=n=>String(n).padStart(2,'0');
const iso=(d=new Date())=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const on=()=>doc.documentElement.classList.contains('ev3');
const S=()=>{try{return root.Evolv?.store?.get()||{}}catch(e){return {}}};
const L=()=>root.EvolvMealLoggerV41||null;
const G=()=>{try{return typeof state!=='undefined'&&state&&typeof state==='object'?state:null}catch(e){return null}}; /* legacy global (let state) */
const fn=name=>typeof root[name]==='function'?root[name]:null;
const SLOTS={Breakfast:['Frukost','frukost'],Lunch:['Lunch','lunch'],Dinner:['Middag','middag'],Snack:['Mellanmål','mellanmål']};
const canon=m=>{m=String(m||'').toLowerCase();if(m.includes('break')||m.includes('fruk'))return'Breakfast';if(m.includes('lunch'))return'Lunch';if(m.includes('dinner')||m.includes('middag'))return'Dinner';if(m.includes('snack')||m.includes('mellan'))return'Snack';const h=new Date().getHours();return h<10?'Breakfast':h<14?'Lunch':h<19?'Dinner':'Snack'};
const MON=['jan','feb','mar','apr','maj','jun','jul','aug','sep','okt','nov','dec'];
function dayLabel(d){const t=iso(),y=new Date();y.setDate(y.getDate()-1);if(d===t)return '';if(d===iso(y))return 'igår';const x=new Date(d+'T12:00:00');return x.getDate()+' '+MON[x.getMonth()]}
function haptic(){try{const H=root.Capacitor?.Plugins?.Haptics;if(H?.impact){H.impact({style:'LIGHT'});return}root.navigator?.vibrate?.(8)}catch(e){}}

/* ---------- icons (24 grid, 1.8 stroke) ---------- */
const I={
 x:'<path d="M6 6l12 12M18 6 6 18"/>',
 more:'<circle cx="5.5" cy="12" r="1.3" class="dot"/><circle cx="12" cy="12" r="1.3" class="dot"/><circle cx="18.5" cy="12" r="1.3" class="dot"/>',
 search:'<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/>',
 barcode:'<path d="M4 7.5V6a2 2 0 0 1 2-2h1.5M16.5 4H18a2 2 0 0 1 2 2v1.5M20 16.5V18a2 2 0 0 1-2 2h-1.5M7.5 20H6a2 2 0 0 1-2-2v-1.5M8 9v6M11 9v6M14 9v6M17 9v6"/>',
 clock:'<circle cx="12" cy="12" r="8"/><path d="M12 7.5V12l3 2"/>',
 heart:'<path d="M12 19.5s-7.5-4.4-7.5-10.1A4.2 4.2 0 0 1 12 6.9a4.2 4.2 0 0 1 7.5 2.5c0 5.7-7.5 10.1-7.5 10.1z"/>',
 list:'<path d="M9 7h11M9 12h11M9 17h7M4.5 7h.01M4.5 12h.01M4.5 17h.01"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',
 check:'<path d="m5.5 12.5 4.2 4.2L18.5 8"/>',
 camera:'<path d="M4 8.5A1.5 1.5 0 0 1 5.5 7h2l1.5-2h6l1.5 2h2A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5z"/><circle cx="12" cy="13" r="3.5"/>',
 back:'<path d="m15 6-6 6 6 6"/>',
 bolt:'<path d="M13 3.5 5.5 13.5H12l-1 7 7.5-10H12z"/>',
 food:'<path d="M12 8.4c-1.5-1-3.4-1.3-4.9-.6C4.9 8.8 3.8 11.5 4.3 14.2c.5 3 2.5 6.3 4.7 6.3 1.1 0 1.8-.6 3-.6s1.9.6 3 .6c2.2 0 4.2-3.3 4.7-6.3.5-2.7-.6-5.4-2.8-6.4-1.5-.7-3.4-.4-4.9.6zM12 8.4c0-2 1-3.6 2.8-4.5"/>',
 bowl:'<path d="M3.5 11h17a8.5 8.5 0 0 1-17 0ZM8 7.5c0-1.2 1-1.8 1-3M12 7.5c0-1.2 1-1.8 1-3M16 7.5c0-1.2 1-1.8 1-3"/>',
 pot:'<path d="M4 11h16v3a6 6 0 0 1-6 6h-4a6 6 0 0 1-6-6zM2.5 11h19M9 7c0-1 1-1.5 1-2.5M13 7c0-1 1-1.5 1-2.5"/>',
 cart:'<path d="M3.5 4.5h2l2 11h10.5l2-8H7"/><circle cx="9" cy="19" r="1.3"/><circle cx="17" cy="19" r="1.3"/>',
 book:'<path d="M5 5.5A1.5 1.5 0 0 1 6.5 4H19v14H6.5A1.5 1.5 0 0 0 5 19.5zM5 19.5A1.5 1.5 0 0 0 6.5 21H19"/>',
 copy:'<path d="M8 8V5.5A1.5 1.5 0 0 1 9.5 4h9A1.5 1.5 0 0 1 20 5.5v9a1.5 1.5 0 0 1-1.5 1.5H16"/><rect x="4" y="8" width="12" height="12" rx="1.5"/>',
 lock:'<rect x="5.5" y="10.5" width="13" height="9.5" rx="2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>'
};
const ic=(k,cls)=>'<svg class="e33-ic '+(cls||'')+'" viewBox="0 0 24 24" aria-hidden="true" focusable="false">'+I[k]+'</svg>';

/* ---------- data ---------- */
let ctx={meal:'Breakfast',date:iso(),tab:'recent',view:'browse',q:'',added:0};
const cache=new Map(); /* id -> food rendered on screen */
function allFoods(){try{return L()?.allFoods()||[]}catch(e){return []}}
function calc(f,q,unit){
  const api=L();
  if(api)try{return api.calc(f,q,unit||f.servingUnit||'g')}catch(e){return null}
  const k=q/100;return{cal:Math.round(n0(f.caloriesPer100g)*k),p:+(n0(f.proteinPer100g)*k).toFixed(1),c:+(n0(f.carbsPer100g)*k).toFixed(1),f:+(n0(f.fatPer100g)*k).toFixed(1)};
}
const favIds=()=>{const s=S();return Array.isArray(s.favoriteFoodIds)?s.favoriteFoodIds:(Array.isArray(G()?.favoriteFoodIds)?G().favoriteFoodIds:[])};
const savedMeals=()=>{const s=S();return Array.isArray(s.savedMeals)?s.savedMeals:[]};
function patch(key,value,reason){
  try{root.Evolv?.store?.update?.(n=>{n[key]=value},reason)}catch(e){}
  try{const g=G();if(g)g[key]=JSON.parse(JSON.stringify(value))}catch(e){}
}
function recentFoods(){
  const seen=new Set(),out=[],foods=allFoods(),meals=Array.isArray(S().meals)?S().meals:[];
  for(let i=meals.length-1;i>=0&&out.length<20;i--){
    const x=meals[i];if(!x||!x.n)continue;
    const id=x.foodId||('log-'+String(x.n).toLowerCase());if(seen.has(id))continue;seen.add(id);
    const base=x.foodId?foods.find(f=>f.id===x.foodId):null,q=n0(x.quantity);
    if(base)out.push({...base,servingSize:q||base.servingSize,servingUnit:x.unit||base.servingUnit,exactLog:x});
    else{const qq=q||100,k=100/qq;out.push({id,name:x.n,brand:x.brand||'',caloriesPer100g:n0(x.cal)*k,proteinPer100g:n0(x.p)*k,carbsPer100g:n0(x.c)*k,fatPer100g:n0(x.f)*k,servingSize:qq,servingUnit:x.unit||(q?'g':'portion'),noUnit:!q,exactLog:x})}
  }
  return out;
}
function findFood(id){return cache.get(id)||recentFoods().find(f=>f.id===id)||allFoods().find(f=>f.id===id)||null}
function dayTotals(){
  const st=root.Evolv?.store;let t;
  try{if(st?.nutrition?.totals){const r=st.nutrition.totals(ctx.date);t={cal:n0(r.cal),p:n0(r.protein),c:n0(r.carbs),f:n0(r.fat)}}}catch(e){}
  if(!t){const xs=(S().meals||[]).filter(x=>(x.date||iso())===ctx.date);t={cal:xs.reduce((a,x)=>a+n0(x.cal),0),p:xs.reduce((a,x)=>a+n0(x.p),0),c:xs.reduce((a,x)=>a+n0(x.c),0),f:xs.reduce((a,x)=>a+n0(x.f),0)}}
  return t;
}
function targets(){
  const M=root.EvolvProgressMath,s=S();
  if(M)return M.targetsFor(s,ctx.date);
  const kcal=n0(s.target);return{kcal,p:n0(s.proteinTarget),c:n0(s.carbsTarget||s.carbTarget)||(kcal?Math.round(kcal*.5/4):0),f:n0(s.fatTarget)||(kcal?Math.round(kcal*.28/9):0)};
}
function commit(f,q,unit){
  const api=L();try{api?.retainProduct?.(f)}catch(e){}
  const n=calc(f,q,unit);if(!n)throw new Error('calc');
  const entry={foodId:f.id,n:f.name||'Matvara',brand:f.brand||'',m:ctx.meal,quantity:f.noUnit&&q===f.servingSize?undefined:q,unit:f.noUnit&&q===f.servingSize?undefined:(unit||f.servingUnit||'g'),cal:n.cal,p:n.p,c:n.c,f:n.f,date:ctx.date};
  if(entry.quantity===undefined){delete entry.quantity;delete entry.unit}
  const st=root.Evolv?.store;
  if(st?.nutrition?.add){const r=st.nutrition.add(entry);if(!r?.ok)throw new Error('save');}
  else{const g=G();if(!g)throw new Error('no state');g.meals=g.meals||[];g.meals.push(entry);localStorage.setItem('evolvDemo',JSON.stringify(g))}
  ctx.added++;return entry;
}
function addMany(entries){const st=root.Evolv?.store;if(st?.nutrition?.addMany){const r=st.nutrition.addMany(entries);if(!r?.ok)return false}else{const g=G();if(!g)return false;g.meals=g.meals||[];g.meals.push(...entries);localStorage.setItem('evolvDemo',JSON.stringify(g))}ctx.added+=entries.length;return true}
const slotName=()=>SLOTS[ctx.meal][0],slotLow=()=>SLOTS[ctx.meal][1];
function toast(msg){try{root.toast?.(msg)}catch(e){}}

/* ---------- rendering ---------- */
let modal=null,sheet=null,body=null,input=null;
function chips(n){return '<span class="e33-chips"><i class="p">P '+nf(n.p)+'</i><i class="c">K '+nf(n.c)+'</i><i class="f">F '+nf(n.f)+'</i></span>'}
function portionText(f,q){return f.noUnit&&q===f.servingSize?'1 portion':nf(q,1)+' '+esc(f.servingUnit||'g')}
function row(f){
  cache.set(f.id,f);
  const q=n0(f.servingSize)||100,n=calc(f,q,f.servingUnit)||{cal:0,p:0,c:0,f:0},fav=favIds().includes(f.id);
  return '<div class="e33-row" data-id="'+esc(f.id)+'"><button type="button" class="e33-row-main" data-act="detail"><b>'+esc(f.name||'Matvara')+'</b><small>'+(f.brand?esc(f.brand)+' · ':'')+portionText(f,q)+' · '+nf(n.cal)+' kcal</small>'+chips(n)+'</button>'
   +'<button type="button" class="e33-heart'+(fav?' on':'')+'" data-act="fav" aria-pressed="'+fav+'" aria-label="'+(fav?'Ta bort från favoriter':'Spara som favorit')+'">'+ic('heart')+'</button>'
   +'<button type="button" class="e33-add" data-act="add" aria-label="Lägg till '+esc(f.name)+' i '+slotLow()+'">'+ic('plus','pl')+ic('check','ck')+'</button></div>';
}
function empty(icon,title,text,btn){return '<div class="e33-empty"><span class="e33-empty-ic">'+ic(icon)+'</span><b>'+title+'</b><p>'+text+'</p>'+(btn||'')+'</div>'}
function intakeCard(){
  const a=dayTotals(),t=targets(),pct=(v,m)=>m?Math.min(100,v/m*100):0;
  const mini=(k,name,v,m)=>'<div class="e33-mini '+k+'"><span>'+name+'</span><i><u style="transform:scaleX('+(pct(v,m)/100).toFixed(3)+')"></u></i><small>'+nf(v)+' / '+(m?nf(m):'–')+' g</small></div>';
  return '<section class="e33-intake'+(t.kcal&&a.cal>t.kcal?' over':'')+'" aria-label="Dagligt intag"><div class="e33-intake-top"><b>Dagligt intag</b><span><strong>'+nf(a.cal)+'</strong> / '+(t.kcal?nf(t.kcal):'–')+' kcal</span></div><i class="e33-bar"><u style="transform:scaleX('+(pct(a.cal,t.kcal)/100).toFixed(3)+')"></u></i><div class="e33-minis">'+mini('c','KH',a.c,t.c)+mini('p','Protein',a.p,t.p)+mini('f','Fett',a.f,t.f)+'</div></section>';
}
function aiRow(){
  if(!fn('openFoodPhoto'))return '';
  const prem=!!S().premium;
  return '<button type="button" class="e33-ai" data-act="photo">'+ic('camera')+'<span><b>Fota måltiden</b><small>AI uppskattar kalorier och makron</small></span>'+(prem?'':'<em>'+ic('lock')+'Premium</em>')+'</button>';
}
function tabs(){
  const T=[['recent','clock','Senaste'],['favorites','heart','Favoriter'],['saved','list','Mina måltider']];
  return '<div class="e33-seg" role="tablist" aria-label="Visa">'+T.map(([k,i,l])=>'<button type="button" role="tab" data-tab="'+k+'" aria-selected="'+(ctx.tab===k)+'" class="'+(ctx.tab===k?'on':'')+'">'+ic(i)+'<span>'+l+'</span></button>').join('')+'</div>';
}
function yesterdayCard(){
  const y=new Date(ctx.date+'T12:00:00');y.setDate(y.getDate()-1);const yd=iso(y);
  const meals=S().meals||[],xs=meals.filter(x=>x&&x.date===yd&&canon(x.m)===ctx.meal);if(!xs.length)return '';
  const copied=new Set(meals.filter(x=>x&&x.date===ctx.date&&x.copiedFrom).map(x=>x.copiedFrom));if(xs.every(x=>copied.has(x.id)))return '';
  const kcal=Math.round(xs.reduce((a,x)=>a+n0(x.cal),0));
  return '<div class="e33-row e33-yday"><button type="button" class="e33-row-main" data-act="yday"><b>Samma som igår</b><small>'+esc(xs.slice(0,3).map(x=>x.n).join(', '))+(xs.length>3?' +'+(xs.length-3):'')+' · '+nf(kcal)+' kcal</small></button><button type="button" class="e33-add" data-act="yday" aria-label="Lägg till samma '+slotLow()+' som igår">'+ic('copy','pl')+ic('check','ck')+'</button></div>';
}
function listHTML(){
  if(ctx.tab==='favorites'){
    const ids=favIds(),rec=recentFoods(),xs=ids.map(id=>rec.find(f=>f.id===id)||allFoods().find(f=>f.id===id)).filter(Boolean);
    return xs.length?'<p class="e33-label">Mat</p>'+xs.map(row).join(''):empty('heart','Inga favoriter än','Tryck på hjärtat vid en matvara så hamnar den här.');
  }
  if(ctx.tab==='saved'){
    const xs=savedMeals();
    if(!xs.length)return empty('list','Inga sparade måltider','Logga det du brukar äta i '+slotLow()+', öppna ··· och välj Spara som måltid.');
    return '<p class="e33-label">Måltider</p>'+xs.map((m,i)=>{const foods=Array.isArray(m.foods)?m.foods:[],n={cal:foods.reduce((a,x)=>a+n0(x.cal),0),p:foods.reduce((a,x)=>a+n0(x.p),0),c:foods.reduce((a,x)=>a+n0(x.c),0),f:foods.reduce((a,x)=>a+n0(x.f),0)};
      return '<div class="e33-row" data-saved="'+i+'"><div class="e33-row-main"><b>'+esc(m.name||'Måltid')+'</b><small>'+foods.length+(foods.length===1?' matvara':' matvaror')+' · '+nf(n.cal)+' kcal</small>'+chips(n)+'</div><button type="button" class="e33-add" data-act="saved" aria-label="Lägg till '+esc(m.name)+' i '+slotLow()+'">'+ic('plus','pl')+ic('check','ck')+'</button></div>'}).join('');
  }
  const rec=recentFoods().slice(0,15),y=yesterdayCard();
  if(!rec.length&&!y)return empty('clock','Inget loggat än','Sök efter en matvara eller skanna en streckkod. Det du loggar hamnar här, så går det snabbt nästa gång.','<button type="button" class="e33-ghost" data-act="scan">'+ic('barcode')+'Skanna streckkod</button>');
  return y+(rec.length?'<p class="e33-label">Senaste</p>'+rec.map(row).join(''):'');
}
function browseHTML(){return intakeCard()+aiRow()+tabs()+'<div class="e33-list" role="tabpanel">'+listHTML()+'</div>'}
function shellHTML(){
  const sub=dayLabel(ctx.date);
  return '<header class="e33-top"><button type="button" class="e33-icbtn" data-act="close" aria-label="Stäng">'+ic('x')+'</button><div class="e33-title"><h2>'+slotName()+'</h2>'+(sub?'<small>'+sub+'</small>':'')+'</div><button type="button" class="e33-icbtn" data-act="menu" aria-label="Fler val" aria-haspopup="menu" aria-expanded="false">'+ic('more')+'</button></header>'
   +'<div class="e33-searchrow"><label class="e33-search">'+ic('search','s')+'<input id="e33Q" type="search" inputmode="search" enterkeyhint="search" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="Matvara, måltid eller varumärke" aria-label="Sök matvara, måltid eller varumärke">'+(fn('openBarcodeScanner')?'<button type="button" class="e33-scan" data-act="scan" aria-label="Skanna streckkod">'+ic('barcode')+'</button>':'')+'</label><button type="button" class="e33-cancel" data-act="cancel">Avbryt</button></div>'
   +'<div class="e33-body" id="e33Body"></div>';
}
function paint(){
  if(!body)return;
  sheet.classList.toggle('is-search',ctx.view==='search');
  if(ctx.view==='browse'){body.innerHTML=browseHTML()}
  else if(ctx.view==='search'){renderSearch()}
}
function repaintKeep(){const y=body.scrollTop;paint();body.scrollTop=y}

/* ---------- search: local database first, then Open Food Facts (same endpoint, limits and licence note as v41) ---------- */
const sCache=new Map(),sTimes=[];let sCtrl=null,sGen=0,sTimer=0,online={q:'',page:1,state:'idle',items:[],total:0,incomplete:0};
function localResults(q){const words=q.toLowerCase().split(/\s+/).filter(Boolean),core=root.EvolvBarcodeCore;return allFoods().filter(f=>!(core?.missingCritical?.(f)||[]).length&&words.every(w=>(String(f.name)+' '+(f.en||'')+' '+(f.brand||'')+' '+(f.aliases||'')).toLowerCase().includes(w)))}
function renderSearch(){
  const q=ctx.q.trim();
  if(!q){body.innerHTML='<p class="e33-hint">Skriv vad du åt, till exempel <b>kvarg</b> eller <b>kyckling</b>.</p>'+(fn('openBarcodeScanner')?'<button type="button" class="e33-ghost" data-act="scan">'+ic('barcode')+'Skanna streckkod i stället</button>':'');return}
  const loc=localResults(q).slice(0,25);
  let h='<p class="e33-label">Sökresultat</p>';
  h+=loc.length?loc.map(row).join(''):'';
  if(online.q===q){
    if(online.state==='loading')h+='<p class="e33-status" aria-live="polite"><span class="e33-spin"></span>Söker i produktdatabasen…</p>';
    else if(online.state==='error')h+='<p class="e33-status">'+esc(online.msg)+'</p>';
    else if(online.state==='done'){
      if(online.items.length)h+='<p class="e33-label">Fler produkter</p>'+online.items.map(row).join('');
      if(online.incomplete)h+='<p class="e33-note">'+online.incomplete+' produkter saknade näringsvärden och visas inte.</p>';
      if(online.page*40<online.total)h+='<button type="button" class="e33-ghost" data-act="more">Visa fler produkter</button>';
    }
  }else if(q.length<3)h+='<p class="e33-note">Skriv minst tre tecken för att söka bland fler produkter.</p>';
  if(!loc.length&&online.q===q&&online.state==='done'&&!online.items.length)h+=empty('search','Inga träffar','Hittade inget för "'+esc(q)+'". Prova ett annat ord eller skapa matvaran själv.');
  h+='<button type="button" class="e33-ghost" data-act="create">'+ic('plus')+'Skapa matvara</button>';
  h+='<p class="e33-source">Produktdata: <a href="https://world.openfoodfacts.org" target="_blank" rel="noopener noreferrer">Open Food Facts</a> · <a href="https://opendatacommons.org/licenses/odbl/1-0/" target="_blank" rel="noopener noreferrer">ODbL</a>. Kontrollera värdena mot förpackningen.</p>';
  const y=body.scrollTop;body.innerHTML=h;body.scrollTop=y;
}
function stopOnline(){sGen++;try{sCtrl?.abort()}catch(e){}sCtrl=null;clearTimeout(sTimer)}
async function searchOnline(page=1,append=false){
  const q=ctx.q.trim().slice(0,100);if(q.length<2)return;
  stopOnline();const gen=sGen,key=JSON.stringify([q.toLowerCase(),page]);
  const now=Date.now();while(sTimes.length&&now-sTimes[0]>=60000)sTimes.shift();
  let data=sCache.get(key);
  if(!data&&sTimes.length>=8){online={q,page,state:'error',msg:'Många sökningar just nu. Vänta en minut och försök igen.',items:[],total:0};renderSearch();return}
  if(!append)online={q,page,state:'loading',items:[],total:0,incomplete:0};else online.state='loading';
  renderSearch();
  const ctrl=new AbortController();sCtrl=ctrl;const timer=setTimeout(()=>ctrl.abort(),18000);
  try{
    if(!data){
      sTimes.push(now);
      const p=new URLSearchParams({search_terms:q,search_simple:'1',action:'process',json:'1',page:String(page),page_size:'40',fields:'code,product_name,product_name_sv,product_name_en,brands,quantity,product_quantity_unit,serving_size,serving_quantity,nutriments,lang',lc:'sv',tagtype_0:'countries',tag_contains_0:'contains',tag_0:'sweden'});
      const res=await fetch('https://world.openfoodfacts.org/cgi/search.pl?'+p,{signal:ctrl.signal,credentials:'omit'});
      if(!res.ok)throw new Error('HTTP '+res.status);
      data=await res.json();if(!Array.isArray(data.products))throw new Error('bad');
      if(sCache.size>=24)sCache.delete(sCache.keys().next().value);sCache.set(key,data);
    }
    if(gen!==sGen||!modal)return;
    const core=root.EvolvBarcodeCore,map=L()?.onlineFoods,seen=new Set(online.items.map(f=>f.id));let bad=0;const items=[];
    for(const raw of data.products){const code=String(raw.code||'');if(!/^\d{8,14}$/.test(code))continue;const f=core?.normalizeProduct?.({product:raw},code);if(!f?.name||seen.has(f.id))continue;if((core.missingCritical(f)||[]).length){bad++;continue}seen.add(f.id);try{map?.set(f.id,f)}catch(e){}items.push(f)}
    online={q,page,state:'done',items:append?online.items.concat(items):items,total:Math.max(0,Number(data.count)||0),incomplete:(append?online.incomplete:0)+bad};
  }catch(e){if(gen===sGen)online={q,page,state:'error',msg:'Produktsökningen gick inte att nå. Dina sparade matvaror fungerar ändå. Försök igen om en stund.',items:append?online.items:[],total:0}}
  finally{clearTimeout(timer);if(gen===sGen){sCtrl=null;if(modal&&ctx.view==='search'&&ctx.q.trim()===q)renderSearch()}}
}

/* ---------- detail / forms ---------- */
let sel=null;
function detail(id){
  const f=findFood(id);if(!f)return;sel=f;stopOnline();
  const q=n0(f.servingSize)||100,unit=f.servingUnit||'g',fav=favIds().includes(f.id),dens=n0(f.densityGPerMl);
  const units=f.noUnit?'<span class="e33-unit">portion</span>':'<select id="e33Unit" aria-label="Enhet">'+['g','ml'].map(u=>'<option'+(u===unit?' selected':'')+((u!==unit&&!dens)?' disabled':'')+'>'+u+'</option>').join('')+'</select>';
  body.innerHTML='<div class="e33-detail"><div class="e33-dhead"><button type="button" class="e33-icbtn" data-act="back" aria-label="Tillbaka">'+ic('back')+'</button><div><h3>'+esc(f.name)+'</h3>'+(f.brand?'<small>'+esc(f.brand)+'</small>':'')+'</div><button type="button" class="e33-heart'+(fav?' on':'')+'" data-act="fav" data-fid="'+esc(f.id)+'" aria-pressed="'+fav+'" aria-label="Favorit">'+ic('heart')+'</button></div>'
   +'<label class="e33-field"><span>Mängd</span><span class="e33-qty"><button type="button" data-act="step" data-d="-1" aria-label="Minska">−</button><input id="e33Qty" inputmode="decimal" enterkeyhint="done" value="'+(f.noUnit?1:nf(q,1).replace(/\s/g,''))+'" aria-label="Mängd">'+units+'<button type="button" data-act="step" data-d="1" aria-label="Öka">+</button></span></label>'
   +'<div class="e33-macros" id="e33Mac"></div>'
   +'<button type="button" class="e33-cta" data-act="add-detail">Lägg till i '+slotLow()+'</button>'
   +(f.source==='OPEN_FOOD_FACTS'||f.scanned?'<p class="e33-source">Produktdata från Open Food Facts. Kontrollera mot förpackningen.</p>':'')+'</div>';
  body.scrollTop=0;sheet.classList.remove('is-search');ctx.view='detail';recalc();
}
function qtyValue(){const raw=String(doc.getElementById('e33Qty')?.value||'').replace(',','.');const v=Number(raw);return Number.isFinite(v)?v:NaN}
function realQty(){const v=qtyValue();if(!sel)return NaN;return sel.noUnit?v*sel.servingSize:v}
function recalc(){
  const el=doc.getElementById('e33Mac');if(!el||!sel)return;const q=realQty(),unit=doc.getElementById('e33Unit')?.value||sel.servingUnit;
  const n=q>0?calc(sel,q,unit):null;
  const t=(k,l,v,u)=>'<div class="'+k+'"><span>'+l+'</span><b>'+(n?nf(v,k==='k'?0:1):'–')+'<small> '+u+'</small></b></div>';
  el.innerHTML=t('k','Energi',n?.cal,'kcal')+t('p','Protein',n?.p,'g')+t('c','Kolhydrater',n?.c,'g')+t('f','Fett',n?.f,'g');
}
function formShell(title,inner,cta,act){
  body.innerHTML='<div class="e33-detail"><div class="e33-dhead"><button type="button" class="e33-icbtn" data-act="back" aria-label="Tillbaka">'+ic('back')+'</button><div><h3>'+title+'</h3></div><span></span></div>'+inner+'<p class="e33-err" id="e33Err" role="alert"></p><button type="button" class="e33-cta" data-act="'+act+'">'+cta+'</button></div>';
  body.scrollTop=0;sheet.classList.remove('is-search');ctx.view='form';
  setTimeout(()=>body.querySelector('input')?.focus({preventScroll:true}),60);
}
const fld=(id,label,attrs)=>'<label class="e33-field"><span>'+label+'</span><input id="'+id+'" '+(attrs||'')+'></label>';
function quickForm(){formShell('Snabbregistrera kcal',fld('e33QName','Namn (valfritt)','autocomplete="off" placeholder="Snabbregistrering" enterkeyhint="next"')+'<div class="e33-grid">'+fld('e33QCal','Kalorier (kcal)','inputmode="numeric" enterkeyhint="next"')+fld('e33QP','Protein (g)','inputmode="decimal" placeholder="Valfritt"')+fld('e33QC','Kolhydrater (g)','inputmode="decimal" placeholder="Valfritt"')+fld('e33QF','Fett (g)','inputmode="decimal" placeholder="Valfritt"')+'</div>','Lägg till i '+slotLow(),'save-quick')}
function createForm(){formShell('Skapa matvara',fld('e33CName','Namn','autocomplete="off" enterkeyhint="next"')+fld('e33CBrand','Varumärke (valfritt)','autocomplete="off"')+'<div class="e33-grid">'+fld('e33CSize','Portion','inputmode="decimal" value="100"')+'<label class="e33-field"><span>Enhet</span><select id="e33CUnit"><option>g</option><option>ml</option></select></label>'+fld('e33CCal','Kalorier per portion','inputmode="numeric"')+fld('e33CP','Protein (g)','inputmode="decimal"')+fld('e33CC','Kolhydrater (g)','inputmode="decimal"')+fld('e33CF','Fett (g)','inputmode="decimal"')+'</div>','Spara matvara','save-create')}
function saveMealForm(){
  const xs=(S().meals||[]).filter(x=>x&&(x.date||iso())===ctx.date&&canon(x.m)===ctx.meal);
  formShell('Spara som måltid','<p class="e33-hint">'+xs.length+(xs.length===1?' matvara':' matvaror')+' från '+slotLow()+': '+esc(xs.map(x=>x.n).join(', '))+'</p>'+fld('e33MName','Namn på måltiden','autocomplete="off" value="Min '+slotLow()+'"'),'Spara måltid','save-meal');
}
const val=id=>{const v=String(doc.getElementById(id)?.value||'').trim().replace(',','.');return v===''?null:Number(v)};
function err(msg){const e=doc.getElementById('e33Err');if(e){e.textContent=msg;e.classList.remove('shake');void e.offsetWidth;e.classList.add('shake')}}

/* ---------- menu ---------- */
function menuItems(){
  const hasItems=(S().meals||[]).some(x=>x&&(x.date||iso())===ctx.date&&canon(x.m)===ctx.meal);
  const out=[['quick','bolt','Snabbregistrera kcal'],['create','plus','Skapa matvara']];
  if(hasItems)out.push(['savemeal','list','Spara som måltid']);
  out.push(null);
  if(fn('openBarcodeScanner'))out.push(['scan','barcode','Skanna streckkod']);
  if(fn('openFoodPhoto'))out.push(['photo','camera','Fota måltiden']);
  if(fn('openPantryAI'))out.push(['pantry','pot','Laga från kylskåpet']);
  if(fn('v30Recipes')||fn('openRecipes'))out.push(['recipes','book','Recept']);
  if(fn('openShoppingList'))out.push(['shopping','cart','Inköpslista']);
  return out;
}
function toggleMenu(force){
  let m=sheet.querySelector('.e33-menu');const btn=sheet.querySelector('[data-act=menu]');
  if(m||force===false){m?.remove();btn?.setAttribute('aria-expanded','false');return}
  m=doc.createElement('div');m.className='e33-menu';m.setAttribute('role','menu');
  m.innerHTML=menuItems().map(x=>x?'<button type="button" role="menuitem" data-act="'+x[0]+'">'+ic(x[1])+'<span>'+x[2]+'</span></button>':'<hr>').join('');
  sheet.append(m);btn?.setAttribute('aria-expanded','true');m.querySelector('button')?.focus({preventScroll:true});
}

/* ---------- open / close ---------- */
let vvBound=false;
function fitViewport(){
  if(!modal)return;const vv=root.visualViewport;
  if(vv){modal.style.setProperty('--e33-h',vv.height+'px');modal.style.setProperty('--e33-top',vv.offsetTop+'px')}
}
function open(meal,date){
  try{root.v41Close&&doc.querySelectorAll('.v41-modal').forEach(x=>x.remove())}catch(e){}
  closeNow();
  const today=iso();
  ctx={meal:canon(meal),date:/^\d{4}-\d{2}-\d{2}$/.test(String(date||''))&&date<=today?date:today,tab:'recent',view:'browse',q:'',added:0};
  cache.clear();online={q:'',page:1,state:'idle',items:[],total:0,incomplete:0};
  modal=doc.createElement('div');modal.className='e33-modal';modal.setAttribute('role','dialog');modal.setAttribute('aria-modal','true');modal.setAttribute('aria-label','Lägg till i '+slotLow());
  modal.innerHTML='<div class="e33-sheet">'+shellHTML()+'</div>';
  doc.body.append(modal);doc.documentElement.classList.add('e33-open');
  sheet=modal.querySelector('.e33-sheet');body=modal.querySelector('#e33Body');input=modal.querySelector('#e33Q');
  paint();fitViewport();
  if(!vvBound&&root.visualViewport){vvBound=true;root.visualViewport.addEventListener('resize',fitViewport);root.visualViewport.addEventListener('scroll',fitViewport)}
  requestAnimationFrame(()=>modal?.classList.add('open'));
  wire();
}
function closeNow(){if(!modal)return;stopOnline();modal.remove();modal=sheet=body=input=null;doc.documentElement.classList.remove('e33-open')}
function close(){
  if(!modal)return;const m=modal,added=ctx.added;stopOnline();modal=sheet=body=input=null;doc.documentElement.classList.remove('e33-open');
  m.classList.remove('open');m.classList.add('closing');setTimeout(()=>m.remove(),200);
  if(added){try{const s=doc.querySelector('.screen.active')?.id;if(s==='dashboard'||s==='nutrition')root.go?.(s)}catch(e){}}
}
function leaveTo(run){const f=run;close();setTimeout(()=>{try{f()}catch(e){console.warn('logger-v330',e)}},210)}
function flash(btn){if(!btn)return;btn.classList.add('done');haptic();setTimeout(()=>btn.classList.remove('done'),1100)}
function refreshIntake(){const c=body?.querySelector('.e33-intake');if(c){const t=doc.createElement('div');t.innerHTML=intakeCard();c.replaceWith(t.firstChild)}}

function wire(){
  input.addEventListener('focus',()=>{if(ctx.view==='browse'){ctx.view='search';paint()}});
  input.addEventListener('input',()=>{
    ctx.q=input.value;if(ctx.view!=='search'){ctx.view='search';sheet.classList.add('is-search')}
    stopOnline();const q=ctx.q.trim();
    if(q.length>=3){online={q,page:1,state:'loading',items:[],total:0,incomplete:0};sTimer=setTimeout(()=>searchOnline(1),650)}else online={q:'',page:1,state:'idle',items:[],total:0,incomplete:0};
    renderSearch();
  });
  input.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();if(ctx.q.trim().length>=2)searchOnline(1);input.blur()}});
  modal.addEventListener('click',onClick);
  modal.addEventListener('input',e=>{if(e.target.id==='e33Qty'||e.target.id==='e33Unit')recalc()});
  modal.addEventListener('change',e=>{if(e.target.id==='e33Unit')recalc()});
}
function cancelSearch(){stopOnline();ctx.q='';ctx.view='browse';if(input){input.value='';input.blur()}paint();body.scrollTop=0}
function onClick(e){
  const tab=e.target.closest('[data-tab]');
  if(tab){ctx.tab=tab.dataset.tab;body.querySelectorAll('[data-tab]').forEach(b=>{const o=b===tab;b.classList.toggle('on',o);b.setAttribute('aria-selected',o)});body.querySelector('.e33-list').innerHTML=listHTML();return}
  const t=e.target.closest('[data-act]');
  if(!t){if(sheet.querySelector('.e33-menu')&&!e.target.closest('.e33-menu'))toggleMenu(false);return}
  const act=t.dataset.act,rowEl=t.closest('.e33-row'),id=rowEl?.dataset.id||t.dataset.fid;
  if(act!=='menu'&&sheet.querySelector('.e33-menu'))toggleMenu(false);
  switch(act){
    case 'close':close();break;
    case 'menu':toggleMenu();break;
    case 'cancel':cancelSearch();break;
    case 'back':ctx.view=ctx.q.trim()?'search':'browse';sel=null;paint();break;
    case 'scan':{const meal=ctx.meal;leaveTo(()=>root.openBarcodeScanner(meal));break}
    case 'photo':{const meal=ctx.meal;leaveTo(()=>root.EvolvTestVersion===57?root.openFoodPhoto(meal):root.openFoodPhoto());break}
    case 'pantry':leaveTo(()=>root.openPantryAI());break;
    case 'recipes':leaveTo(()=>(fn('v30Recipes')||root.openRecipes)());break;
    case 'shopping':leaveTo(()=>root.openShoppingList());break;
    case 'quick':quickForm();break;
    case 'create':createForm();break;
    case 'savemeal':saveMealForm();break;
    case 'more':searchOnline(online.page+1,true);break;
    case 'detail':detail(id);break;
    case 'fav':{
      const f=findFood(id);if(!f)break;try{L()?.retainProduct?.(f)}catch(err){}
      const ids=favIds().slice(),i=ids.indexOf(id);if(i>=0)ids.splice(i,1);else ids.unshift(id);patch('favoriteFoodIds',ids,'nutrition:favorite');
      const onNow=ids.includes(id);modal.querySelectorAll('.e33-heart').forEach(b=>{const rid=b.closest('.e33-row')?.dataset.id||b.dataset.fid;if(rid===id){b.classList.toggle('on',onNow);b.setAttribute('aria-pressed',onNow);b.setAttribute('aria-label',onNow?'Ta bort från favoriter':'Spara som favorit')}});
      haptic();if(ctx.view==='browse'&&ctx.tab==='favorites')body.querySelector('.e33-list').innerHTML=listHTML();
      toast(onNow?(f.name+' sparad som favorit'):(f.name+' borttagen från favoriter'));break}
    case 'add':{
      const f=findFood(id);if(!f)break;
      try{const en=commit(f,n0(f.servingSize)||100,f.servingUnit);flash(t);refreshIntake();toast(en.n+' tillagd i '+slotLow())}catch(err){toast('Kunde inte spara. Försök igen.')}
      break}
    case 'add-detail':{
      const q=realQty();if(!(q>0)){toast('Ange en mängd större än noll.');break}
      try{const en=commit(sel,q,doc.getElementById('e33Unit')?.value||sel.servingUnit);toast(en.n+' tillagd i '+slotLow());haptic();ctx.view=ctx.q.trim()?'search':'browse';paint()}catch(err){toast('Kunde inte spara. Försök igen.')}
      break}
    case 'step':{const inp=doc.getElementById('e33Qty');if(!inp||!sel)break;const step=sel.noUnit?0.5:(sel.servingUnit==='ml'||(doc.getElementById('e33Unit')?.value==='ml')?25:10);const v=Math.max(sel.noUnit?.5:1,(qtyValue()||0)+step*Number(t.dataset.d));inp.value=String(Math.round(v*10)/10);recalc();break}
    case 'yday':{
      const y=new Date(ctx.date+'T12:00:00');y.setDate(y.getDate()-1);const yd=iso(y),meals=S().meals||[];
      const copied=new Set(meals.filter(x=>x&&x.date===ctx.date&&x.copiedFrom).map(x=>x.copiedFrom));
      const entries=meals.filter(x=>x&&x.date===yd&&canon(x.m)===ctx.meal&&!copied.has(x.id)).map(x=>({...x,id:undefined,date:ctx.date,m:ctx.meal,copiedFrom:x.id}));
      if(entries.length&&addMany(entries)){toast('Gårdagens '+slotLow()+' tillagd');haptic();repaintKeep()}break}
    case 'saved':{
      const m=savedMeals()[Number(rowEl?.dataset.saved)];if(!m)break;
      const entries=(m.foods||[]).map(x=>({...x,id:undefined,date:ctx.date,m:ctx.meal,copiedFrom:undefined}));
      if(entries.length&&addMany(entries)){flash(t);refreshIntake();toast(m.name+' tillagd i '+slotLow())}break}
    case 'save-quick':{
      const cal=val('e33QCal'),p=val('e33QP'),c=val('e33QC'),f=val('e33QF');
      if(!(cal>0&&cal<10000)){err('Ange kalorier, till exempel 450.');break}
      if([p,c,f].some(v=>v!==null&&!(v>=0&&v<1000))){err('Makron måste vara 0 eller mer.');break}
      const name=String(doc.getElementById('e33QName')?.value||'').trim()||'Snabbregistrering';
      const entry={n:name,m:ctx.meal,cal:Math.round(cal),p:p||0,c:c||0,f:f||0,date:ctx.date};
      if(addMany([entry])){toast(name+' tillagd i '+slotLow());haptic();ctx.view='browse';paint()}else err('Kunde inte spara. Försök igen.');break}
    case 'save-create':{
      const name=String(doc.getElementById('e33CName')?.value||'').trim(),size=val('e33CSize'),cal=val('e33CCal');
      if(!name){err('Ge matvaran ett namn.');break}if(!(size>0)){err('Ange portionsstorlek större än noll.');break}if(!(cal>=0)||cal===null){err('Ange kalorier per portion.');break}
      const k=100/size,f={id:'custom-'+Date.now(),name,en:name,brand:String(doc.getElementById('e33CBrand')?.value||'').trim(),caloriesPer100g:cal*k,proteinPer100g:(val('e33CP')||0)*k,carbsPer100g:(val('e33CC')||0)*k,fatPer100g:(val('e33CF')||0)*k,servingSize:size,servingUnit:doc.getElementById('e33CUnit')?.value||'g'};
      const list=[f].concat(Array.isArray(S().customFoods)?S().customFoods:[]);patch('customFoods',list,'nutrition:custom-food');cache.set(f.id,f);
      toast(name+' sparad');detail(f.id);break}
    case 'save-meal':{
      const name=String(doc.getElementById('e33MName')?.value||'').trim();if(!name){err('Ge måltiden ett namn.');break}
      const xs=(S().meals||[]).filter(x=>x&&(x.date||iso())===ctx.date&&canon(x.m)===ctx.meal);if(!xs.length){err('Logga mat i '+slotLow()+' först.');break}
      patch('savedMeals',[{id:'meal-'+Date.now(),name,foods:xs.map(x=>({...x}))}].concat(savedMeals()),'nutrition:saved-meal');
      toast(name+' sparad');ctx.view='browse';ctx.tab='saved';paint();break}
  }
}
doc.addEventListener('keydown',e=>{if(!modal)return;if(e.key==='Escape'){e.preventDefault();if(sheet.querySelector('.e33-menu'))toggleMenu(false);else if(ctx.view==='search')cancelSearch();else if(ctx.view==='detail'||ctx.view==='form'){ctx.view='browse';paint()}else close()}});

/* ---------- hook the existing entry points (dark mode only) ---------- */
function hook(){
  const o38=root.v38OpenFood;
  if(typeof o38==='function'&&!o38.__e33){const w=function(meal,index,value){if(!on()||Number.isInteger(index))return o38.apply(this,arguments);open(meal,value)};w.__e33=1;root.v38OpenFood=w}
  const o30=root.v30OpenMeal;
  if(typeof o30==='function'&&!o30.__e33){const w=function(meal){if(!on())return o30.apply(this,arguments);open(meal,root.EvolvHomeDate?.get?.())};w.__e33=1;root.v30OpenMeal=w}
  const o41=root.v41Open;
  if(typeof o41==='function'&&!o41.__e33){const w=function(meal,date){if(!on())return o41.apply(this,arguments);open(meal,date)};w.__e33=1;root.v41Open=w}
}

/* ---------- Hem: "Mer mat" row (features from the old Kost tab) ---------- */
let tools=null;
function toolsRow(){
  const dash=doc.getElementById('dashboard');if(!dash||!on())return;
  if(!dash.querySelector('#e3Meals'))return;
  const items=[['recipes','book','Recept',fn('v30Recipes')||fn('openRecipes')],['shopping','cart','Inköpslista',fn('openShoppingList')],['pantry','pot','Kylskåpet',fn('openPantryAI')]].filter(x=>x[3]);
  if(!items.length)return;
  if(!tools){tools=doc.createElement('section');tools.id='e33Tools';tools.className='e33-tools';tools.setAttribute('aria-label','Mer mat');
    tools.innerHTML=items.map(x=>'<button type="button" data-tool="'+x[0]+'">'+ic(x[1])+'<span>'+x[2]+'</span></button>').join('');
    tools.addEventListener('click',e=>{const b=e.target.closest('[data-tool]');if(!b)return;const k=b.dataset.tool;try{if(k==='recipes')(fn('v30Recipes')||root.openRecipes)();else if(k==='shopping')root.openShoppingList();else root.openPantryAI()}catch(err){console.warn(err)}})}
  if(tools.parentNode!==dash)dash.append(tools);
}
let q=false;function sched(){if(q)return;q=true;requestAnimationFrame(()=>{q=false;try{hook();toolsRow()}catch(e){console.warn('logger-v330',e)}})}
function start(){
  hook();toolsRow();
  const dash=doc.getElementById('dashboard');if(dash)new MutationObserver(sched).observe(dash,{childList:true});
  new MutationObserver(sched).observe(doc.documentElement,{attributes:true,attributeFilter:['class']});
  setInterval(sched,1500);
}
if(doc.readyState==='loading')doc.addEventListener('DOMContentLoaded',start);else start();
root.EvolvLoggerV330=Object.freeze({version:330,open,close,recentFoods});
})(window);
