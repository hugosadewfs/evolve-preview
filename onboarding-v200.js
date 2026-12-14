/* EVOLV onboarding v200 – MacroFactor-style first-run setup.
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
function tick(){const now=Date.now();if(now-lastTick<35)return;lastTick=now;try{const H=root.Capacitor?.Plugins?.Haptics;if(H?.selectionChanged){H.selectionChanged();return}root.navigator?.vibrate?.(3)}catch(e){}}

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
function loadDraft(){try{const d=JSON.parse(localStorage.getItem(DRAFT_KEY)||'null');if(d&&d.v===1&&d.a){A=Object.assign(defaults(),d.a);return d.i||0}}catch(e){}return 0}
function saveDraft(){try{localStorage.setItem(DRAFT_KEY,JSON.stringify({v:1,a:A,i:index,mode}))}catch(e){}}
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
const SECTION_OF={sex:0,birth:0,height:0,weight:0,bodyfat:0,freq:0,daily:0,lift:0,cardio:0,tdee:0,goal:1,goalweight:1,rate:1,summary:1,diet:2,protein:2,days:2,length:2,location:2,equipment:2,dist:2};
function flow(){
  const f=[];if(mode==='new')f.push('welcome','account');
  f.push('road0','sex','birth','height','weight','bodyfat','freq','daily','lift','cardio','tdee','road1','goal');
  if(A.goal&&A.goal!=='maintain')f.push('goalweight','rate');
  f.push('summary','road2','diet','protein','days','length','location','equipment','dist','building','reveal');
  return f;
}
const current=()=>flow()[index];

/* ---------- markup helpers ---------- */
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
  const steps=[['Grunder','Kön, ålder, längd, vikt och aktivitet'],['Mål','Vad du vill uppnå och i vilken takt'],['Program','Kost, protein och träningsupplägg']];
  const greet=n===0?(mode==='recalc'?'Uppdatera din plan':'Kul att träffas, '+esc(A.name||'du')+'!'):n===1?'Grunderna är klara':'Snart klart';
  const sub=n===0?(mode==='recalc'?'Gå igenom stegen igen så räknar vi om dina mål.':'Tre korta steg, ungefär tre minuter. Sedan har du en plan byggd på dina siffror.'):n===1?'Nu sätter vi ditt mål.':'Sista steget: hur du vill äta och träna.';
  return head(greet,sub)+'<ol class="road">'+steps.map((s,i)=>{const st=i<n?'done':i===n?'now':'later';return '<li class="'+st+'"><span class="road-dot">'+(st==='done'?check:(i+1))+'</span><span><span class="road-t">'+s[0]+'</span><span class="road-d">'+s[1]+'</span></span></li>'}).join('')+'</ol>';
}
const SCREENS={
  welcome:{cta:'Kom igång',noHead:true,html:()=>'<div class="welcome"><div class="mark"><img src="evolv_logo_mark.svg" alt="" onerror="this.remove()"><span>evolve</span></div>'+trendCard()+'<h1 class="title big">Träning och kost som anpassar sig efter dig.</h1><p class="sub">Evolve räknar ut din förbrukning och justerar dina makron varje vecka efter hur vikten faktiskt rör sig.</p><ul class="facts"><li><b>Adaptiva makron</b><span>Målen följer din trend, inte en gissning.</span></li><li><b>AI-coach</b><span>Svarar utifrån dina egna loggar.</span></li><li><b>Måltidsskanning</b><span>Fota maten, granska och logga.</span></li></ul></div>',secondary:()=>root.EvolvPhase4G1?.chooseBackup?'<button type="button" class="link" data-act="import">Jag har en säkerhetskopia</button>':''},
  account:{cta:'Fortsätt',html:()=>head('Skapa ditt konto','Vi använder ditt förnamn i appen. Allt sparas på den här enheten.')+'<button type="button" class="apple" disabled aria-disabled="true"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M16.4 12.6c0-2.6 2.1-3.8 2.2-3.9-1.2-1.8-3.1-2-3.7-2-1.6-.2-3.1.9-3.9.9-.8 0-2-.9-3.4-.9-1.7 0-3.3 1-4.2 2.6-1.8 3.1-.5 7.7 1.3 10.2.9 1.2 1.9 2.6 3.2 2.6 1.3-.1 1.8-.8 3.3-.8s2 .8 3.4.8c1.4 0 2.3-1.3 3.1-2.5 1-1.4 1.4-2.8 1.4-2.9 0 0-2.7-1-2.7-4.1zM13.9 4.9c.7-.9 1.2-2 1.1-3.2-1 0-2.3.7-3 1.6-.7.8-1.2 2-1.1 3.1 1.1.1 2.3-.6 3-1.5z"/></svg>Fortsätt med Apple<span class="soon">Kommer snart</span></button><div class="or"><span>eller med e-post</span></div><label class="field"><span>Förnamn</span><input id="fName" autocomplete="given-name" autocapitalize="words" maxlength="40" value="'+esc(A.name)+'" placeholder="Ditt förnamn"></label><label class="field"><span>E-post</span><input id="fEmail" type="email" inputmode="email" autocomplete="email" autocapitalize="off" spellcheck="false" maxlength="120" value="'+esc(A.email)+'" placeholder="namn@exempel.se"></label><p class="err" id="fErr" role="alert" hidden></p><label class="consent"><input type="checkbox" id="fConsent"'+(A.consent?' checked':'')+'><span class="box" aria-hidden="true">'+check+'</span><span>Jag har läst <a href="privacy.html" target="_blank" rel="noopener">integritetspolicyn</a> och godkänner att Evolve sparar mina uppgifter för att räkna ut min plan.</span></label>',valid:()=>A.name.trim().length>0&&validEmail(A.email)&&A.consent},
  road0:{cta:()=>mode==='recalc'?'Börja':'Starta grunderna',noHead:true,html:()=>roadmap(0)},
  sex:{html:()=>head('Vilket är ditt biologiska kön?','Används bara för att uppskatta din energiförbrukning.')+options('sex',OPT.sex,A.sex),valid:()=>!!A.sex},
  birth:{html:()=>head('När är du född?','Din ålder påverkar hur mycket energi kroppen gör av med i vila.')+'<div class="wheels" id="dateWheels"></div><p class="age" id="ageOut"></p><div class="banner" id="ageGate" hidden>Evolve är för personer som är '+MIN_AGE+' år eller äldre.</div>',valid:()=>{const a=ageFrom(A.birth);return a>=MIN_AGE&&a<=100}},
  height:{html:()=>head('Hur lång är du?','Längden behövs för att uppskatta din förbrukning.')+unitToggle('heightUnit',[['cm','cm'],['ft','ft/in']],A.heightUnit)+'<div class="wheels single" id="hWheel"></div>',valid:()=>A.heightCm>=120&&A.heightCm<=230},
  weight:{html:()=>head('Vad väger du just nu?','Väg dig gärna på morgonen innan frukost.')+unitToggle('weightUnit',[['kg','kg'],['lb','lb']],A.weightUnit)+'<div class="bignum"><span id="wOut"></span><small id="wUnit"></small></div><div id="wRuler"></div><p class="hint center">Dra i linjalen för att justera.</p>',valid:()=>A.weightKg>=30&&A.weightKg<=250},
  bodyfat:{html:()=>{const r=BF[A.sex==='female'?'female':'male'];return head('Ungefär vilken kroppsfettnivå har du?','Välj bilden som liknar dig mest. Med en uppskattning räknar vi på din fettfria massa, vilket ger en säkrare siffra.')+'<div class="bf">'+r.map((x,i)=>'<button type="button" class="bf-c'+(String(A.bodyFat)===String(i)?' sel':'')+'" data-pick="bodyFat" data-val="'+i+'" aria-pressed="'+(String(A.bodyFat)===String(i))+'">'+torso(i,A.sex==='female')+'<span>'+x[0]+'–'+x[1]+' %</span></button>').join('')+'</div><button type="button" class="opt wide'+(A.bodyFat==='unknown'?' sel':'')+'" data-pick="bodyFat" data-val="unknown" aria-pressed="'+(A.bodyFat==='unknown')+'"><span class="opt-txt"><span class="opt-t">Vet inte</span><span class="opt-d">Då räknar vi med Mifflin–St Jeor i stället</span></span><span class="radio" aria-hidden="true"></span></button>'},valid:()=>A.bodyFat!==''},
  freq:{html:()=>head('Hur ofta tränar du?','Räkna alla pass: styrka, löpning, sport.')+options('freq',OPT.freq,A.freq,o=>bars(Math.min(3,OPT.freq.indexOf(o)))),valid:()=>!!A.freq},
  daily:{html:()=>head('Hur aktiv är du utanför träningen?','Tänk på en vanlig vardag: jobb, skola och hur mycket du går.')+options('daily',OPT.daily,A.daily,o=>bars(OPT.daily.indexOf(o))),valid:()=>!!A.daily},
  lift:{html:()=>head('Hur van är du vid styrketräning?')+options('lift',OPT.lift,A.lift,o=>bars(o[3])),valid:()=>!!A.lift},
  cardio:{html:()=>head('Hur mycket kondition tränar du?')+options('cardio',OPT.cardio,A.cardio,o=>bars(o[3])),valid:()=>!!A.cardio},
  tdee:{cta:'Fortsätt',html:()=>{const c=calc();return head('Din förbrukning')+'<div class="chat" id="chat"><div class="msg coach"><span class="who"><i>e</i>Evolve Coach</span><p>Utifrån dina svar gör du av med ungefär</p><p class="kcal"><b>'+nf(c.tdee)+'</b> kcal per dag</p><p>Det är din startpunkt. Jag justerar siffran varje vecka när du loggar vikt och mat.</p></div></div><div class="chips" id="chips">'+FOLLOW.filter(f=>!A.asked.includes(f[0])).map(f=>'<button type="button" class="chip" data-ask="'+f[0]+'">'+f[1]+'</button>').join('')+'</div>'}},
  road1:{cta:'Starta mål',noHead:true,html:()=>roadmap(1)},
  goal:{html:()=>head('Vad är ditt mål?')+options('goal',OPT.goal,A.goal),valid:()=>!!A.goal},
  goalweight:{html:()=>head(A.goal==='loss'?'Vilken vikt siktar du på?':'Vilken vikt vill du nå?','Du kan alltid ändra målet senare.')+unitToggle('weightUnit',[['kg','kg'],['lb','lb']],A.weightUnit)+'<div class="bignum"><span id="gwOut"></span><small id="gwUnit"></small></div><div id="gwRuler"></div><p class="hint" id="gwHint"></p>',valid:()=>{const g=A.goalWeightKg;return g!=null&&(A.goal==='loss'?g<A.weightKg:g>A.weightKg)}},
  rate:{html:()=>{const[a,b]=rateRange(A.goal);return head(A.goal==='loss'?'Hur snabbt vill du gå ner?':'Hur snabbt vill du gå upp?','Takten anges i procent av kroppsvikten per vecka, så den skalar med din storlek.')+'<div class="rate"><div class="rate-big"><span id="rPct"></span><small>% per vecka</small></div><p class="rate-kg" id="rKg"></p><input type="range" id="rSlider" min="'+a+'" max="'+b+'" step="0.05" value="'+(A.ratePct??rateDefault(A.goal))+'" aria-label="Takt i procent per vecka"><div class="rate-scale"><span>Lugnt</span><span>Standard</span><span>Aggressivt</span></div><div class="stats"><div><span>Kcal per dag</span><b id="rKcal"></b></div><div><span>Beräknat klart</span><b id="rEta"></b></div></div><div class="banner warn" id="rWarn" hidden></div></div>'}},
  summary:{cta:'Fortsätt',html:()=>{const c=calc(),sign=c.delta>0?'+':c.delta<0?'−':'±';const goalTxt=c.goal==='maintain'?'Du vill behålla vikten, så ditt mål är lika med din förbrukning.':(c.goal==='loss'?'För att gå ner ':'För att gå upp ')+nf(c.kgWeek,2)+' kg i veckan behövs ungefär '+nf(c.kgWeek,2)+' × 7 700 kcal ÷ 7 dagar ≈ '+nf(Math.abs(c.delta))+' kcal '+(c.goal==='loss'?'underskott':'överskott')+' per dag.';return head('Din målplan')+'<div class="ledger"><div><span>Uppskattad förbrukning</span><b>'+nf(c.tdee)+'</b></div><div><span>'+(c.goal==='loss'?'Underskott':c.goal==='gain'?'Överskott':'Justering')+'</span><b>'+sign+' '+nf(Math.abs(c.target-c.tdee))+'</b></div><div class="total"><span>Dagligt kalorimål</span><b>'+nf(c.target)+' <small>kcal</small></b></div></div><p class="explain">'+goalTxt+'</p>'+(c.floored?'<div class="banner warn">Målet har höjts till '+nf(c.floor)+' kcal så att du inte äter under din uppskattade viloomsättning (BMR).</div>':'')+(c.goal!=='maintain'?'<p class="explain">Med den takten når du <b>'+fmtW(c.goalWeight,A.weightUnit)+'</b> runt <b>'+c.eta.toLocaleDateString('sv-SE',{day:'numeric',month:'long',year:'numeric'})+'</b>.</p>':'')+'<p class="explain dim">Kroppen följer sällan en rak linje. Varje vecka jämför Evolve din viktkurva med vad du ätit och räknar om förbrukningen, så målet blir mer träffsäkert ju längre du loggar.</p>'}},
  road2:{cta:'Starta program',noHead:true,html:()=>roadmap(2)},
  diet:{html:()=>head('Hur vill du helst äta?','Styr fördelningen mellan fett och kolhydrater. Proteinet väljer du i nästa steg.')+options('diet',OPT.diet,A.diet),valid:()=>!!A.diet},
  protein:{html:()=>{const c=calc();return head('Hur mycket protein vill du äta?','Forskningen stödjer 1,6–2,2 g per kg för muskeltillväxt. Mer kan hjälpa när du äter i underskott.')+options('protein',OPT.protein.map(o=>[o[0],o[1]+(o[0]===(A.goal==='loss'?'2.4':'2')?' · Rekommenderas':''),o[2]+' · ca '+Math.round(c.refW*o[3]/5)*5+' g per dag']),A.protein)+(c.highBf?'<p class="hint">Eftersom din fettprocent är högre räknar vi på en justerad vikt ('+nf(c.refW)+' kg) så att proteinmålet blir rimligt.</p>':'')},valid:()=>!!A.protein},
  days:{html:()=>{const rec=recommendedDays(),cur=A.days??rec;return head('Hur många dagar i veckan vill du träna?','Vi rekommenderar '+rec+' dagar utifrån din erfarenhet.')+'<div class="seg7" role="radiogroup">'+[1,2,3,4,5,6,7].map(n=>'<button type="button" role="radio" aria-checked="'+(n===cur)+'" class="'+(n===cur?'sel':'')+'" data-pick="days" data-val="'+n+'">'+n+(n===rec?'<em>Rek.</em>':'')+'</button>').join('')+'</div><div class="weekrow">'+DAYS.map((d,i)=>'<span class="'+(trainingDays().includes(i)?'on':'')+'">'+d+'</span>').join('')+'</div><p class="hint">'+(cur===rec?'<span class="badge">Rekommenderas</span> ':'')+'Fler pass är inte alltid bättre. Det som räknas är att du klarar av att hålla det över tid.</p>'}},
  length:{html:()=>head('Hur långa pass brukar du köra?')+'<div class="opts">'+OPT.length.map(o=>'<button type="button" class="opt'+(A.length===o[0]?' sel':'')+'" role="radio" aria-checked="'+(A.length===o[0])+'" data-pick="length" data-val="'+o[0]+'"><span class="opt-txt"><span class="opt-t">'+o[1]+(o[0]==='60'?' <span class="badge">Rekommenderas</span>':'')+'</span></span><span class="radio" aria-hidden="true"></span></button>').join('')+'</div>',valid:()=>!!A.length},
  location:{html:()=>head('Var tränar du oftast?')+options('location',OPT.location,A.location),valid:()=>!!A.location},
  equipment:{html:()=>{const eq=A.equipment||EQUIP_BY_LOCATION[A.location]||[];return head('Vilken utrustning har du tillgång till?','Vi har fyllt i det som brukar finnas. Justera om något saknas.')+'<div class="eq">'+OPT.equipment.map(o=>'<button type="button" class="eq-c'+(eq.includes(o[0])?' sel':'')+'" aria-pressed="'+eq.includes(o[0])+'" data-eq="'+o[0]+'"><span class="box" aria-hidden="true">'+check+'</span>'+o[1]+'</button>').join('')+'</div>'},valid:()=>(A.equipment||EQUIP_BY_LOCATION[A.location]||[]).length>0},
  dist:{html:()=>head('Hur vill du fördela kalorierna över veckan?','Veckans totala intag blir detsamma, bara fördelningen ändras.')+options('dist',OPT.dist,A.dist)+'<div id="distPrev"></div>',valid:()=>!!A.dist},
  building:{cta:null,noHead:true,html:()=>'<div class="build"><div class="spinner" aria-hidden="true"><svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="20" fill="none" stroke="#222" stroke-width="3"/><circle class="arc" cx="24" cy="24" r="20" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-dasharray="40 200"/></svg></div><h1 class="title">Bygger din plan</h1><ul class="steps" id="bSteps">'+['Beräknar din förbrukning','Sätter ditt kalorimål','Fördelar protein, kolhydrater och fett','Anpassar veckans träningsupplägg'].map(s=>'<li><span class="road-dot">'+check+'</span>'+s+'</li>').join('')+'</ul></div>'},
  reveal:{cta:'Öppna Evolve',noHead:true,html:()=>{const c=calc(),varied=new Set(c.plan.map(d=>d.kcal)).size>1;return '<p class="eyebrow">Din plan är klar'+(A.name?', '+esc(A.name):'')+'</p><div class="hero"><b>'+nf(c.target)+'</b><span>kcal per dag'+(varied?' i snitt':'')+'</span></div><div class="macros">'+[['p','Protein',c.avg.protein],['c','Kolhydrater',c.avg.carbs],['f','Fett',c.avg.fat]].map(m=>'<div class="m-'+m[0]+'"><i></i><span>'+m[1]+'</span><b>'+m[2]+' g</b></div>').join('')+'</div>'+weekStrip(c)+'<p class="explain dim">Startpunkt: '+(c.method==='katch'?'Katch–McArdle':'Mifflin–St Jeor')+' × aktivitetsfaktor '+nf(c.pal,3)+'. Från och med vecka två räknar Evolve om förbrukningen utifrån din viktkurva och dina loggar.</p>'},secondary:()=>root.EvolvPremiumV180?.openPremium?'<button type="button" class="link" data-act="premium">Se vad Premium ger</button>':''}
};
const FOLLOW=[['how','Hur räknade du ut det?'],['pal','Vad är aktivitetsfaktorn?'],['adapt','Hur exakt är det?']];
function answer(key){const c=calc();if(key==='how')return c.method==='katch'?'Jag använde Katch–McArdle eftersom du uppskattade din fettprocent till ca '+nf(c.bf)+' %. Det ger en fettfri massa på '+nf(c.lbm,1)+' kg, och viloomsättningen (BMR) blir 370 + 21,6 × '+nf(c.lbm,1)+' ≈ '+nf(c.bmr)+' kcal. Sedan multiplicerar jag med din aktivitetsfaktor '+nf(c.pal,3)+' → '+nf(c.tdee)+' kcal.':'Jag använde Mifflin–St Jeor: 10 × '+nf(c.w,1)+' kg + 6,25 × '+c.h+' cm − 5 × '+c.age+' år '+(A.sex==='female'?'− 161':'+ 5')+' ≈ '+nf(c.bmr)+' kcal i vila. Sedan multiplicerar jag med din aktivitetsfaktor '+nf(c.pal,3)+' → '+nf(c.tdee)+' kcal.';
  if(key==='pal')return 'Aktivitetsfaktorn beskriver hur mycket du rör dig jämfört med vila. Din vardag ('+(opt(OPT.daily,A.daily)||OPT.daily[0])[1].toLowerCase()+') ger '+nf(c.base,3)+', och din träning ('+(opt(OPT.freq,A.freq)||OPT.freq[0])[1].toLowerCase()+') lägger till '+nf(c.bonus,3)+'. Totalt '+nf(c.pal,3)+'.';
  return 'Formler som den här brukar hamna inom ungefär ±10 % för de flesta. Därför är det bara en startpunkt. När du väger dig och loggar mat räknar jag ut din faktiska förbrukning från trenden och justerar målet varje vecka, utan att du behöver göra något.'}
