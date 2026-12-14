/* EVOLV onboarding v200 (+v220 tips) – MacroFactor-style first-run setup.
 * v220: goal first, name + plan name early, account/consent last after a results preview, progress starts at ~20 %,
 * real build checklist, neutral default hints, small selection celebration. Formulas unchanged.
 * One question per screen, three sections (Grunder, Mål, Program), offline TDEE + macro maths.
 * Rendered in a Shadow DOM so the app's many MutationObservers/localisation passes and global
 * !important styles never touch it, and its styles never leak into the app.
 * Writes the finished plan into the canonical store (Evolv.store.profile.patch) using the same
 * keys the rest of the app already reads: name, email, sex, age, height, weight, goal, activity,
 * maintenance, target, proteinTarget, carbsTarget/carbTarget, fatTarget, trainingProfile, units.
 */
(function(root){
'use strict';
if(root.EvolvOnboardingV200)return;
const doc=root.document;
const DRAFT_KEY='evolvOnboardingV200Draft';
// TODO(ÅLDERSGRÄNS): privacy.html still has the placeholder [ÅLDERSGRÄNS, t.ex. 13]. Keep these in sync when it is decided.
const MIN_AGE=13;
const KCAL_PER_KG=7700;
const DAYS=['Mån','Tis','Ons','Tor','Fre','Lör','Sön'];
const MONTHS=['januari','februari','mars','april','maj','juni','juli','augusti','september','oktober','november','december'];
const reduced=()=>root.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nf=(v,d=0)=>Number(v).toLocaleString('sv-SE',{minimumFractionDigits:d,maximumFractionDigits:d});
const r10=v=>Math.round(v/10)*10;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const LB=0.45359237;
const pad=n=>String(n).padStart(2,'0');
const iso=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());

/* ---------- haptics ---------- */
let lastTick=0;
function tick(){const now=Date.now();if(now-lastTick<35)return;lastTick=now;try{const H=root.Capacitor?.Plugins?.Haptics;if(H?.selectionChanged){H.selectionChanged();return}root.navigator?.vibrate?.(1)}catch(e){}}

/* ---------- options ---------- */
const OPT={
  sex:[['male','Man'],['female','Kvinna']],
  freq:[['0','Tränar inte just nu','0 pass i veckan',0,0],['1','1–2 pass i veckan','',0.1,2],['3','3–4 pass i veckan','',0.175,4],['5','5–6 pass i veckan','',0.25,5],['7','Varje dag eller mer','7+ pass i veckan',0.325,6]],
  daily:[['sedentary','Mest stillasittande','Kontorsjobb eller studier, under ca 5 000 steg om dagen',1.2],['light','Lätt aktiv','Går en del, ca 5 000–8 000 steg om dagen',1.3],['active','Aktiv','På fötterna mycket, ca 8 000–12 000 steg om dagen',1.4],['very','Mycket aktiv','Fysiskt jobb eller över 12 000 steg om dagen',1.55]],
  lift:[['none','Aldrig styrketränat','',0],['beginner','Nybörjare','Under 1 år av regelbunden träning',1],['intermediate','Medelnivå','1–3 år, följer ett program',2],['advanced','Avancerad','Över 3 år, progressionen går långsamt',3]],
  cardio:[['none','Ingen kondition','',0],['some','Lite','Någon gång i veckan',1],['moderate','Måttligt','2–3 pass i veckan',2],['lots','Mycket','4+ pass eller uthållighetsidrott',3]],
  goal:[['loss','Gå ner i vikt','Minska fett och behåll muskler'],['maintain','Behålla vikten','Bygg om kroppen eller prestera på samma vikt'],['gain','Gå upp i vikt','Bygg muskler med ett kontrollerat överskott']],
  diet:[['balanced','Balanserad','Ca 30 % av energin från fett, resten kolhydrater'],['lowcarb','Lågkolhydrat','Ca 40 % fett, färre kolhydrater'],['highcarb','Högkolhydrat','Ca 20 % fett, mer bränsle för volymträning'],['keto','Keto','Max 30 g kolhydrater, resten fett'],['plant','Vegetarisk / vegansk','Balanserad fördelning med växtbaserade källor']],
  protein:[['1.6','Måttligt','1,6 g per kg kroppsvikt',1.6],['2','Högt','2,0 g per kg kroppsvikt',2.0],['2.4','Mycket högt','2,4 g per kg kroppsvikt',2.4]],
  length:[['30','30 min'],['45','45 min'],['60','60 min'],['75','75 min'],['90','90+ min']],
  location:[['large','Stort gym','Fullt utrustat kommersiellt gym'],['small','Litet gym','Begränsat med maskiner'],['home','Hemmagym','Skivstång, hantlar eller rack hemma'],['none','Hemma utan utrustning','Kroppsvikt och gummiband']],
  equipment:[['barbell','Skivstång'],['dumbbells','Hantlar'],['bench','Bänk'],['rack','Rack'],['cable','Kabelmaskin'],['machines','Maskiner'],['smith','Smithmaskin'],['kettlebell','Kettlebells'],['pullup','Chinsstång'],['bands','Gummiband'],['bodyweight','Kroppsvikt']],
  dist:[['even','Jämnt varje dag','Samma kalorimål alla dagar'],['training','Mer på träningsdagar','Mer kolhydrater när du tränar, mindre på vilodagar']]
};
const EQUIP_BY_LOCATION={large:['barbell','dumbbells','bench','rack','cable','machines','smith','kettlebell','pullup','bodyweight'],small:['barbell','dumbbells','bench','rack','cable','pullup','bodyweight'],home:['barbell','dumbbells','bench','rack','pullup','bodyweight'],none:['bands','bodyweight']};
const BF={male:[[8,10],[11,13],[14,16],[17,19],[20,24],[25,29],[30,34],[35,39],[40,45]],female:[[15,17],[18,20],[21,23],[24,27],[28,31],[32,35],[36,39],[40,44],[45,50]]};
const opt=(list,key)=>list.find(x=>x[0]===String(key));

/* ---------- answers ---------- */
const now=new Date();
const defaults=()=>({name:'',email:'',consent:false,sex:'',birth:{y:now.getFullYear()-25,m:0,d:1},heightCm:175,heightUnit:'cm',weightKg:75,weightUnit:'kg',bodyFat:'',freq:'',daily:'',lift:'',cardio:'',goal:'',goalWeightKg:null,ratePct:null,diet:'balanced',protein:'2',days:null,length:'60',location:'',equipment:null,dist:'even',done:{basics:false,goal:false,program:false},asked:[]});
let A=defaults(),mode='new',index=0,host=null,shadow=null,stage=null,busy=false;
function loadDraft(){try{const d=JSON.parse(localStorage.getItem(DRAFT_KEY)||'null');if(d&&d.a&&(d.v===1||d.v===2)){A=Object.assign(defaults(),d.a);if(d.v===2)return d.id||'welcome';return oldFlowV1()[d.i||0]||'welcome'}}catch(e){}return 'welcome'}
function saveDraft(){try{localStorage.setItem(DRAFT_KEY,JSON.stringify({v:2,a:A,id:current(),i:index,mode}))}catch(e){}}
function clearDraft(){try{localStorage.removeItem(DRAFT_KEY)}catch(e){}}

/* ---------- maths ---------- */
function ageFrom(b,today=new Date()){let a=today.getFullYear()-b.y;if(today.getMonth()<b.m||(today.getMonth()===b.m&&today.getDate()<b.d))a--;return a}
function bfValue(){if(A.bodyFat===''||A.bodyFat==='unknown')return null;const r=BF[A.sex==='female'?'female':'male'][Number(A.bodyFat)];return r?(r[0]+r[1])/2:null}
function calc(){
  const w=A.weightKg,h=A.heightCm,age=ageFrom(A.birth),female=A.sex==='female',bf=bfValue();
  const lbm=bf!=null?w*(1-bf/100):null;
  const mifflin=10*w+6.25*h-5*age+(female?-161:5);
  const bmr=lbm!=null?370+21.6*lbm:mifflin;
  const method=lbm!=null?'katch':'mifflin';
  const base=(opt(OPT.daily,A.daily)||OPT.daily[0])[3],bonus=(opt(OPT.freq,A.freq)||OPT.freq[0])[3];
  const pal=Math.round((base+bonus)*1000)/1000;
  const tdee=r10(bmr*pal);
  const goal=A.goal||'maintain',pct=goal==='maintain'?0:(A.ratePct??rateDefault(goal));
  const kgWeek=w*pct/100,sign=goal==='loss'?-1:goal==='gain'?1:0;
  const rawDelta=sign*kgWeek*KCAL_PER_KG/7,delta=r10(rawDelta);
  const floor=Math.max(Math.round(bmr/10)*10,female?1200:1500);
  let target=tdee+delta,floored=false;if(target<floor){target=floor;floored=true}
  const goalWeight=goal==='maintain'?w:(A.goalWeightKg??w);
  const weeks=kgWeek>0?Math.abs(goalWeight-w)/kgWeek:0;
  const eta=new Date();eta.setDate(eta.getDate()+Math.round(weeks*7));
  // protein reference weight: with a high body-fat estimate use lean mass / 0.8 so protein is not inflated by fat mass
  const highBf=bf!=null&&bf>(female?32:25),refW=highBf?Math.min(w,lbm/0.8):w;
  const gpk=(opt(OPT.protein,A.protein)||OPT.protein[1])[3];
  const protein=Math.round(refW*gpk/5)*5;
  const days=trainingDays(),dayKcal=distribute(target,days,floor);
  const fatPct={balanced:.3,lowcarb:.4,highcarb:.2,plant:.3}[A.diet]??.3;
  const fatMin=Math.round(0.6*w);
  const plan=dayKcal.map((kcal,i)=>{let p=protein,c,f;if(A.diet==='keto'){c=30;f=Math.max(fatMin,Math.round((kcal-p*4-c*4)/9))}else{f=Math.max(fatMin,Math.round(target*fatPct/9));c=Math.round((kcal-p*4-f*9)/4);if(c<0){c=0}}return{day:DAYS[i],training:days.includes(i),kcal,protein:p,carbs:c,fat:f}});
  const avg=k=>Math.round(plan.reduce((s,d)=>s+d[k],0)/7);
  return{w,h,age,bf,lbm,bmr:Math.round(bmr),mifflin:Math.round(mifflin),method,base,bonus,pal,tdee,goal,pct,kgWeek,delta,floor,floored,target,goalWeight,weeks,eta,refW,highBf,gpk,protein,plan,avg:{kcal:avg('kcal'),protein:avg('protein'),carbs:avg('carbs'),fat:avg('fat')}};
}
function rateDefault(goal){return goal==='loss'?0.5:goal==='gain'?0.25:0}
function rateRange(goal){return goal==='loss'?[0.25,1.0]:[0.1,0.5]}
function recommendedDays(){return {none:3,beginner:3,intermediate:4,advanced:5}[A.lift]||3}
function trainingDays(){const n=Number(A.days??recommendedDays());return({0:[],1:[0],2:[0,3],3:[0,2,4],4:[0,1,3,4],5:[0,1,2,3,4],6:[0,1,2,3,4,5],7:[0,1,2,3,4,5,6]})[n]||[]}
function distribute(target,days,floor){
  const n=days.length;if(A.dist!=='training'||n===0||n===7)return Array(7).fill(target);
  let d=r10(target*0.1),rest=target-d*n/(7-n);
  if(rest<floor){rest=floor;d=Math.max(0,(target-floor)*(7-n)/n)}
  const train=r10(target+d),restK=Math.round((7*target-n*train)/(7-n));
  return Array.from({length:7},(_,i)=>days.includes(i)?train:restK);
}

/* ---------- flow ---------- */
const SECTION_OF={goal:0,name:0,sex:0,birth:0,height:0,weight:0,bodyfat:0,freq:0,daily:0,lift:0,cardio:0,tdee:0,goalweight:1,rate:1,summary:1,diet:2,protein:2,days:2,length:2,location:2,equipment:2,dist:2};
function flow(){
  // v220: goal first, then first name + plan name; email/consent ("Spara din plan") come last, after the results preview.
  const f=[];if(mode==='new')f.push('welcome');
  f.push('goal');if(mode==='new')f.push('name');
  f.push('road0','sex','birth','height','weight','bodyfat','freq','daily','lift','cardio','tdee','road1');
  if(A.goal&&A.goal!=='maintain')f.push('goalweight','rate');
  f.push('summary','road2','diet','protein','days','length','location','equipment','dist','building','reveal');
  if(mode==='new')f.push('preview','account');
  return f;
}
const current=()=>flow()[index];
function oldFlowV1(){const f=['welcome','account','road0','sex','birth','height','weight','bodyfat','freq','daily','lift','cardio','tdee','road1','goal'];if(A.goal&&A.goal!=='maintain')f.push('goalweight','rate');f.push('summary','road2','diet','protein','days','length','location','equipment','dist','building','reveal');return f}
function suggestPlanName(n){n=String(n||'').trim();return n?(/[sxz]$/i.test(n)?n+' plan':n+'s plan'):'Min plan'}
function planName(){const v=String(A.planName||'').trim();return A.planNameEdited&&v?v:suggestPlanName(A.name)}
const preHint=t=>'<p class="hint pre">'+t+'</p>';

/* ---------- markup helpers ---------- */
function shake(n){if(!n||reduced())return;n.classList.remove('shake');void n.offsetWidth;n.classList.add('shake')}
const check='<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const chev='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
function bars(level){return '<span class="lvl" aria-hidden="true">'+[1,2,3].map(i=>'<i class="'+(i<=level?'on':'')+'" style="height:'+(2+i*5)+'px"></i>').join('')+'</span>'}
function options(name,list,selected,extra){return '<div class="opts" role="radiogroup">'+list.map(o=>'<button type="button" class="opt'+(String(selected)===o[0]?' sel':'')+'" role="radio" aria-checked="'+(String(selected)===o[0])+'" data-pick="'+name+'" data-val="'+esc(o[0])+'">'+(extra?extra(o):'')+'<span class="opt-txt"><span class="opt-t">'+esc(o[1])+'</span>'+(o[2]&&typeof o[2]==='string'?'<span class="opt-d">'+esc(o[2])+'</span>':'')+'</span><span class="radio" aria-hidden="true"></span></button>').join('')+'</div>'}
function head(title,sub){return '<h1 class="title">'+title+'</h1>'+(sub?'<p class="sub">'+sub+'</p>':'')}
function torsoOld(i,female){
  const s=i/8,sh=female?30-s*1:34+s*2,wa=female?17+s*15:20+s*18,hp=female?27+s*14:25+s*13,cx=50;
  const p='M'+(cx-sh)+' 22 C'+(cx-sh-2)+' 40 '+(cx-wa-2)+' 56 '+(cx-wa)+' 70 C'+(cx-wa)+' 80 '+(cx-hp)+' 88 '+(cx-hp)+' 104 L'+(cx+hp)+' 104 C'+(cx+hp)+' 88 '+(cx+wa)+' 80 '+(cx+wa)+' 70 C'+(cx+wa+2)+' 56 '+(cx+sh+2)+' 40 '+(cx+sh)+' 22 Q'+cx+' 14 '+(cx-sh)+' 22Z';
  const abs=i<3?'<path d="M50 44v38M42 52h16M42 62h16M43 72h14" stroke="rgba(255,255,255,'+(0.32-i*0.09)+')" stroke-width="1.2" fill="none" stroke-linecap="round"/>':'';
  const chest=female?'':'<path d="M'+(cx-sh+8)+' 38q'+(sh-8)+' 8 '+(sh-8)+' 0M'+(cx+sh-8)+' 38q-'+(sh-8)+' 8 -'+(sh-8)+' 0" stroke="rgba(255,255,255,.14)" stroke-width="1.2" fill="none"/>';
  return '<svg viewBox="0 0 100 110" aria-hidden="true"><path d="'+p+'" fill="#1c1d20" stroke="#5b5f68" stroke-width="1.4"/>'+chest+abs+'</svg>';
}

function torso(i,female){
  const s=i/8,cx=50,S=female?29+s*4:33+s*5,W=female?16+s*19:17+s*21,H=female?26+s*14:21+s*15,B=W+s*7;
  const L=(x)=>(cx-x).toFixed(1),R=(x)=>(cx+x).toFixed(1);
  const d='M'+L(6)+' 4 L'+L(6)+' 13 Q'+L(8)+' 19 '+L(S-4)+' 21 Q'+L(S+1)+' 23 '+L(S)+' 31 L'+L(S-4)+' 42 C'+L(S-5)+' 52 '+L(B)+' 60 '+L(W)+' 72 C'+L(W)+' 84 '+L(H)+' 92 '+L(H)+' 106 L'+R(H)+' 106 C'+R(H)+' 92 '+R(W)+' 84 '+R(W)+' 72 C'+R(B)+' 60 '+R(S-5)+' 52 '+R(S-4)+' 42 L'+R(S)+' 31 Q'+R(S+1)+' 23 '+R(S-4)+' 21 Q'+R(8)+' 19 '+R(6)+' 13 L'+R(6)+' 4 Z';
  const a=Math.max(0,.34-i*.1),abs=a>0?'<path d="M50 40v40M43 50q7 2 14 0M43 60q7 2 14 0M44 70q6 2 12 0" stroke="rgba(255,255,255,'+a.toFixed(2)+')" stroke-width="1.1" fill="none" stroke-linecap="round"/>':'';
  const pec=female?'':'<path d="M'+L(S-7)+' 33q'+(S-8).toFixed(1)+' 9 '+(S-7).toFixed(1)+' 2M'+R(S-7)+' 33q-'+(S-8).toFixed(1)+' 9 -'+(S-7).toFixed(1)+' 2" stroke="rgba(255,255,255,'+(0.2-s*.12).toFixed(2)+')" stroke-width="1.1" fill="none" stroke-linecap="round"/>';
  return '<svg viewBox="0 0 100 110" aria-hidden="true"><path d="'+d+'" fill="#1b1c1f" stroke="#60646d" stroke-width="1.3" stroke-linejoin="round"/>'+pec+abs+'</svg>';
}
/* ---------- screens ---------- */
function fmtW(kg,unit,d=1){return unit==='lb'?nf(kg/LB,d)+' lb':nf(kg,d)+' kg'}
function fmtH(cm,unit){if(unit==='ft'){const inch=Math.round(cm/2.54),ft=Math.floor(inch/12);return ft+'′ '+(inch-ft*12)+'″'}return cm+' cm'}
function roadmap(n){
  const steps=[['Grunder','Kön, ålder, längd och vikt'],['Mål','Målvikt och takt'],['Program','Kost och träning']];
  const greet=n===0?(mode==='recalc'?'Uppdatera din plan':'Kul att träffas, '+esc(A.name||'du')+'!'):n===1?'Grunderna är klara':'Snart klart';
  const sub=n===0?(mode==='recalc'?'Gå igenom stegen så räknar vi om.':'Tre korta steg, ungefär tre minuter.'):n===1?'Nu sätter vi ditt mål.':'Sista steget: hur du vill äta och träna.';
  return head(greet,sub)+'<ol class="road">'+steps.map((s,i)=>{const st=i<n?'done':i===n?'now':'later';return '<li class="'+st+'"><span class="road-dot">'+(st==='done'?check:(i+1))+'</span><span><span class="road-t">'+s[0]+'</span><span class="road-d">'+s[1]+'</span></span></li>'}).join('')+'</ol>';
}
const SCREENS={
  welcome:{cta:'Kom igång',noHead:true,html:()=>'<div class="welcome"><div class="mark"><img src="evolv_logo_mark.svg" alt="" onerror="this.remove()"><span>evolve</span></div>'+trendCard()+'<h1 class="title big">Träning och kost som anpassar sig efter dig.</h1><p class="sub">Evolve justerar dina makron varje vecka efter hur vikten rör sig.</p><ul class="facts"><li><b>Adaptiva makron</b><span>Målen följer din trend, inte en gissning.</span></li><li><b>AI-coach</b><span>Svarar utifrån dina egna loggar.</span></li><li><b>Måltidsskanning</b><span>Fota maten, granska och logga.</span></li></ul></div>',secondary:()=>root.EvolvPhase4G1?.chooseBackup?'<button type="button" class="link" data-act="import">Jag har en säkerhetskopia</button>':''},
  name:{cta:'Fortsätt',html:()=>head('Vad heter du?','Då döper vi planen efter dig.')+'<label class="field"><span>Förnamn</span><input id="fName" enterkeyhint="next" autocomplete="given-name" autocapitalize="words" autocorrect="off" maxlength="40" value="'+esc(A.name)+'" placeholder="Ditt förnamn"></label><label class="field"><span>Planens namn</span><input id="fPlan" enterkeyhint="done" autocomplete="off" autocapitalize="sentences" maxlength="40" value="'+esc(planName())+'" placeholder="Min plan"></label><p class="err" id="fErr" role="alert" hidden></p>'+preHint('Förslag utifrån ditt namn. Du kan ändra det.'),valid:()=>A.name.trim().length>0},
  account:{cta:'Spara plan',secondary:()=>root.EvolvPremiumV180?.openPremium?'<button type="button" class="link" data-act="savepremium">Spara och se vad Premium ger</button>':'',html:()=>head('Spara din plan',esc(planName())+' sparas på den här enheten.')+'<button type="button" class="apple" disabled aria-disabled="true"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M16.4 12.6c0-2.6 2.1-3.8 2.2-3.9-1.2-1.8-3.1-2-3.7-2-1.6-.2-3.1.9-3.9.9-.8 0-2-.9-3.4-.9-1.7 0-3.3 1-4.2 2.6-1.8 3.1-.5 7.7 1.3 10.2.9 1.2 1.9 2.6 3.2 2.6 1.3-.1 1.8-.8 3.3-.8s2 .8 3.4.8c1.4 0 2.3-1.3 3.1-2.5 1-1.4 1.4-2.8 1.4-2.9 0 0-2.7-1-2.7-4.1zM13.9 4.9c.7-.9 1.2-2 1.1-3.2-1 0-2.3.7-3 1.6-.7.8-1.2 2-1.1 3.1 1.1.1 2.3-.6 3-1.5z"/></svg>Fortsätt med Apple<span class="soon">Kommer snart</span></button><div class="or"><span>eller med e-post</span></div><label class="field"><span>Förnamn</span><input id="fName" enterkeyhint="next" autocomplete="given-name" autocapitalize="words" autocorrect="off" maxlength="40" value="'+esc(A.name)+'" placeholder="Ditt förnamn"></label><label class="field"><span>E-post</span><span class="inp"><input id="fEmail" type="email" inputmode="email" enterkeyhint="done" autocomplete="email" autocapitalize="off" autocorrect="off" spellcheck="false" maxlength="120" value="'+esc(A.email)+'" placeholder="namn@exempel.se"><svg class="tick" viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></span></label><p class="err" id="fErr" role="alert" hidden></p><label class="consent"><input type="checkbox" id="fConsent"'+(A.consent?' checked':'')+'><span class="box" aria-hidden="true">'+check+'</span><span>Jag har läst <a href="privacy.html" target="_blank" rel="noopener">integritetspolicyn</a> och godkänner att Evolve sparar mina uppgifter för att räkna ut min plan.</span></label>',valid:()=>A.name.trim().length>0&&validEmail(A.email)&&A.consent},
  road0:{cta:()=>mode==='recalc'?'Börja':'Starta grunderna',noHead:true,html:()=>roadmap(0)},
  sex:{html:()=>head('Vilket är ditt biologiska kön?')+options('sex',OPT.sex,A.sex),valid:()=>!!A.sex},
  birth:{html:()=>head('När är du född?')+'<div class="wheels" id="dateWheels"></div><p class="age" id="ageOut"></p><div class="banner" id="ageGate" hidden>Evolve är för personer som är '+MIN_AGE+' år eller äldre.</div>',valid:()=>{const a=ageFrom(A.birth);return a>=MIN_AGE&&a<=100}},
  height:{html:()=>head('Hur lång är du?')+unitToggle('heightUnit',[['cm','cm'],['ft','ft/in']],A.heightUnit)+'<div class="picker"><div class="bignum"><span id="hOut"></span><small id="hUnit"></small></div><div class="wheels single" id="hWheel"></div></div>',valid:()=>A.heightCm>=120&&A.heightCm<=230},
  weight:{html:()=>head('Vad väger du just nu?')+unitToggle('weightUnit',[['kg','kg'],['lb','lb']],A.weightUnit)+'<div class="picker"><div class="bignum"><span id="wOut"></span><small id="wUnit"></small></div><div id="wRuler"></div></div>',valid:()=>A.weightKg>=30&&A.weightKg<=250},
  bodyfat:{html:()=>{const r=BF[A.sex==='female'?'female':'male'];return head('Ungefär vilken kroppsfettnivå har du?','Välj bilden som liknar dig mest.')+'<div class="bf">'+r.map((x,i)=>'<button type="button" class="bf-c'+(String(A.bodyFat)===String(i)?' sel':'')+'" data-pick="bodyFat" data-val="'+i+'" aria-pressed="'+(String(A.bodyFat)===String(i))+'">'+torso(i,A.sex==='female')+'<span>'+x[0]+'–'+x[1]+' %</span></button>').join('')+'</div><button type="button" class="opt wide'+(A.bodyFat==='unknown'?' sel':'')+'" data-pick="bodyFat" data-val="unknown" aria-pressed="'+(A.bodyFat==='unknown')+'"><span class="opt-txt"><span class="opt-t">Vet inte</span><span class="opt-d">Då räknar vi med Mifflin–St Jeor i stället</span></span><span class="radio" aria-hidden="true"></span></button>'},valid:()=>A.bodyFat!==''},
  freq:{html:()=>head('Hur ofta tränar du?')+options('freq',OPT.freq,A.freq,o=>bars(Math.min(3,OPT.freq.indexOf(o)))),valid:()=>!!A.freq},
  daily:{html:()=>head('Hur aktiv är du utanför träningen?')+options('daily',OPT.daily,A.daily,o=>bars(OPT.daily.indexOf(o))),valid:()=>!!A.daily},
  lift:{html:()=>head('Hur van är du vid styrketräning?')+options('lift',OPT.lift,A.lift,o=>bars(o[3])),valid:()=>!!A.lift},
  cardio:{html:()=>head('Hur mycket kondition tränar du?')+options('cardio',OPT.cardio,A.cardio,o=>bars(o[3])),valid:()=>!!A.cardio},
  tdee:{cta:'Fortsätt',html:()=>{const c=calc();return head('Din förbrukning')+'<div class="chat" id="chat"><div class="msg coach"><span class="who"><i>e</i>Evolve Coach</span><p>Utifrån dina svar gör du av med ungefär</p><p class="kcal"><b>'+nf(c.tdee)+'</b> kcal per dag</p><p>Det är din startpunkt. Jag justerar siffran varje vecka när du loggar vikt och mat.</p></div></div><div class="chips" id="chips">'+FOLLOW.filter(f=>!A.asked.includes(f[0])).map(f=>'<button type="button" class="chip" data-ask="'+f[0]+'">'+f[1]+'</button>').join('')+'</div>'}},
  road1:{cta:'Starta mål',noHead:true,html:()=>roadmap(1)},
  goal:{html:()=>head('Vad är ditt mål?')+options('goal',OPT.goal,A.goal),valid:()=>!!A.goal},
  goalweight:{html:()=>head(A.goal==='loss'?'Vilken vikt siktar du på?':'Vilken vikt vill du nå?')+unitToggle('weightUnit',[['kg','kg'],['lb','lb']],A.weightUnit)+'<div class="picker"><div class="bignum"><span id="gwOut"></span><small id="gwUnit"></small></div><div id="gwRuler"></div></div><p class="hint center" id="gwHint"></p>',valid:()=>{const g=A.goalWeightKg;return g!=null&&(A.goal==='loss'?g<A.weightKg:g>A.weightKg)}},
  rate:{html:()=>{const[a,b]=rateRange(A.goal);return head(A.goal==='loss'?'Hur snabbt vill du gå ner?':'Hur snabbt vill du gå upp?','Procent av kroppsvikten per vecka.')+'<div class="rate"><div class="rate-big"><span id="rPct"></span><small>% per vecka</small></div><p class="rate-kg" id="rKg"></p><input type="range" id="rSlider" min="'+a+'" max="'+b+'" step="0.05" value="'+(A.ratePct??rateDefault(A.goal))+'" aria-label="Takt i procent per vecka"><div class="rate-scale"><span>Lugnt</span><span>Standard</span><span>Aggressivt</span></div><div class="stats"><div><span>Kcal per dag</span><b id="rKcal"></b></div><div><span>Beräknat klart</span><b id="rEta"></b></div></div><div class="banner warn" id="rWarn" hidden></div></div>'}},
  summary:{cta:'Fortsätt',html:()=>{const c=calc(),sign=c.delta>0?'+':c.delta<0?'−':'±';const goalTxt=c.goal==='maintain'?'Du vill behålla vikten, så ditt mål är lika med din förbrukning.':(c.goal==='loss'?'För att gå ner ':'För att gå upp ')+nf(c.kgWeek,2)+' kg i veckan behövs ungefär '+nf(c.kgWeek,2)+' × 7 700 kcal ÷ 7 dagar ≈ '+nf(Math.abs(c.delta))+' kcal '+(c.goal==='loss'?'underskott':'överskott')+' per dag.';return head('Din målplan')+'<div class="ledger"><div><span>Uppskattad förbrukning</span><b>'+nf(c.tdee)+'</b></div><div><span>'+(c.goal==='loss'?'Underskott':c.goal==='gain'?'Överskott':'Justering')+'</span><b>'+sign+' '+nf(Math.abs(c.target-c.tdee))+'</b></div><div class="total"><span>Dagligt kalorimål</span><b>'+nf(c.target)+' <small>kcal</small></b></div></div><p class="explain">'+goalTxt+'</p>'+(c.floored?'<div class="banner warn">Målet har höjts till '+nf(c.floor)+' kcal så att du inte äter under din uppskattade viloomsättning (BMR).</div>':'')+(c.goal!=='maintain'?'<p class="explain">Med den takten når du <b>'+fmtW(c.goalWeight,A.weightUnit)+'</b> runt <b>'+c.eta.toLocaleDateString('sv-SE',{day:'numeric',month:'long',year:'numeric'})+'</b>.</p>':'')+'<p class="explain dim">Kroppen följer sällan en rak linje. Varje vecka jämför Evolve din viktkurva med vad du ätit och räknar om förbrukningen, så målet blir mer träffsäkert ju längre du loggar.</p>'}},
  road2:{cta:'Starta program',noHead:true,html:()=>roadmap(2)},
  diet:{html:()=>head('Hur vill du helst äta?')+options('diet',OPT.diet,A.diet)+(A.diet==='balanced'?preHint('Förvalt. Ändra om du äter på ett annat sätt.'):''),valid:()=>!!A.diet},
  protein:{html:()=>{const c=calc();return head('Hur mycket protein vill du äta?','Forskningen stödjer 1,6–2,2 g per kg.')+options('protein',OPT.protein.map(o=>[o[0],o[1]+(o[0]===(A.goal==='loss'?'2.4':'2')?' · Rekommenderas':''),o[2]+' · ca '+Math.round(c.refW*o[3]/5)*5+' g per dag']),A.protein)+(c.highBf?'<p class="hint">Eftersom din fettprocent är högre räknar vi på en justerad vikt ('+nf(c.refW)+' kg) så att proteinmålet blir rimligt.</p>':'')},valid:()=>!!A.protein},
  days:{html:()=>{const rec=recommendedDays(),cur=A.days??rec;return head('Hur många dagar i veckan vill du träna?','Vi rekommenderar '+rec+' dagar utifrån din erfarenhet.')+(A.days==null?preHint('Förvalt utifrån din träningsvana.'):'')+'<div class="seg7" role="radiogroup">'+[1,2,3,4,5,6,7].map(n=>'<button type="button" role="radio" aria-checked="'+(n===cur)+'" class="'+(n===cur?'sel':'')+'" data-pick="days" data-val="'+n+'">'+n+(n===rec?'<em>Rek.</em>':'')+'</button>').join('')+'</div><div class="weekrow">'+DAYS.map((d,i)=>'<span class="'+(trainingDays().includes(i)?'on':'')+'">'+d+'</span>').join('')+'</div><p class="hint">'+(cur===rec?'<span class="badge">Rekommenderas</span> ':'')+'Fler pass är inte alltid bättre. Det som räknas är att du klarar av att hålla det över tid.</p>'}},
  length:{html:()=>head('Hur långa pass brukar du köra?')+'<div class="opts">'+OPT.length.map(o=>'<button type="button" class="opt'+(A.length===o[0]?' sel':'')+'" role="radio" aria-checked="'+(A.length===o[0])+'" data-pick="length" data-val="'+o[0]+'"><span class="opt-txt"><span class="opt-t">'+o[1]+(o[0]==='60'?' <span class="badge">Rekommenderas</span>':'')+'</span></span><span class="radio" aria-hidden="true"></span></button>').join('')+'</div>',valid:()=>!!A.length},
  location:{html:()=>head('Var tränar du oftast?')+options('location',OPT.location,A.location),valid:()=>!!A.location},
  equipment:{html:()=>{const eq=A.equipment||EQUIP_BY_LOCATION[A.location]||[];return head('Vilken utrustning har du tillgång till?','Justera om något saknas.')+'<div class="eq">'+OPT.equipment.map(o=>'<button type="button" class="eq-c'+(eq.includes(o[0])?' sel':'')+'" aria-pressed="'+eq.includes(o[0])+'" data-eq="'+o[0]+'"><span class="box" aria-hidden="true">'+check+'</span>'+o[1]+'</button>').join('')+'</div>'},valid:()=>(A.equipment||EQUIP_BY_LOCATION[A.location]||[]).length>0},
  dist:{html:()=>head('Hur vill du fördela kalorierna över veckan?')+options('dist',OPT.dist,A.dist)+(A.dist==='even'?preHint('Förvalt: samma mål alla dagar. Ändra om du vill.'):'')+'<div id="distPrev"></div>',valid:()=>!!A.dist},
  building:{cta:null,noHead:true,html:()=>'<div class="build"><div class="spinner" aria-hidden="true"><svg class="spin" viewBox="0 0 48 48"><circle cx="24" cy="24" r="20" fill="none" stroke="#1f262e" stroke-width="3"/><circle class="arc" cx="24" cy="24" r="20" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-dasharray="40 200"/></svg><span class="okc"><svg viewBox="0 0 16 16"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></span></div><h1 class="title">Bygger din plan</h1><ul class="steps" id="bSteps">'+buildSteps().map(s=>'<li><span class="road-dot">'+check+'</span><span class="st"><b>'+s[0]+'</b><small>'+esc(s[1])+'</small></span></li>').join('')+'</ul></div>'},
  reveal:{cta:()=>mode==='new'?'Fortsätt':'Öppna Evolve',noHead:true,html:()=>{const c=calc(),varied=new Set(c.plan.map(d=>d.kcal)).size>1;return '<p class="eyebrow">'+esc(planName())+' är klar</p><div class="hero"><b>'+nf(c.target)+'</b><span>kcal per dag'+(varied?' i snitt':'')+'</span></div><div class="macros">'+[['p','Protein',c.avg.protein],['c','Kolhydrater',c.avg.carbs],['f','Fett',c.avg.fat]].map(m=>'<div class="m-'+m[0]+'"><i></i><span>'+m[1]+'</span><b>'+m[2]+' g</b></div>').join('')+'</div>'+weekStrip(c)+'<p class="explain dim">Startpunkt: '+(c.method==='katch'?'Katch–McArdle':'Mifflin–St Jeor')+' × aktivitetsfaktor '+nf(c.pal,3)+'. Från och med vecka två räknar Evolve om förbrukningen utifrån din viktkurva och dina loggar.</p>'},secondary:()=>mode!=='new'&&root.EvolvPremiumV180?.openPremium?'<button type="button" class="link" data-act="premium">Se vad Premium ger</button>':''},
  preview:{cta:'Spara din plan',html:()=>previewHtml()}
};
function buildSteps(){const c=calc(),g=(OPT.goal.find(o=>o[0]===c.goal)||['','Ditt mål'])[1];
  return [['Mål',g+(c.goal!=='maintain'?' · '+nf(c.pct,2)+' % per vecka':'')],['Förbrukning',nf(c.tdee)+' kcal per dag'],['Makron',c.avg.protein+' g protein · '+c.avg.carbs+' g kolhydrater · '+c.avg.fat+' g fett'],['Vecka',trainingDays().length+' träningsdagar · snitt '+nf(c.target)+' kcal']]}
function projection(c){const W=12,w0=A.weightKg,gw=c.goalWeight,step=c.kgWeek;const pts=[];let hit=null;
  for(let k=0;k<=W;k++){let w=w0;if(c.goal==='loss')w=Math.max(gw,w0-k*step);else if(c.goal==='gain')w=Math.min(gw,w0+k*step);if(hit==null&&c.goal!=='maintain'&&Math.abs(w-gw)<1e-6&&k>0)hit=k;pts.push(w)}
  return{pts,hit,end:pts[W]}}
function previewHtml(){const c=calc(),pr=projection(c),u=A.weightUnit,d=pr.end-A.weightKg;
  const title=c.goal==='maintain'?'Stabil vikt de kommande 12 veckorna':(pr.hit?'Målet '+fmtW(c.goalWeight,u)+' vecka '+pr.hit:(d<0?'−':'+')+fmtW(Math.abs(d),u)+' på 12 veckor');
  const vals=pr.pts.concat(c.goal==='maintain'?[A.weightKg-1,A.weightKg+1]:[]);let lo=Math.min(...vals),hi=Math.max(...vals);if(hi-lo<1.5){const m=(hi+lo)/2;lo=m-.75;hi=m+.75}
  const X0=8,X1=312,Y0=14,Y1=118,x=k=>X0+(X1-X0)*k/12,y=v=>Y0+(hi-v)/(hi-lo)*(Y1-Y0);
  const line=pr.pts.map((v,k)=>(k?'L':'M')+x(k).toFixed(1)+' '+y(v).toFixed(1)).join(' ');
  const area=line+' L'+X1+' 132 L'+X0+' 132 Z';
  const ticks=[0,4,8,12].map(k=>'<span style="left:'+(x(k)/320*100).toFixed(2)+'%">'+(k?'v'+k:'Idag')+'</span>').join('');
  const goalLine=c.goal!=='maintain'&&c.goalWeight>=lo&&c.goalWeight<=hi?'<path class="pv-goal" d="M'+X0+' '+y(c.goalWeight).toFixed(1)+' H'+X1+'"/>':'';
  return head(title,'Så här ser '+esc(planName())+' ut om du håller takten.')+'<div class="pv"><div class="pv-h"><span>Nu<b>'+fmtW(A.weightKg,u)+'</b></span><span class="r">Vecka 12<b>'+fmtW(pr.end,u)+'</b></span></div><svg viewBox="0 0 320 132" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="pvFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a9dff" stop-opacity=".34"/><stop offset=".25" stop-color="#3a9dff" stop-opacity=".22"/><stop offset=".5" stop-color="#3a9dff" stop-opacity=".11"/><stop offset=".75" stop-color="#3a9dff" stop-opacity=".04"/><stop offset="1" stop-color="#3a9dff" stop-opacity="0"/></linearGradient></defs><path class="pv-area" d="'+area+'" fill="url(#pvFill)"/>'+goalLine+'<path class="pv-line" pathLength="1" d="'+line+'"/><circle class="pv-end" cx="'+x(12).toFixed(1)+'" cy="'+y(pr.end).toFixed(1)+'" r="4.5"/></svg><div class="pv-x">'+ticks+'</div></div><p class="explain dim">Uppskattning från din valda takt'+(c.goal==='maintain'?'':', '+nf(c.pct,2)+' % av kroppsvikten per vecka')+'. Vikten svänger från dag till dag, därför räknar Evolve om planen varje vecka.</p>'}
const FOLLOW=[['how','Hur räknade du ut det?'],['pal','Vad är aktivitetsfaktorn?'],['adapt','Hur exakt är det?']];
function answer(key){const c=calc();if(key==='how')return c.method==='katch'?'Jag använde Katch–McArdle eftersom du uppskattade din fettprocent till ca '+nf(c.bf)+' %. Det ger en fettfri massa på '+nf(c.lbm,1)+' kg, och viloomsättningen (BMR) blir 370 + 21,6 × '+nf(c.lbm,1)+' ≈ '+nf(c.bmr)+' kcal. Sedan multiplicerar jag med din aktivitetsfaktor '+nf(c.pal,3)+' → '+nf(c.tdee)+' kcal.':'Jag använde Mifflin–St Jeor: 10 × '+nf(c.w,1)+' kg + 6,25 × '+c.h+' cm − 5 × '+c.age+' år '+(A.sex==='female'?'− 161':'+ 5')+' ≈ '+nf(c.bmr)+' kcal i vila. Sedan multiplicerar jag med din aktivitetsfaktor '+nf(c.pal,3)+' → '+nf(c.tdee)+' kcal.';
  if(key==='pal')return 'Aktivitetsfaktorn beskriver hur mycket du rör dig jämfört med vila. Din vardag ('+(opt(OPT.daily,A.daily)||OPT.daily[0])[1].toLowerCase()+') ger '+nf(c.base,3)+', och din träning ('+(opt(OPT.freq,A.freq)||OPT.freq[0])[1].toLowerCase()+') lägger till '+nf(c.bonus,3)+'. Totalt '+nf(c.pal,3)+'.';
  return 'Formler som den här brukar hamna inom ungefär ±10 % för de flesta. Därför är det bara en startpunkt. När du väger dig och loggar mat räknar jag ut din faktiska förbrukning från trenden och justerar målet varje vecka, utan att du behöver göra något.'}
function weekStrip(c){const max=Math.max(...c.plan.map(d=>d.kcal));return '<div class="week" role="table" aria-label="Veckans makron">'+c.plan.map(d=>{const tot=d.protein*4+d.carbs*4+d.fat*9,h=Math.round(64+56*(d.kcal/max-0.75)/0.25);return '<div class="wd'+(d.training?' tr':'')+'" role="row"><span class="wd-d">'+d.day+'</span><div class="stack" style="height:'+clamp(h,40,120)+'px"><i class="sf" style="flex:'+d.fat*9/tot+'"></i><i class="sc" style="flex:'+d.carbs*4/tot+'"></i><i class="sp" style="flex:'+d.protein*4/tot+'"></i></div><span class="wd-k">'+nf(d.kcal)+'</span><span class="wd-t">'+(d.training?'Träning':'Vila')+'</span></div>'}).join('')+'</div>'}
function trendCard(){const n=24,pts=[];let seed=7;const rnd=()=>{seed=(seed*9301+49297)%233280;return seed/233280};for(let i=0;i<n;i++){const t=78.6-i*0.085;pts.push([i,t+(rnd()-.5)*1.1,t])}const x=i=>8+i*(284/(n-1)),y=v=>14+(79.2-v)*(76/3.4);const dots=pts.map(p=>'<circle cx="'+x(p[0]).toFixed(1)+'" cy="'+y(p[1]).toFixed(1)+'" r="2.6" fill="#4f5864"/>').join('');const line='M'+pts.map(p=>x(p[0]).toFixed(1)+' '+y(p[2]).toFixed(1)).join(' L');return '<div class="trend" aria-hidden="true"><div class="trend-h"><span>Förbrukning, uppdaterad i dag</span><b>2 640 kcal</b></div><svg viewBox="0 0 300 100" preserveAspectRatio="none">'+[25,50,75].map(v=>'<line x1="0" x2="300" y1="'+v+'" y2="'+v+'" stroke="#1d1d21" stroke-width="1"/>').join('')+dots+'<path d="'+line+'" fill="none" stroke="#3a9dff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg><div class="trend-l"><span><i style="background:#55555c"></i>Vägning</span><span><i style="background:#3a9dff"></i>Trend</span></div></div>'}
function validEmail(v){return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v).trim())}
function unitToggle(key,list,val){return '<div class="units" role="radiogroup">'+list.map(o=>'<button type="button" role="radio" aria-checked="'+(val===o[0])+'" class="'+(val===o[0]?'sel':'')+'" data-unit="'+key+'" data-val="'+o[0]+'">'+o[1]+'</button>').join('')+'</div>'}

