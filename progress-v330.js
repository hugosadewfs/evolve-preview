/* Evolve Framsteg v330: replaces the Kost tab. Lives in the #progress screen (old "Utveckling" charts stay below under "Grafer"). Dark mode only (html.ev3).
 * Sections: Veckans kostpoäng, Svit, Vikttrend with adaptive kcal recommendation, Vägning, Kroppsmått, Statistik.
 * All numbers come from the store via EvolvProgressMath (progress-math-v330.js). Nothing is invented: too little data = honest empty state.
 * Writes only when the user acts: weigh-ins (store.progress.upsertWeight), measurements (upsertMeasurement), and "Använd nytt mål" (target + macros).
 */
(function(root){
'use strict';
if(root.EvolvProgressV330)return;
const doc=root.document;
const release=doc.querySelector('meta[name="evolv-release"]')?.content;
const link=doc.createElement('link');link.rel='stylesheet';link.id='evProgressV330';link.href='progress-v330.css'+(release?'?release='+release:'');
doc.head.append(link);

const M=()=>root.EvolvProgressMath;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nf=(v,d=0)=>Number(v||0).toLocaleString('sv-SE',{minimumFractionDigits:d,maximumFractionDigits:d});
const sign=(v,d=1)=>(v>0?'+':v<0?'−':'±')+nf(Math.abs(v),d);
const pad=n=>String(n).padStart(2,'0');
const iso=(d=new Date())=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const on=()=>doc.documentElement.classList.contains('ev3');
const S=()=>{try{return root.Evolv?.store?.get()||null}catch(e){return null}};
const MON=['jan','feb','mar','apr','maj','jun','jul','aug','sep','okt','nov','dec'],DL=['söndag','måndag','tisdag','onsdag','torsdag','fredag','lördag'],DS=['S','M','T','O','T','F','L'];
function rel(s){const d=new Date(s+'T12:00:00'),t=new Date();t.setHours(12,0,0,0);const diff=Math.round((t-d)/864e5);if(diff===0)return 'idag';if(diff===1)return 'igår';if(diff>1&&diff<7)return DL[d.getDay()];return d.getDate()+' '+MON[d.getMonth()]+(d.getFullYear()!==t.getFullYear()?' '+d.getFullYear():'')}
function short(s){const d=new Date(s+'T12:00:00');return d.getDate()+' '+MON[d.getMonth()]}
function haptic(){try{const H=root.Capacitor?.Plugins?.Haptics;if(H?.impact){H.impact({style:'LIGHT'});return}root.navigator?.vibrate?.(8)}catch(e){}}
const toast=m=>{try{root.toast?.(m)}catch(e){}};
const I={
 info:'<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 8h.01"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',chev:'<path d="m9 6 6 6-6 6"/>',x:'<path d="M6 6l12 12M18 6 6 18"/>',
 flame:'<path d="M12 3.5c.8 3-1.6 4.4-1.6 6.8 0 1.2.8 2 1.8 2 1.6 0 2.2-1.8 1.6-3.6 2.4 1.5 4.2 4 4.2 6.6a6 6 0 0 1-12 0c0-4.4 4.5-6.6 6-11.8z"/>',
 scale:'<rect x="4" y="4" width="16" height="16" rx="4.5"/><path d="M8.5 10.3a4.8 4.8 0 0 1 7 0"/><path d="m12 13.3 1.6-2.4"/>',
 ruler:'<path d="M4 15.5 15.5 4 20 8.5 8.5 20z"/><path d="m8 11.5 1.5 1.5M10.5 9l1.5 1.5M13 6.5 14.5 8"/>',
 trash:'<path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12"/>'
};
const ic=(k,c)=>'<svg class="e33p-ic '+(c||'')+'" viewBox="0 0 24 24" aria-hidden="true" focusable="false">'+I[k]+'</svg>';
const MEAS=[['waist','Midja'],['hip','Höft'],['chest','Bröst'],['arm','Arm'],['thigh','Lår']];
const GOAL={gain:'gå upp i vikt',loss:'gå ner i vikt',maintain:'hålla vikten'};

/* ---------- sections ---------- */
function arcPath(cx,cy,r,a0,a1){const p=a=>[cx+r*Math.cos(a*Math.PI/180),cy+r*Math.sin(a*Math.PI/180)];const [x0,y0]=p(a0),[x1,y1]=p(a1);return 'M'+x0.toFixed(2)+' '+y0.toFixed(2)+'A'+r+' '+r+' 0 '+(a1-a0>180?1:0)+' 1 '+x1.toFixed(2)+' '+y1.toFixed(2)}
function scoreHTML(s,today){
  const m=M(),cur=m.dietScore(s,today),prev=m.dietScore(s,today,1);
  const START=150,SWEEP=240,bands=m.BANDS,edges=bands.map(b=>b[0]).concat(100);
  const ang=v=>START+SWEEP*v/100;
  let segs='';
  for(let i=0;i<bands.length;i++){
    const a=ang(edges[i])+(i?1.2:0),b=ang(edges[i+1])-(i<bands.length-1?1.2:0);
    segs+='<path class="trk" d="'+arcPath(100,100,80,a,b)+'"/>';
    if(cur.score!=null&&cur.score>edges[i]){const e=Math.min(b,ang(cur.score));if(e>a)segs+='<path class="fil'+(i===cur.band.index?' act':'')+'" d="'+arcPath(100,100,80,a,e)+'"/>'}
  }
  let knob='';if(cur.score!=null){const a=ang(cur.score)*Math.PI/180;knob='<circle class="knob" cx="'+(100+80*Math.cos(a)).toFixed(2)+'" cy="'+(100+80*Math.sin(a)).toFixed(2)+'" r="7"/>'}
  const name=String(s.name||'').trim().split(/\s+/)[0];
  let lead,delta='';
  if(cur.score==null){lead='Logga mat minst '+m.MIN_SCORE_DAYS+' dagar under en vecka så räknar vi ut din poäng. '+(cur.needed===1?'1 dag kvar.':cur.needed+' dagar kvar.')}
  else{
    const parts=[['protein',cur.parts.protein,25,'proteinet'],['calories',cur.parts.calories,30,'att träffa kalorimålet'],['balance',cur.parts.balance,15,'balansen mellan kolhydrater och fett'],['logging',cur.parts.logging,30,'att logga varje dag']].sort((a,b)=>(b[2]-b[1])-(a[2]-a[1]));
    const gap=parts[0][2]-parts[0][1];
    lead=(name?esc(name)+', din':'Din')+' kost är <b>'+cur.band.label.toLowerCase()+'</b> den här veckan.'+(gap>=3?' Mest att vinna: '+parts[0][3]+' ('+parts[0][1]+' av '+parts[0][2]+' p).':'');
    if(prev.score!=null){const d=cur.score-prev.score;delta='<span class="e33p-delta'+(d>0?' up':d<0?' down':'')+'">'+(d>0?'↑ '+d:d<0?'↓ '+Math.abs(d):'Samma')+' från förra veckan</span>'}
  }
  return '<section class="e33p-card e33p-score" id="e33pScore"><div class="e33p-head"><div><h2>Veckans kostpoäng</h2><small>'+short(cur.from)+' – '+short(cur.to)+'</small></div><button type="button" class="e33p-info" data-p="score-info" aria-label="Så räknas kostpoängen">'+ic('info')+'</button></div>'
   +'<div class="e33p-gauge'+(cur.score==null?' empty':'')+'"><svg viewBox="0 0 200 168" role="img" aria-label="'+(cur.score==null?'Ingen poäng än':'Kostpoäng '+cur.score+' av 100, '+cur.band.label)+'">'+segs+knob+'</svg><div class="e33p-gmid"><b>'+(cur.score==null?'–':cur.score)+'</b><small>'+(cur.score==null?'för lite data':'av 100 · '+cur.band.label)+'</small></div></div>'
   +'<div class="e33p-bands">'+bands.map((b,i)=>'<span class="'+(cur.score!=null&&i===cur.band.index?'on':'')+'">'+b[1]+'</span>').join('')+'</div>'
   +(delta?'<div class="e33p-center">'+delta+'</div>':'')+'<p class="e33p-lead">'+lead+'</p></section>';
}
function streakHTML(s,today){
  const m=M(),st=m.streaks(s.meals,today),totals=m.dailyTotals(s.meals,today);
  let dots='';for(let i=6;i>=0;i--){const d=m.shift(today,-i),x=totals.get(d),dd=new Date(d+'T12:00:00');dots+='<span class="'+(x&&x.n?'on':'')+(i===0?' today':'')+'"><i></i>'+DS[dd.getDay()]+'</span>'}
  return '<section class="e33p-card e33p-streak"><div class="e33p-head"><div><h2>Svit</h2><small>Dagar i rad med loggad mat</small></div><span class="e33p-flame'+(st.current?' on':'')+'">'+ic('flame')+'</span></div>'
   +'<div class="e33p-two"><div><small>Nuvarande</small><b>'+st.current+'<span> '+(st.current===1?'dag':'dagar')+'</span></b></div><div><small>Längsta</small><b>'+st.longest+'<span> '+(st.longest===1?'dag':'dagar')+'</span></b></div></div>'
   +'<div class="e33p-dots" aria-label="Senaste 7 dagarna">'+dots+'</div>'
   +(!st.loggedToday?'<p class="e33p-sub">'+(st.current?'Logga något idag för att hålla sviten.':'Logga en måltid idag för att starta en svit.')+'</p>':'')+'</section>';
}
function chartSVG(series,today){
  const m=M(),from=m.shift(today,-29),pts=series.filter(p=>p.d>=from);
  if(pts.length<2)return '';
  const first=pts[0].d,span=Math.max(6,m.diffDays(first,today));
  const W=320,H=120,P=8,vals=pts.flatMap(p=>[p.v,p.t]),lo=Math.min(...vals)-.3,hi=Math.max(...vals)+.3;
  const x=d=>P+(W-2*P)*(m.diffDays(first,d)/span),y=v=>P+(H-2*P)*(1-(v-lo)/(hi-lo||1));
  const line=pts.map((p,i)=>(i?'L':'M')+x(p.d).toFixed(1)+' '+y(p.t).toFixed(1)).join('');
  const area=line+'L'+x(pts[pts.length-1].d).toFixed(1)+' '+H+'L'+x(pts[0].d).toFixed(1)+' '+H+'Z';
  const dots=pts.map(p=>'<circle cx="'+x(p.d).toFixed(1)+'" cy="'+y(p.v).toFixed(1)+'" r="2.6"/>').join('');
  return '<div class="e33p-chart"><svg viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="none" role="img" aria-label="Vägningar och trendvikt sedan '+short(first)+'"><defs><linearGradient id="e33pFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a9dff" stop-opacity=".22"/><stop offset=".55" stop-color="#3a9dff" stop-opacity=".07"/><stop offset="1" stop-color="#3a9dff" stop-opacity="0"/></linearGradient></defs><path class="area" d="'+area+'"/><g class="dots">'+dots+'</g><path class="line" d="'+line+'"/></svg><div class="e33p-axis"><span>'+short(first)+'</span><span>idag</span></div></div>';
}
function rangeBar(a){
  const g=a.goal,r=a.range,lo=g==='maintain'?-1:-0.5,hi=g==='maintain'?1:1.5; /* % per week shown on the bar, loss shown as positive */
  const val=a.ready&&a.plausible!==false?(g==='loss'?-a.ratePct:a.ratePct):null;
  const pos=v=>Math.max(0,Math.min(100,(v-lo)/(hi-lo)*100));
  return '<div class="e33p-range"><div class="e33p-rbar"><i style="left:'+pos(r[0]).toFixed(1)+'%;width:'+(pos(r[1])-pos(r[0])).toFixed(1)+'%"></i>'+(val!=null?'<u class="'+(a.status==='ok'?'ok':'off')+'" style="left:'+pos(val).toFixed(1)+'%"></u>':'')+'</div><div class="e33p-rlab"><span>Målzon: '+(g==='maintain'?'±0,2':nf(r[0],2)+'–'+nf(r[1],1))+' % per vecka</span>'+(val!=null?'<b>Du: '+(g==='loss'?(val>=0?'−':'+')+nf(Math.abs(val),2):sign(val,2))+' %</b>':'')+'</div></div>';
}
function lastAdjust(s){const h=Array.isArray(s.adaptiveHistory)?s.adaptiveHistory:[];return h.length?h[h.length-1]:null}
function recHTML(s,a,today){
  const m=M();
  if(!a.ready){
    const row=(l,v,n)=>'<li><span>'+l+'</span><i><u style="transform:scaleX('+Math.min(1,v/n).toFixed(3)+')"></u></i><b>'+Math.min(v,n)+' / '+n+'</b></li>';
    return '<div class="e33p-rec wait"><b>'+(a.daysNeeded===1?'1 dag till':a.daysNeeded+' dagar till')+' din första rekommendation</b><p>Väg dig gärna varje morgon och logga all mat. Efter en vecka räknar vi ut din verkliga förbrukning och säger om du ska höja, sänka eller behålla kalorierna.</p><ul class="e33p-need">'+row('Dagar mellan första och senaste vägning',a.span,m.MIN_SPAN)+row('Vägningar',a.weighIns,m.MIN_WEIGHINS)+row('Dagar med loggad mat',a.foodDays,m.MIN_FOOD_DAYS)+'</ul></div>';
  }
  if(a.plausible===false)return '<div class="e33p-rec warn"><b>Siffrorna går inte ihop än</b><p>Med ditt snittintag på '+nf(a.avgIntake)+' kcal och viktändringen blir förbrukningen '+nf(a.tdee)+' kcal, vilket inte är rimligt. Har du loggat all mat de dagar du loggat? Vi visar ingen rekommendation förrän datan ser rimlig ut.</p></div>';
  const last=lastAdjust(s),since=last?m.diffDays(last.date,today):99;
  const basis='<p class="e33p-basis">Uppskattad förbrukning <b>'+nf(a.tdee)+' kcal</b> · snitt intag '+nf(a.avgIntake)+' kcal · '+a.foodDays+' dagar</p>';
  const rate=(a.goal==='loss'?'Du går ner ':'Du '+(a.kgWeek>=0?'ökar ':'går ner '))+nf(Math.abs(a.kgWeek),2)+' kg per vecka ('+nf(Math.abs(a.ratePct),2)+' %).';
  if(since<7&&last)return '<div class="e33p-rec ok"><b>Justerat '+rel(last.date)+': '+nf(last.from)+' → '+nf(last.to)+' kcal</b><p>Ge kroppen en vecka på det nya målet. Nästa förslag tidigast '+short(m.shift(last.date,7))+'. '+rate+'</p>'+basis+'</div>';
  if(a.action==='keep'){
    const txt=a.status==='ok'?'Du ligger i målzonen. Behåll <b>'+nf(a.current)+' kcal</b> per dag.':'Ditt mål ligger redan där det borde. Ge det en vecka och se hur trenden svarar.';
    return '<div class="e33p-rec ok"><b>'+(a.status==='ok'?'Behåll ditt mål':'Inget att ändra just nu')+'</b><p>'+rate+' '+txt+'</p>'+basis+'</div>';
  }
  let why='';
  if(a.goal==='gain')why=a.status==='fast'?'Snabbare än '+nf(a.range[1],1)+' % per vecka blir mest fett, inte muskler.':'Långsammare än '+nf(a.range[0],2)+' % per vecka ger lite muskeltillväxt.';
  else if(a.goal==='loss')why=a.status==='fast'?'Snabbare än '+nf(a.range[1],0)+' % per vecka ökar risken att du tappar muskler.':'Långsammare än '+nf(a.range[0],1)+' % per vecka tar onödigt lång tid.';
  else why=a.status==='above'?'Du ökar mer än ±0,2 % per vecka.':'Du går ner mer än ±0,2 % per vecka.';
  const verb=a.action==='raise'?'Höj':a.action==='lower'?'Sänk':'Sätt';
  return '<div class="e33p-rec act'+(a.warnMuscle||a.warnFat?' warn':'')+'"><b>'+verb+' till '+nf(a.recommended)+' kcal per dag'+(a.current?' <span>('+sign(a.change,0)+')</span>':'')+'</b><p>'+rate+' '+why+(a.capped?' Vi ändrar högst '+M().MAX_STEP+' kcal åt gången.':'')+(a.floored?' Vi går inte under din lägsta nivå.':'')+'</p>'+basis
   +'<button type="button" class="e33p-cta" data-p="apply" data-kcal="'+a.recommended+'">Använd nytt mål</button></div>';
}
function weightHTML(s,today){
  const m=M(),a=m.adaptive(s,today),series=a.series,last=series[series.length-1];
  const wk=series.filter(p=>p.d>=m.shift(today,-7));
  let top='';
  if(last){
    const ref=series.filter(p=>p.d<=m.shift(last.d,-7)).pop();
    const ch=ref?last.t-ref.t:null;
    top='<div class="e33p-wtop"><div><small>Trendvikt</small><b>'+nf(last.t,1)+'<span> kg</span></b></div><div><small>Senaste vägning</small><b>'+nf(last.v,1)+'<span> kg</span></b><em>'+rel(last.d)+'</em></div><div><small>7 dagar</small><b>'+(ch==null?'–':sign(ch,1))+'<span> kg</span></b></div></div>';
  }
  return '<section class="e33p-card e33p-weight" id="e33pWeight"><div class="e33p-head"><div><h2>Vikttrend</h2><small>Mål: '+GOAL[a.goal]+'</small></div><button type="button" class="e33p-pill" data-p="weigh">'+ic('plus')+'Logga vikt</button></div>'
   +(last?top+chartSVG(series,today):'<p class="e33p-sub">Ingen vägning än. Väg dig på morgonen efter toalettbesöket, så blir trenden pålitlig.</p>')
   +rangeBar(a)+recHTML(s,a,today)
   +'<div class="e33p-links"><button type="button" data-p="adapt-info">'+ic('info')+'Så räknas det</button>'+(typeof root.v77OpenCalorieTarget==='function'?'<button type="button" data-p="target">Ändra mål själv</button>':'')+'</div></section>';
}
function weighListHTML(s){
  const list=M().weights(s.weightHistory).reverse(),show=expanded.weigh?list:list.slice(0,5);
  if(!list.length)return '<section class="e33p-card"><div class="e33p-head"><div><h2>Vägning</h2></div></div><p class="e33p-sub">Dina vägningar visas här.</p></section>';
  return '<section class="e33p-card e33p-list" id="e33pWeigh"><div class="e33p-head"><div><h2>Vägning</h2><small>'+list.length+(list.length===1?' vägning':' vägningar')+'</small></div><button type="button" class="e33p-pill" data-p="weigh">'+ic('plus')+'Ny</button></div>'
   +show.map((w,i)=>{const prev=list[list.indexOf(w)+1],d=prev?w.v-prev.v:null;return '<button type="button" class="e33p-li" data-p="weigh-edit" data-date="'+w.d+'"><span>'+rel(w.d)+'</span><b>'+nf(w.v,1)+' kg</b><em class="'+(d>0?'up':d<0?'down':'')+'">'+(d==null?'':sign(d,1))+'</em></button>'}).join('')
   +(list.length>5?'<button type="button" class="e33p-more" data-p="weigh-all">'+(expanded.weigh?'Visa färre':'Visa alla '+list.length)+'</button>':'')+'</section>';
}
function measHTML(){
  const st=root.Evolv?.store;
  const tiles=MEAS.map(([k,l])=>{let xs=[];try{xs=(st?.progress?.measurements?.(k)||[]).slice().sort((a,b)=>a.date<b.date?-1:1)}catch(e){}const last=xs[xs.length-1],first=xs[0],d=last&&first&&xs.length>1?last.value-first.value:null;
    return '<button type="button" class="e33p-tile" data-p="meas" data-type="'+k+'"><small>'+l+'</small>'+(last?'<b>'+nf(last.value,1)+'<span> cm</span></b><em>'+(d!=null?sign(d,1)+' cm sedan '+short(first.date):rel(last.date))+'</em>':'<b class="none">Inte mätt</b><em>Tryck för att lägga till</em>')+'</button>'}).join('');
  return '<section class="e33p-card" id="e33pMeas"><div class="e33p-head"><div><h2>Kroppsmått</h2><small>Mät på samma ställe varje gång</small></div></div><div class="e33p-tiles">'+tiles+'</div></section>';
}
function statsHTML(s,today){
  const m=M(),a=m.weekStats(s,today),b=m.weekStats(s,today,1);
  const v=(x,u)=>x==null?'–':nf(x)+(u?'<small> '+u+'</small>':'');
  const rows=[['Snitt kalorier',v(a.avgKcal,'kcal'),v(b.avgKcal,'kcal')],['Snitt protein',v(a.avgProtein,'g'),v(b.avgProtein,'g')],['Dagar med loggad mat',a.loggedDays+'<small> av 7</small>',b.loggedDays+'<small> av 7</small>'],['Träningspass',String(a.workouts),String(b.workouts)]];
  return '<section class="e33p-card" id="e33pStats"><div class="e33p-head"><div><h2>Statistik</h2><small>Snitt räknas på dagar med loggad mat</small></div></div><div class="e33p-table"><div class="h"><span></span><span>Senaste 7 dagarna</span><span>Veckan innan</span></div>'+rows.map(r=>'<div><span>'+r[0]+'</span><b>'+r[1]+'</b><b class="prev">'+r[2]+'</b></div>').join('')+'</div></section>';
}

/* ---------- sheets ---------- */
let sheetEl=null;
function fit(){if(!sheetEl)return;const vv=root.visualViewport;if(vv){sheetEl.style.setProperty('--e33-h',vv.height+'px');sheetEl.style.setProperty('--e33-top',vv.offsetTop+'px')}}
function openSheet(title,html,onAct){
  closeSheet(true);
  sheetEl=doc.createElement('div');sheetEl.className='e33p-modal';sheetEl.setAttribute('role','dialog');sheetEl.setAttribute('aria-modal','true');sheetEl.setAttribute('aria-label',title);
  sheetEl.innerHTML='<div class="e33p-sheet"><div class="e33p-shead"><h3>'+title+'</h3><button type="button" class="e33p-x" data-s="close" aria-label="Stäng">'+ic('x')+'</button></div><div class="e33p-sbody">'+html+'</div></div>';
  doc.body.append(sheetEl);fit();
  requestAnimationFrame(()=>sheetEl?.classList.add('open'));
  sheetEl.addEventListener('click',e=>{if(e.target===sheetEl){closeSheet();return}const t=e.target.closest('[data-s]');if(!t)return;if(t.dataset.s==='close'){closeSheet();return}onAct?.(t.dataset.s,t)});
  sheetEl.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches('input')){e.preventDefault();sheetEl.querySelector('[data-s=save]')?.click()}});
  return sheetEl;
}
function closeSheet(now){if(!sheetEl)return;const s=sheetEl;sheetEl=null;if(now){s.remove();return}s.classList.remove('open');setTimeout(()=>s.remove(),200)}
if(root.visualViewport){root.visualViewport.addEventListener('resize',fit);root.visualViewport.addEventListener('scroll',fit)}
doc.addEventListener('keydown',e=>{if(e.key==='Escape'&&sheetEl){e.preventDefault();closeSheet()}});
const numIn=v=>{const x=Number(String(v||'').trim().replace(',','.'));return Number.isFinite(x)?x:NaN};
function shakeErr(el,msg){if(!el)return;el.textContent=msg;el.classList.remove('shake');void el.offsetWidth;el.classList.add('shake')}