function weekStrip(c){const max=Math.max(...c.plan.map(d=>d.kcal));return '<div class="week" role="table" aria-label="Veckans makron">'+c.plan.map(d=>{const tot=d.protein*4+d.carbs*4+d.fat*9,h=Math.round(64+56*(d.kcal/max-0.75)/0.25);return '<div class="wd'+(d.training?' tr':'')+'" role="row"><span class="wd-d">'+d.day+'</span><div class="stack" style="height:'+clamp(h,40,120)+'px"><i class="sf" style="flex:'+d.fat*9/tot+'"></i><i class="sc" style="flex:'+d.carbs*4/tot+'"></i><i class="sp" style="flex:'+d.protein*4/tot+'"></i></div><span class="wd-k">'+nf(d.kcal)+'</span><span class="wd-t">'+(d.training?'Träning':'Vila')+'</span></div>'}).join('')+'</div>'}
function trendCard(){const n=24,pts=[];let seed=7;const rnd=()=>{seed=(seed*9301+49297)%233280;return seed/233280};for(let i=0;i<n;i++){const t=78.6-i*0.085;pts.push([i,t+(rnd()-.5)*1.1,t])}const x=i=>8+i*(284/(n-1)),y=v=>14+(79.2-v)*(76/3.4);const dots=pts.map(p=>'<circle cx="'+x(p[0]).toFixed(1)+'" cy="'+y(p[1]).toFixed(1)+'" r="2.6" fill="#55555c"/>').join('');const line='M'+pts.map(p=>x(p[0]).toFixed(1)+' '+y(p[2]).toFixed(1)).join(' L');return '<div class="trend" aria-hidden="true"><div class="trend-h"><span>Förbrukning, uppdaterad i dag</span><b>2 640 kcal</b></div><svg viewBox="0 0 300 100" preserveAspectRatio="none">'+[25,50,75].map(v=>'<line x1="0" x2="300" y1="'+v+'" y2="'+v+'" stroke="#1d1d21" stroke-width="1"/>').join('')+dots+'<path d="'+line+'" fill="none" stroke="#3a9dff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg><div class="trend-l"><span><i style="background:#55555c"></i>Vägning</span><span><i style="background:#3a9dff"></i>Trend</span></div></div>'}
function validEmail(v){return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v).trim())}
function unitToggle(key,list,val){return '<div class="units" role="radiogroup">'+list.map(o=>'<button type="button" role="radio" aria-checked="'+(val===o[0])+'" class="'+(val===o[0]?'sel':'')+'" data-unit="'+key+'" data-val="'+o[0]+'">'+o[1]+'</button>').join('')+'</div>'}