/* ---------- wheel picker ---------- */
const ITEM=44;
function wheel(container,items,selected,onChange,label,onVel){
  const col=doc.createElement('div');col.className='wheel';col.tabIndex=0;col.setAttribute('role','listbox');col.setAttribute('aria-label',label||'');
  col.innerHTML='<div class="wheel-pad"></div>'+items.map((t,i)=>'<div class="wi" role="option" data-i="'+i+'">'+esc(t)+'</div>').join('')+'<div class="wheel-pad"></div>';
  container.append(col);let idx=clamp(selected,0,items.length-1),timer=0;
  const mark=()=>{col.querySelectorAll('.wi').forEach(n=>{const on=Number(n.dataset.i)===idx;n.classList.toggle('on',on);n.setAttribute('aria-selected',on)})};
  const set=(i,smooth)=>{idx=clamp(i,0,items.length-1);col.scrollTo({top:idx*ITEM,behavior:smooth&&!reduced()?'smooth':'auto'});mark()};
  requestAnimationFrame(()=>set(idx,false));
  let lt=0,ts=0,vt=0;col.addEventListener('scroll',()=>{if(onVel){const n=performance.now(),dy=Math.abs(col.scrollTop-lt);if(ts&&n>ts)onVel(Math.min(2,dy/(n-ts)*0.9));lt=col.scrollTop;ts=n;clearTimeout(vt);vt=setTimeout(()=>onVel(0),90)}const i=clamp(Math.round(col.scrollTop/ITEM),0,items.length-1);if(i!==idx){idx=i;mark();tick();onChange(idx)}clearTimeout(timer);timer=setTimeout(()=>{if(Math.abs(col.scrollTop-idx*ITEM)>1)col.scrollTo({top:idx*ITEM,behavior:'smooth'})},140)},{passive:true});
  col.addEventListener('click',e=>{const n=e.target.closest('.wi');if(n){set(Number(n.dataset.i),true);onChange(idx)}});
  col.addEventListener('keydown',e=>{if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();set(idx+(e.key==='ArrowDown'?1:-1),true);onChange(idx)}});
  let drag=null;col.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse')return;drag={y:e.clientY,t:col.scrollTop};col.setPointerCapture(e.pointerId)});col.addEventListener('pointermove',e=>{if(drag)col.scrollTop=drag.t-(e.clientY-drag.y)});col.addEventListener('pointerup',()=>{drag=null});
  return{set:i=>set(i,false),get:()=>idx};
}

