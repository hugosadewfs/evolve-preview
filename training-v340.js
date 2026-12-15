/* Evolve Träning v340 – Hevy-style training in the v3 design (dark mode only, html.ev3).
 * - Start screen inside #training (old Träning modules stay in the DOM but are hidden in dark mode, like Hem/Framsteg).
 * - Full-screen pages: active workout (inline SET | FÖRRA | KG | REPS | ✓ table + custom keypad, rest timer), exercise picker,
 *   routine builder, explore programs + "Kända upplägg" (training-data-v340.js), program/pass detail, finish summary,
 *   history, log detail, records and an in-app technique guide (ExerciseDB, attribution kept).
 * - Data: uses the store API only (Evolv.store.training: saveDraft, finishDraft, saveTemplate, removeTemplate, removeLog, records),
 *   so workoutLogs / savedWorkoutTemplates / workoutDraft keep their shape and Hem, Framsteg and Återhämtning keep working.
 *   Extra fields: draft {t4, startedAt, routineId}, set {tr (target reps), kgIn, repsIn}, exercise {rest, note, targetReps},
 *   log {durationSec, note, volume}. Old data needs no migration: missing fields fall back to the old values.
 * Never touches purchase logic. All text Swedish. See DESIGN-RULES.md §13–15.
 */
(function(root){
'use strict';
if(root.EvolvTrainingV340)return;
const doc=root.document;
const release=doc.querySelector('meta[name="evolv-release"]')?.content;
{const l=doc.createElement('link');l.rel='stylesheet';l.id='evTrainingV340';l.href='training-v340.css'+(release?'?release='+release:'');doc.head.append(l)}

/* ---------- helpers ---------- */
const D=()=>root.EvolvTrainingData;
const store=()=>root.Evolv&&root.Evolv.store;
const st=()=>{try{return store()?.get()||{}}catch(e){return{}}};
const TR=()=>store()?.training;
const on=()=>doc.documentElement.classList.contains('ev3');
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const reduce=()=>root.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
function haptic(kind){try{const H=root.Capacitor?.Plugins?.Haptics;if(H){if(kind==='sel'&&H.selectionChanged){H.selectionChanged();return}if(kind==='ok'&&H.notification){H.notification({type:'SUCCESS'});return}H.impact?.({style:kind==='heavy'?'MEDIUM':'LIGHT'});return}root.navigator?.vibrate?.(kind==='sel'?6:kind==='heavy'?[60,40,60]:10)}catch(e){}}
const uid=()=>'t4-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8);
const clone=o=>JSON.parse(JSON.stringify(o));
const num=v=>{const n=Number(String(v==null?'':v).replace(',','.'));return Number.isFinite(n)?n:0};
const fmtKg=n=>{n=Math.round(num(n)*100)/100;return String(n).replace('.',',')};
const fmtInt=n=>Math.round(num(n)).toLocaleString('sv-SE').replace(/\u00a0/g,' ');
const clock=sec=>{sec=Math.max(0,Math.floor(sec));const h=Math.floor(sec/3600),m=Math.floor(sec%3600/60),s=sec%60;return h?h+':'+String(m).padStart(2,'0')+':'+String(s).padStart(2,'0'):m+':'+String(s).padStart(2,'0')};
const dur=sec=>{if(!(sec>0))return '–';const m=Math.round(sec/60);if(m<60)return m+' min';return Math.floor(m/60)+' h '+String(m%60).padStart(2,'0')+' min'};
const iso=d=>{const x=new Date(d);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0')};
const MONTHS=['jan','feb','mars','apr','maj','juni','juli','aug','sep','okt','nov','dec'];
const WD=['söndag','måndag','tisdag','onsdag','torsdag','fredag','lördag'];
function rel(dateStr){if(!dateStr)return '';const d=new Date(dateStr+'T12:00:00');const t=new Date();t.setHours(12,0,0,0);const diff=Math.round((t-d)/864e5);if(diff===0)return 'idag';if(diff===1)return 'igår';if(diff>1&&diff<7)return WD[d.getDay()];return d.getDate()+' '+MONTHS[d.getMonth()]+(d.getFullYear()!==t.getFullYear()?' '+d.getFullYear():'')}
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();

/* ---------- icons: 24 px grid, 1.8 stroke ---------- */
const I={
 plus:'<path d="M12 5v14M5 12h14"/>',minus:'<path d="M5 12h14"/>',back:'<path d="m15 6-6 6 6 6"/>',chev:'<path d="m9 6 6 6-6 6"/>',down:'<path d="m6 9 6 6 6-6"/>',x:'<path d="M7 7l10 10M17 7 7 17"/>',
 more:'<circle cx="5.5" cy="12" r="1.2" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none"/><circle cx="18.5" cy="12" r="1.2" fill="currentColor" stroke="none"/>',
 search:'<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>',check:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',clock:'<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
 note:'<path d="M5 4.5h10l4 4V19a.5.5 0 0 1-.5.5h-13a.5.5 0 0 1-.5-.5z"/><path d="M8.5 11h7M8.5 14.5h5"/>',info:'<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.8v.2"/>',
 trash:'<path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12"/>',up:'<path d="m6 15 6-6 6 6"/>',swap:'<path d="M7 7h11l-3-3M17 17H6l3 3"/>',edit:'<path d="M5 19h4L19 9l-4-4L5 15z"/><path d="m13.5 6.5 4 4"/>',
 play:'<path d="M8 5.5v13l10-6.5z"/>',history:'<path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.5"/><path d="M4 4.5v4h4M12 8v4.5l3 1.8"/>',
 trophy:'<path d="M8 4.5h8v5a4 4 0 0 1-8 0z"/><path d="M8 6.5H5v1.5a3 3 0 0 0 3 3M16 6.5h3v1.5a3 3 0 0 1-3 3M12 13.5v3M8.5 19.5h7M9.5 19.5l.5-3h4l.5 3"/>',
 heart:'<path d="M12 19.5s-7-4.3-7-9.4A3.9 3.9 0 0 1 12 8a3.9 3.9 0 0 1 7 2.1c0 5.1-7 9.4-7 9.4z"/><path d="M8.5 12h2l1-1.8 1.5 3.3 1-1.5h1.5"/>',
 compass:'<circle cx="12" cy="12" r="8.5"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',clip:'<rect x="5.5" y="4.5" width="13" height="16" rx="2"/><path d="M9 4.5h6v2.5H9zM9 11.5h6M9 15h4"/>',
 kbd:'<rect x="3.5" y="5" width="17" height="10" rx="2"/><path d="M7 8.5h.01M10 8.5h.01M13 8.5h.01M16 8.5h.01M8 12h8M9 18.5l3 2 3-2"/>',bksp:'<path d="M9 5.5h10a1.5 1.5 0 0 1 1.5 1.5v10a1.5 1.5 0 0 1-1.5 1.5H9L3.5 12z"/><path d="m11.5 9.5 5 5M16.5 9.5l-5 5"/>',
 next:'<path d="M5 12h13M13 6.5l5.5 5.5-5.5 5.5"/>',home:'<path d="M4 11 12 4.5 20 11v8.5H4z"/><path d="M10 19.5v-5h4v5"/>',plane:'<path d="M10.5 4.5c.6-.6 1.9-.6 2.5 0 .4.4.5 1 .5 1.6v4.4l6.5 3.8v2l-6.5-2v3.4l2 1.6v1.5l-3.5-1-3.5 1v-1.5l2-1.6v-3.4l-6.5 2v-2l6.5-3.8V6.1c0-.6.1-1.2.5-1.6z"/>',
 dumbbell:'<rect x="4.8" y="6.5" width="3.6" height="11" rx="1.4"/><rect x="15.6" y="6.5" width="3.6" height="11" rx="1.4"/><path d="M8.4 12h7.2M2.5 9.8v4.4M21.5 9.8v4.4"/>',
 gym:'<path d="M3.5 19.5h17M5 19.5V9l7-4.5L19 9v10.5"/><path d="M8.5 13.5h7M8.5 12v3M15.5 12v3"/>',body:'<circle cx="12" cy="5.5" r="2"/><path d="M6 9.5h12M12 9.5v5M9 21l3-6.5 3 6.5"/>',
 pulse:'<path d="M3.5 12.5h4l2-5 4 10 2.5-5h4.5"/>',level:'<path d="M5 19V14M12 19V9M19 19V5"/>',target:'<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r=".8" fill="currentColor"/>',
 cal:'<rect x="4" y="5.5" width="16" height="14.5" rx="2"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>',link:'<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
 copy:'<rect x="8.5" y="8.5" width="11" height="11" rx="2"/><path d="M15.5 8.5V6a1.5 1.5 0 0 0-1.5-1.5H6A1.5 1.5 0 0 0 4.5 6v8A1.5 1.5 0 0 0 6 15.5h2.5"/>'
};
const ic=(k,c)=>'<svg class="t4-ic '+(c||'')+'" viewBox="0 0 24 24" aria-hidden="true" focusable="false">'+(I[k]||'')+'</svg>';

/* ---------- exercises: names, groups, equipment ---------- */
let libCache=null,libSize=0;
function lib(){const L=root.EvolvExerciseLibrary?.entries||[];const custom=(st().customExercises||[]).filter(x=>typeof x==='string');const size=L.length+custom.length;if(libCache&&libSize===size)return libCache;libSize=size;libCache={map:new Map(),list:[]};for(const e of L){libCache.list.push(e);libCache.map.set(norm(e.name),e);for(const a of e.aliases||[]){const k=norm(a);if(k&&!libCache.map.has(k))libCache.map.set(k,e)}}for(const c of custom){const k=norm(c);if(!libCache.map.has(k)){const e={name:c,aliases:[],group:'Custom'};libCache.list.push(e);libCache.map.set(k,e)}}return libCache}
const entry=name=>lib().map.get(norm(name))||null;
function display(name){const SV=D()?.SV||{};if(SV[name])return SV[name];const e=entry(name);if(e){if(SV[e.name])return SV[e.name];const a=(e.aliases||[]).find(x=>/[åäö]|press|böj|lyft|rodd|curl/i.test(x)&&x!==e.name)||(e.aliases||[]).find(x=>x&&x!==e.name&&!/[a-z][A-Z]/.test(x));if(a&&norm(a)!==norm(e.name))return a}return name}
const EQUIV={'barbell bench press':'bench press','pull up':'pull up','chins pullup':'pull up'};
const exKey=name=>{const k=norm(entry(name)?.name||name);return EQUIV[k]||k};
function groupOf(name){const e=entry(name);if(e)return e.group;const n=String(name);if(/press|fly|push-?up|dip|bröst|bänk/i.test(n))return 'Chest';if(/row|pull|rodd|chins|marklyft|deadlift/i.test(n))return 'Back';if(/squat|lunge|leg|calf|knäböj|ben|vad/i.test(n))return 'Legs';if(/curl/i.test(n))return 'Biceps';return 'Custom'}
const muscleSv=g=>(D()?.MUSCLE||{})[g]||g;
const equipOf=name=>D()?.equipment?.(entry(name)?.name||name)||'Övrigt';
const mono=name=>{const n=display(name).replace(/^[^A-Za-zÅÄÖåäö0-9]+/,'');return esc((n[0]||'?').toLocaleUpperCase('sv-SE'))};
const workoutName=n=>{const s=String(n||'').trim();return !s||/^(workout|träningspass|pass)$/i.test(s)?'Träningspass':s};

/* ---------- history ---------- */
function logs(){const L=Array.isArray(st().workoutLogs)?st().workoutLogs.slice():[];return L.sort((a,b)=>String(b.createdAt||b.date).localeCompare(String(a.createdAt||a.date)))}
const isWork=s=>!s.warmup;
const doneSets=ex=>(ex.sets||[]).filter(s=>(s.done||s.completed)&&num(s.reps)>0);
function logVolume(log){return (log.exercises||[]).reduce((a,e)=>a+(e.sets||[]).filter(s=>(s.done!==false||s.completed)&&!s.warmup).reduce((b,s)=>b+num(s.kg)*num(s.reps),0),0)}
const logSets=log=>(log.exercises||[]).reduce((a,e)=>a+(e.sets||[]).length,0);
function prevSets(name){const k=exKey(name);for(const l of logs()){for(const e of l.exercises||[]){if(exKey(e.name)===k){const s=(e.sets||[]).filter(x=>num(x.reps)>0);if(s.length)return s}}}return null}
function prevFor(prev,sets,i){if(!prev)return null;const s=sets[i];const type=s.warmup?'w':'n';let ord=0;for(let j=0;j<i;j++)if((sets[j].warmup?'w':'n')===type)ord++;const same=prev.filter(x=>(x.warmup?'w':'n')===type);return same[ord]||null}
function recordMap(){const m=new Map();try{for(const r of TR()?.records()||[])m.set(exKey(r.exercise),r)}catch(e){}return m}

/* ---------- small UI kit: toast, dialog, popover ---------- */
let toastEl=null,toastT=0;
function toast(msg){if(!toastEl){toastEl=doc.createElement('div');toastEl.className='t4-toast';toastEl.setAttribute('role','status');toastEl.setAttribute('aria-live','polite');doc.body.append(toastEl)}toastEl.textContent=msg;requestAnimationFrame(()=>toastEl.classList.add('open'));clearTimeout(toastT);toastT=setTimeout(()=>toastEl.classList.remove('open'),2200)}
function dialog(o){return new Promise(res=>{const w=doc.createElement('div');w.className='t4-dialog';w.setAttribute('role','alertdialog');w.setAttribute('aria-modal','true');
 w.innerHTML='<div class="t4-dialog-box"><h3>'+esc(o.title)+'</h3>'+(o.text?'<p>'+esc(o.text)+'</p>':'')+(o.input!==undefined?'<input type="text" maxlength="80" enterkeyhint="done" autocomplete="off" value="'+esc(o.input)+'" placeholder="'+esc(o.placeholder||'')+'">':'')+'<div class="acts"><button type="button" class="t4-btn block '+(o.danger?'danger':'primary')+'" data-v="ok">'+esc(o.ok||'OK')+'</button>'+(o.alt?'<button type="button" class="t4-btn block" data-v="alt">'+esc(o.alt)+'</button>':'')+'<button type="button" class="t4-link mu" data-v="no">'+esc(o.cancel||'Avbryt')+'</button></div></div>';
 doc.body.append(w);requestAnimationFrame(()=>w.classList.add('open'));const inp=w.querySelector('input');if(inp)setTimeout(()=>{inp.focus();inp.select()},60);
 const done=v=>{w.classList.remove('open');setTimeout(()=>w.remove(),180);res(v)};
 w.addEventListener('click',e=>{const b=e.target.closest('[data-v]');if(b){const v=b.dataset.v;done(v==='ok'?(inp?inp.value.trim():true):v==='alt'?'alt':(inp?null:false));return}if(e.target===w)done(inp?null:false)});
 inp?.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();done(inp.value.trim())}});
})}
let popEl=null;
function closePop(){if(!popEl)return;const p=popEl;popEl=null;p.back.remove();p.classList.remove('open');setTimeout(()=>p.remove(),150)}
function pop(anchor,items,onPick,head){closePop();const back=doc.createElement('div');back.className='t4-pop-back';const p=doc.createElement('div');p.className='t4-pop';p.setAttribute('role','menu');p.back=back;
 p.innerHTML=(head?'<div class="t4-pop-h">'+esc(head)+'</div>':'')+items.map((it,i)=>it.sep?'<div class="t4-msep"></div>':it.head?'<div class="t4-pop-h">'+esc(it.head)+'</div>':it.chips?'<div class="t4-mchips">'+it.chips.map(c=>'<button type="button" data-c="'+esc(c.v)+'" class="'+(c.on?'on':'')+'">'+esc(c.l)+'</button>').join('')+'</div>':'<button type="button" role="menuitem" class="t4-mi '+(it.danger?'danger ':'')+(it.on?'on':'')+'" data-i="'+i+'">'+(it.sym!=null?'<span class="sym '+(it.symc||'')+'">'+esc(it.sym)+'</span>':it.icon?ic(it.icon,'sm'):'')+'<span>'+esc(it.label)+'</span>'+(it.on?'<span class="ok">'+ic('check','sm')+'</span>':'')+'</button>').join('');
 doc.body.append(back,p);popEl=p;
 const r=anchor.getBoundingClientRect(),pw=p.offsetWidth,ph=p.offsetHeight,vw=root.innerWidth,vh=root.innerHeight;let x=Math.min(Math.max(12,r.left),vw-pw-12),y=r.bottom+6;if(y+ph>vh-12){y=Math.max(12,r.top-ph-6);p.style.transformOrigin='bottom left'}p.style.left=x+'px';p.style.top=y+'px';
 requestAnimationFrame(()=>p.classList.add('open'));
 back.addEventListener('click',closePop);back.addEventListener('touchmove',e=>e.preventDefault(),{passive:false});
 p.addEventListener('click',e=>{const c=e.target.closest('[data-c]');if(c){haptic('sel');closePop();onPick({chip:c.dataset.c});return}const b=e.target.closest('[data-i]');if(!b)return;haptic('sel');closePop();onPick(items[+b.dataset.i])});
}