/* ---------- wheel picker ---------- */
const ITEM=44;
function wheel(container,items,selected,onChange,label){
  const col=doc.createElement('div');col.className='wheel';col.tabIndex=0;col.setAttribute('role','listbox');col.setAttribute('aria-label',label||'');
  col.innerHTML='<div class="wheel-pad"></div>'+items.map((t,i)=>'<div class="wi" role="option" data-i="'+i+'">'+esc(t)+'</div>').join('')+'<div class="wheel-pad"></div>';
  container.append(col);let idx=clamp(selected,0,items.length-1),timer=0;
  const mark=()=>{col.querySelectorAll('.wi').forEach(n=>{const on=Number(n.dataset.i)===idx;n.classList.toggle('on',on);n.setAttribute('aria-selected',on)})};
  const set=(i,smooth)=>{idx=clamp(i,0,items.length-1);col.scrollTo({top:idx*ITEM,behavior:smooth&&!reduced()?'smooth':'auto'});mark()};
  requestAnimationFrame(()=>set(idx,false));
  col.addEventListener('scroll',()=>{const i=clamp(Math.round(col.scrollTop/ITEM),0,items.length-1);if(i!==idx){idx=i;mark();tick();onChange(idx)}clearTimeout(timer);timer=setTimeout(()=>{if(Math.abs(col.scrollTop-idx*ITEM)>1)col.scrollTo({top:idx*ITEM,behavior:'smooth'})},140)},{passive:true});
  col.addEventListener('click',e=>{const n=e.target.closest('.wi');if(n){set(Number(n.dataset.i),true);onChange(idx)}});
  col.addEventListener('keydown',e=>{if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();set(idx+(e.key==='ArrowDown'?1:-1),true);onChange(idx)}});
  let drag=null;col.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse')return;drag={y:e.clientY,t:col.scrollTop};col.setPointerCapture(e.pointerId)});col.addEventListener('pointermove',e=>{if(drag)col.scrollTop=drag.t-(e.clientY-drag.y)});col.addEventListener('pointerup',()=>{drag=null});
  return{set:i=>set(i,false),get:()=>idx};
}