/* ---------- ruler ----------
 * A "real wheel" ruler: ticks sit on a virtual cylinder (x = R·sin θ, scale/opacity = cos θ), only the ~55 ticks near the
 * centre exist in the DOM, and everything is moved with transform/opacity in a requestAnimationFrame loop.
 * The whole picker area (big number + ruler) is draggable with pointer or touch. Release keeps the flick speed (inertia),
 * ends rubber-band (offset = 64·over/(over+150), over = max(0, pull-12)) and the value snaps exactly to a valid step. */
const RB=pull=>{const over=Math.max(0,pull-12);return 64*over/(over+150)};
function ruler(container,{min,max,step,value,labelEvery,format,onChange,label,blurEl}){
  const PX=9,R=205,N=Math.round((max-min)/step),HALF=Math.ceil(R*1.3/PX);
  const wrap=doc.createElement('div');wrap.className='ruler-wrap';
  const el=doc.createElement('div');el.className='ruler';el.tabIndex=0;el.setAttribute('role','slider');el.setAttribute('aria-label',label||'');el.setAttribute('aria-valuemin',min);el.setAttribute('aria-valuemax',max);
  const caret=doc.createElement('div');caret.className='ruler-caret';
  wrap.append(el,caret);container.append(wrap);
  const area=container.closest('.picker')||container;
  let p=clamp(Math.round((value-min)/step),0,N),v=0,mode='idle',raf=0,last=0,lastIdx=-1,drag=null,target=p;
  const nodes=new Map(),val=i=>Math.round((min+i*step)*100)/100,rm=reduced();
  const disp=x=>x<0?-RB(-x*PX)/PX:x>N?N+RB((x-N)*PX)/PX:x;
  function make(i){
    const major=i%labelEvery===0,mid=!major&&i%(labelEvery/2)===0;
    const t=doc.createElement('div');t.className='rt';
    const b=doc.createElement('i');b.className='rb '+(major?'maj':mid?'mid':'min');t.append(b);
    if(major){const l=doc.createElement('span');l.className='rl';l.textContent=format(min+i*step);t.append(l)}
    el.append(t);return{t,b,l:t.querySelector('.rl'),major,mid};
  }
  function draw(){
    const c=disp(p),lo=Math.max(0,Math.floor(c)-HALF),hi=Math.min(N,Math.ceil(c)+HALF);
    for(const[i,n]of nodes){if(i<lo||i>hi){n.t.remove();nodes.delete(i)}}
    for(let i=lo;i<=hi;i++){
      const th=(i-c)*PX/R;if(Math.abs(th)>1.3)continue;
      let n=nodes.get(i);if(!n){n=make(i);nodes.set(i,n)}
      const cs=Math.cos(th),x=R*Math.sin(th);
      n.t.style.transform='translate3d('+x.toFixed(2)+'px,0,0)';
      n.t.style.opacity=Math.max(0,cs*cs*(n.major?1:n.mid?.9:.78)).toFixed(3);
      n.b.style.transform='scaleY('+(0.42+0.58*cs).toFixed(3)+')';
      if(n.l)n.l.style.transform='translateX(-50%) scaleX('+Math.max(.25,cs).toFixed(3)+')';
    }
  }
  function commit(){
    const idx=clamp(Math.round(p),0,N);
    if(idx!==lastIdx){const first=lastIdx<0;lastIdx=idx;el.setAttribute('aria-valuenow',val(idx));if(!first){tick();onChange(val(idx))}}
    if(blurEl&&!rm){const b=Math.min(2,Math.abs(v)*0.008);blurEl.style.filter=b>0.12?'blur('+b.toFixed(2)+'px)':''}
  }
  function frame(now){
    raf=0;const dt=Math.min(.05,(now-last)/1000||.016);last=now;
    if(mode==='fling'){
      if(p<0||p>N){const b=p<0?0:N;const k=170,cc=26;const a=-k*(p-b)-cc*v;v+=a*dt;p+=v*dt;if(Math.abs(p-b)<.02&&Math.abs(v)<.5){p=b;v=0;mode='idle'}}
      else{v*=Math.exp(-dt/.34);p+=v*dt;if(Math.abs(v)<4){mode='snap'}}
    }
    if(mode==='snap'){
      const t=clamp(Math.round(p),0,N);const k=420,cc=2*Math.sqrt(k);const a=-k*(p-t)-cc*v;v+=a*dt;p+=v*dt;
      if(Math.abs(p-t)<.004&&Math.abs(v)<.4){p=t;v=0;mode='idle'}
    }
    draw();commit();
    if(mode!=='idle'||drag)raf=requestAnimationFrame(frame);else{if(blurEl)blurEl.style.filter='';}
  }
  function kick(){if(!raf){last=performance.now();raf=requestAnimationFrame(frame)}}
  function goTo(i,smooth){target=clamp(i,0,N);if(smooth&&!rm){mode='snap';p=clamp(p,0,N);v=0;
      // glide: a critically damped pull toward target
      const from=p,t0=performance.now(),dur=Math.min(380,120+Math.abs(target-from)*16);
      const ease=x=>1-Math.pow(1-x,3);mode='tween';cancelAnimationFrame(raf);raf=0;
      const stepF=now=>{const u=clamp((now-t0)/dur,0,1);p=from+(target-from)*ease(u);draw();commit();if(u<1&&mode==='tween')raf=requestAnimationFrame(stepF);else{p=target;mode='idle';draw();commit();raf=0}};
      raf=requestAnimationFrame(stepF)}
    else{mode='idle';p=target;v=0;draw();commit()}}
  /* drag: pointer events cover mouse, touch and pen. touch-action:pan-y keeps vertical page scroll. */
  const samples=[];
  area.addEventListener('pointerdown',e=>{
    if(e.button!==0&&e.pointerType==='mouse')return;
    if(e.target.closest('button,a,input'))return;
    drag={x:e.clientX,p0:p,id:e.pointerId};samples.length=0;samples.push([performance.now(),e.clientX]);mode='drag';v=0;
    cancelAnimationFrame(raf);raf=0;try{area.setPointerCapture(e.pointerId)}catch(x){}area.classList.add('grabbing');kick();
  });
  area.addEventListener('pointermove',e=>{
    if(!drag||e.pointerId!==drag.id)return;
    const dx=e.clientX-drag.x;let np=drag.p0-dx/PX;
    p=np;
    const now=performance.now();samples.push([now,e.clientX]);while(samples.length>2&&now-samples[0][0]>90)samples.shift();
    if(samples.length>1){const a=samples[0],b=samples[samples.length-1],dtm=Math.max(1,b[0]-a[0]);v=-(b[1]-a[1])/PX/(dtm/1000)}
    if(!raf)kick();
  });
  const release=e=>{
    if(!drag||(e&&e.pointerId!==drag.id))return;drag=null;area.classList.remove('grabbing');
    try{area.releasePointerCapture(e.pointerId)}catch(x){}
    const now=performance.now(),old=samples.find(s=>now-s[0]<=90);let vel=0;
    if(old&&samples.length>1&&now-samples[samples.length-1][0]<80){const b=samples[samples.length-1],dtm=Math.max(1,b[0]-old[0]);vel=-(b[1]-old[1])/PX/(dtm/1000)}
    v=clamp(vel,-260,260);
    mode=rm?'snap':'fling';if(rm){v=0;p=clamp(Math.round(p),0,N)}
    if(Math.abs(v)<4&&p>=0&&p<=N)mode='snap';
    kick();
  };
  area.addEventListener('pointerup',release);area.addEventListener('pointercancel',release);
  area.addEventListener('wheel',e=>{if(Math.abs(e.deltaY)>Math.abs(e.deltaX)||e.deltaX){e.preventDefault();p=clamp(p+(e.deltaX||e.deltaY)/PX,0,N);mode='snap';kick()}},{passive:false});
  el.addEventListener('keydown',e=>{const d={ArrowLeft:-1,ArrowRight:1,ArrowDown:-1,ArrowUp:1,PageDown:-10,PageUp:10}[e.key];if(e.key==='Home'||e.key==='End'){e.preventDefault();goTo(e.key==='Home'?0:N,true);return}if(d){e.preventDefault();goTo(Math.round(p)+d,true)}});
  el.setValue=x=>{goTo(Math.round((x-min)/step),false)};
  el.getValue=()=>val(clamp(Math.round(p),0,N));
  draw();commit();
  return{set:x=>goTo(Math.round((x-min)/step),false),el};
}
function weightRuler(box,kg,unit,onKg,blurEl){
  const lb=unit==='lb';
  return ruler(box,{min:lb?66:30,max:lb?550:250,step:lb?0.2:0.1,labelEvery:lb?10:10,value:lb?kg/LB:kg,label:'Vikt',format:x=>String(Math.round(x)),blurEl,onChange:x=>onKg(lb?Math.round(x*LB*10)/10:x)});
}