/* ---------- page stack ---------- */
const pages=[];
function page(cls,html,opts){const el=doc.createElement('div');el.className='t4-page '+(cls||'')+(opts?.up?' up':'');el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.innerHTML=html;el.style.zIndex=String(80+pages.length);doc.body.append(el);pages.push(el);doc.documentElement.classList.add('t4-open');requestAnimationFrame(()=>requestAnimationFrame(()=>el.classList.add('open')));if(opts?.label)el.setAttribute('aria-label',opts.label);return el}
function closePage(el,instant){el=el||pages[pages.length-1];if(!el)return;const i=pages.indexOf(el);if(i>=0)pages.splice(i,1);closePop();if(el.__onclose)try{el.__onclose()}catch(e){}if(instant||reduce())el.remove();else{el.classList.remove('open');setTimeout(()=>el.remove(),240)}if(!pages.length){doc.documentElement.classList.remove('t4-open');sched()}}
function closeAll(){while(pages.length)closePage(pages[pages.length-1],true)}
const bar=(left,mid,right)=>'<header class="t4-bar">'+(left||'<span></span>')+'<div class="t4-bar-mid">'+(mid||'')+'</div>'+(right||'<span></span>')+'</header>';
const backBtn=label=>'<button type="button" class="t4-back" data-a="back">'+ic('back')+esc(label||'Tillbaka')+'</button>';
doc.addEventListener('keydown',e=>{if(e.key!=='Escape')return;if(popEl){closePop();return}if(doc.querySelector('.t4-dialog'))return;const top=pages[pages.length-1];if(!top)return;if(top.classList.contains('t4-workout')){if(K){closeKp();return}minimize();return}closePage(top)});

/* ================= ACTIVE WORKOUT ================= */
let W=null,K=null,R=null,WP=null,tickT=0,saveT=0,PREV=new Map(),REC=new Map(),openNotes=new Set();
const live=d=>!!(d&&d.active&&Array.isArray(d.exercises));
function persist(now){clearTimeout(saveT);const run=()=>{try{if(W)TR()?.saveDraft(W)}catch(e){console.warn('training-v340 save',e)}};if(now)run();else saveT=setTimeout(run,300)}
function mkSet(s,tr){return{kg:0,reps:0,rir:2,failure:false,warmup:!!(s&&s.warmup),done:false,completed:false,tr:(s&&s.tr!=null?s.tr:tr)||'',kgIn:false,repsIn:false}}
function mkExercise(e){const tr=e.targetReps||'';const sets=(Array.isArray(e.sets)&&e.sets.length?e.sets:[{},{},{}]).map(s=>mkSet(s,tr));return{name:e.name,rest:e.rest==null?90:e.rest,note:e.note||'',targetReps:tr,sets}}
const kgIn=s=>s.kgIn!=null?!!s.kgIn:num(s.kg)>0;
const repsIn=s=>s.repsIn!=null?!!s.repsIn:num(s.reps)>0;
async function startWorkout(src){
  const cur=st().workoutDraft;
  if(live(cur)&&(cur.exercises||[]).length){const v=await dialog({title:'Du har ett pågående pass',text:'Vill du fortsätta det eller slänga det och starta ett nytt?',ok:'Fortsätt pågående pass',alt:'Släng och starta nytt',cancel:'Avbryt'});if(v===true){openWorkout();return}if(v!=='alt')return}
  W={sessionId:uid(),name:workoutName(src?.name),active:true,t4:1,startedAt:Date.now(),routineId:src?.routineId||null,exercises:(src?.exercises||[]).map(mkExercise)};
  persist(true);closeAll();openWorkout();
}
function totals(){let vol=0,sets=0;for(const e of W.exercises)for(const s of e.sets)if(s.done){sets++;if(!s.warmup)vol+=num(s.kg)*num(s.reps)}return{vol,sets}}
function elapsed(){return W&&W.startedAt?(Date.now()-W.startedAt)/1000:0}
function openWorkout(){
  const d=st().workoutDraft;if(!live(d)&&!W)return;
  if(!W||W.sessionId!==d?.sessionId)W=clone(d);
  if(!W.startedAt){W.startedAt=Date.now();W.t4=1;persist(true)}
  W.exercises.forEach(e=>{if(e.rest==null)e.rest=90});
  PREV=new Map();W.exercises.forEach(e=>PREV.set(e.name,prevSets(e.name)));REC=recordMap();
  if(WP&&doc.body.contains(WP)){renderWorkout();return}
  WP=page('t4-workout up',bar('<button type="button" class="t4-ib" data-a="min" aria-label="Minimera passet">'+ic('down')+'</button>','<b>Pågående pass</b><span class="t4-clock" id="t4Clock">0:00</span>','<button type="button" class="t4-btn primary sm" data-a="finish">Avsluta</button>')+'<div class="t4-scroll" id="t4WBody"></div><div class="t4-dock" id="t4Dock"></div>',{up:true,label:'Pågående pass'});
  WP.__onclose=()=>{persist(true);K=null;WP=null;clearInterval(tickT);tickT=0;sched()};
  WP.addEventListener('click',onWorkoutClick);
  WP.addEventListener('input',e=>{const t=e.target.closest('.t4-note');if(!t)return;const ex=W.exercises[+t.dataset.ei];if(ex){ex.note=t.value.slice(0,300);persist()}});
  renderWorkout();startTick();
}
function minimize(){if(WP)closePage(WP)}
function setLabel(sets,i){const s=sets[i];if(s.warmup)return 'U';if(s.failure)return 'F';let n=0;for(let j=0;j<=i;j++)if(!sets[j].warmup)n++;return String(n)}
function cellHTML(ei,si,f){const s=W.exercises[ei].sets[si];const focus=K&&K.ei===ei&&K.si===si&&K.f===f;const has=f==='kg'?kgIn(s):repsIn(s);let inner;
  if(focus&&!K.fresh)inner='<span class="v">'+esc(K.buf)+'</span>';
  else if(has)inner='<span class="v">'+(f==='kg'?fmtKg(s.kg):String(Math.round(num(s.reps))))+'</span>';
  else{const p=prevFor(PREV.get(W.exercises[ei].name),W.exercises[ei].sets,si);const ph=f==='kg'?(p&&num(p.kg)>0?fmtKg(p.kg):''):(p?String(Math.round(num(p.reps))):(s.tr||''));inner=ph?'<span class="ph">'+esc(ph)+'</span>':(focus?'<span class="v"></span>':'<span class="ph">–</span>')}
  return '<button type="button" class="t4-cell'+(focus?' focus'+(K.fresh?' fresh':''):'')+'" data-a="cell" data-f="'+f+'" aria-label="'+(f==='kg'?'Vikt i kg':'Repetitioner')+', set '+(si+1)+'">'+inner+'</button>'}
function rowHTML(ei,si){const ex=W.exercises[ei],s=ex.sets[si],p=prevFor(PREV.get(ex.name),ex.sets,si);const lbl=setLabel(ex.sets,si);
  const rec=REC.get(exKey(ex.name));const pr=s.done&&!s.warmup&&num(s.reps)>0&&(!rec||num(s.kg)*(1+num(s.reps)/30)>rec.score+0.01)&&PREV.get(ex.name);
  return '<div class="t4-tr'+(s.done?' done':'')+'" data-si="'+si+'" role="row"><button type="button" class="t4-set '+(s.warmup?'w':s.failure?'f':'')+'" data-a="set-type" aria-label="Settyp för set '+(si+1)+'">'+lbl+(s.rirSet&&!s.warmup&&!s.failure?'<em>RIR '+fmtKg(s.rir)+'</em>':'')+'</button>'+
  '<button type="button" class="t4-prev'+(p?' has':'')+'" data-a="prev" '+(p?'aria-label="Kopiera förra: '+esc(fmtKg(p.kg)+' kg × '+p.reps)+'"':'tabindex="-1" aria-hidden="true"')+'>'+(p?esc((num(p.kg)>0?fmtKg(p.kg)+' kg × ':'')+Math.round(num(p.reps))):'–')+'</button>'+
  cellHTML(ei,si,'kg')+cellHTML(ei,si,'reps')+'<button type="button" class="t4-check'+(s.done?' on':'')+'" data-a="check" aria-pressed="'+s.done+'" aria-label="Set '+(si+1)+' klart">'+ic('check')+'</button></div>'+(pr?'':'')}