/* ---------- ruler ---------- */
function ruler(container,{min,max,step,value,labelEvery,format,onChange,label}){
  const PX=10,n=Math.round((max-min)/step);
  const el=doc.createElement('div');el.className='ruler';el.tabIndex=0;el.setAttribute('role','slider');el.setAttribute('aria-label',label||'');el.setAttribute('aria-valuemin',min);el.setAttribute('aria-valuemax',max);
  const track=doc.createElement('div');track.className='ruler-track';track.style.width=(n*PX)+'px';
  track.style.setProperty('--px',PX+'px');track.style.setProperty('--major',(PX*labelEvery)+'px');track.style.setProperty('--mid',(PX*labelEvery/2)+'px');
  let labels='';for(let i=0;i<=n;i+=labelEvery)labels+='<span style="left:'+(i*PX)+'px">'+format(min+i*step)+'</span>';
  track.innerHTML='<div class="t-minor"></div><div class="t-mid"></div><div class="t-major"></div><div class="t-labels">'+labels+'</div>';
  const inner=doc.createElement('div');inner.className='ruler-inner';inner.append(track);el.append(inner);
  const caret=doc.createElement('div');caret.className='ruler-caret';
  const wrap=doc.createElement('div');wrap.className='ruler-wrap';wrap.append(el,caret);container.append(wrap);
  let idx=clamp(Math.round((value-min)/step),0,n),timer=0;
  const val=()=>Math.round((min+idx*step)*100)/100;
  const set=(i,smooth)=>{idx=clamp(i,0,n);el.scrollTo({left:idx*PX,behavior:smooth&&!reduced()?'smooth':'auto'});el.setAttribute('aria-valuenow',val())};
  requestAnimationFrame(()=>set(idx,false));
  el.addEventListener('scroll',()=>{const i=clamp(Math.round(el.scrollLeft/PX),0,n);if(i!==idx){idx=i;el.setAttribute('aria-valuenow',val());if(i%Math.max(1,labelEvery/10)===0)tick();onChange(val())}clearTimeout(timer);timer=setTimeout(()=>{if(Math.abs(el.scrollLeft-idx*PX)>0.5)el.scrollTo({left:idx*PX,behavior:'smooth'})},130)},{passive:true});
  el.addEventListener('wheel',e=>{if(Math.abs(e.deltaY)>Math.abs(e.deltaX)){e.preventDefault();el.scrollLeft+=e.deltaY}},{passive:false});
  el.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();set(idx+(e.key==='ArrowRight'?1:-1),true);onChange(val())}});
  let drag=null;el.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse')return;drag={x:e.clientX,l:el.scrollLeft};el.setPointerCapture(e.pointerId)});el.addEventListener('pointermove',e=>{if(drag)el.scrollLeft=drag.l-(e.clientX-drag.x)});el.addEventListener('pointerup',()=>{drag=null});
  return{set:v=>set(Math.round((v-min)/step),false)};
}
function weightRuler(box,kg,unit,onKg){
  const lb=unit==='lb';
  return ruler(box,{min:lb?66:30,max:lb?550:250,step:lb?0.2:0.1,labelEvery:lb?25:10,value:lb?kg/LB:kg,label:'Vikt',format:v=>lb?String(Math.round(v)):String(Math.round(v)),onChange:v=>onKg(lb?Math.round(v*LB*10)/10:v)});
}