/* ---------- mount per screen ---------- */
function mount(id,el){
  const $=q=>el.querySelector(q);
  if(id==='account'){const name=$('#fName'),email=$('#fEmail'),cons=$('#fConsent'),err=$('#fErr'),inp=email.closest('.inp');
    const flag=()=>{const ok=validEmail(email.value);inp.classList.toggle('ok',ok&&!!email.value);if(ok){email.classList.remove('invalid');if(err.dataset.k==='email')err.hidden=true}};
    const up=()=>{A.name=name.value.trim();A.email=email.value.trim();A.consent=cons.checked;name.classList.remove('invalid');if(err.dataset.k!=='email'||validEmail(email.value))err.hidden=true;flag();refreshCta()};
    name.oninput=up;email.oninput=up;cons.onchange=up;flag();
    email.onblur=()=>{if(A.email&&!validEmail(A.email))fieldError('email','Kontrollera e-postadressen.')}}
  if(id==='name'){const name=$('#fName'),plan=$('#fPlan'),err=$('#fErr');
    name.oninput=()=>{A.name=name.value.trim();name.classList.remove('invalid');err.hidden=true;if(!A.planNameEdited)plan.value=suggestPlanName(A.name);refreshCta()};
    plan.oninput=()=>{A.planName=plan.value;A.planNameEdited=plan.value.trim().length>0};
    plan.onblur=()=>{if(!plan.value.trim()){A.planNameEdited=false;plan.value=suggestPlanName(A.name)}}}
  if(id==='birth'){const box=$('#dateWheels'),years=[];const Y=now.getFullYear();for(let y=Y-100;y<=Y;y++)years.push(String(y));
    const out=$('#ageOut'),gate=$('#ageGate');
    const days=()=>new Date(A.birth.y,A.birth.m+1,0).getDate();
    const upd=()=>{if(A.birth.d>days())A.birth.d=days();const a=ageFrom(A.birth);out.textContent=a+' år';gate.hidden=a>=MIN_AGE;out.classList.toggle('bad',a<MIN_AGE);if(a<MIN_AGE)shake(gate);refreshCta()};
    const dW=wheel(box,Array.from({length:31},(_,i)=>String(i+1)),A.birth.d-1,i=>{A.birth.d=Math.min(i+1,days());upd()},'Dag');
    wheel(box,MONTHS,A.birth.m,i=>{A.birth.m=i;if(A.birth.d>days()){A.birth.d=days();dW.set(A.birth.d-1)}upd()},'Månad');
    wheel(box,years,years.indexOf(String(A.birth.y)),i=>{A.birth.y=Number(years[i]);if(A.birth.d>days()){A.birth.d=days();dW.set(A.birth.d-1)}upd()},'År');upd()}
  if(id==='height'){const box=$('#hWheel'),out=$('#hOut'),unit=$('#hUnit'),rm=reduced();
    const blur=b=>{out.style.filter=!rm&&b>.12?'blur('+b.toFixed(2)+'px)':''};
    if(A.heightUnit==='ft'){const list=[];for(let inch=48;inch<=90;inch++)list.push(inch);const lab=i=>Math.floor(i/12)+'′ '+(i%12)+'″',show=i=>{out.textContent=lab(i);unit.textContent='fot och tum'};
      const cur=clamp(Math.round(A.heightCm/2.54),48,90);show(cur);wheel(box,list.map(lab),list.indexOf(cur),i=>{A.heightCm=Math.round(list[i]*2.54);show(list[i])},'Längd',blur)}
    else{const list=[];for(let c=120;c<=230;c++)list.push(c);const cur=clamp(Math.round(A.heightCm),120,230);out.textContent=cur;unit.textContent='cm';
      wheel(box,list.map(String),list.indexOf(cur),i=>{A.heightCm=list[i];out.textContent=list[i]},'Längd',blur)}}
  if(id==='weight'||id==='goalweight'){const gw=id==='goalweight',out=$(gw?'#gwOut':'#wOut'),unit=$(gw?'#gwUnit':'#wUnit'),hint=gw?$('#gwHint'):null;
    if(gw&&A.goalWeightKg==null)A.goalWeightKg=Math.round((A.weightKg+(A.goal==='loss'?-5:5))*10)/10;
    const show=kg=>{out.textContent=A.weightUnit==='lb'?nf(kg/LB,1):nf(kg,1);unit.textContent=A.weightUnit;if(hint){const d=kg-A.weightKg;hint.textContent=d===0?'Samma som din nuvarande vikt.':(d>0?'+':'−')+fmtW(Math.abs(d),A.weightUnit)+' från idag'+((A.goal==='loss'&&d>=0)||(A.goal==='gain'&&d<=0)?' – välj en vikt '+(A.goal==='loss'?'under':'över')+' din nuvarande.':'');const bad=(A.goal==='loss'&&d>=0)||(A.goal==='gain'&&d<=0);hint.classList.toggle('bad',bad);if(bad)shake(hint)}refreshCta()};
    weightRuler($(gw?'#gwRuler':'#wRuler'),gw?A.goalWeightKg:A.weightKg,A.weightUnit,kg=>{if(gw)A.goalWeightKg=kg;else A.weightKg=kg;show(kg)},out);show(gw?A.goalWeightKg:A.weightKg)}
  if(id==='rate'){const s=$('#rSlider');const upd=()=>{A.ratePct=Number(s.value);const c=calc(),[a,b]=rateRange(A.goal);$('#rPct').textContent=nf(A.ratePct,2);$('#rKg').textContent='≈ '+(A.goal==='loss'?'−':'+')+fmtW(c.kgWeek,A.weightUnit,2)+' per vecka';$('#rKcal').textContent=(c.delta>0?'+':'−')+nf(Math.abs(c.delta));$('#rEta').textContent=c.eta.toLocaleDateString('sv-SE',{day:'numeric',month:'short',year:'numeric'});s.style.setProperty('--p',((A.ratePct-a)/(b-a)*100)+'%');const w=$('#rWarn');
      const aggressive=A.goal==='loss'?A.ratePct>0.75:A.ratePct>0.35;const experienced=['intermediate','advanced'].includes(A.lift);
      const showW=aggressive||(A.goal==='gain'&&experienced&&A.ratePct>0.25);if(showW&&w.hidden&&aggressive)shake(w);w.hidden=!showW;w.className='banner '+(aggressive?'bad':'warn');
      w.textContent=A.goal==='loss'?'Över 0,75 % i veckan ökar risken att tappa muskler och prestation. Håll proteinet högt och följ hur träningen går.':aggressive?'Över 0,35 % i veckan blir en större del av ökningen fett, särskilt om du har tränat ett tag.':'Med din träningsvana bygger du sällan mer än 0,25 % i veckan. Resten blir oftast fett.';tick()};
      s.oninput=upd;if(A.ratePct==null)A.ratePct=rateDefault(A.goal);s.value=A.ratePct;upd()}
  if(id==='tdee'){el.querySelector('#chips').addEventListener('click',e=>{const b=e.target.closest('[data-ask]');if(!b)return;const k=b.dataset.ask;A.asked.push(k);b.remove();const chat=$('#chat');chat.insertAdjacentHTML('beforeend','<div class="msg user"><p>'+esc(FOLLOW.find(f=>f[0]===k)[1])+'</p></div>');const t=doc.createElement('div');t.className='msg coach typing';t.innerHTML='<span class="dots"><i></i><i></i><i></i></span>';chat.append(t);scrollEnd();setTimeout(()=>{t.classList.remove('typing');t.innerHTML='<p>'+esc(answer(k))+'</p>';scrollEnd();saveDraft()},reduced()?0:650)})}
  if(id==='dist'){const p=$('#distPrev');const draw=()=>{const c=calc();p.innerHTML=weekStrip(c)};draw();el.addEventListener('click',e=>{if(e.target.closest('[data-pick]'))requestAnimationFrame(draw)})}
  if(id==='building'){const items=[...el.querySelectorAll('#bSteps li')],step=reduced()?120:520;items.forEach((li,i)=>setTimeout(()=>li.classList.add('done'),step*(i+1)));const bd=el.querySelector('.build');setTimeout(()=>{if(current()==='building'){bd.classList.add('ok');const h=el.querySelector('.title');if(h)h.textContent='Din plan är klar';tick()}},step*(items.length+1));setTimeout(()=>{if(current()==='building')go(1)},step*(items.length+1)+(reduced()?60:950))}
}
function scrollEnd(){const body=shadow.querySelector('.screen.active .body');if(body)body.scrollTo({top:body.scrollHeight,behavior:reduced()?'auto':'smooth'})}

