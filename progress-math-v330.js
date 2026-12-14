/* Evolve progress math v330: pure, testable functions for Framsteg (no DOM, no storage).
 * - trendSeries: time-aware exponential moving average of weigh-ins (alpha per day).
 * - dietScore: weekly Kostpoäng 0-100 from real food logs vs the user's own targets.
 * - adaptive: estimated real energy expenditure (TDEE) from average intake vs trend change (7700 kcal/kg) and a kcal recommendation by goal.
 * - streaks, weekStats and macrosFor (same macro formulas as onboarding v200).
 * Used by progress-v330.js and main-v300.js (Hem weight card). Unit tested in tests/progress-math-v330.test.cjs.
 */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.EvolvProgressMath=api})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const KCAL_PER_KG=7700;
const DAY=864e5;
const pad=n=>String(n).padStart(2,'0');
const iso=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const parse=s=>{const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s||''));return m?new Date(+m[1],+m[2]-1,+m[3],12):null};
const shift=(s,n)=>{const d=parse(s);d.setDate(d.getDate()+n);return iso(d)};
const diffDays=(a,b)=>Math.round((parse(b)-parse(a))/DAY);
const round=(v,step=1)=>Math.round(v/step)*step;
const RANGES=Object.freeze({gain:[0.25,0.5],loss:[0.5,1.0],maintain:[-0.2,0.2]}); /* % of body weight per week (loss given as positive numbers) */
const BANDS=Object.freeze([[0,'Ur spår'],[40,'Obalanserad'],[60,'Bra'],[75,'Fantastisk'],[90,'Optimal']]);

/* weigh-ins: [[date,kg,id]] or [{date,value}] -> sorted unique-per-day [{d,v}] */
function weights(raw){
  const map=new Map();
  for(const e of Array.isArray(raw)?raw:[]){const d=Array.isArray(e)?String(e[0]):String(e?.date||e?.d||''),v=Number(Array.isArray(e)?e[1]:(e?.value??e?.kg??e?.v));if(parse(d)&&v>20&&v<400)map.set(d,v)}
  return [...map.entries()].sort((a,b)=>a[0]<b[0]?-1:1).map(([d,v])=>({d,v}));
}
/* time-aware EMA: each day of gap counts as one smoothing step, so a missed day does not over-weight the next weigh-in */
function trendSeries(raw,alpha=0.25){
  const list=weights(raw);let t=null,prev=null;
  return list.map(e=>{if(t==null)t=e.v;else{const gap=Math.max(1,diffDays(prev,e.d)),k=1-Math.pow(1-alpha,gap);t=t+k*(e.v-t)}prev=e.d;return{d:e.d,v:e.v,t:Math.round(t*100)/100}});
}
/* least-squares slope (kg per day) of trend values against date */
function slope(points){
  if(points.length<2)return 0;
  const x0=parse(points[0].d),xs=points.map(p=>(parse(p.d)-x0)/DAY),ys=points.map(p=>p.t);
  const mx=xs.reduce((a,b)=>a+b,0)/xs.length,my=ys.reduce((a,b)=>a+b,0)/ys.length;
  let num=0,den=0;for(let i=0;i<xs.length;i++){num+=(xs[i]-mx)*(ys[i]-my);den+=(xs[i]-mx)**2}
  return den?num/den:0;
}

/* meals -> Map(date -> {kcal,p,c,f,n}) */
function dailyTotals(meals,today){
  const out=new Map();
  for(const m of Array.isArray(meals)?meals:[]){if(!m)continue;const d=m.date||today;if(!parse(d))continue;const o=out.get(d)||{kcal:0,p:0,c:0,f:0,n:0};o.kcal+=Number(m.cal)||0;o.p+=Number(m.p)||0;o.c+=Number(m.c)||0;o.f+=Number(m.f)||0;o.n++;out.set(d,o)}
  return out;
}
/* the user's targets for a date: per-weekday macro plan when it exists, else the flat targets */
function targetsFor(s,date){
  const plan=Array.isArray(s?.macroPlan?.days)?s.macroPlan.days:[],d=parse(date),i=d?(d.getDay()+6)%7:0,day=plan[i]||{};
  const kcal=Number(day.kcal)||Number(s?.target)||0;
  return{kcal,p:Number(day.protein)||Number(s?.proteinTarget)||0,c:Number(day.carbs)||Number(s?.carbsTarget||s?.carbTarget)||(kcal?Math.round(kcal*.5/4):0),f:Number(day.fat)||Number(s?.fatTarget)||(kcal?Math.round(kcal*.28/9):0)};
}

/* ---------- Kostpoäng ----------
 * Window: the 7 finished days before "today" (today is not over yet, so it never counts against you).
 * Per day (only days with food logged can earn points beyond Loggning):
 *   Loggning 30 p  – food logged that day
 *   Kalorier 30 p  – within ±10 % of the day's kcal target (15 p within ±20 %)
 *   Protein  25 p  – at least 90 % of the protein target
 *   Balans   15 p  – carbs and fat each within ±25 % of target
 * Weekly score = sum of points / 7 (0-100). Needs at least 3 logged days, otherwise null. */