/* ---------- mount per screen ---------- */
function mount(id,el){
  const $=q=>el.querySelector(q);
  if(id==='account'){const name=$('#fName'),email=$('#fEmail'),cons=$('#fConsent'),err=$('#fErr');const up=()=>{A.name=name.value.trim();A.email=email.value.trim();A.consent=cons.checked;err.hidden=true;refreshCta()};name.oninput=up;email.oninput=up;cons.onchange=up;email.onblur=()=>{if(A.email&&!validEmail(A.email)){err.textContent='Kontrollera e-postadressen.';err.hidden=false}}}
  if(id==='birth'){const box=$('#dateWheels'),years=[];const Y=now.getFullYear();for(let y=Y-100;y<=Y;y++)years.push(String(y));
    const out=$('#ageOut'),gate=$('#ageGate');
    const days=()=>new Date(A.birth.y,A.birth.m+1,0).getDate();
    const upd=()=>{if(A.birth.d>days())A.birth.d=days();const a=ageFrom(A.birth);out.textContent=a+' år';gate.hidden=a>=MIN_AGE;out.classList.toggle('bad',a<MIN_AGE);refreshCta()};
    const dW=wheel(box,Array.from({length:31},(_,i)=>String(i+1)),A.birth.d-1,i=>{A.birth.d=Math.min(i+1,days());upd()},'Dag');
    wheel(box,MONTHS,A.birth.m,i=>{A.birth.m=i;if(A.birth.d>days()){A.birth.d=days();dW.set(A.birth.d-1)}upd()},'Månad');
    wheel(box,years,years.indexOf(String(A.birth.y)),i=>{A.birth.y=Number(years[i]);if(A.birth.d>days()){A.birth.d=days();dW.set(A.birth.d-1)}upd()},'År');upd()}
  if(id==='height'){const box=$('#hWheel');if(A.heightUnit==='ft'){const list=[];for(let inch=48;inch<=90;inch++)list.push(inch);wheel(box,list.map(i=>Math.floor(i/12)+'′ '+(i%12)+'″'),list.indexOf(clamp(Math.round(A.heightCm/2.54),48,90)),i=>{A.heightCm=Math.round(list[i]*2.54)},'Längd')}else{const list=[];for(let c=120;c<=230;c++)list.push(c);wheel(box,list.map(c=>c+' cm'),list.indexOf(clamp(Math.round(A.heightCm),120,230)),i=>{A.heightCm=list[i]},'Längd')}}
  if(id==='weight'||id==='goalweight'){const gw=id==='goalweight',out=$(gw?'#gwOut':'#wOut'),unit=$(gw?'#gwUnit':'#wUnit'),hint=gw?$('#gwHint'):null;
    if(gw&&A.goalWeightKg==null)A.goalWeightKg=Math.round((A.weightKg+(A.goal==='loss'?-5:5))*10)/10;
    const show=kg=>{out.textContent=A.weightUnit==='lb'?nf(kg/LB,1):nf(kg,1);unit.textContent=A.weightUnit;if(hint){const d=kg-A.weightKg;hint.textContent=d===0?'Samma som din nuvarande vikt.':(d>0?'+':'−')+fmtW(Math.abs(d),A.weightUnit)+' från idag'+((A.goal==='loss'&&d>=0)||(A.goal==='gain'&&d<=0)?' – välj en vikt '+(A.goal==='loss'?'under':'över')+' din nuvarande.':'');hint.classList.toggle('bad',(A.goal==='loss'&&d>=0)||(A.goal==='gain'&&d<=0))}refreshCta()};
    weightRuler($(gw?'#gwRuler':'#wRuler'),gw?A.goalWeightKg:A.weightKg,A.weightUnit,kg=>{if(gw)A.goalWeightKg=kg;else A.weightKg=kg;show(kg)});show(gw?A.goalWeightKg:A.weightKg)}
  if(id==='rate'){const s=$('#rSlider');const upd=()=>{A.ratePct=Number(s.value);const c=calc(),[a,b]=rateRange(A.goal);$('#rPct').textContent=nf(A.ratePct,2);$('#rKg').textContent='≈ '+(A.goal==='loss'?'−':'+')+fmtW(c.kgWeek,A.weightUnit,2)+' per vecka';$('#rKcal').textContent=(c.delta>0?'+':'−')+nf(Math.abs(c.delta));$('#rEta').textContent=c.eta.toLocaleDateString('sv-SE',{day:'numeric',month:'short',year:'numeric'});s.style.setProperty('--p',((A.ratePct-a)/(b-a)*100)+'%');const w=$('#rWarn');
      const aggressive=A.goal==='loss'?A.ratePct>0.75:A.ratePct>0.35;const experienced=['intermediate','advanced'].includes(A.lift);
      w.hidden=!(aggressive||(A.goal==='gain'&&experienced&&A.ratePct>0.25));w.className='banner '+(aggressive?'bad':'warn');
      w.textContent=A.goal==='loss'?'Över 0,75 % i veckan ökar risken att tappa muskler och prestation. Håll proteinet högt och följ hur träningen går.':aggressive?'Över 0,35 % i veckan blir en större del av ökningen fett, särskilt om du har tränat ett tag.':'Med din träningsvana bygger du sällan mer än 0,25 % i veckan. Resten blir oftast fett.';tick()};
      s.oninput=upd;if(A.ratePct==null)A.ratePct=rateDefault(A.goal);s.value=A.ratePct;upd()}
  if(id==='tdee'){el.querySelector('#chips').addEventListener('click',e=>{const b=e.target.closest('[data-ask]');if(!b)return;const k=b.dataset.ask;A.asked.push(k);b.remove();const chat=$('#chat');chat.insertAdjacentHTML('beforeend','<div class="msg user"><p>'+esc(FOLLOW.find(f=>f[0]===k)[1])+'</p></div>');const t=doc.createElement('div');t.className='msg coach typing';t.innerHTML='<span class="dots"><i></i><i></i><i></i></span>';chat.append(t);scrollEnd();setTimeout(()=>{t.classList.remove('typing');t.innerHTML='<p>'+esc(answer(k))+'</p>';scrollEnd();saveDraft()},reduced()?0:650)})}
  if(id==='dist'){const p=$('#distPrev');const draw=()=>{const c=calc();p.innerHTML=weekStrip(c)};draw();el.addEventListener('click',e=>{if(e.target.closest('[data-pick]'))requestAnimationFrame(draw)})}
  if(id==='building'){const items=[...el.querySelectorAll('#bSteps li')],step=reduced()?120:520;items.forEach((li,i)=>setTimeout(()=>li.classList.add('done'),step*(i+1)));setTimeout(()=>{if(current()==='building')go(1)},step*(items.length+1)+(reduced()?0:250))}
}
function scrollEnd(){const body=shadow.querySelector('.screen.active .body');if(body)body.scrollTo({top:body.scrollHeight,behavior:reduced()?'auto':'smooth'})}