/* ---------- render / navigation ---------- */
// v220: one overall bar over the three segments, starting at ~20 % so the first step already feels underway
function progress(){const f=flow(),i=Math.max(0,f.indexOf(current())),last=Math.max(1,f.indexOf('dist')),frac=Math.min(1,0.2+0.8*Math.min(1,i/last));return[0,1,2].map(s=>clamp(frac*3-s,0,1))}
function render(dir){
  const id=current(),S=SCREENS[id],f=flow();
  const top=shadow.querySelector('.top'),bar=shadow.querySelector('.bar');
  const showHead=!S.noHead&&id!=='welcome';
  top.classList.toggle('hidden',id==='welcome'||id==='building'||id==='reveal');
  shadow.querySelector('.back').hidden=index===0||id==='building'||id==='reveal'||(mode==='recalc'&&index===0);
  shadow.querySelector('.close').hidden=mode!=='recalc'||id==='building';
  bar.classList.toggle('hidden',!showHead||SECTION_OF[id]==null);
  bar.querySelectorAll('i').forEach((n,i)=>n.style.setProperty('--fill',progress()[i]));
  const el=doc.createElement('section');el.className='screen';el.dataset.screen=id;
  el.innerHTML='<div class="body">'+S.html()+'</div>';
  const old=stage.querySelector('.screen.active');
  stage.append(el);
  mount(id,el);
  const anim=!reduced()&&dir&&old;
  if(anim){el.classList.add(dir>0?'from-right':'from-left');void el.offsetWidth}
  el.classList.add('active');el.classList.remove('from-right','from-left');
  if(old){old.classList.remove('active');if(anim){old.classList.add(dir>0?'to-left':'to-right');setTimeout(()=>old.remove(),320)}else old.remove()}
  const foot=shadow.querySelector('.foot'),cta=typeof S.cta==='function'?S.cta():S.cta;
  foot.hidden=cta===null;const cb=foot.querySelector('.cta');cb.textContent=cta||'Fortsätt';cb.classList.remove('busy');
  foot.querySelector('.sec').innerHTML=S.secondary?S.secondary():'';
  refreshCta();
  const h=el.querySelector('.title');if(h&&dir){h.tabIndex=-1;try{h.focus({preventScroll:true})}catch(e){}}
  saveDraft();
}
function fieldError(k,msg){const el=stage.querySelector('.screen.active');if(!el)return;const err=el.querySelector('#fErr'),f=k==='email'?el.querySelector('#fEmail'):k==='name'?el.querySelector('#fName'):null;if(err){err.textContent=msg;err.dataset.k=k;err.hidden=false;err.classList.remove('in');void err.offsetWidth;err.classList.add('in')}if(f){f.classList.add('invalid');shake(f.closest('.inp')||f)}if(k==='consent')shake(el.querySelector('.consent'))}
function refreshCta(){const S=SCREENS[current()],b=shadow?.querySelector('.cta');if(b){const ok=!S.valid||S.valid();b.setAttribute('aria-disabled',String(!ok))}}
function go(step){if(busy)return;const f=flow(),next=clamp(index+step,0,f.length-1);if(next===index&&step>0){finish();return}const id=current();
  if(step>0){if(id==='tdee')A.done.basics=true;if(id==='summary')A.done.goal=true;if(id==='dist')A.done.program=true}
  index=next;busy=true;render(step);setTimeout(()=>{busy=false},reduced()?0:260)}