function weighSheet(date){
  const s=S()||{},list=M().weights(s.weightHistory),today=iso(),d=date||today,cur=list.find(w=>w.d===d),last=list[list.length-1];
  const val=cur?cur.v:(last?last.v:'');
  const el=openSheet(cur&&date?'Ändra vägning':'Logga vikt','<label class="e33p-field"><span>Vikt</span><span class="e33p-in"><input id="e33pKg" inputmode="decimal" enterkeyhint="done" autocomplete="off" value="'+(val===''?'':String(val).replace('.',','))+'" aria-label="Vikt i kilo"><em>kg</em></span></label><label class="e33p-field"><span>Datum</span><input id="e33pDate" type="date" max="'+today+'" value="'+d+'"></label><p class="e33p-err" id="e33pErr" role="alert"></p><button type="button" class="e33p-cta" data-s="save">Spara</button>'+(cur&&date?'<button type="button" class="e33p-del" data-s="del">'+ic('trash')+'Ta bort vägningen</button>':'')+'<p class="e33p-hint">Tips: väg dig på morgonen innan frukost. Trenden jämnar ut vätska och salt.</p>',(act)=>{
    const st=root.Evolv?.store;if(!st?.progress)return;
    if(act==='save'){const kg=numIn(el.querySelector('#e33pKg').value),dt=el.querySelector('#e33pDate').value||today;if(!(kg>=25&&kg<=400)){shakeErr(el.querySelector('#e33pErr'),'Ange en vikt mellan 25 och 400 kg.');return}if(dt>today){shakeErr(el.querySelector('#e33pErr'),'Datumet kan inte vara i framtiden.');return}
      const r=st.progress.upsertWeight(kg,dt);if(!r?.ok){shakeErr(el.querySelector('#e33pErr'),'Kunde inte spara. Försök igen.');return}
      haptic();closeSheet();toast(nf(kg,1)+' kg sparat');render(true)}
    if(act==='del'){const id=(s.weightHistory||[]).find(e=>Array.isArray(e)&&e[0]===d)?.[2];if(id!=null){st.progress.removeWeight(String(id));closeSheet();toast('Vägningen är borttagen');render(true)}}
  });
  setTimeout(()=>{const i=el.querySelector('#e33pKg');i?.focus({preventScroll:true});try{i?.select()}catch(e){}},80);
}
function measSheet(type){
  const label=(MEAS.find(x=>x[0]===type)||[])[1]||type,st=root.Evolv?.store,today=iso();
  let xs=[];try{xs=(st?.progress?.measurements?.(type)||[]).slice().sort((a,b)=>a.date<b.date?1:-1)}catch(e){}
  const bounds=st?.utils?.measurementLimits?.[type];
  const hist=xs.length?'<p class="e33p-label">Historik</p>'+xs.slice(0,12).map(x=>'<div class="e33p-li static"><span>'+rel(x.date)+'</span><b>'+nf(x.value,1)+' cm</b><button type="button" class="e33p-xs" data-s="rm" data-id="'+esc(x.id)+'" aria-label="Ta bort '+nf(x.value,1)+' cm från '+rel(x.date)+'">'+ic('trash')+'</button></div>').join(''):'';
  const el=openSheet(label,(bounds?'':'<p class="e33p-hint">Det här måttet stöds inte i den här versionen.</p>')+'<label class="e33p-field"><span>'+label+'</span><span class="e33p-in"><input id="e33pCm" inputmode="decimal" enterkeyhint="done" autocomplete="off" value="'+(xs[0]?String(xs[0].value).replace('.',','):'')+'" aria-label="'+label+' i centimeter"><em>cm</em></span></label><label class="e33p-field"><span>Datum</span><input id="e33pDate" type="date" max="'+today+'" value="'+today+'"></label><p class="e33p-err" id="e33pErr" role="alert"></p><button type="button" class="e33p-cta" data-s="save">Spara</button>'+hist,(act,t)=>{
    if(act==='save'){const v=numIn(el.querySelector('#e33pCm').value),dt=el.querySelector('#e33pDate').value||today;if(!bounds||!(v>=bounds[0]&&v<=bounds[1])){shakeErr(el.querySelector('#e33pErr'),bounds?'Ange ett mått mellan '+bounds[0]+' och '+bounds[1]+' cm.':'Måttet kan inte sparas.');return}
      const r=st.progress.upsertMeasurement(type,v,dt);if(!r?.ok){shakeErr(el.querySelector('#e33pErr'),'Kunde inte spara. Försök igen.');return}haptic();closeSheet();toast(label+' '+nf(v,1)+' cm sparat');render(true)}
    if(act==='rm'){st.progress.removeMeasurement(t.dataset.id);toast('Måttet är borttaget');render(true);measSheet(type)}
  });
  setTimeout(()=>el.querySelector('#e33pCm')?.focus({preventScroll:true}),80);
}
function scoreInfo(){
  const s=S()||{},r=M().dietScore(s,iso());
  const row=(l,d,v,mx)=>'<div class="e33p-irow"><div><b>'+l+'</b><small>'+d+'</small></div><span>'+(r.score==null?'–':v)+' / '+mx+'</span></div>';
  openSheet('Så räknas kostpoängen','<p class="e33p-hint">Poängen bygger bara på det du har loggat de 7 senaste hela dagarna ('+short(r.from)+' – '+short(r.to)+'). Idag räknas inte, dagen är inte slut. Målen är dina egna från planen.</p>'
   +row('Loggning','Mat loggad dagen',r.parts.logging,30)+row('Kalorier','Inom ±10 % av dagens mål (halva poängen inom ±20 %)',r.parts.calories,30)+row('Protein','Minst 90 % av proteinmålet',r.parts.protein,25)+row('Balans','Kolhydrater och fett inom ±25 % av målen',r.parts.balance,15)
   +'<div class="e33p-irow total"><div><b>Totalt</b><small>'+r.logged+' av 7 dagar loggade</small></div><span>'+(r.score==null?'–':r.score)+' / 100</span></div>'
   +'<p class="e33p-hint">Varje dag kan ge 100 p. Veckans poäng är snittet av de 7 dagarna, så en dag utan loggning ger 0 den dagen. Under '+M().MIN_SCORE_DAYS+' loggade dagar visar vi ingen poäng.<br>0–39 Ur spår · 40–59 Obalanserad · 60–74 Bra · 75–89 Fantastisk · 90–100 Optimal.</p>');
}
function adaptInfo(){
  const s=S()||{},a=M().adaptive(s,iso()),m=M();
  const nums=a.ready&&a.plausible!==false?'<div class="e33p-irow"><div><b>Snitt intag</b><small>'+a.foodDays+' dagar med loggad mat</small></div><span>'+nf(a.avgIntake)+' kcal</span></div><div class="e33p-irow"><div><b>Trendändring</b><small>Lutning på trendvikten</small></div><span>'+sign(a.kgWeek,2)+' kg/v</span></div><div class="e33p-irow"><div><b>Förbrukning</b><small>Intag − ändring × 7 700 / 7</small></div><span>'+nf(a.tdee)+' kcal</span></div>':'';
  openSheet('Så räknas rekommendationen','<p class="e33p-hint">Trendvikten är ett glidande medelvärde av dina vägningar (varje ny dag väger 25 %), så vätska och salt jämnas ut.</p><p class="e33p-hint">Vi tar dina senaste '+21+' dagar. När du har vägt dig minst '+m.MIN_WEIGHINS+' gånger över minst '+m.MIN_SPAN+' dagar och loggat mat '+m.MIN_FOOD_DAYS+' av dagarna räknar vi ut din verkliga förbrukning: snittintaget minus trendändringen, där 1 kg ≈ 7 700 kcal.</p>'+nums
   +'<p class="e33p-hint">Målzoner per vecka, i procent av kroppsvikten: öka 0,25–0,5 % (begränsar fettökning), gå ner 0,5–1 % (skyddar musklerna), hålla vikten ±0,2 %. Är du i zonen behåller du målet. Annars föreslår vi förbrukningen plus din valda takt, högst '+m.MAX_STEP+' kcal ändring åt gången och aldrig under din lägsta nivå. Makron räknas om som i din plan: proteinet är kvar, fett och kolhydrater justeras.</p><p class="e33p-hint">Inget ändras förrän du trycker på Använd nytt mål. Efter en ändring väntar vi en vecka innan nästa förslag.</p>');
}
function applyTarget(kcal){
  const s=S();if(!s||!(kcal>=800&&kcal<=6000))return;
  const m=M(),mac=m.macrosFor(s,kcal),a=m.adaptive(s,iso()),from=Number(s.target)||0;
  root.Evolv.store.update(n=>{
    n.target=kcal;n.proteinTarget=mac.proteinTarget;n.carbsTarget=mac.carbsTarget;n.carbTarget=mac.carbsTarget;n.fatTarget=mac.fatTarget;
    if(mac.days&&n.macroPlan&&typeof n.macroPlan==='object')n.macroPlan={...n.macroPlan,days:mac.days,adaptedAt:new Date().toISOString()};
    n.adaptiveHistory=(Array.isArray(n.adaptiveHistory)?n.adaptiveHistory:[]).concat([{date:iso(),from,to:kcal,tdee:a.tdee??null,ratePct:a.ratePct??null}]).slice(-52);
  },'nutrition:adaptive-target');
  haptic();toast('Nytt mål: '+nf(kcal)+' kcal per dag');render(true);
}