/* ---------- render / navigation ---------- */
function progress(){const f=flow(),id=current(),sec=SECTION_OF[id];const segs=[0,1,2].map(s=>{const ids=f.filter(x=>SECTION_OF[x]===s),done=A.done[['basics','goal','program'][s]];let p=done?1:0;if(sec===s)p=(ids.indexOf(id)+1)/ids.length;else if(sec!=null&&s<sec)p=1;return p});return segs}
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
  foot.hidden=cta===null;foot.querySelector('.cta').textContent=cta||'Fortsätt';
  foot.querySelector('.sec').innerHTML=S.secondary?S.secondary():'';
  refreshCta();
  const h=el.querySelector('.title');if(h&&dir){h.tabIndex=-1;try{h.focus({preventScroll:true})}catch(e){}}
  saveDraft();
}
function refreshCta(){const S=SCREENS[current()],b=shadow?.querySelector('.cta');if(b){const ok=!S.valid||S.valid();b.disabled=!ok;b.setAttribute('aria-disabled',String(!ok))}}
function go(step){if(busy)return;const f=flow(),next=clamp(index+step,0,f.length-1);if(next===index&&step>0){finish();return}const id=current();
  if(step>0){if(id==='tdee')A.done.basics=true;if(id==='summary')A.done.goal=true;if(id==='dist')A.done.program=true}
  index=next;busy=true;render(step);setTimeout(()=>{busy=false},reduced()?0:260)}