const MIN_SCORE_DAYS=3;
function dietScore(s,today,offsetWeeks=0){
  const totals=dailyTotals(s?.meals,today),end=shift(today,-1-7*offsetWeeks);
  const parts={logging:0,calories:0,protein:0,balance:0};let logged=0;const days=[];
  for(let i=6;i>=0;i--){
    const d=shift(end,-i),x=totals.get(d),t=targetsFor(s,d),day={date:d,logged:!!(x&&x.kcal>0)};
    if(day.logged){
      logged++;parts.logging+=30;
      if(t.kcal){const r=Math.abs(x.kcal-t.kcal)/t.kcal;day.cal=r<=.1?30:r<=.2?15:0;parts.calories+=day.cal}
      if(t.p){day.prot=x.p>=t.p*.9?25:0;parts.protein+=day.prot}
      if(t.c&&t.f){day.bal=Math.abs(x.c-t.c)/t.c<=.25&&Math.abs(x.f-t.f)/t.f<=.25?15:0;parts.balance+=day.bal}
    }
    days.push(day);
  }
  const enough=logged>=MIN_SCORE_DAYS;
  const score=enough?Math.round((parts.logging+parts.calories+parts.protein+parts.balance)/7):null;
  const scaled={logging:Math.round(parts.logging/7),calories:Math.round(parts.calories/7),protein:Math.round(parts.protein/7),balance:Math.round(parts.balance/7)};
  return{score,band:score==null?null:band(score),logged,needed:Math.max(0,MIN_SCORE_DAYS-logged),parts:scaled,from:shift(end,-6),to:end,days};
}
function band(score){let out=BANDS[0];for(const b of BANDS)if(score>=b[0])out=b;return{min:out[0],label:out[1],index:BANDS.indexOf(out)}}

/* ---------- streaks: days in a row with food logged. Today not logged yet does not break the streak. ---------- */
function streaks(meals,today){
  const set=new Set([...dailyTotals(meals,today).entries()].filter(([,x])=>x.n>0).map(([d])=>d));
  let current=0,cursor=set.has(today)?today:shift(today,-1);
  while(set.has(cursor)){current++;cursor=shift(cursor,-1)}
  const sorted=[...set].sort();let longest=0,run=0,prev=null;
  for(const d of sorted){run=prev&&diffDays(prev,d)===1?run+1:1;longest=Math.max(longest,run);prev=d}
  return{current,longest,loggedToday:set.has(today),total:set.size};
}

/* ---------- weekly stats (7 days ending today, and the 7 before) ---------- */
function weekStats(s,today,offsetWeeks=0){
  const totals=dailyTotals(s?.meals,today),end=shift(today,-7*offsetWeeks),from=shift(end,-6);
  let kcal=0,p=0,n=0;
  for(let i=0;i<7;i++){const x=totals.get(shift(from,i));if(x&&x.kcal>0){kcal+=x.kcal;p+=x.p;n++}}
  const workouts=(Array.isArray(s?.workoutLogs)?s.workoutLogs:[]).filter(w=>w&&w.date>=from&&w.date<=end).length;
  return{from,to:end,loggedDays:n,avgKcal:n?Math.round(kcal/n):null,avgProtein:n?Math.round(p/n):null,workouts};
}

/* ---------- adaptive kcal recommendation ----------
 * Data window: the last 21 days. Requirements: weigh-ins on >= 4 days spanning >= 7 days, and food logged on >= 7 of the days in that span.
 * TDEE = average logged intake - (trend slope kg/day * 7700). Unlogged days are skipped (we assume logged days are complete).
 * Weekly rate = slope * 7 / trend weight. Target range by goal (% body weight per week): gain 0.25-0.5, loss 0.5-1.0, maintain ±0.2.
 * Inside the range -> keep. Outside -> new target = TDEE + desired rate (the user's own goalRatePct, clamped into the range) in kcal/day,
 * rounded to 10, never below the plan's kcal floor, and at most ±500 kcal per adjustment. */