function invalid(){const id=current(),el=stage.querySelector('.screen.active');
  if(id==='account'){if(!A.name.trim())return fieldError('name','Skriv ditt förnamn.');if(!validEmail(A.email))return fieldError('email','Kontrollera e-postadressen.');return fieldError('consent','Godkänn integritetspolicyn för att fortsätta.')}
  if(id==='name')return fieldError('name','Skriv ditt förnamn.');
  if(id==='birth')return shake(el.querySelector('#ageGate'));
  if(id==='goalweight')return shake(el.querySelector('#gwHint'));
  shake(el.querySelector('.opts,.bf,.eq,.seg7,.wheels,.picker'))}
function save(btn){btn.textContent='Sparar…';btn.setAttribute('aria-disabled','true');btn.classList.add('busy');setTimeout(finish,reduced()?0:380)}
function onClick(e){
  const t=e.target.closest('button');if(!t||t.disabled)return;
  if(t.classList.contains('cta')){if(t.getAttribute('aria-disabled')==='true')return invalid();if(index===flow().length-1)return save(t);return go(1)}
  if(t.classList.contains('back'))return go(-1);
  if(t.classList.contains('close'))return cancel();
  if(t.dataset.act==='import')return root.EvolvPhase4G1?.chooseBackup?.();
  if(t.dataset.act==='savepremium'){const S=SCREENS[current()];if(S.valid&&!S.valid())return invalid();finish();setTimeout(()=>root.EvolvPremiumV180?.openPremium?.(),350);return}
  if(t.dataset.act==='premium'){finish();setTimeout(()=>root.EvolvPremiumV180?.openPremium?.(),350);return}
  if(t.dataset.unit){const key=t.dataset.unit;if(A[key]===t.dataset.val)return;A[key]=t.dataset.val;const id=current();const el=stage.querySelector('.screen.active');el.querySelector('.body').innerHTML=SCREENS[id].html();mount(id,el);saveDraft();return}
  if(t.dataset.eq){const list=[...(A.equipment||EQUIP_BY_LOCATION[A.location]||[])],k=t.dataset.eq,i=list.indexOf(k);if(i>=0)list.splice(i,1);else list.push(k);A.equipment=list;t.classList.toggle('sel',i<0);t.setAttribute('aria-pressed',String(i<0));tick();if(!reduced()){t.classList.remove('pop');void t.offsetWidth;t.classList.add('pop')}refreshCta();saveDraft();return}
  if(t.dataset.pick){const key=t.dataset.pick,val=t.dataset.val;
    if(key==='sex'&&A.sex!==val)A.bodyFat='';
    if(key==='goal'&&A.goal!==val){A.goalWeightKg=null;A.ratePct=null}
    if(key==='location'&&A.location!==val)A.equipment=null;
    A[key]=key==='days'?Number(val):val;tick();
    if(!reduced()){t.classList.remove('pop');void t.offsetWidth;t.classList.add('pop')}
    const group=t.closest('.opts,.bf,.seg7')?.parentElement||t.parentElement;
    shadow.querySelectorAll('.screen.active [data-pick="'+key+'"]').forEach(n=>{const on=n===t;n.classList.toggle('sel',on);n.setAttribute(n.getAttribute('role')==='radio'?'aria-checked':'aria-pressed',String(on))});
    if(key==='days'||key==='protein'){const id=current(),el=stage.querySelector('.screen.active');el.querySelector('.body').innerHTML=SCREENS[id].html()}
    refreshCta();saveDraft();
    const autoAdvance=['sex','freq','daily','lift','cardio','goal','location','diet','protein','length'].includes(key);
    if(autoAdvance)setTimeout(()=>{if(SCREENS[current()].valid?.())go(1)},reduced()?60:240);
    void group;
  }
}