function onClick(e){
  const t=e.target.closest('button');if(!t||t.disabled)return;
  if(t.classList.contains('cta')){if(current()==='reveal')return finish();return go(1)}
  if(t.classList.contains('back'))return go(-1);
  if(t.classList.contains('close'))return cancel();
  if(t.dataset.act==='import')return root.EvolvPhase4G1?.chooseBackup?.();
  if(t.dataset.act==='premium'){finish();setTimeout(()=>root.EvolvPremiumV180?.openPremium?.(),350);return}
  if(t.dataset.unit){const key=t.dataset.unit;if(A[key]===t.dataset.val)return;A[key]=t.dataset.val;const id=current();const el=stage.querySelector('.screen.active');el.querySelector('.body').innerHTML=SCREENS[id].html();mount(id,el);saveDraft();return}
  if(t.dataset.eq){const list=[...(A.equipment||EQUIP_BY_LOCATION[A.location]||[])],k=t.dataset.eq,i=list.indexOf(k);if(i>=0)list.splice(i,1);else list.push(k);A.equipment=list;t.classList.toggle('sel',i<0);t.setAttribute('aria-pressed',String(i<0));tick();refreshCta();saveDraft();return}
  if(t.dataset.pick){const key=t.dataset.pick,val=t.dataset.val;
    if(key==='sex'&&A.sex!==val)A.bodyFat='';
    if(key==='goal'&&A.goal!==val){A.goalWeightKg=null;A.ratePct=null}
    if(key==='location'&&A.location!==val)A.equipment=null;
    A[key]=key==='days'?Number(val):val;tick();
    const group=t.closest('.opts,.bf,.seg7')?.parentElement||t.parentElement;
    shadow.querySelectorAll('.screen.active [data-pick="'+key+'"]').forEach(n=>{const on=n===t;n.classList.toggle('sel',on);n.setAttribute(n.getAttribute('role')==='radio'?'aria-checked':'aria-pressed',String(on))});
    if(key==='days'||key==='protein'){const id=current(),el=stage.querySelector('.screen.active');el.querySelector('.body').innerHTML=SCREENS[id].html()}
    refreshCta();saveDraft();
    const autoAdvance=['sex','freq','daily','lift','cardio','goal','location'].includes(key);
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
    setupDone:true,recalculatingPlan:false};
  if(mode==='new'){patch.email=A.email;patch.privacyConsentAt=new Date().toISOString();if(!cur.experienceMode)patch.experienceMode='performance';if(!cur.appLanguage)patch.appLanguage='sv';if(!cur.startWeight)patch.startWeight=A.weightKg;if(!cur.onboardingDate)patch.onboardingDate=today}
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
  try{root.toast?.(mode==='recalc'?'Din plan är uppdaterad.':'Din plan är klar. Välkommen, '+(patch.name||'')+'!')}catch(e){}
}
function cancel(){clearDraft();close();try{root.cancelRecalculatePlanV107?.()}catch(e){try{root.go?.('profile')}catch(x){}}}
function close(){if(!host)return;const h=host;host=null;doc.documentElement.classList.remove('ev-onb-open');if(reduced())h.remove();else{h.style.transition='opacity .25s ease';h.style.opacity='0';setTimeout(()=>h.remove(),260)}}