function exHTML(ei){const ex=W.exercises[ei];const restTxt=ex.rest?clock(ex.rest):'Av';const noteOpen=openNotes.has(ei);const tgt=ex.targetReps;
  return '<section class="t4-ex" data-ei="'+ei+'"><div class="t4-ex-head"><span class="t4-thumb" aria-hidden="true">'+mono(ex.name)+'</span><button type="button" class="t4-ex-name" data-a="guide">'+esc(display(ex.name))+'<small>'+esc(muscleSv(groupOf(ex.name)))+(tgt?' · mål '+esc(tgt)+' reps':'')+'</small></button><button type="button" class="t4-ib mu" data-a="ex-menu" aria-label="Fler val för '+esc(display(ex.name))+'">'+ic('more')+'</button></div>'+
  '<div class="t4-chips"><button type="button" class="t4-chip'+(ex.rest?' on':'')+'" data-a="rest">'+ic('clock')+'Vila: '+restTxt+'</button><button type="button" class="t4-chip'+(ex.note||noteOpen?' on':'')+'" data-a="note">'+ic('note')+'Anteckning</button></div>'+
  (noteOpen?'<textarea class="t4-note" data-ei="'+ei+'" rows="2" maxlength="300" placeholder="Till exempel sitsinställning eller grepp" enterkeyhint="done">'+esc(ex.note)+'</textarea>':ex.note?'<p class="t4-note-view">'+esc(ex.note)+'</p>':'')+
  '<div class="t4-table" role="table" aria-label="Set för '+esc(display(ex.name))+'"><div class="t4-tr t4-th" role="row"><span>Set</span><span>Förra</span><span>kg</span><span>Reps</span><span>'+ic('check','xs')+'</span></div>'+ex.sets.map((_,si)=>rowHTML(ei,si)).join('')+'</div>'+
  '<button type="button" class="t4-addset" data-a="add-set">'+ic('plus','sm')+'Lägg till set</button></section>'}
function renderWorkout(){if(!WP)return;const body=WP.querySelector('#t4WBody');const top=body.scrollTop;const t=totals();
  body.innerHTML='<button type="button" class="t4-wname" data-a="rename"><span>'+esc(workoutName(W.name))+'</span>'+ic('edit','sm')+'</button>'+
  '<div class="t4-metrics"><div><small>Tid</small><b id="t4MTime">'+clock(elapsed())+'</b></div><div><small>Volym</small><b id="t4MVol">'+fmtInt(t.vol)+' kg</b></div><div><small>Set</small><b id="t4MSets">'+t.sets+'</b></div></div>'+
  (W.exercises.length?W.exercises.map((_,i)=>exHTML(i)).join(''):'<div class="t4-card t4-empty"><span class="t4-badge">'+ic('dumbbell')+'</span><b>Kom igång</b><p>Lägg till en övning för att börja logga dina set.</p></div>')+
  '<div class="t4-wfoot"><button type="button" class="t4-btn soft block" data-a="add-ex">'+ic('plus','sm')+'Lägg till övning</button><button type="button" class="t4-link danger" data-a="discard">Släng pass</button></div>';
  body.scrollTop=top;renderDock();
}
function refreshRow(ei,si){const sec=WP?.querySelector('.t4-ex[data-ei="'+ei+'"]');const row=sec?.querySelector('.t4-tr[data-si="'+si+'"]');if(!row)return;const h=doc.createElement('div');h.innerHTML=rowHTML(ei,si);row.replaceWith(h.firstElementChild)}
function refreshMetrics(){if(!WP)return;const t=totals();const v=WP.querySelector('#t4MVol'),s=WP.querySelector('#t4MSets');if(v)v.textContent=fmtInt(t.vol)+' kg';if(s)s.textContent=String(t.sets)}
/* dock = rest timer + keypad */
function renderDock(){if(!WP)return;const dock=WP.querySelector('#t4Dock');let h='';
  if(R){const left=Math.max(0,Math.ceil((R.end-Date.now())/1000));h+='<div class="t4-rest'+(R.done?' done':'')+'" role="timer" aria-live="off"><div class="t4-rest-bar" style="transform:scaleX('+(R.done?0:(left/R.total)).toFixed(3)+')"></div><button type="button" class="t4-btn sm" data-a="rest-minus" aria-label="15 sekunder kortare vila">−15</button><div><b id="t4RestT">'+(R.done?'Klart':clock(left))+'</b><small>'+(R.done?'Vilan är slut':'Vila')+'</small></div><button type="button" class="t4-btn sm" data-a="rest-plus" aria-label="15 sekunder längre vila">+15</button><button type="button" class="t4-btn sm soft" data-a="rest-skip">'+(R.done?'Stäng':'Hoppa över')+'</button></div>'}
  if(K){const isKg=K.f==='kg';const ex=W.exercises[K.ei];const next=!isKg;
   h+='<div class="t4-kp" role="group" aria-label="Sifferknappar"><div class="t4-kp-top"><span class="t4-kp-lbl">'+(isKg?'Vikt (kg)':'Reps')+' · set '+esc(setLabel(ex.sets,K.si))+'</span><div class="t4-kp-steps"><button type="button" data-k="-">'+(isKg?'−2,5':'−1')+'</button><button type="button" data-k="+">'+(isKg?'+2,5':'+1')+'</button></div></div><div class="t4-kp-grid">'+
   ['1','2','3'].map(k=>'<button type="button" class="t4-k" data-k="'+k+'">'+k+'</button>').join('')+'<button type="button" class="t4-k fn" data-k="del" aria-label="Radera">'+ic('bksp')+'</button>'+
   ['4','5','6'].map(k=>'<button type="button" class="t4-k" data-k="'+k+'">'+k+'</button>').join('')+'<button type="button" class="t4-k next'+(next?' ok':'')+'" data-k="next" aria-label="'+(next?'Klart, bocka av setet':'Nästa fält')+'">'+ic(next?'check':'next')+'<span>'+(next?'Klart':'Nästa')+'</span></button>'+
   ['7','8','9'].map(k=>'<button type="button" class="t4-k" data-k="'+k+'">'+k+'</button>').join('')+
   '<button type="button" class="t4-k" data-k=","'+(isKg?'':' disabled')+' aria-label="Decimalkomma">,</button><button type="button" class="t4-k" data-k="0">0</button><button type="button" class="t4-k fn" data-k="hide" aria-label="Dölj sifferknappar">'+ic('kbd')+'</button></div></div>'}
  dock.innerHTML=h;
  const body=WP.querySelector('#t4WBody');body.style.setProperty('--kp-h',dock.offsetHeight+'px');
}
function ensureVisible(){if(!WP||!K)return;const body=WP.querySelector('#t4WBody'),dock=WP.querySelector('#t4Dock');const row=WP.querySelector('.t4-ex[data-ei="'+K.ei+'"] .t4-tr[data-si="'+K.si+'"]');if(!row)return;const r=row.getBoundingClientRect(),b=body.getBoundingClientRect(),dTop=dock.getBoundingClientRect().top;const limit=Math.min(b.bottom,dTop)-16;if(r.bottom>limit)body.scrollBy({top:r.bottom-limit,behavior:reduce()?'auto':'smooth'});else if(r.top<b.top+8)body.scrollBy({top:r.top-b.top-8,behavior:reduce()?'auto':'smooth'})}
function openKp(ei,si,f){const prevK=K;K={ei,si,f,fresh:true,buf:''};const s=W.exercises[ei].sets[si];K.buf=f==='kg'?(kgIn(s)?fmtKg(s.kg):''):(repsIn(s)?String(Math.round(num(s.reps))):'');haptic('sel');
  if(prevK)refreshRow(prevK.ei,prevK.si);refreshRow(ei,si);renderDock();requestAnimationFrame(ensureVisible)}
function closeKp(){const k=K;K=null;if(k)refreshRow(k.ei,k.si);renderDock()}
function commitBuf(){const s=W.exercises[K.ei].sets[K.si];const v=K.buf;if(K.f==='kg'){s.kg=v===''?0:Math.min(999.75,Math.round(num(v)*100)/100);s.kgIn=v!==''}else{s.reps=v===''?0:Math.min(999,Math.round(num(v)));s.repsIn=v!==''}if(s.done&&K.f==='reps'&&!(s.reps>0)){s.done=s.completed=false}persist()}
function kpKey(k){if(!K)return;const s=W.exercises[K.ei].sets[K.si];const isKg=K.f==='kg';
  if(k==='hide'){closeKp();return}
  if(k==='next'){if(isKg){openKp(K.ei,K.si,'reps');return}const {ei,si}=K;const ok=checkSet(ei,si,true,true);if(!ok)return;
    const ex=W.exercises[ei];let n=null;for(let j=si+1;j<ex.sets.length;j++)if(!ex.sets[j].done){n=[ei,j];break}
    if(!n)for(let i=ei+1;i<W.exercises.length&&!n;i++){const e2=W.exercises[i];for(let j=0;j<e2.sets.length;j++)if(!e2.sets[j].done){n=[i,j];break}}
    if(n)openKp(n[0],n[1],'kg');else closeKp();return}
  if(k==='+'||k==='-'){let base=K.buf!==''?num(K.buf):(()=>{const p=prevFor(PREV.get(W.exercises[K.ei].name),W.exercises[K.ei].sets,K.si);return p?num(isKg?p.kg:p.reps):0})();base=Math.max(0,base+(k==='+'?1:-1)*(isKg?2.5:1));K.buf=isKg?fmtKg(base):String(Math.round(base));K.fresh=true;commitBuf();refreshRow(K.ei,K.si);refreshMetrics();haptic('sel');return}
  let cur=K.fresh?'':K.buf;
  if(k==='del'){cur=K.fresh?'':cur.slice(0,-1)}
  else if(k===','){if(!isKg||cur.includes(','))return;cur=(cur||'0')+','}
  else if(/^\d$/.test(k)){cur=(cur==='0'?'':cur)+k}
  if(isKg?!/^\d{0,3}(,\d{0,2})?$/.test(cur):!/^\d{0,3}$/.test(cur)){const c=WP.querySelector('.t4-cell.focus');c?.classList.remove('t4-shake');void c?.offsetWidth;c?.classList.add('t4-shake');return}
  K.buf=cur;K.fresh=false;commitBuf();refreshRow(K.ei,K.si);refreshMetrics();
}
function checkSet(ei,si,force,fromKp){const ex=W.exercises[ei],s=ex.sets[si];const turnOn=force!=null?force:!s.done;
  if(turnOn){const p=prevFor(PREV.get(ex.name),ex.sets,si);
    if(!repsIn(s)&&p&&num(p.reps)>0){s.reps=Math.round(num(p.reps));s.repsIn=true}
    if(!kgIn(s)&&p&&num(p.kg)>0){s.kg=num(p.kg);s.kgIn=true}
    if(!(num(s.reps)>0)){const row=WP.querySelector('.t4-ex[data-ei="'+ei+'"] .t4-tr[data-si="'+si+'"]');row?.classList.remove('t4-shake');void row?.offsetWidth;row?.classList.add('t4-shake');haptic('heavy');toast('Fyll i antal reps först');if(!fromKp)openKp(ei,si,'reps');return false}
    s.done=s.completed=true;haptic('ok');if(ex.rest>0)startRest(ex.rest)}
  else{s.done=s.completed=false;haptic('sel')}
  persist();refreshRow(ei,si);refreshMetrics();return true}