/* ---------- finish ---------- */
function buildPatch(){
  const c=calc(),cur=root.Evolv?.store?.get?.()||root.state||{},today=iso(new Date());
  const birthDate=A.birth.y+'-'+pad(A.birth.m+1)+'-'+pad(A.birth.d);
  const tp=Object.assign({},cur.trainingProfile||{},{goal:c.goal,weeklySessions:trainingDays().length,trainingDays:trainingDays().map(i=>DAYS[i]),sessionMinutes:Number(A.length),location:A.location,equipment:A.equipment||EQUIP_BY_LOCATION[A.location]||[],liftingExperience:A.lift,cardioExperience:A.cardio,exerciseFrequency:A.freq,dailyActivity:A.daily});
  const patch={name:A.name||cur.name||'',sex:A.sex,age:c.age,birthDate,height:A.heightCm,weight:A.weightKg,goal:c.goal,goalWeight:c.goal==='maintain'?null:c.goalWeight,goalRatePct:c.pct,activity:trainingDays().length,bodyFat:c.bf,
    maintenance:c.tdee,target:c.target,proteinTarget:c.avg.protein,carbsTarget:c.avg.carbs,carbTarget:c.avg.carbs,fatTarget:c.avg.fat,
    dietType:A.diet,proteinPerKg:c.gpk,calorieDistribution:A.dist,
    macroPlan:{version:200,createdAt:new Date().toISOString(),method:c.method,bmr:c.bmr,pal:c.pal,tdee:c.tdee,deltaKcal:c.delta,floorKcal:c.floor,days:c.plan},
    trainingProfile:tp,units:A.weightUnit==='lb'?'imperial':'metric',
    onboardingV2:{version:200,completedAt:new Date().toISOString(),answers:JSON.parse(JSON.stringify(A))},
    planName:planName(),setupDone:true,recalculatingPlan:false};
  if(mode==='new'){patch.email=A.email;patch.privacyConsentAt=new Date().toISOString();if(!cur.experienceMode)patch.experienceMode='performance';if(!cur.appLanguage)patch.appLanguage='sv';if(!cur.startWeight)patch.startWeight=A.weightKg;if(!cur.onboardingDate)patch.onboardingDate=today;if(!cur.firstTask)patch.firstTask={id:'first-meal',createdAt:today,done:false,dismissed:false}}
  return{patch,today,cur};
}
function finish(){
  const{patch,today}=buildPatch();
  try{
    const store=root.Evolv?.store;
    if(store?.update){store.update(next=>{Object.assign(next,patch);if(!Array.isArray(next.weightHistory))next.weightHistory=[];if(!next.weightHistory.some(e=>e&&e[0]===today))next.weightHistory.push([today,patch.weight])},'onboarding:v200')}
    else{Object.assign(root.state,patch);localStorage.setItem('evolvDemo',JSON.stringify(root.state))}
  }catch(e){console.error('[onboarding-v200] could not save',e)}
  clearDraft();close();
  try{const pn=doc.getElementById('profileName');if(pn)pn.textContent=patch.name||'Athlete'}catch(e){}
  try{root.sync?.()}catch(e){}
  try{doc.getElementById('v2Dash')?.remove();root.renderV2Dashboard?.()}catch(e){}
  try{root.showStep?.('loginStep')}catch(e){}
  try{root.go?.('dashboard')}catch(e){}
  try{root.toast?.(mode==='recalc'?'Din plan är uppdaterad.':patch.planName+' är sparad.')}catch(e){}
}
function cancel(){clearDraft();close();try{root.cancelRecalculatePlanV107?.()}catch(e){try{root.go?.('profile')}catch(x){}}}
function close(){if(!host)return;const h=host;host=null;doc.documentElement.classList.remove('ev-onb-open');if(reduced())h.remove();else{h.style.transition='opacity .25s ease';h.style.opacity='0';setTimeout(()=>h.remove(),260)}}