/* ---------- open ---------- */
function prefillFromProfile(){const s=root.Evolv?.store?.get?.()||root.state||{},o=s.onboardingV2?.answers;if(o){A=Object.assign(defaults(),o,{asked:[],done:{basics:false,goal:false,program:false}});return}
  A=defaults();A.name=s.name||'';A.email=s.email||'';A.consent=true;if(s.sex==='male'||s.sex==='female')A.sex=s.sex;if(Number(s.height))A.heightCm=clamp(Math.round(s.height),120,230);const lw=Array.isArray(s.weightHistory)&&s.weightHistory.length?Number(s.weightHistory.at(-1)[1]):Number(s.weight);if(lw)A.weightKg=clamp(lw,30,250);if(Number(s.age))A.birth={y:now.getFullYear()-Number(s.age),m:0,d:1};if(['loss','gain','maintain'].includes(s.goal))A.goal=s.goal;if(s.units==='imperial')A.weightUnit='lb'}
function open(opts={}){
  if(host)return;mode=opts.mode||'new';
  if(mode==='new'){const i=loadDraft();index=clamp(i,0,flow().length-1);if(['building','reveal'].includes(current()))index=flow().indexOf('dist')}else{prefillFromProfile();index=0}
  host=doc.createElement('div');host.id='evOnboardingV200';host.setAttribute('translate','no');host.className='notranslate';
  host.style.cssText='position:fixed;inset:0;z-index:2147483000;background:#000;color:#f2f2f2';
  shadow=host.attachShadow({mode:'open'});
  const rel=doc.querySelector('meta[name="evolv-release"]')?.content||'';
  shadow.innerHTML='<link rel="stylesheet" href="onboarding-v200.css'+(rel?'?release='+rel:'')+'"><div class="app" role="dialog" aria-modal="true" aria-label="Kom igång med Evolve"><header class="top"><button type="button" class="back" aria-label="Tillbaka">'+chev+'</button><div class="bar" aria-hidden="true"><i></i><i></i><i></i></div><button type="button" class="close" aria-label="Avbryt" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button></header><main class="stage"></main><footer class="foot"><button type="button" class="cta">Fortsätt</button><div class="sec"></div></footer></div>';
  stage=shadow.querySelector('.stage');
  shadow.addEventListener('click',onClick);
  shadow.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.tagName==='INPUT'&&e.target.type!=='checkbox'){const b=shadow.querySelector('.cta');if(!b.disabled)b.click()}});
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