/* ---------- mount ---------- */
let host=null,charts=null,sig='';const expanded={weigh:false};
function render(force){
  const scr=doc.getElementById('progress'),s=S();
  if(!scr||!s||!M()||!on())return;
  const head=scr.querySelector(':scope>.nav-title');if(!head)return;
  /* own heading: legacy localisation rewrites the old h1 ("Utveckling"/"Progress"), which is hidden by CSS in dark mode */
  let h=head.querySelector('.e33p-h1');if(!h){h=doc.createElement('div');h.className='e33p-h1';h.setAttribute('role','heading');h.setAttribute('aria-level','1');const old=head.querySelector('h1');if(old)old.before(h);else head.prepend(h)}if(h.textContent!=='Framsteg')h.textContent='Framsteg';
  head.querySelector(':scope>.e3-back')?.remove();
  if(!host){host=doc.createElement('div');host.id='e33Prog';host.className='e33p';charts=doc.createElement('div');charts.id='e33pCharts';charts.className='e33p-charts';charts.innerHTML='<h2>Grafer</h2><small>Vikt, träningsvolym, sömn, steg och mått över tid</small>'}
  if(host.parentNode!==scr||host.previousElementSibling!==head){head.after(host);sig=''}
  if(charts.previousElementSibling!==host)host.after(charts);
  const today=iso();
  const next=JSON.stringify([today,s.meals?.length,s.meals?.reduce?.((a,m)=>a+(Number(m?.cal)||0)+(m?.date||'').length,0),s.weightHistory,s.progressMetrics?.length,(s.progressMetrics||[]).reduce((a,x)=>a+(Number(x.value)||0),0),s.target,s.proteinTarget,s.goal,s.goalRatePct,s.workoutLogs?.length,s.adaptiveHistory?.length,expanded.weigh,s.name]);
  if(next===sig&&!force)return;sig=next;
  const y=root.scrollY;
  host.innerHTML=scoreHTML(s,today)+weightHTML(s,today)+streakHTML(s,today)+weighListHTML(s)+measHTML()+statsHTML(s,today);
  if(force)root.scrollTo?.(0,y);
}
doc.addEventListener('click',e=>{
  const t=e.target.closest('#e33Prog [data-p]');if(!t)return;
  const k=t.dataset.p;
  if(k==='weigh')weighSheet();
  else if(k==='weigh-edit')weighSheet(t.dataset.date);
  else if(k==='weigh-all'){expanded.weigh=!expanded.weigh;render(true)}
  else if(k==='meas')measSheet(t.dataset.type);
  else if(k==='score-info')scoreInfo();
  else if(k==='adapt-info')adaptInfo();
  else if(k==='apply'){const kcal=Number(t.dataset.kcal);t.disabled=true;applyTarget(kcal)}
  else if(k==='target'){try{root.v77OpenCalorieTarget()}catch(err){}}
});
let q=false;function sched(){if(q)return;q=true;requestAnimationFrame(()=>{q=false;try{render()}catch(e){console.warn('progress-v330',e)}})}
function start(){
  render();
  const scr=doc.getElementById('progress');if(scr)new MutationObserver(sched).observe(scr,{childList:true});
  new MutationObserver(sched).observe(doc.documentElement,{attributes:true,attributeFilter:['class']});
  try{root.Evolv?.store?.subscribe?.(sched)}catch(e){}
  setInterval(sched,1500);
}
if(doc.readyState==='loading')doc.addEventListener('DOMContentLoaded',start);else start();
root.EvolvProgressV330=Object.freeze({version:330,refresh:()=>render(true),weigh:()=>weighSheet()});
})(window);