function startRest(sec){R={end:Date.now()+sec*1000,total:sec,done:false};renderDock()}
function startTick(){clearInterval(tickT);tickT=setInterval(tick,1000);tick()}
function tick(){if(!WP){clearInterval(tickT);tickT=0;return}const c=WP.querySelector('#t4Clock'),m=WP.querySelector('#t4MTime');const t=clock(elapsed());if(c)c.textContent=t;if(m)m.textContent=t;
  if(R&&!R.done){const left=Math.ceil((R.end-Date.now())/1000);if(left<=0){R.done=true;haptic('light');renderDock();setTimeout(()=>{if(R&&R.done){R=null;renderDock()}},4000)}else{const el=WP.querySelector('#t4RestT'),b=WP.querySelector('.t4-rest-bar');if(el)el.textContent=clock(left);if(b)b.style.transform='scaleX('+(left/R.total).toFixed(3)+')'}}}
const REST_OPTS=[0,30,45,60,90,120,150,180,240,300];
async function onWorkoutClick(e){const a=e.target.closest('[data-a],[data-k]');if(!a)return;
  if(a.dataset.k){e.preventDefault();kpKey(a.dataset.k);return}
  const act=a.dataset.a,sec=a.closest('.t4-ex'),ei=sec?+sec.dataset.ei:-1,row=a.closest('.t4-tr'),si=row?+row.dataset.si:-1;const ex=W.exercises[ei];
  switch(act){
   case 'min':minimize();break;
   case 'finish':openFinish();break;
   case 'rename':{const v=await dialog({title:'Byt namn på passet',input:workoutName(W.name),ok:'Spara',placeholder:'Till exempel Push'});if(v){W.name=v.slice(0,80);persist();renderWorkout()}break}
   case 'cell':openKp(ei,si,a.dataset.f);break;
   case 'check':checkSet(ei,si);break;
   case 'prev':{const p=prevFor(PREV.get(ex.name),ex.sets,si);if(!p)break;const s=ex.sets[si];s.kg=num(p.kg);s.kgIn=num(p.kg)>0;s.reps=Math.round(num(p.reps));s.repsIn=true;haptic('sel');persist();if(K&&K.ei===ei&&K.si===si)K.buf=K.f==='kg'?(s.kgIn?fmtKg(s.kg):''):String(s.reps);refreshRow(ei,si);refreshMetrics();break}
   case 'set-type':{const s=ex.sets[si];pop(a,[{label:'Normalt set',sym:'1',on:!s.warmup&&!s.failure,v:'n'},{label:'Uppvärmning',sym:'U',symc:'w',on:s.warmup,v:'w'},{label:'Till failure',sym:'F',symc:'f',on:s.failure,v:'f'},{head:'Reps kvar i tanken (RIR)'},{chips:[0,1,2,3,4].map(n=>({v:String(n),l:n===4?'4+':String(n),on:!!s.rirSet&&!s.warmup&&num(s.rir)===n}))},{sep:1},{label:'Ta bort set',icon:'trash',danger:true,v:'del'}],it=>{
      if(it.chip!=null){s.rir=+it.chip;s.rirSet=true;s.warmup=false;s.failure=+it.chip===0&&s.failure}
      else if(it.v==='n'){s.warmup=false;s.failure=false}else if(it.v==='w'){s.warmup=true;s.failure=false;s.rirSet=false}else if(it.v==='f'){s.failure=true;s.warmup=false;s.rir=0}
      else if(it.v==='del'){ex.sets.splice(si,1);if(K&&K.ei===ei)K=null;persist();renderWorkout();return}
      persist();sec.querySelectorAll('.t4-tr[data-si]').forEach(r=>refreshRow(ei,+r.dataset.si));refreshMetrics()},'Settyp');break}
   case 'add-set':{const last=ex.sets[ex.sets.length-1];const s=mkSet({tr:last?.tr||ex.targetReps},ex.targetReps);if(last&&kgIn(last)){s.kg=last.kg;s.kgIn=true}if(last&&repsIn(last)&&!last.warmup){s.reps=last.reps;s.repsIn=true}ex.sets.push(s);persist();renderWorkout();haptic('sel');break}
   case 'rest':pop(a,REST_OPTS.map(v=>({label:v?clock(v):'Av',on:(ex.rest||0)===v,v})),it=>{ex.rest=it.v;persist();renderWorkout()},'Vila mellan set');break;
   case 'note':{if(openNotes.has(ei))openNotes.delete(ei);else openNotes.add(ei);renderWorkout();if(openNotes.has(ei))setTimeout(()=>WP?.querySelector('.t4-note[data-ei="'+ei+'"]')?.focus(),40);break}
   case 'guide':openGuide(ex.name);break;
   case 'ex-menu':pop(a,[{label:'Teknikguide',icon:'info',v:'guide'},{label:'Byt övning',icon:'swap',v:'swap'},ei>0?{label:'Flytta upp',icon:'up',v:'up'}:null,ei<W.exercises.length-1?{label:'Flytta ner',icon:'down',v:'dn'}:null,{sep:1},{label:'Ta bort övning',icon:'trash',danger:true,v:'del'}].filter(Boolean),async it=>{
      if(it.v==='guide')openGuide(ex.name);
      else if(it.v==='swap')openPicker({mode:'replace',title:'Byt övning',onDone:names=>{if(!names[0])return;W.exercises[ei]={...mkExercise({name:names[0],rest:ex.rest,targetReps:ex.targetReps,sets:ex.sets.map(s=>({warmup:s.warmup,tr:s.tr}))})};PREV.set(names[0],prevSets(names[0]));persist();renderWorkout()}});
      else if(it.v==='up'||it.v==='dn'){const j=it.v==='up'?ei-1:ei+1;[W.exercises[ei],W.exercises[j]]=[W.exercises[j],W.exercises[ei]];K=null;openNotes.clear();persist();renderWorkout()}
      else if(it.v==='del'){const hasDone=ex.sets.some(s=>s.done);if(hasDone&&!(await dialog({title:'Ta bort övningen?',text:'Avbockade set för '+display(ex.name)+' i det här passet försvinner.',ok:'Ta bort',danger:true})))return;W.exercises.splice(ei,1);K=null;openNotes.clear();persist();renderWorkout()}
    });break;
   case 'add-ex':openPicker({mode:'add',onDone:names=>{for(const n of names){W.exercises.push(mkExercise({name:n,rest:90}));PREV.set(n,prevSets(n))}persist();renderWorkout();requestAnimationFrame(()=>{const b=WP?.querySelector('#t4WBody');const last=WP?.querySelector('.t4-ex:last-of-type');if(b&&last)b.scrollTo({top:last.offsetTop-60,behavior:reduce()?'auto':'smooth'})})}});break;
   case 'discard':{if(await dialog({title:'Släng passet?',text:'Alla set i det här passet tas bort. Dina tidigare pass påverkas inte.',ok:'Släng pass',danger:true})){discard()}break}
   case 'rest-minus':if(R&&!R.done){R.end-=15000;R.total=Math.max(15,R.total-15);tick();renderDock()}break;
   case 'rest-plus':if(R&&!R.done){R.end+=15000;R.total+=15;renderDock()}break;
   case 'rest-skip':R=null;renderDock();break;
  }
}
function discard(){try{TR()?.clearDraft()}catch(e){}W=null;R=null;K=null;closeAll();toast('Passet är slängt');sched()}
/* ---------- finish ---------- */
function openFinish(){const t=totals();if(!t.sets){toast('Bocka av minst ett set först');const first=WP?.querySelector('.t4-check');first?.classList.remove('t4-shake');void first?.offsetWidth;first?.classList.add('t4-shake');return}
  closeKp();const open=W.exercises.reduce((a,e)=>a+e.sets.filter(s=>!s.done).length,0);const recs=W.exercises.reduce((a,e)=>{const r=REC.get(exKey(e.name));const best=Math.max(0,...e.sets.filter(s=>s.done&&!s.warmup&&num(s.reps)>0).map(s=>num(s.kg)*(1+num(s.reps)/30)));return a+(best>0&&PREV.get(e.name)&&(!r||best>r.score+0.01)?1:0)},0);
  const start=new Date(W.startedAt||Date.now());
  const P=page('t4-finish',bar(backBtn('Passet'),'<b>Spara pass</b>','<button type="button" class="t4-btn primary sm" data-a="save">Spara</button>')+'<div class="t4-scroll"><div class="t4-gap">'+
   '<input class="t4-input" id="t4FName" type="text" maxlength="80" value="'+esc(workoutName(W.name))+'" aria-label="Passets namn" enterkeyhint="done" autocomplete="off">'+
   '<div class="t4-metrics" style="grid-template-columns:repeat(2,1fr);margin:0"><div><small>Tid</small><b>'+dur(elapsed())+'</b></div><div><small>Volym</small><b>'+fmtInt(t.vol)+' kg</b></div><div><small>Set</small><b>'+t.sets+'</b></div><div><small>Nya rekord</small><b>'+recs+'</b></div></div>'+
   '<div class="t4-list"><div class="t4-li" style="cursor:default"><span class="t4-tic">'+ic('cal','sm')+'</span><div class="grow"><b>'+esc(rel(iso(start)).replace(/^./,c=>c.toUpperCase()))+', '+start.getDate()+' '+MONTHS[start.getMonth()]+'</b><small>Startade '+String(start.getHours()).padStart(2,'0')+':'+String(start.getMinutes()).padStart(2,'0')+'</small></div></div></div>'+
   '<textarea class="t4-note" id="t4FNote" rows="3" maxlength="500" placeholder="Hur kändes passet? (valfritt)" style="margin:0"></textarea>'+
   (open?'<p class="t4-lead" style="font-size:13px">'+open+' set utan bock sparas inte.</p>':'')+
   '<button type="button" class="t4-btn primary block" data-a="save">Spara pass</button><button type="button" class="t4-link danger" data-a="discard">Släng pass</button></div></div>',{label:'Spara pass'});
  P.addEventListener('click',async e=>{const a=e.target.closest('[data-a]');if(!a)return;if(a.dataset.a==='back')closePage(P);else if(a.dataset.a==='discard'){if(await dialog({title:'Släng passet?',text:'Alla set i det här passet tas bort.',ok:'Släng pass',danger:true}))discard()}else if(a.dataset.a==='save')saveWorkout(P)});
}
function saveWorkout(P){const name=(P.querySelector('#t4FName')?.value||'').trim()||workoutName(W.name);const note=(P.querySelector('#t4FNote')?.value||'').trim();
  W.name=name;const secs=Math.round(elapsed());const d=clone(W);const cid=d.sessionId;let res;
  try{res=TR()?.finishDraft(d)}catch(e){res=null}
  if(!res||!res.ok){toast('Passet kunde inte sparas. Försök igen.');return}
  const vol=totals().vol;
  try{store().update(n=>{const l=(n.workoutLogs||[]).find(x=>x.completionId===cid);if(l){l.durationSec=secs;l.volume=Math.round(vol);if(note)l.note=note;l.startedAt=new Date(W.startedAt||Date.now()).toISOString()}},'training:meta')}catch(e){}
  try{TR()?.clearDraft()}catch(e){}
  const log=(st().workoutLogs||[]).find(x=>x.completionId===cid);W=null;R=null;K=null;closeAll();haptic('ok');sched();if(log)openLog(log.id,true);else toast('Passet är sparat');
}