const MIN_SPAN=7,MIN_WEIGHINS=4,MIN_FOOD_DAYS=7,WINDOW=21,MAX_STEP=500;
function adaptive(s,today){
  const goal=['gain','loss','maintain'].includes(s?.goal)?s.goal:'maintain';
  const start=shift(today,-(WINDOW-1));
  const series=trendSeries(s?.weightHistory),inWin=series.filter(p=>p.d>=start&&p.d<=today);
  const span=inWin.length?diffDays(inWin[0].d,inWin[inWin.length-1].d):0;
  const totals=dailyTotals(s?.meals,today);
  const spanStart=inWin.length?inWin[0].d:today,spanEnd=inWin.length?inWin[inWin.length-1].d:today;
  let foodDays=0,kcalSum=0;
  for(const [d,x] of totals)if(d>=spanStart&&d<=spanEnd&&x.kcal>0){foodDays++;kcalSum+=x.kcal}
  const range=RANGES[goal];
  const base={goal,range,weighIns:inWin.length,span,foodDays,series,window:{from:start,to:today}};
  const missing={span:Math.max(0,MIN_SPAN-span),weighIns:Math.max(0,MIN_WEIGHINS-inWin.length),foodDays:Math.max(0,MIN_FOOD_DAYS-foodDays)};
  const daysNeeded=Math.max(missing.span,missing.foodDays,missing.weighIns?1:0);
  if(missing.span||missing.weighIns||missing.foodDays)return{...base,ready:false,missing,daysNeeded};
  const k=slope(inWin),trendNow=inWin[inWin.length-1].t,avgIntake=kcalSum/foodDays;
  const tdee=avgIntake-k*KCAL_PER_KG;
  const kgWeek=k*7,ratePct=kgWeek/trendNow*100;
  const signed=goal==='loss'?-ratePct:ratePct; /* loss expressed as positive % */
  if(!(tdee>1000&&tdee<6000))return{...base,ready:true,plausible:false,tdee:Math.round(tdee),avgIntake:Math.round(avgIntake),kgWeek,ratePct};
  const lo=range[0],hi=range[1];
  const status=goal==='maintain'?(ratePct<lo?'below':ratePct>hi?'above':'ok'):(signed<lo?'slow':signed>hi?'fast':'ok');
  const own=Number(s?.goalRatePct);
  const desired=goal==='maintain'?0:Math.min(hi,Math.max(lo,Number.isFinite(own)&&own>0?own:(lo+hi)/2));
  const desiredKgWeek=(goal==='loss'?-1:goal==='gain'?1:0)*desired/100*trendNow;
  const current=Number(s?.target)||0;
  const floor=Number(s?.macroPlan?.floorKcal)||(s?.sex==='female'?1200:1500);
  let ideal=round(tdee+desiredKgWeek*KCAL_PER_KG/7,10);
  let next=ideal,capped=false,floored=false;
  if(current){if(next-current>MAX_STEP){next=current+MAX_STEP;capped=true}else if(current-next>MAX_STEP){next=current-MAX_STEP;capped=true}}
  if(next<floor){next=floor;floored=true}
  let action='keep';
  if(status!=='ok'&&current&&Math.abs(next-current)>=50)action=next>current?'raise':'lower';
  if(!current&&status!=='ok')action='set';
  return{...base,ready:true,plausible:true,tdee:Math.round(tdee),avgIntake:Math.round(avgIntake),kgWeek:Math.round(kgWeek*1000)/1000,ratePct:Math.round(ratePct*100)/100,trendNow,status,desired,current,recommended:action==='keep'?current:next,ideal,change:action==='keep'?0:next-current,action,capped,floored,warnMuscle:goal==='loss'&&signed>hi,warnFat:goal==='gain'&&signed>hi};
}

/* ---------- macros for a new kcal target (same formulas as onboarding v200) ---------- */
function macrosFor(s,kcal){
  const w=Number(s?.weight)||Number(s?.startWeight)||70,diet=s?.dietType||'balanced';
  const protein=Number(s?.proteinTarget)||Math.round(w*1.8/5)*5;
  const fatPct={balanced:.3,lowcarb:.4,highcarb:.2,plant:.3}[diet]??.3,fatMin=Math.round(0.6*w);
  const one=(dayKcal,target)=>{let p=protein,c,f;if(diet==='keto'){c=30;f=Math.max(fatMin,Math.round((dayKcal-p*4-c*4)/9))}else{f=Math.max(fatMin,Math.round(target*fatPct/9));c=Math.max(0,Math.round((dayKcal-p*4-f*9)/4))}return{protein:p,carbs:c,fat:f}};
  const oldPlan=Array.isArray(s?.macroPlan?.days)?s.macroPlan.days:null,old=Number(s?.target)||0,floor=Number(s?.macroPlan?.floorKcal)||0;
  let days=null;
  if(oldPlan&&oldPlan.length===7&&old){days=oldPlan.map(d=>{const dk=Math.max(floor,round((Number(d.kcal)||old)*kcal/old,10));return{...d,kcal:dk,...one(dk,kcal)}})}
  const flat=one(kcal,kcal);
  const avg=k=>days?Math.round(days.reduce((a,d)=>a+d[k],0)/7):flat[k];
  return{target:kcal,proteinTarget:avg('protein'),carbsTarget:avg('carbs'),fatTarget:avg('fat'),days};
}

return Object.freeze({version:330,KCAL_PER_KG,RANGES,BANDS,MIN_SCORE_DAYS,MIN_SPAN,MIN_WEIGHINS,MIN_FOOD_DAYS,MAX_STEP,iso,shift,diffDays,weights,trendSeries,slope,dailyTotals,targetsFor,dietScore,band,streaks,weekStats,adaptive,macrosFor});
});