/* ---------- open ---------- */
function prefillFromProfile(){const s=root.Evolv?.store?.get?.()||root.state||{},o=s.onboardingV2?.answers;if(o){A=Object.assign(defaults(),o,{asked:[],done:{basics:false,goal:false,program:false}});return}
  A=defaults();A.name=s.name||'';A.email=s.email||'';A.consent=true;if(s.sex==='male'||s.sex==='female')A.sex=s.sex;if(Number(s.height))A.heightCm=clamp(Math.round(s.height),120,230);const lw=Array.isArray(s.weightHistory)&&s.weightHistory.length?Number(s.weightHistory.at(-1)[1]):Number(s.weight);if(lw)A.weightKg=clamp(lw,30,250);if(Number(s.age))A.birth={y:now.getFullYear()-Number(s.age),m:0,d:1};if(['loss','gain','maintain'].includes(s.goal))A.goal=s.goal;if(s.units==='imperial')A.weightUnit='lb'}
function open(opts={}){
  if(host)return;mode=opts.mode||'new';
  if(mode==='new'){const id=loadDraft();index=Math.max(0,flow().indexOf(id));if(['building','reveal'].includes(current()))index=flow().indexOf('dist')}else{prefillFromProfile();index=0}
  host=doc.createElement('div');host.id='evOnboardingV200';host.setAttribute('translate','no');host.className='notranslate';
  host.style.cssText='position:fixed;inset:0;z-index:2147483000;background:#05070a;color:#f1f4f8';
  shadow=host.attachShadow({mode:'open'});
  const rel=doc.querySelector('meta[name="evolv-release"]')?.content||'';
  shadow.innerHTML='<link rel="stylesheet" href="onboarding-v200.css'+(rel?'?release='+rel:'')+'"><div class="app" role="dialog" aria-modal="true" aria-label="Kom igång med Evolve"><header class="top"><button type="button" class="back" aria-label="Tillbaka">'+chev+'</button><div class="bar" aria-hidden="true"><i></i><i></i><i></i></div><button type="button" class="close" aria-label="Avbryt" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button></header><main class="stage"></main><footer class="foot"><button type="button" class="cta">Fortsätt</button><div class="sec"></div></footer></div>';
  stage=shadow.querySelector('.stage');
  shadow.addEventListener('click',onClick);
  shadow.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.tagName==='INPUT'&&e.target.type!=='checkbox'){const b=shadow.querySelector('.cta');if(b.getAttribute('aria-disabled')!=='true')b.click()}});
  doc.body.append(host);doc.documentElement.classList.add('ev-onb-open');
  const css=doc.createElement('style');css.textContent='html.ev-onb-open,html.ev-onb-open body{overflow:hidden!important}';if(!doc.getElementById('evOnbLock')){css.id='evOnbLock';doc.head.append(css)}
  render(0);
}

/* ---------- boot ---------- */
function boot(){
  const s=root.Evolv?.store?.get?.()||root.state||{};
  // Existing users keep their plan exactly as before; only first-run (or an unfinished setup) opens the new flow.
  if(!s.setupDone)open({mode:'new'});
  // "Räkna om plan" in Profile now opens the new flow with the saved answers.
  const prevReset=root.resetOnboarding;
  root.resetOnboarding=function(){if(!(root.Evolv?.store||root.state)){return prevReset?.apply(this,arguments)}open({mode:'recalc'})};
}
root.EvolvOnboardingV200=Object.freeze({version:200,open,calc:()=>calc(),_answers:()=>A,_setAnswers:a=>{A=Object.assign(defaults(),a)}});
if(doc.readyState==='loading')doc.addEventListener('DOMContentLoaded',()=>setTimeout(boot,0),{once:true});else setTimeout(boot,0);
})(typeof window==='object'?window:globalThis);