/* ================= EXERCISE PICKER ================= */
function recentNames(){const out=[],seen=new Set();for(const l of logs())for(const e of l.exercises||[]){const k=exKey(e.name);if(!seen.has(k)){seen.add(k);out.push(entry(e.name)?.name||e.name)}if(out.length>=8)return out}return out}
function openPicker(o){const S={q:'',muscle:'',equip:'',sel:[],limit:60};const multi=o.mode!=='replace';
  const P=page('t4-picker up',bar('<button type="button" class="t4-link" data-a="back">Avbryt</button>','<b>'+esc(o.title||'Lägg till övning')+'</b>','<span></span>')+'<div class="t4-scroll"><label class="t4-search">'+ic('search','sm')+'<input type="search" id="t4Q" placeholder="Sök övning" enterkeyhint="search" autocomplete="off" autocorrect="off" spellcheck="false" aria-label="Sök övning"></label><div class="t4-filters"><button type="button" class="t4-filter" data-a="f-muscle"></button><button type="button" class="t4-filter" data-a="f-equip"></button></div><div id="t4XList"></div></div>',{up:true,label:o.title||'Lägg till övning'});
  const list=P.querySelector('#t4XList');
  function filters(){const fm=P.querySelector('[data-a=f-muscle]'),fe=P.querySelector('[data-a=f-equip]');fm.className='t4-filter'+(S.muscle?' on':'');fm.innerHTML=esc(S.muscle?muscleSv(S.muscle):'Alla muskler')+ic('down');fe.className='t4-filter'+(S.equip?' on':'');fe.innerHTML=esc(S.equip||'All utrustning')+ic('down')}
  function match(e){if(S.muscle&&e.group!==S.muscle)return false;if(S.equip&&equipOf(e.name)!==S.equip)return false;if(!S.q)return true;const hay=norm([e.name,display(e.name),...(e.aliases||[]),muscleSv(e.group)].join(' '));return norm(S.q).split(' ').every(w=>hay.includes(w))}
  function row(name){const e=entry(name)||{name,group:'Custom',aliases:[]};const sel=S.sel.includes(e.name);return '<div class="t4-xrow'+(sel?' sel':'')+'" data-n="'+esc(e.name)+'" role="button" tabindex="0" aria-pressed="'+sel+'"><span class="t4-thumb" aria-hidden="true">'+mono(e.name)+'</span><div class="grow"><b>'+esc(display(e.name))+'</b><small>'+esc(muscleSv(e.group))+' · '+esc(equipOf(e.name))+'</small></div><button type="button" class="t4-ib mu" data-a="info" aria-label="Teknikguide för '+esc(display(e.name))+'">'+ic('info')+'</button></div>'}
  function render(){filters();const qn=norm(S.q||'');const rank=e=>{if(!qn)return 0;const ns=[display(e.name),e.name,...(e.aliases||[])].map(norm);if(ns.includes(qn))return 0;if(ns.some(x=>x.startsWith(qn)))return 1;return 2};const all=lib().list.filter(match).sort((a,b)=>rank(a)-rank(b)||display(a.name).length*(qn?1:0)-display(b.name).length*(qn?1:0)||display(a.name).localeCompare(display(b.name),'sv'));let h='';
    if(!S.q&&!S.muscle&&!S.equip){const r=recentNames();if(r.length)h+='<div class="t4-group-h">Senast använda</div>'+r.map(row).join('')}
    if(S.q&&!all.some(e=>norm(display(e.name))===norm(S.q)||norm(e.name)===norm(S.q)))h+='<div class="t4-xrow" data-a="custom" role="button" tabindex="0"><span class="t4-thumb">'+ic('plus','sm')+'</span><div class="grow"><b>Skapa "'+esc(S.q)+'"</b><small>Egen övning</small></div></div>';
    h+='<div class="t4-group-h">'+(S.q||S.muscle||S.equip?all.length+' övningar':'Alla övningar')+'</div>'+all.slice(0,S.limit).map(e=>row(e.name)).join('');
    if(all.length>S.limit)h+='<button type="button" class="t4-btn block" data-a="more" style="margin-top:8px">Visa fler ('+(all.length-S.limit)+' till)</button>';
    if(!all.length&&!S.q)h+='<p class="t4-lead">Inga övningar matchar filtret.</p>';
    if(multi&&S.sel.length)h+='<div class="t4-float"><button type="button" class="t4-btn primary" data-a="done">Lägg till '+S.sel.length+' '+(S.sel.length===1?'övning':'övningar')+'</button></div>';
    list.innerHTML=h}
  let qT=0;P.querySelector('#t4Q').addEventListener('input',e=>{clearTimeout(qT);qT=setTimeout(()=>{S.q=e.target.value.trim().slice(0,60);S.limit=60;render()},120)});
  P.addEventListener('click',e=>{const a=e.target.closest('[data-a]');const r=e.target.closest('.t4-xrow[data-n]');
    if(a){const act=a.dataset.a;
     if(act==='back'){closePage(P);return}
     if(act==='info'){openGuide(a.closest('[data-n]').dataset.n);return}
     if(act==='more'){S.limit+=120;render();return}
     if(act==='done'){const n=S.sel.slice();closePage(P);o.onDone(n);return}
     if(act==='custom'){const name=S.q.slice(0,60);try{store().update(n=>{n.customExercises=[...new Set([...(n.customExercises||[]).filter(x=>typeof x==='string'),name])]},'training:custom-exercise')}catch(err){}libCache=null;if(!multi){closePage(P);o.onDone([name]);return}S.sel.push(name);render();return}
     if(act==='f-muscle'){const g=['','Chest','Back','Legs','Shoulders','Biceps','Triceps','Core','Conditioning','Mobility','Custom'];pop(a,g.map(v=>({label:v?muscleSv(v):'Alla muskler',on:S.muscle===v,v})),it=>{S.muscle=it.v;S.limit=60;render()},'Muskelgrupp');return}
     if(act==='f-equip'){const g=['','Skivstång','Hantlar','Kabel','Maskin','Kettlebell','Kroppsvikt','Övrigt'];pop(a,g.map(v=>({label:v||'All utrustning',on:S.equip===v,v})),it=>{S.equip=it.v;S.limit=60;render()},'Utrustning');return}
    }
    if(r){const n=r.dataset.n;haptic('sel');if(!multi){closePage(P);o.onDone([n]);return}const i=S.sel.indexOf(n);if(i>=0)S.sel.splice(i,1);else S.sel.push(n);render()}
  });
  render();
}

/* ================= TECHNIQUE GUIDE (ExerciseDB) ================= */
const GUIDE_API='https://oss.exercisedb.dev/api/v1/exercises';
const GUIDE_ALIASES={'bench press':['barbell bench press'],'back squat':['barbell full squat','barbell squat'],'overhead press':['barbell standing military press','military press'],'lat pulldown':['cable bar lateral pulldown','cable pulldown'],'seated cable row':['cable seated row'],'leg press':['sled 45 degrees leg press'],'leg curl':['lever lying leg curl','lying leg curl'],'leg extension':['lever leg extension'],'pec deck':['lever seated fly'],'rear delt fly':['dumbbell rear delt fly'],'triceps pushdown':['cable pushdown'],'biceps curl':['dumbbell biceps curl'],'back extension':['45 degree hyperextension'],'lateral raise':['dumbbell lateral raise'],'cable fly':['cable standing fly'],'pull up':['pull-up'],'push up':['push-up'],'romanian deadlift':['barbell romanian deadlift'],'hip thrust':['barbell hip thrust'],'calf raise':['standing calf raise'],'barbell bench press':['barbell bench press'],'deadlift':['barbell deadlift'],'dumbbell curl':['dumbbell biceps curl'],'hammer curl':['dumbbell hammer curl'],'dumbbell row':['dumbbell one arm bent-over row','dumbbell bent over row'],'barbell row':['barbell bent over row'],'standing calf raise':['lever standing calf raise','barbell standing calf raise'],'incline dumbbell press':['dumbbell incline bench press'],'dumbbell bench press':['dumbbell bench press'],'goblet squat':['dumbbell goblet squat'],'front squat':['barbell front squat'],'barbell curl':['barbell curl']};
const guideCache=new Map();
async function guideFetch(name){const e=entry(name);const base=e?.name||name;const cands=[base,...(GUIDE_ALIASES[norm(base).replace(/ /g,' ')]||GUIDE_ALIASES[base.toLowerCase()]||[])].filter(Boolean);const key=norm(base);if(guideCache.has(key))return guideCache.get(key);
  const p=(async()=>{for(const q of cands.slice(0,4)){const r=await fetch(GUIDE_API+'/search?search='+encodeURIComponent(q),{headers:{Accept:'application/json'}});if(!r.ok)throw new Error(String(r.status));const j=await r.json();const hit=(Array.isArray(j.data)?j.data:[]).find(x=>cands.some(c=>norm(c)===norm(x.name)));if(hit){try{const d=await fetch(GUIDE_API+'/'+encodeURIComponent(hit.exerciseId)).then(r=>r.ok?r.json():null);if(d?.data)return d.data}catch(err){}return hit}}return null})();
  guideCache.set(key,p);p.catch(()=>guideCache.delete(key));return p}
function openGuide(name){const rec=recordMap().get(exKey(name));const prev=prevSets(name);
  const P=page('t4-guide',bar(backBtn(),'<b>Teknik</b>','<span></span>')+'<div class="t4-scroll"><div class="t4-gap"><div><h1 class="t4-h1">'+esc(display(name))+'</h1><p class="t4-lead">'+esc(muscleSv(groupOf(name)))+' · '+esc(equipOf(name))+(display(name)!==name?' · '+esc(entry(name)?.name||name):'')+'</p></div>'+
   ((rec||prev)?'<div class="t4-metrics" style="grid-template-columns:1fr 1fr;margin:0">'+(rec?'<div><small>Bästa set</small><b>'+fmtKg(rec.kg)+' kg × '+rec.reps+'</b></div><div><small>Uppskattat 1RM</small><b>'+fmtKg(Math.round(rec.estimated1RM||rec.score))+' kg</b></div>':'')+(prev&&!rec?'<div><small>Senast</small><b>'+fmtKg(prev[0].kg)+' kg × '+prev[0].reps+'</b></div>':'')+'</div>':'')+
   '<div id="t4GBody" class="t4-card t4-empty"><span class="t4-spin" role="status" aria-label="Hämtar teknikguide"></span><p>Hämtar teknikguiden…</p></div></div></div>',{label:'Teknikguide'});
  P.addEventListener('click',e=>{if(e.target.closest('[data-a=back]'))closePage(P)});
  const box=P.querySelector('#t4GBody');
  const empty=(t,m)=>{box.className='t4-card t4-empty';box.innerHTML='<span class="t4-badge">'+ic('info')+'</span><b>'+esc(t)+'</b><p>'+esc(m)+'</p>'};
  guideFetch(name).then(x=>{if(!doc.body.contains(P))return;if(!x){empty('Ingen verifierad animation','ExerciseDB har ingen exakt match för den här övningen, så vi visar ingen ungefärlig animation.');return}
    const steps=(x.instructions||[]).map(s=>String(s||'').replace(/^Step\s*:?\s*\d+\s*/i,'').trim()).filter(Boolean).slice(0,8);
    box.className='t4-gap';box.innerHTML=(x.gifUrl?'<div class="t4-guide-media"><img src="'+esc(x.gifUrl)+'" alt="Animerad teknikguide för '+esc(display(name))+'" loading="lazy"></div>':'')+
     '<div class="t4-meta"><div>'+ic('target')+'<span><small>Målmuskel</small><b>'+esc((x.targetMuscles||[]).map(svApi).join(', ')||'–')+'</b></span></div><div>'+ic('dumbbell')+'<span><small>Utrustning</small><b>'+esc((x.equipments||[]).map(svApi).join(', ')||'–')+'</b></span></div></div>'+
     (steps.length?'<div class="t4-card"><div class="t4-sec-h" style="margin-bottom:8px"><h2>Så gör du</h2><span>På engelska</span></div><ol class="t4-steps">'+steps.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ol></div>':'')+
     '<p class="t4-attr">Animation och övningsdata från ExerciseDB ('+esc(x.name)+'). Instruktionerna visas som ExerciseDB skrev dem.</p>'
  }).catch(()=>{if(doc.body.contains(P))empty('Guiden kunde inte hämtas','Kontrollera anslutningen och försök igen.')});
}

/* ================= ROUTINES: builder ================= */
function tplToBuilder(t){return{id:t.id,name:t.name,exercises:(t.exercises||[]).map(e=>{const work=(e.sets||[]).filter(s=>!s.warmup);const tr=e.targetReps||work.map(s=>s.tr).filter(Boolean).pop()||'';return{name:e.name,rest:e.rest==null?90:e.rest,note:e.note||'',tr,sets:(e.sets||[{}]).map(s=>({warmup:!!s.warmup,tr:s.warmup?(s.tr||''):tr}))}})}}
const REPS=['','1–3','3–5','5','5–8','6–8','8–10','8–12','10–12','12–15','15–20','20'];
function openBuilder(tpl){const B=tpl?tplToBuilder(tpl):{id:null,name:'',exercises:[]};let err='';
  const P=page('t4-builder up',bar('<button type="button" class="t4-link" data-a="back">Avbryt</button>','<b>'+(B.id?'Redigera rutin':'Ny rutin')+'</b>','<button type="button" class="t4-btn primary sm" data-a="save">Spara</button>')+'<div class="t4-scroll"><div class="t4-gap"><div><input class="t4-input" id="t4BName" type="text" maxlength="80" placeholder="Rutinens namn" aria-label="Rutinens namn" enterkeyhint="done" autocomplete="off" value="'+esc(B.name)+'"><div id="t4BErr"></div></div><div id="t4BList" class="t4-gap" style="gap:12px"></div><button type="button" class="t4-btn soft block" data-a="add">'+ic('plus','sm')+'Lägg till övning</button></div></div>',{up:true,label:B.id?'Redigera rutin':'Ny rutin'});
  const list=P.querySelector('#t4BList'),nameI=P.querySelector('#t4BName');
  nameI.addEventListener('input',()=>{B.name=nameI.value;if(err){err='';P.querySelector('#t4BErr').innerHTML='';nameI.classList.remove('err')}});
  function render(){list.innerHTML=B.exercises.length?B.exercises.map((e,i)=>'<div class="t4-bex" data-i="'+i+'"><div class="t4-ex-head"><span class="t4-thumb" aria-hidden="true">'+mono(e.name)+'</span><div class="t4-ex-name" style="color:var(--e3-tx);cursor:default">'+esc(display(e.name))+'<small>'+esc(muscleSv(groupOf(e.name)))+'</small></div><button type="button" class="t4-ib mu" data-a="menu" aria-label="Fler val">'+ic('more')+'</button></div>'+
    '<div class="t4-bex-row"><span>Set</span><div class="t4-step"><button type="button" data-a="sets-" aria-label="Färre set">'+ic('minus','sm')+'</button><b>'+e.sets.length+'</b><button type="button" data-a="sets+" aria-label="Fler set">'+ic('plus','sm')+'</button></div></div>'+
    '<div class="t4-bex-row"><span>Reps per set</span><button type="button" class="t4-chip on" data-a="reps">'+esc(e.tr?e.tr+' reps':'Valfritt')+ic('down')+'</button></div>'+
    '<div class="t4-bex-row"><span>Vila</span><button type="button" class="t4-chip'+(e.rest?' on':'')+'" data-a="rest">'+(e.rest?clock(e.rest):'Av')+ic('down')+'</button></div></div>').join(''):'<div class="t4-card t4-empty"><span class="t4-badge">'+ic('clip')+'</span><b>Inga övningar än</b><p>Lägg till övningar och välj hur många set och reps du siktar på.</p></div>'}
  P.addEventListener('click',async ev=>{const a=ev.target.closest('[data-a]');if(!a)return;const box=a.closest('.t4-bex');const i=box?+box.dataset.i:-1;const e=B.exercises[i];
    switch(a.dataset.a){
     case 'back':if(B.exercises.length&&!(await dialog({title:'Avbryta utan att spara?',text:'Ändringarna i rutinen sparas inte.',ok:'Avbryt ändringar',danger:true,cancel:'Fortsätt redigera'})))return;closePage(P);break;
     case 'add':openPicker({mode:'add',onDone:names=>{for(const n of names)B.exercises.push({name:n,rest:90,note:'',tr:'8–12',sets:[{tr:'8–12'},{tr:'8–12'},{tr:'8–12'}]});render()}});break;
     case 'sets-':if(e.sets.length>1){e.sets.pop();haptic('sel');render()}break;
     case 'sets+':if(e.sets.length<12){e.sets.push({warmup:false,tr:e.tr});haptic('sel');render()}break;
     case 'reps':pop(a,REPS.map(v=>({label:v?v+' reps':'Valfritt',on:e.tr===v,v})),it=>{e.tr=it.v;e.sets.forEach(s=>{if(!s.warmup)s.tr=it.v});render()},'Mål per set');break;
     case 'rest':pop(a,REST_OPTS.map(v=>({label:v?clock(v):'Av',on:(e.rest||0)===v,v})),it=>{e.rest=it.v;render()},'Vila mellan set');break;
     case 'menu':pop(a,[{label:'Byt övning',icon:'swap',v:'swap'},i>0?{label:'Flytta upp',icon:'up',v:'up'}:null,i<B.exercises.length-1?{label:'Flytta ner',icon:'down',v:'dn'}:null,{sep:1},{label:'Ta bort',icon:'trash',danger:true,v:'del'}].filter(Boolean),it=>{if(it.v==='swap')openPicker({mode:'replace',title:'Byt övning',onDone:n=>{if(n[0]){e.name=n[0];render()}}});else if(it.v==='del'){B.exercises.splice(i,1);render()}else{const j=it.v==='up'?i-1:i+1;[B.exercises[i],B.exercises[j]]=[B.exercises[j],B.exercises[i]];render()}});break;
     case 'save':{const name=nameI.value.trim();const errBox=P.querySelector('#t4BErr');const fail=m=>{err=m;errBox.innerHTML='<div class="t4-err" role="alert">'+ic('info','xs')+esc(m)+'</div>';nameI.classList.add('err');nameI.classList.remove('t4-shake');void nameI.offsetWidth;nameI.classList.add('t4-shake');haptic('heavy')};
       if(!name){fail('Ge rutinen ett namn');return}
       if(!B.exercises.length){fail('Lägg till minst en övning');return}
       const clash=(st().savedWorkoutTemplates||[]).find(t=>t.name.toLowerCase()===name.toLowerCase()&&t.id!==B.id);if(clash){fail('Det finns redan en rutin med det namnet');return}
       const tpl={name,exercises:B.exercises.map(x=>({name:x.name,rest:x.rest,note:x.note,targetReps:x.tr,sets:x.sets.map(s=>({kg:0,reps:0,warmup:!!s.warmup,tr:s.warmup?(s.tr||''):x.tr}))}))};
       let r;try{r=TR()?.saveTemplate(tpl,B.id||undefined)}catch(er){r=null}
       if(!r||!r.ok){fail('Rutinen kunde inte sparas');return}
       haptic('ok');closePage(P);toast(B.id?'Rutinen är uppdaterad':'Rutinen är sparad');sched();break}
    }});
  render();
}
async function removeRoutine(t){if(!(await dialog({title:'Ta bort rutinen?',text:'"'+t.name+'" tas bort. Dina sparade pass finns kvar.',ok:'Ta bort',danger:true})))return;try{TR()?.removeTemplate(t.id)}catch(e){}toast('Rutinen är borttagen');sched()}
function tplToSource(t){return{name:t.name,routineId:t.id,exercises:(t.exercises||[]).map(e=>({name:e.name,rest:e.rest==null?90:e.rest,note:e.note||'',targetReps:e.targetReps||'',sets:(e.sets||[{}]).map(s=>({warmup:!!s.warmup,tr:s.tr||''}))}))}}

/* ================= EXPLORE ================= */
const art=p=>'<div class="t4-art'+'" data-tone="'+esc(p.tone||'a')+'" aria-hidden="true">'+p.art.map(w=>'<span>'+esc(w)+'</span>').join('')+'</div>';
const progMeta=p=>esc(p.level)+' · '+p.passes.length+' '+(p.passes.length===1?'pass':'pass')+' · '+esc(p.equip);
const progCard=p=>'<button type="button" class="t4-prog" data-p="'+esc(p.id)+'">'+art(p)+'<span class="grow"><b>'+esc(p.title)+'</b>'+(p.sub?'<span class="sub">'+esc(p.sub)+'</span>':'')+'<small>'+progMeta(p)+'</small></span>'+ic('chev','sm')+'</button>';
function openExplore(){const F={level:'',goal:'',equip:'',cat:''};
  const P=page('t4-explore',bar(backBtn('Träning'),'<b>Utforska</b>','<span></span>')+'<div class="t4-scroll"><div class="t4-filters" style="margin-top:0"><button type="button" class="t4-filter" data-a="f" data-k="level"></button><button type="button" class="t4-filter" data-a="f" data-k="goal"></button><button type="button" class="t4-filter" data-a="f" data-k="equip"></button></div><div id="t4EBody" class="t4-gap" style="margin-top:12px"></div></div>',{label:'Utforska program'});
  const LBL={level:'Nivå',goal:'Mål',equip:'Utrustning'};const OPT={level:D().LEVELS,goal:D().GOALS,equip:D().EQUIPS};
  function render(){P.querySelectorAll('[data-a=f]').forEach(b=>{const k=b.dataset.k;b.className='t4-filter'+(F[k]?' on':'');b.innerHTML=esc(F[k]||LBL[k])+ic('down')});
    const body=P.querySelector('#t4EBody');const any=F.level||F.goal||F.equip||F.cat;
    if(any){const res=D().filterPrograms(D().all(),F);const cat=D().CATS.find(c=>c[0]===F.cat);body.innerHTML='<div class="t4-sec"><div class="t4-sec-h"><h2>'+esc(cat?cat[1]:'Resultat')+'</h2><button type="button" class="t4-link" data-a="clear">Rensa</button></div>'+(res.length?res.map(progCard).join(''):'<div class="t4-card t4-empty"><b>Inget program matchar</b><p>Prova att ta bort något filter.</p></div>')+'</div>';return}
    body.innerHTML='<div class="t4-sec"><div class="t4-sec-h"><h2>Program</h2><span>'+D().PROGRAMS.length+' st</span></div>'+D().PROGRAMS.map(progCard).join('')+'</div>'+
     '<div class="t4-sec"><div class="t4-sec-h"><h2>Kända upplägg</h2></div><p class="t4-lead" style="font-size:13px;margin-top:-4px">Bygger på offentligt publicerade träningsscheman. Inte framtagna av eller godkända av personerna.</p>'+D().FAMOUS.map(progCard).join('')+'</div>'+
     '<div class="t4-sec"><div class="t4-sec-h"><h2>Kategorier</h2></div><div class="t4-cats">'+D().CATS.map(c=>'<button type="button" class="t4-cat" data-a="cat" data-c="'+c[0]+'">'+ic(c[2])+esc(c[1])+'</button>').join('')+'</div></div>'}
  P.addEventListener('click',e=>{const p=e.target.closest('[data-p]');if(p){openProgram(p.dataset.p);return}const a=e.target.closest('[data-a]');if(!a)return;
    if(a.dataset.a==='back')closePage(P);
    else if(a.dataset.a==='clear'){F.level=F.goal=F.equip=F.cat='';render()}
    else if(a.dataset.a==='cat'){F.cat=a.dataset.c;render();P.querySelector('.t4-scroll').scrollTo({top:0})}
    else if(a.dataset.a==='f'){const k=a.dataset.k;pop(a,[{label:'Alla',on:!F[k],v:''},...OPT[k].map(v=>({label:v,on:F[k]===v,v}))],it=>{F[k]=it.v;render()},LBL[k])}});
  render();
}
function programSaved(p){const names=new Set((st().savedWorkoutTemplates||[]).map(t=>t.name.toLowerCase()));return p.passes.every(s=>names.has(D().passToTemplate(p,s).name.toLowerCase()))}
function passLines(ex){return ex.map(e=>{const work=e.sets.map(D().parseTarget).filter(t=>!t.warm);const w=e.sets.length-work.length;const reps=[...new Set(work.map(t=>t.text).filter(Boolean))];return '<li><span>'+(work.length+' ×'+(reps.length===1?' '+esc(reps[0]):''))+'</span><span>'+esc(display(e.name))+(w?' · '+w+' uppv.':'')+(e.note?' · '+esc(e.note):'')+'</span></li>'}).join('')}
function openProgram(id){const p=D().byId(id);if(!p)return;
  const P=page('t4-program',bar(backBtn('Utforska'),'<b>'+esc(p.famous?p.sub:p.title)+'</b>','<span></span>')+'<div class="t4-scroll"><div class="t4-gap" id="t4PBody"></div></div>',{label:p.title});
  function render(){const saved=programSaved(p);P.querySelector('#t4PBody').innerHTML='<div class="t4-art big" data-tone="'+esc(p.tone||'a')+'" aria-hidden="true">'+p.art.map(w=>'<span>'+esc(w)+'</span>').join('')+'</div>'+
    '<div><h1 class="t4-h1">'+esc(p.title)+'</h1>'+(p.sub?'<p class="t4-lead" style="color:var(--e3-tx)">'+esc(p.sub)+'</p>':'')+'</div><p class="t4-lead">'+esc(p.desc)+'</p>'+
    '<div class="t4-meta"><div>'+ic('level')+'<span><small>Nivå</small><b>'+esc(p.level)+'</b></span></div><div>'+ic('dumbbell')+'<span><small>Utrustning</small><b>'+esc(p.equip)+'</b></span></div><div>'+ic('target')+'<span><small>Mål</small><b>'+esc(p.goal)+'</b></span></div><div>'+ic('cal')+'<span><small>Dagar/vecka</small><b>'+esc(p.days)+'</b></span></div></div>'+
    (saved?'<button type="button" class="t4-btn block" data-a="mine">'+ic('check','sm')+'Sparat i Mina rutiner</button>':'<button type="button" class="t4-btn primary block" data-a="save">Spara program</button>')+
    (p.schedule?'<div class="t4-src"><b>Upplägg</b>'+esc(p.schedule)+'</div>':'')+
    '<div class="t4-sec"><div class="t4-sec-h"><h2>Pass</h2><span>'+p.passes.length+' st</span></div>'+p.passes.map((s,i)=>'<button type="button" class="t4-pass" data-s="'+i+'"><div class="t4-pass-h"><b>'+esc(s.name)+'</b>'+ic('chev','sm')+'</div><ol>'+passLines(s.ex)+'</ol></button>').join('')+'</div>'+
    (p.sources?'<div class="t4-src"><b>Källa</b>'+p.sources.map(s=>'<a href="'+esc(s.url)+'" target="_blank" rel="noopener noreferrer">'+esc(s.label)+'</a>').join('')+'<p>Upplägget bygger på offentligt publicerad information om hur '+esc(p.person)+' tränade. Evolve har ingen koppling till '+esc(p.person)+' och programmet är inte godkänt av hen. Anpassa vikter och volym efter din egen nivå.</p></div>':'')}
  P.addEventListener('click',e=>{const s=e.target.closest('[data-s]');if(s){openPass(p,p.passes[+s.dataset.s]);return}const a=e.target.closest('[data-a]');if(!a)return;
    if(a.dataset.a==='back')closePage(P);
    else if(a.dataset.a==='mine'){closeAll();go('training')}
    else if(a.dataset.a==='save'){let ok=0;const ids=[];for(const s of p.passes){try{const r=TR()?.saveTemplate(D().passToTemplate(p,s));if(r?.ok){ok++;ids.push(r.id)}}catch(err){}}
      if(ok){try{store().update(n=>{n.t4Folders={...(n.t4Folders||{})};ids.forEach(id=>n.t4Folders[id]=p.id)},'training:folders')}catch(err){}haptic('ok');toast(ok===1?'Passet är sparat i Mina rutiner':ok+' pass är sparade i Mina rutiner');sched()}else toast('Programmet kunde inte sparas');render()}});
  render();
}
const API_SV={pectorals:'bröst',chest:'bröst',lats:'latissimus','upper back':'övre rygg',back:'rygg',traps:'trapezius',delts:'axlar',shoulders:'axlar',biceps:'biceps',triceps:'triceps',forearms:'underarmar',quads:'framsida lår',quadriceps:'framsida lår',hamstrings:'baksida lår',glutes:'säte',calves:'vader',abs:'mage',abductors:'utsida lår',adductors:'insida lår',spine:'ländrygg','serratus anterior':'sågmuskel','cardiovascular system':'kondition','levator scapulae':'nacke',barbell:'skivstång',dumbbell:'hantel',cable:'kabel','body weight':'kroppsvikt','leverage machine':'maskin','smith machine':'smithmaskin',kettlebell:'kettlebell','ez barbell':'EZ-stång',band:'gummiband','resistance band':'gummiband','medicine ball':'medicinboll','stability ball':'pilatesboll',rope:'rep',weighted:'med vikt',assisted:'assisterad','sled machine':'släde','stationary bike':'motionscykel','elliptical machine':'crosstrainer','olympic barbell':'skivstång','trap bar':'trapbar'};
const svApi=w=>API_SV[String(w).toLowerCase()]||w;
function setSummary(t){const work=t.filter(x=>!x.warm),warm=t.length-work.length;const txt=work.map(x=>x.text);const same=txt.every(x=>x===txt[0]);let out=same?(txt[0]?work.length+' × '+txt[0]:work.length+' set'):txt.map(x=>x||'–').join(' · ');if(warm)out=warm+' U + '+out;return out}
function openPass(p,s){const bl=p.famous?p.sub:p.title;const P=page('t4-pass-page',bar(backBtn(bl===s.name?'Program':bl),'<b>'+esc(s.name)+'</b>','<span></span>')+'<div class="t4-scroll"><div class="t4-gap"><div><h1 class="t4-h1">'+esc(s.name)+'</h1><p class="t4-lead">'+esc(p.title)+' · '+s.ex.length+' övningar</p></div><button type="button" class="t4-btn primary block" data-a="start">'+ic('play','sm')+'Starta pass</button><div class="t4-list">'+
  s.ex.map(e=>{const t=e.sets.map(D().parseTarget);const w=t.filter(x=>x.warm).length;return '<button type="button" class="t4-li" data-g="'+esc(e.name)+'"><span class="t4-thumb" aria-hidden="true">'+mono(e.name)+'</span><span class="grow"><b>'+esc(display(e.name))+'</b><small>'+esc(setSummary(t))+(w?' (U = uppvärmning)':'')+(e.note?' · '+esc(e.note):'')+'</small></span>'+ic('info','sm')+'</button>'}).join('')+'</div></div></div>',{label:s.name});
  P.addEventListener('click',e=>{const g=e.target.closest('[data-g]');if(g){openGuide(g.dataset.g);return}const a=e.target.closest('[data-a]');if(!a)return;if(a.dataset.a==='back')closePage(P);else if(a.dataset.a==='start')startWorkout(D().passToTemplate(p,s))});
}

/* ================= HISTORY, LOG, RECORDS ================= */
function logCard(l,recCount){const sets=logSets(l),vol=num(l.volume)||logVolume(l);return '<button type="button" class="t4-log" data-l="'+esc(l.id)+'"><div class="t4-log-h"><b>'+esc(workoutName(l.name))+'</b><span>'+esc(rel(l.date))+'</span></div><div class="t4-log-m"><span>'+ic('clock','xs').replace('t4-ic xs','t4-ic xs" style="display:inline;vertical-align:-3px;margin-right:4px')+'<b>'+dur(l.durationSec)+'</b></span><span>Volym <b>'+fmtInt(vol)+' kg</b></span><span><b>'+sets+'</b> set</span>'+(recCount?'<span style="color:var(--e3-f)"><b style="color:inherit">'+recCount+'</b> rekord</span>':'')+'</div><ul>'+(l.exercises||[]).slice(0,3).map(e=>'<li>'+(e.sets||[]).length+' × '+esc(display(e.name))+'</li>').join('')+((l.exercises||[]).length>3?'<li>+'+((l.exercises||[]).length-3)+' till</li>':'')+'</ul></button>'}
function recCounts(){const m=new Map();try{for(const r of TR()?.records()||[])m.set(r.workoutId,(m.get(r.workoutId)||0)+1)}catch(e){}return m}
function openHistory(){const L=logs();const rc=recCounts();let h='',month='';
  for(const l of L){const d=new Date(l.date+'T12:00:00');const mk=MONTHS[d.getMonth()]+' '+d.getFullYear();if(mk!==month){month=mk;h+='<div class="t4-group-h">'+esc(['Januari','Februari','Mars','April','Maj','Juni','Juli','Augusti','September','Oktober','November','December'][d.getMonth()]+' '+d.getFullYear())+'</div>'}h+=logCard(l,rc.get(l.id))}
  const P=page('t4-history',bar(backBtn('Träning'),'<b>Historik</b>','<span></span>')+'<div class="t4-scroll"><div class="t4-gap" style="gap:10px">'+(L.length?h:'<div class="t4-card t4-empty"><span class="t4-badge">'+ic('history')+'</span><b>Inga pass än</b><p>När du sparar ett pass hamnar det här.</p></div>')+'</div></div>',{label:'Historik'});
  P.addEventListener('click',e=>{const l=e.target.closest('[data-l]');if(l){openLog(l.dataset.l);return}if(e.target.closest('[data-a=back]'))closePage(P)});
}
function openLog(id,justSaved){const l=(st().workoutLogs||[]).find(x=>x.id===id);if(!l)return;const recs=new Set();try{for(const r of TR()?.records()||[])if(r.workoutId===id)recs.add(exKey(r.exercise))}catch(e){}
  const vol=num(l.volume)||logVolume(l);
  const P=page('t4-log-page',bar(backBtn(justSaved?'Klar':'Historik'),'<b>'+esc(workoutName(l.name))+'</b>','<button type="button" class="t4-ib mu" data-a="menu" aria-label="Fler val">'+ic('more')+'</button>')+'<div class="t4-scroll"><div class="t4-gap">'+
   (justSaved?'<div class="t4-success"><span class="t4-badge">'+ic('check','sm')+'</span><div><b>Passet är sparat</b><div class="t4-lead" style="font-size:13px">'+(recs.size?'Du satte '+recs.size+' '+(recs.size===1?'nytt rekord':'nya rekord')+'.':'Bra jobbat!')+'</div></div></div>':'')+
   '<div><h1 class="t4-h1">'+esc(workoutName(l.name))+'</h1><p class="t4-lead">'+esc(rel(l.date).replace(/^./,c=>c.toUpperCase()))+(l.date?' · '+new Date(l.date+'T12:00:00').getDate()+' '+MONTHS[new Date(l.date+'T12:00:00').getMonth()]:'')+'</p></div>'+
   '<div class="t4-metrics" style="margin:0"><div><small>Tid</small><b>'+dur(l.durationSec)+'</b></div><div><small>Volym</small><b>'+fmtInt(vol)+' kg</b></div><div><small>Set</small><b>'+logSets(l)+'</b></div></div>'+
   (l.note?'<div class="t4-src"><b>Anteckning</b>'+esc(l.note)+'</div>':'')+
   (l.exercises||[]).map(e=>{let n=0;return '<div class="t4-card"><div class="t4-ex-head"><span class="t4-thumb" aria-hidden="true">'+mono(e.name)+'</span><button type="button" class="t4-ex-name" data-g="'+esc(e.name)+'">'+esc(display(e.name))+(recs.has(exKey(e.name))?'<span class="t4-pr">PR</span>':'')+'<small>'+esc(muscleSv(groupOf(e.name)))+'</small></button></div><table class="t4-sets"><tbody>'+(e.sets||[]).map(s=>{const lb=s.warmup?'U':s.failure?'F':String(++n);return '<tr><td class="'+(s.warmup?'w':s.failure?'f':'')+'">'+lb+'</td><td>'+(num(s.kg)>0?fmtKg(s.kg)+' kg × ':'')+Math.round(num(s.reps))+' reps</td><td>'+(s.warmup?'Uppvärmning':s.failure?'Failure':(s.rirSet?'RIR '+fmtKg(s.rir):''))+'</td></tr>'}).join('')+'</tbody></table></div>'}).join('')+
   '</div></div>',{label:workoutName(l.name)});
  P.addEventListener('click',async e=>{const g=e.target.closest('[data-g]');if(g){openGuide(g.dataset.g);return}const a=e.target.closest('[data-a]');if(!a)return;
    if(a.dataset.a==='back')closePage(P);
    else if(a.dataset.a==='menu')pop(a,[{label:'Spara som rutin',icon:'copy',v:'tpl'},{label:'Upprepa passet',icon:'play',v:'again'},{sep:1},{label:'Ta bort pass',icon:'trash',danger:true,v:'del'}],async it=>{
      const src={name:workoutName(l.name),exercises:(l.exercises||[]).map(x=>({name:x.name,rest:90,targetReps:'',sets:(x.sets||[]).map(s=>({warmup:!!s.warmup,tr:String(Math.round(num(s.reps))||'')}))}))};
      if(it.v==='again')startWorkout(src);
      else if(it.v==='tpl'){const v=await dialog({title:'Spara som rutin',input:workoutName(l.name),ok:'Spara',placeholder:'Rutinens namn'});if(!v)return;if((st().savedWorkoutTemplates||[]).some(t=>t.name.toLowerCase()===v.toLowerCase())){toast('Det finns redan en rutin med det namnet');return}const r=TR()?.saveTemplate({name:v,exercises:src.exercises.map(x=>({...x,sets:x.sets.map(s=>({kg:0,reps:0,warmup:s.warmup,tr:s.tr}))}))});toast(r?.ok?'Rutinen är sparad':'Rutinen kunde inte sparas');sched()}
      else if(it.v==='del'){if(!(await dialog({title:'Ta bort passet?',text:'Passet tas bort från historiken. Rekord och statistik räknas om.',ok:'Ta bort',danger:true})))return;try{TR()?.removeLog(id)}catch(err){}closePage(P,true);toast('Passet är borttaget');sched();pages.forEach(pg=>{if(pg.classList.contains('t4-history')){closePage(pg,true);openHistory()}})}
    })});
}
function openRecords(){let R2=[];try{R2=TR()?.records()||[]}catch(e){}
  const P=page('t4-records',bar(backBtn('Träning'),'<b>Rekord</b>','<span></span>')+'<div class="t4-scroll"><div class="t4-gap" style="gap:12px">'+(R2.length?'<p class="t4-lead" style="font-size:13px">Ditt bästa set per övning, räknat som uppskattat 1RM (vikt × (1 + reps/30)). Uppvärmningsset räknas inte.</p><div class="t4-list">'+R2.map(r=>'<button type="button" class="t4-li" data-g="'+esc(r.exercise)+'"><span class="t4-tic">'+ic('trophy','sm')+'</span><span class="grow"><b>'+esc(display(r.exercise))+'</b><small>'+fmtKg(r.kg)+' kg × '+r.reps+' · '+esc(rel(r.date))+'</small></span><span style="text-align:right"><b style="font-size:15px">'+fmtKg(Math.round(r.estimated1RM||r.score))+' kg</b><small style="display:block;font-size:11px;color:var(--e3-mu)">1RM</small></span></button>').join('')+'</div>':'<div class="t4-card t4-empty"><span class="t4-badge">'+ic('trophy')+'</span><b>Inga rekord än</b><p>Spara ett pass med vikt och reps, så dyker ditt bästa set upp här.</p></div>')+'</div></div>',{label:'Rekord'});
  P.addEventListener('click',e=>{const g=e.target.closest('[data-g]');if(g){openGuide(g.dataset.g);return}if(e.target.closest('[data-a=back]'))closePage(P)});
}

/* ================= START SCREEN (inside #training) ================= */
const REC_LABEL={chest:'Bröst',back:'Rygg',shoulders:'Axlar',biceps:'Biceps',triceps:'Triceps',quads:'Framsida lår',hamstrings:'Baksida lår',glutes:'Säte',calves:'Vader',core:'Mage'};
function recoveryHTML(){let snap=null;try{snap=store()?.recovery?.snapshot?.()}catch(e){}let sub='Belastning och återhämtning per muskelgrupp',chips='';
  if(snap&&snap.available){const m=Object.values(snap.muscles||{});const c={green:0,yellow:0,red:0};m.forEach(x=>{if(c[x.status]!=null)c[x.status]++});const red=m.filter(x=>x.status==='red').map(x=>REC_LABEL[x.group]).filter(Boolean);
    const yel=m.filter(x=>x.status==='yellow').map(x=>REC_LABEL[x.group]).filter(Boolean);const lst=a=>a.slice(0,3).join(', ')+(a.length>3?' +'+(a.length-3):'');sub=red.length?'Nyligen tränat: '+lst(red):yel.length?'Återhämtar sig: '+lst(yel):c.green?'Tränade muskelgrupper är redo':'Inga muskelgrupper är nyligen tränade';
    chips='<div class="t4-rec-chips">'+(c.green?'<span class="t4-rc" style="--c:var(--e3-ok)"><i></i>'+c.green+' redo</span>':'')+(c.yellow?'<span class="t4-rc" style="--c:var(--e3-warn)"><i></i>'+c.yellow+' på väg</span>':'')+(c.red?'<span class="t4-rc" style="--c:var(--e3-err)"><i></i>'+c.red+' nyligen tränade</span>':'')+'</div>'}
  else if(snap)sub='Spara ett pass för att se återhämtning per muskel';
  return '<button type="button" class="t4-li" data-a="recovery" style="align-items:flex-start"><span class="t4-tic">'+ic('heart','sm')+'</span><span class="grow"><b>Återhämtning</b><small>'+esc(sub)+'</small>'+chips+'</span><span class="chev" style="align-self:center">'+ic('chev','sm')+'</span></button>'}
function routineCard(t,folders){const ex=t.exercises||[];const names=ex.slice(0,3).map(e=>display(e.name)).join(', ')+(ex.length>3?' +'+(ex.length-3):'');const last=logs().find(l=>String(l.name).toLowerCase()===t.name.toLowerCase());const prog=folders[t.id]?D()?.byId(folders[t.id]):null;
  return '<div class="t4-card t4-routine" data-t="'+esc(t.id)+'"><div class="t4-routine-h"><div class="grow">'+(prog?'<span class="t4-from">'+esc(prog.famous?prog.sub:prog.title)+'</span>':'')+'<b>'+esc(t.name)+'</b><small>'+esc(names)+'</small>'+(last?'<small>Senast '+esc(rel(last.date))+'</small>':'')+'</div><button type="button" class="t4-ib mu" data-a="r-menu" aria-label="Fler val för '+esc(t.name)+'">'+ic('more')+'</button></div><button type="button" class="t4-btn primary block" data-a="r-start">Starta rutin</button></div>'}
let home=null,lastSig='';
function renderHome(force){const t=doc.getElementById('training');if(!t||!on()){return}
  if(!home||home.parentNode!==t){home=doc.getElementById('t4Home')||doc.createElement('div');home.id='t4Home';t.append(home);lastSig='';home.addEventListener('click',onHomeClick)}
  if(home.nextElementSibling)t.append(home);
  const s=st();const tpls=Array.isArray(s.savedWorkoutTemplates)?s.savedWorkoutTemplates:[];const L=Array.isArray(s.workoutLogs)?s.workoutLogs:[];const d=s.workoutDraft;const isLive=live(d)&&(d.exercises||[]).length>0||(live(d)&&d.t4);
  const sig=[tpls.map(x=>x.id+x.name+(x.exercises||[]).length).join(','),L.length,L[0]?.id,isLive?d.sessionId+d.name+(d.exercises||[]).length:'',JSON.stringify(s.t4Folders||{}),(s.recoverySoreness?.updatedAt||''),new Date().getHours()].join('|');
  if(!force&&sig===lastSig)return;lastSig=sig;
  const folders=s.t4Folders||{};const week=L.filter(l=>{const dd=new Date(l.date+'T12:00:00');return (Date.now()-dd)/864e5<7}).length;
  home.innerHTML=(isLive?'<div class="t4-live" data-a="resume" role="button" tabindex="0"><span class="t4-dot" aria-hidden="true"></span><div class="grow"><b>Pågående pass: '+esc(workoutName(d.name))+'</b><small>'+(d.exercises||[]).length+' övningar'+(d.startedAt?' · startade '+String(new Date(d.startedAt).getHours()).padStart(2,'0')+':'+String(new Date(d.startedAt).getMinutes()).padStart(2,'0'):'')+'</small></div><button type="button" class="t4-btn primary sm" data-a="resume">Fortsätt</button></div>':'')+
   '<div class="t4-sec"><div class="t4-quick"><button type="button" class="t4-tile t4-start" data-a="empty">'+ic('plus')+'Starta tomt pass</button><button type="button" class="t4-tile" data-a="new">'+ic('clip')+'Ny rutin</button><button type="button" class="t4-tile" data-a="explore">'+ic('compass')+'Utforska</button></div></div>'+
   '<div class="t4-list">'+recoveryHTML()+'</div>'+'<div class="t4-sec"><div class="t4-sec-h"><h2>Mina rutiner</h2>'+(tpls.length?'<span>'+tpls.length+' st</span>':'')+'</div>'+(tpls.length?tpls.map(x=>routineCard(x,folders)).join(''):'<div class="t4-card t4-empty"><span class="t4-badge">'+ic('clip')+'</span><b>Inga rutiner än</b><p>Bygg en egen rutin eller spara ett färdigt program.</p><div class="t4-row2"><button type="button" class="t4-btn sm soft" data-a="new">Skapa rutin</button><button type="button" class="t4-btn sm" data-a="explore">Utforska program</button></div></div>')+'</div>'+
   '<div class="t4-sec"><div class="t4-sec-h"><h2>Logg</h2>'+(week?'<span>'+week+' pass senaste 7 dagarna</span>':'')+'</div><div class="t4-list">'+
   '<button type="button" class="t4-li" data-a="history"><span class="t4-tic">'+ic('history','sm')+'</span><span class="grow"><b>Historik</b><small>'+(L.length?L.length+' sparade pass':'Inga pass än')+'</small></span><span class="chev">'+ic('chev','sm')+'</span></button>'+
   '<button type="button" class="t4-li" data-a="records"><span class="t4-tic">'+ic('trophy','sm')+'</span><span class="grow"><b>Rekord</b><small>Bästa set per övning</small></span><span class="chev">'+ic('chev','sm')+'</span></button></div></div>';
}
async function onHomeClick(e){const a=e.target.closest('[data-a]');if(!a)return;const card=a.closest('[data-t]');const t=card?(st().savedWorkoutTemplates||[]).find(x=>x.id===card.dataset.t):null;
  switch(a.dataset.a){
   case 'resume':openWorkout();break;
   case 'empty':startWorkout({name:'Träningspass',exercises:[]});break;
   case 'new':openBuilder(null);break;
   case 'explore':openExplore();break;
   case 'history':openHistory();break;
   case 'records':openRecords();break;
   case 'recovery':root.go?.('recovery');root.scrollTo?.(0,0);break;
   case 'r-start':if(t)startWorkout(tplToSource(t));break;
   case 'r-menu':if(t)pop(a,[{label:'Starta rutin',icon:'play',v:'start'},{label:'Redigera rutin',icon:'edit',v:'edit'},{sep:1},{label:'Ta bort rutin',icon:'trash',danger:true,v:'del'}],it=>{if(it.v==='start')startWorkout(tplToSource(t));else if(it.v==='edit')openBuilder(t);else removeRoutine(t)});break;
  }
}
/* mini bar for a running workout on the main screens */
let mini=null,miniT=0;
function renderMini(){const d=st().workoutDraft;const cur=doc.querySelector('.screen.active')?.id||'';const show=on()&&live(d)&&d.t4&&d.startedAt&&!WP&&!pages.length&&['dashboard','progress','coach','nutrition','training','recovery'].includes(cur)&&cur!=='training'&&!doc.getElementById('e3Tabs')?.classList.contains('is-off');
  if(!show){if(mini)mini.hidden=true;clearInterval(miniT);miniT=0;return}
  if(!mini){mini=doc.createElement('button');mini.type='button';mini.id='t4Mini';mini.addEventListener('click',()=>{openWorkout()});doc.body.append(mini)}
  mini.hidden=false;const up=()=>{const dd=st().workoutDraft;if(!dd?.startedAt)return;mini.innerHTML='<span class="t4-dot" aria-hidden="true"></span><span class="grow"><b>'+esc(workoutName(dd.name))+'</b><small>Pågående pass · '+clock((Date.now()-dd.startedAt)/1000)+'</small></span><span class="t4-btn primary sm">Fortsätt</span>'};up();if(!miniT)miniT=setInterval(up,1000)}

/* ---------- wiring ---------- */
let q=false;
function refresh(){q=false;try{if(!on()){if(pages.length)closeAll();if(mini)mini.hidden=true;return}const t=doc.getElementById('training');if(t&&(t.classList.contains('active')||!home))renderHome();renderMini()}catch(e){console.warn('training-v340',e)}}
function sched(){if(q)return;q=true;requestAnimationFrame(refresh)}
function start(){
  const t=doc.getElementById('training');if(t)new MutationObserver(()=>{if(home&&home.parentNode===t&&home.nextElementSibling)sched();else if(!home||home.parentNode!==t)sched()}).observe(t,{childList:true});
  new MutationObserver(sched).observe(doc.documentElement,{attributes:true,attributeFilter:['class']});
  doc.querySelectorAll('.screen').forEach(s=>new MutationObserver(sched).observe(s,{attributes:true,attributeFilter:['class']}));
  try{store()?.subscribe?.(()=>{if(!WP)sched()})}catch(e){}
  root.addEventListener('pagehide',()=>persist(true));doc.addEventListener('visibilitychange',()=>{if(doc.hidden)persist(true)});
  sched();
}
if(doc.readyState==='loading')doc.addEventListener('DOMContentLoaded',start);else start();
root.EvolvTrainingV340=Object.freeze({version:340,openWorkout,startWorkout,openExplore,openProgram,openBuilder,openHistory,openRecords,openGuide,openPicker,refresh:sched,_state:()=>({W,K,R,pages:pages.length})});
})(window);
