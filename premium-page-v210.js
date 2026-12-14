/* EVOLV Premium page v210 – one scrolling sales page, rendered in a Shadow DOM in the onboarding's visual style.
 * Purchase logic is NOT here: it stays in premium-iap-v180.js (StoreKit 2). This file only presents and calls
 *   EvolvPremiumV180.purchase / restore / manage / productInfo.
 * Prices always come from StoreKit when available; in the browser they are PLACEHOLDERS from evolv-config.js (TODO(PRISER)).
 * A free trial is only shown if StoreKit reports a free introductory offer for the selected product.
 * Reviews: NO real reviews exist yet. The component below is built but hidden behind EVOLV_CONFIG.features.reviews (false)
 *   and an empty EVOLV_CONFIG.reviews array. Do not fill it with invented reviews (illegal under Swedish/EU law, breaks App Store rules).
 */
(function(root){
'use strict';
if(root.EvolvPremiumPage)return;
const doc=root.document,cfg=root.EVOLV_CONFIG||{};
const MONTHS=['januari','februari','mars','april','maj','juni','juli','augusti','september','oktober','november','december'];
const reduced=()=>root.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const esc=v=>String(v==null?'':v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nf=(v,d=0)=>Number(v).toLocaleString('sv-SE',{minimumFractionDigits:d,maximumFractionDigits:d});
const V=()=>root.EvolvPremiumV180;
const profile=()=>root.Evolv?.store?.get?.()||root.state||{};
let host=null,shadow=null,info=[],sel='yearly',lastFocus=null,io=null,statusTimer=0;

/* ---------- money ---------- */
function money(amount,currency,min,max){
  if(!isFinite(amount))return '';
  try{return new Intl.NumberFormat('sv-SE',{style:'currency',currency:currency||'SEK',minimumFractionDigits:min,maximumFractionDigits:max}).format(amount)}catch(e){return nf(amount,max)+' '+(currency||'kr')}
}
const prod=key=>info.find(p=>p.key===key);
function perMonth(p){return p&&isFinite(p.amount)?p.amount/12:NaN}
function perDay(p){return p&&isFinite(p.amount)?p.amount/365:NaN}
function savePct(){const y=prod('yearly'),m=prod('monthly');if(!y||!m||!isFinite(y.amount)||!isFinite(m.amount)||m.amount<=0)return 0;const pct=Math.round((1-y.amount/(m.amount*12))*100);return pct>=5?pct:0}

/* ---------- intro offer: only a FREE trial that StoreKit really reports ---------- */
function trialOf(p){
  const o=p&&p.intro;if(!o)return null;
  if(p.introEligibility===1)return null; // INELIGIBLE
  const pm=o.paymentMode,free=Number(o.price)===0||pm===2||/free/i.test(String(pm));
  if(!free)return null;
  const per=o.subscriptionPeriod||{},unit=per.unitString||({0:'day',1:'week',2:'month',3:'year'})[per.unit]||'day';
  const n=Math.max(1,Number(per.numberOfUnits)||1)*Math.max(1,Number(o.numberOfPeriods)||1);
  const days=unit==='week'?n*7:unit==='month'?n*30:unit==='year'?n*365:n;
  const label=unit==='day'?n+(n===1?' dag':' dagar'):unit==='week'?n+(n===1?' vecka':' veckor'):unit==='month'?n+(n===1?' månad':' månader'):n+' år';
  return{label,days};
}

/* ---------- personalisation ---------- */
function goalInfo(){
  const s=profile(),goal=['loss','gain','maintain'].includes(s.goal)?s.goal:null;
  const hist=Array.isArray(s.weightHistory)&&s.weightHistory.length?Number(s.weightHistory.at(-1)[1]):NaN;
  const w=isFinite(hist)&&hist>0?hist:Number(s.weight)||NaN,gw=Number(s.goalWeight)||NaN,pct=Number(s.goalRatePct)||0;
  let date=null;
  if(goal&&goal!=='maintain'&&isFinite(w)&&isFinite(gw)&&pct>0&&((goal==='loss'&&gw<w)||(goal==='gain'&&gw>w))){
    const weeks=Math.abs(gw-w)/(w*pct/100);
    if(weeks<=150){date=new Date();date.setDate(date.getDate()+Math.round(weeks*7))}
  }
  return{goal,w,gw,pct,date,name:String(s.name||'').trim(),plan:String(s.planName||'').trim()};
}
function monthLabel(d){const y=d.getFullYear(),now=new Date().getFullYear();return MONTHS[d.getMonth()]+(y!==now?' '+y:'')}
function headline(g){
  if(g.goal==='loss'&&g.date)return'Din plan mot '+nf(g.gw,g.gw%1?1:0)+'\u00a0kg till '+monthLabel(g.date);
  if(g.goal==='gain'&&g.date)return'Mer muskler till '+monthLabel(g.date);
  if(g.goal==='maintain')return'Håll din form och prestera bättre';
  return'Din plan, justerad varje vecka';
}
function chart(g){
  const n=22;let seed=5;const rnd=()=>{seed=(seed*9301+49297)%233280;return seed/233280};
  const X0=10,X1=300,flat=!g.date,loss=g.goal==='loss';
  const y0=flat?58:(loss?24:106),y1=flat?58:(loss?106:24);
  const yy=i=>y0+(y1-y0)*(i/(n-1)),xx=i=>X0+(X1-X0)*(i/(n-1));
  const dots=Array.from({length:n},(_,i)=>'<circle cx="'+xx(i).toFixed(1)+'" cy="'+(yy(i)+(rnd()-.5)*18).toFixed(1)+'" r="2.4"/>').join('');
  const ln='M'+Array.from({length:n},(_,i)=>xx(i).toFixed(1)+' '+yy(i).toFixed(1)).join(' L');
  return '<svg viewBox="0 0 310 132" preserveAspectRatio="none" aria-hidden="true"><g class="pts">'+dots+'</g><path class="ln" pathLength="1" d="'+ln+'"/>'+(flat?'':'<g class="end"><circle class="endr" cx="'+X1+'" cy="'+y1+'" r="7"/><circle class="endc" cx="'+X1+'" cy="'+y1+'" r="4.5"/></g>')+'</svg>';
}
function heroHtml(g){
  // v220: personal headline when the first name is known ("Patrik, din plan är klar"); the goal headline moves to the lead.
  const head=g.name?g.name+', din plan är klar':headline(g);
  const sub=(g.name?headline(g)+'. ':'')+'AI-coachen räknar om din plan varje vecka efter hur din vikt faktiskt rör sig.';
  let box;
  if(g.date)box='<div class="goal" aria-label="Beräknad väg mot målvikten"><div class="goal-h"><span>Beräknad väg</span><b>'+(g.goal==='loss'?'−':'+')+nf(Math.abs(g.gw-g.w),Math.abs(g.gw-g.w)%1?1:0)+' kg</b></div>'+chart(g)+'<div class="goal-l"><span>Nu<br><b>'+nf(g.w,1)+' kg</b></span><span>'+esc(monthLabel(g.date))+'<br><b>'+nf(g.gw,g.gw%1?1:0)+' kg</b></span></div></div><p class="fine est">Beräknat från din valda takt, '+nf(g.pct,2)+' % av kroppsvikten per vecka. Resultaten varierar.</p>';
  else box='<div class="goal"><div class="goal-h"><span>Din förbrukning</span><b>Uppdateras varje vecka</b></div>'+chart(g)+'</div>';
  return '<p class="eyebrow">'+(g.plan?esc(g.plan)+' · med Premium':(g.name?esc(g.name)+', din':'Din')+' plan med Premium')+'</p><h1 class="h1" id="ppTitle">'+esc(head)+'</h1><p class="lead">'+sub+'</p>'+box;
}

/* ---------- sections ---------- */
const I={
  target:'<path d="M12 21a9 9 0 100-18 9 9 0 000 18zm0-5a4 4 0 100-8 4 4 0 000 8z" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="12" r="1" fill="currentColor"/>',
  trend:'<path d="M3 17l5.5-5.5 4 4L21 7M15 7h6v6" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>',
  camera:'<path d="M4 8h3l1.6-2h6.8L17 8h3v11H4z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><circle cx="12" cy="13.5" r="3.3" fill="none" stroke="currentColor" stroke-width="1.8"/>',
  dumbbell:'<path d="M7 7v10M17 7v10M3.5 9.5v5M20.5 9.5v5M7 12h10" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>',
  chat:'<path d="M4 5h16v11H9.5L5 20v-4H4z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
  atom:'<path d="M9 3h6M10 3v6l-5.2 9a1.6 1.6 0 001.4 2.4h11.6a1.6 1.6 0 001.4-2.4L14 9V3M7.5 14h9" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
  cal:'<rect x="4" y="5" width="16" height="15" rx="3" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M4 10h16M9 3v4M15 3v4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  phone:'<rect x="7" y="3" width="10" height="18" rx="2.6" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M11 18h2" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  chev:'<path d="M5 8l5 5 5-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  check:'<path d="M4 10.5l4 4 8-9" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>'
};
const svg=(k,vb)=>'<svg viewBox="'+(vb||'0 0 24 24')+'" aria-hidden="true">'+I[k]+'</svg>';
const BENEFITS=[
  ['target','Du vet exakt vad du ska äta varje dag','Kalorier och makron för hela veckan, uträknade från dina egna siffror.'],
  ['trend','Din kalorinivå justeras efter dina riktiga resultat varje vecka','Planen följer din viktkurva i stället för en gissning.'],
  ['camera','Logga en måltid på sekunder genom att fota den','AI uppskattar innehållet. Du granskar och sparar.'],
  ['dumbbell','Du vet vad du ska köra när du går in på gymmet','Träning efter dina dagar, din utrustning och din nivå.'],
  ['chat','En coach som svarar dygnet runt','AI-coachen svarar utifrån dina egna loggar.']
];
function benefitsHtml(){return '<h2 class="h2 rv">Det här får du</h2><ul class="ben rv">'+BENEFITS.map(b=>'<li><span class="ico">'+svg(b[0])+'</span><span><b>'+b[1]+'</b><span class="d">'+b[2]+'</span></span></li>').join('')+'</ul>'}

// ROUGH Swedish estimates for price anchoring (not measured data): a coffee-shop coffee ~45 kr/day, a personal-training session ~600 kr/pass.
const COFFEE_KR=45,PT_KR=600;
function compareHtml(){
  const y=prod('yearly')||prod('monthly'),pd=perDay(y),cur=(y&&y.currency)||'SEK';
  const day=isFinite(pd)?money(pd,cur,2,2):'–';
  const rows=[['Plan som anpassas efter din vikt',1,0,1],['Svar när som helst på dygnet',1,0,0],['Kalorier från ett foto på maten',1,0,0],['Hjälp med tekniken på plats',0,0,1],['Pigg på fem minuter',0,1,0]];
  const mark=v=>v?'<svg class="yes" viewBox="0 0 20 20" aria-label="Ja">'+I.check+'</svg>':'<i class="no" aria-label="Nej"></i>';
  const days=isFinite(pd)&&pd>0?Math.round(PT_KR/pd):0;
  return '<h2 class="h2 rv">Vad det kostar</h2><div class="cmp rv" role="table" aria-label="Jämförelse av kostnad"><div class="cmp-row cmp-h" role="row"><span></span><span class="c me">Evolve</span><span class="c">Kaffe</span><span class="c">PT</span></div>'+
    rows.map(r=>'<div class="cmp-row" role="row"><span>'+r[0]+'</span><span class="c me">'+mark(r[1])+'</span><span class="c">'+mark(r[2])+'</span><span class="c">'+mark(r[3])+'</span></div>').join('')+
    '<div class="cmp-row price" role="row"><span></span><span class="c me"><b>'+day+'</b>per dag</span><span class="c"><b>~'+COFFEE_KR+' kr</b>per dag</span><span class="c"><b>~'+PT_KR+' kr</b>per pass</span></div></div>'+
    (days?'<p class="pt-line rv">Ett enda PT-pass kostar lika mycket som <b>ca '+nf(days)+' dagar</b> med Evolve.</p>':'')+
    '<p class="fine rv">Kaffe och PT är grova uppskattningar. Evolve ersätter inte en PT som rättar din teknik på plats.</p>';
}
function reviewsHtml(list){
  if(!list||!list.length)return '';
  return '<h2 class="h2 rv">Det säger användarna</h2><div class="revs rv">'+list.map(r=>'<figure class="rev"><p>“'+esc(r.text)+'”</p><small>'+esc(r.name||'')+(r.rating?' · '+esc(r.rating)+'/5':'')+'</small></figure>').join('')+'</div>';
}
function trustHtml(){
  const items=[['atom','Byggd på vetenskapliga formler','Mifflin–St Jeor och Katch–McArdle för din förbrukning.'],['cal','Anpassas varje vecka','Planen räknas om efter din viktkurva.'],['phone','Data sparas på din telefon','Inget konto behövs. AI-frågor skickas bara när du använder AI.']];
  const reviewsOn=cfg.features&&cfg.features.reviews===true&&Array.isArray(cfg.reviews)&&cfg.reviews.length;
  return (reviewsOn?reviewsHtml(cfg.reviews):'')+'<h2 class="h2 rv">Därför kan du lita på siffrorna</h2><div class="trust rv">'+items.map(t=>'<div>'+svg(t[0])+'<span class="tx"><b>'+t[1]+'</b><span>'+t[2]+'</span></span></div>').join('')+'</div>';
}
function faqList(){
  const trial=trialOf(prod(sel));
  return [
    ['Vad ingår i Premium?','<p>Premium låser upp AI-coachen, AI-analys av måltidsfoton och näringsetiketter, receptförslag utifrån vad du har hemma samt veckogenomgångar och platådetektion. Grunderna, alltså din makroplan och att logga mat, vikt och träning, kan du använda utan Premium.</p>'],
    ['Kan jag få pengarna tillbaka?','<p>Köpet går via Apple, så det är Apple som hanterar återbetalningar. Begär det på <a href="https://reportaproblem.apple.com" target="_blank" rel="noopener">reportaproblem.apple.com</a>. Apple avgör varje ärende.</p>'],
    ['Vad händer om jag glömmer att avsluta?','<p>Prenumerationen förnyas automatiskt för nästa period och betalas via ditt Apple-ID, som alla prenumerationer i App Store. Evolve skickar ingen egen påminnelse, men Apple visar förnyelsedatumet under Inställningar → ditt namn → Prenumerationer. Avsluta minst 24 timmar före periodens slut för att slippa nästa dragning.'+(trial?' Det gäller också den gratis provperioden.':'')+'</p>'],
    ['Hur avslutar jag?','<p>Öppna Inställningar på din iPhone, tryck på ditt namn, välj Prenumerationer, tryck på Evolve Premium och sedan Avsluta prenumeration. Du kan avsluta när som helst och behåller Premium till periodens slut.</p>'],
    ['Passar det nybörjare?','<p>Ja. Du får en plan utifrån dina svar, och coachen förklarar varför siffrorna ser ut som de gör. Du behöver inte kunna något i förväg.</p>'],
    ['Passar det erfarna?','<p>Ja. Du anger kroppsfettsnivå, takt i procent av kroppsvikten per vecka, proteinnivå och hur kalorierna fördelas mellan tränings- och vilodagar. Förbrukningen räknas sedan om efter din viktkurva.</p>'],
    ['När ser jag resultat?','<p>Det beror på dig och kan inte garanteras. Kroppsvikten varierar från dag till dag, så trenden blir tydlig först efter ett par veckors regelbunden loggning. Från vecka två börjar Evolve räkna om din förbrukning utifrån din faktiska viktkurva.</p>'],
    ['Vad händer om jag missar en dag?','<p>Ingenting går sönder. Logga igen nästa dag. Ju fler dagar du loggar, desto säkrare blir uppskattningarna.</p>']
  ];
}
function faqHtml(){
  return '<h2 class="h2 rv">Frågor</h2><div class="faq rv">'+faqList().map((q,i)=>'<div class="q"><button type="button" class="q-b pressable" id="qb'+i+'" aria-expanded="false" aria-controls="qp'+i+'" data-faq="'+i+'"><span>'+q[0]+'</span>'+svg('chev','0 0 20 20')+'</button><div class="q-p" id="qp'+i+'" role="region" aria-labelledby="qb'+i+'"><div>'+q[1]+'</div></div></div>').join('')+'</div>';
}
function plansHtml(){
  const y=prod('yearly'),m=prod('monthly'),sp=savePct();
  const card=(p,key)=>{
    if(!p)return'';
    const yearly=key==='yearly',pm=perMonth(p),tr=trialOf(p);
    const d=yearly?(isFinite(pm)?'≈ '+money(pm,p.currency,0,0)+' per månad':'Förnyas varje år')+(sp?'<span class="save">Spara '+sp+' %</span>':''):'Förnyas varje månad';
    return '<button type="button" class="plan pressable" role="radio" aria-checked="'+(sel===key)+'" data-plan="'+key+'">'+(yearly?'<span class="ribbon">Mest populär</span>':'')+'<span class="plan-l"><span class="dot" aria-hidden="true"></span><span><span class="plan-t">'+(yearly?'Årsvis':'Månadsvis')+'</span><span class="plan-d">'+d+(tr?'<span class="save">'+esc(tr.label)+' gratis</span>':'')+'</span></span></span><span class="plan-r"><span class="plan-p">'+esc(p.priceString)+'</span><span class="plan-u">per '+(yearly?'år':'månad')+'</span></span></button>';
  };
  const tr=trialOf(prod(sel)),cur=prod(sel);
  return '<div class="plans rv" role="radiogroup" aria-label="Välj plan">'+card(y,'yearly')+card(m,'monthly')+'</div>'+
    (tr?'<p class="trial">Prova gratis i <b>'+esc(tr.label)+'</b>, därefter '+esc(cur.priceString)+' per '+(sel==='yearly'?'år':'månad')+'.</p>':'')+
    (!(y&&y.fromStore)&&!(m&&m.fromStore)?'<p class="pnote">Förhandsvisning: priserna bekräftas i App Store när du köper i iPhone-appen.</p>':'');
}
function ctaLabel(){
  const p=prod(sel),tr=trialOf(p);
  if(tr)return'Starta '+tr.label+' gratis';
  return'Prenumerera · '+(p?p.priceString:'')+' per '+(sel==='yearly'?'år':'månad');
}
function microText(){
  const p=prod(sel),tr=trialOf(p);
  return (tr&&p?'Därefter '+p.priceString+' per '+(sel==='yearly'?'år':'månad')+'. ':'')+'Avsluta när som helst i App Store';
}
function legalHtml(){
  const p=prod(sel),tr=trialOf(p),price=p?p.priceString+' per '+(sel==='yearly'?'år':'månad'):'';
  return '<div class="legal rv"><p class="fine">Evolve Premium är en prenumeration som förnyas automatiskt'+(price?' ('+esc(price)+')':'')+' tills du säger upp den. Betalningen dras från ditt Apple-ID när du bekräftar köpet. Prenumerationen förnyas om den inte sägs upp minst 24 timmar före periodens slut, och förnyelsen debiteras inom 24 timmar före periodens slut.'+(tr?' En gratis provperiod övergår i en betald prenumeration om du inte säger upp den minst 24 timmar innan provperioden tar slut.':'')+' Du hanterar och säger upp prenumerationen i Inställningar → ditt namn → Prenumerationer.</p><div class="links"><button type="button" data-act="restore" class="pressable">Återställ köp</button><a href="'+esc(cfg.termsUrl||'https://www.apple.com/legal/internet-services/itunes/dev/stdeula/')+'" target="_blank" rel="noopener">Användarvillkor (EULA)</a><button type="button" data-act="privacy" class="pressable">Integritetspolicy</button></div></div>';
}
function activeHtml(){
  const e=V()?.entitlement?.()||{},exp=e.expiresAt?new Date(e.expiresAt).toLocaleDateString('sv-SE',{day:'numeric',month:'long',year:'numeric'}):'';
  return '<p class="eyebrow">Evolve Premium</p><h1 class="h1" id="ppTitle">Premium är aktivt</h1><p class="lead">Tack för att du stöttar Evolve.'+(exp?' Förnyas eller löper ut '+esc(exp)+'.':'')+'</p><div class="act"><b>Hantera din prenumeration</b><p>Ändra eller avsluta i App Store.</p><button type="button" class="btn2 pressable" data-act="manage">Hantera prenumeration</button><button type="button" class="btn2 pressable" data-act="restore">Återställ köp</button></div>'+benefitsHtml()+legalHtml();
}
const ctaBlock=()=>'<div class="cta-wrap rv"><p class="micro" data-micro>'+esc(microText())+'</p><button type="button" class="cta pressable inline-cta" data-act="buy">'+esc(ctaLabel())+'</button></div>';
function bodyHtml(){
  if(isActive())return activeHtml();
  return heroHtml(goalInfo())+'<div id="ppPlans">'+plansHtml()+'</div>'+benefitsHtml()+ctaBlock()+'<div id="ppCmp">'+compareHtml()+'</div>'+trustHtml()+ctaBlock()+'<div id="ppFaq">'+faqHtml()+'</div>'+legalHtml();
}
const isActive=()=>Boolean(root.EvolvEntitlement?.isActive?.());

/* ---------- behaviour ---------- */
function setStatus(msg,err){
  const st=shadow?.querySelector('.status');if(!st)return;
  clearTimeout(statusTimer);
  st.textContent=msg||'';st.hidden=!msg;
  if(msg&&err&&!reduced()){st.classList.remove('shake');void st.offsetWidth;st.classList.add('shake')}
}
function refreshDynamic(){
  if(!shadow||isActive())return;
  const set=(id,html)=>{const el=shadow.getElementById(id);if(el){el.innerHTML=html;el.querySelectorAll('.rv').forEach(n=>n.classList.add('in'))}};
  set('ppPlans',plansHtml());set('ppCmp',compareHtml());
  shadow.querySelectorAll('.inline-cta,.cta.main').forEach(b=>{b.textContent=ctaLabel()});
  shadow.querySelectorAll('[data-micro]').forEach(n=>{n.textContent=microText()});
  const legal=shadow.querySelector('.legal');if(legal){const tmp=doc.createElement('div');tmp.innerHTML=legalHtml();legal.replaceWith(tmp.firstChild);shadow.querySelector('.legal').classList.add('in')}
}
function setBusy(on){shadow?.querySelectorAll('.cta,.btn2').forEach(b=>{b.disabled=on})}
const ui={status:m=>setStatus(m,/inte|avbr|Inget/i.test(m||'')),busy:setBusy,success:()=>close()};
function onClick(e){
  const t=e.target.closest('button,a');if(!t)return;
  if(t.classList.contains('x'))return close();
  const plan=t.dataset.plan;
  if(plan){sel=plan;shadow.querySelectorAll('[data-plan]').forEach(b=>b.setAttribute('aria-checked',String(b.dataset.plan===sel)));refreshDynamicLite();return}
  const faq=t.dataset.faq;
  if(faq!=null){const open=t.getAttribute('aria-expanded')!=='true';t.setAttribute('aria-expanded',String(open));shadow.getElementById('qp'+faq).classList.toggle('open',open);return}
  const act=t.dataset.act;
  if(act==='buy'){
    const v=V();
    if(!v?.isNative?.()){setStatus('Premium köps i Evolve-appen för iPhone via App Store. Det går inte att köpa i webbversionen.',true);return}
    const p=prod(sel);if(p)v.purchase(p.id,ui);return;
  }
  if(act==='restore'){
    const v=V();if(!v?.isNative?.()){setStatus('Återställning av köp fungerar i iPhone-appen.',false);return}
    v.restore(ui);return;
  }
  if(act==='manage'){V()?.manage?.();return}
  if(act==='privacy')return openPolicy();
}
function refreshDynamicLite(){
  // After a plan change only text that depends on the selected plan is refreshed (keeps scroll + FAQ state).
  const tmp=doc.createElement('div');
  const plans=shadow.getElementById('ppPlans');if(plans){plans.innerHTML=plansHtml();plans.querySelectorAll('.rv').forEach(n=>n.classList.add('in'))}
  shadow.querySelectorAll('.inline-cta,.cta.main').forEach(b=>{b.textContent=ctaLabel()});
  shadow.querySelectorAll('[data-micro]').forEach(n=>{n.textContent=microText()});
  const legal=shadow.querySelector('.legal');if(legal){tmp.innerHTML=legalHtml();legal.replaceWith(tmp.firstChild);shadow.querySelector('.legal').classList.add('in')}
  const faq=shadow.getElementById('ppFaq');void faq;
}
function openPolicy(){
  const s=doc.createElement('div');s.className='sheet';s.setAttribute('role','dialog');s.setAttribute('aria-modal','true');s.setAttribute('aria-label','Integritetspolicy');
  s.innerHTML='<div class="sheet-h"><b>Integritetspolicy</b><button type="button" class="x pressable" data-sheet-x aria-label="Stäng"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/></svg></button></div><iframe title="Integritetspolicy" src="privacy.html?embed=1"></iframe>';
  s.querySelector('[data-sheet-x]').addEventListener('click',()=>s.remove());
  shadow.querySelector('.pp').append(s);s.querySelector('button').focus();
}
function watch(){
  const sc=shadow.querySelector('.scroll'),foot=shadow.querySelector('.foot');
  if(!('IntersectionObserver' in root)){shadow.querySelectorAll('.rv').forEach(n=>n.classList.add('in'));return}
  const seen=new IntersectionObserver(es=>es.forEach(en=>{if(en.isIntersecting){en.target.classList.add('in');seen.unobserve(en.target)}}),{root:sc,rootMargin:'0px 0px -6% 0px',threshold:.05});
  shadow.querySelectorAll('.rv').forEach(n=>seen.observe(n));
  // Hide the sticky CTA while an inline CTA is on screen, so the same button never shows twice.
  const vis=new Set();
  io=new IntersectionObserver(es=>{es.forEach(en=>{en.isIntersecting?vis.add(en.target):vis.delete(en.target)});foot?.classList.toggle('tuck',vis.size>0)},{root:sc,threshold:.6});
  shadow.querySelectorAll('.inline-cta').forEach(n=>io.observe(n));
}

/* ---------- open / close ---------- */
async function open(opts={}){
  if(host)return;
  lastFocus=doc.activeElement;
  info=(V()?.products||[]).map(p=>({key:p.key,id:p.id,fromStore:false,priceString:p.fallbackPrice,amount:Number(p.fallbackAmount),currency:p.fallbackCurrency||'SEK',intro:null}));
  if(!info.length)info=[{key:'yearly',id:'y',fromStore:false,priceString:'—',amount:NaN,currency:'SEK'},{key:'monthly',id:'m',fromStore:false,priceString:'—',amount:NaN,currency:'SEK'}];
  sel=opts.plan||'yearly';
  host=doc.createElement('div');host.id='evPremiumPage';host.setAttribute('translate','no');host.className='notranslate';
  host.style.cssText='position:fixed;inset:0;z-index:2147482900;background:#05070a;color:#f1f4f8';
  shadow=host.attachShadow({mode:'open'});
  const rel=doc.querySelector('meta[name="evolv-release"]')?.content||'';
  const active=isActive();
  shadow.innerHTML='<link rel="stylesheet" href="premium-page-v210.css'+(rel?'?release='+rel:'')+'"><div class="pp" tabindex="-1" role="dialog" aria-modal="true" aria-labelledby="ppTitle"><header class="top"><button type="button" class="x pressable" aria-label="Stäng"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/></svg></button>'+(active?'':'<button type="button" class="restore-top pressable" data-act="restore">Återställ köp</button>')+'</header><main class="scroll">'+bodyHtml()+'</main><footer class="foot"'+(active?' hidden':'')+'><p class="status" role="status" hidden></p><p class="micro" data-micro>'+esc(microText())+'</p><button type="button" class="cta main pressable" data-act="buy">'+esc(ctaLabel())+'</button></footer></div>';
  shadow.addEventListener('click',onClick);
  shadow.addEventListener('keydown',e=>{if(e.key==='Escape'){const s=shadow.querySelector('.sheet');s?s.remove():close()}});
  doc.body.append(host);doc.documentElement.classList.add('ev-pp-open');
  if(!doc.getElementById('evPpLock')){const st=doc.createElement('style');st.id='evPpLock';st.textContent='html.ev-pp-open,html.ev-pp-open body{overflow:hidden!important}';doc.head.append(st)}
  watch();
  shadow.querySelector('.pp')?.focus({preventScroll:true});
  if(!active){
    try{const fresh=await V()?.productInfo?.();if(fresh&&host&&fresh.length){info=fresh;refreshDynamic()}}catch(e){}
  }
}
function close(){
  if(!host)return;const h=host,sh=shadow;host=null;shadow=null;io?.disconnect();io=null;
  doc.documentElement.classList.remove('ev-pp-open');
  const pp=sh.querySelector('.pp');
  if(reduced()||!pp)h.remove();else{pp.classList.add('leaving');setTimeout(()=>h.remove(),200)}
  try{lastFocus?.focus?.({preventScroll:true})}catch(e){}
}
root.EvolvPremiumPage=Object.freeze({version:210,open,close,_reviewsHtml:reviewsHtml,_headline:headline,_goalInfo:goalInfo,_trialOf:trialOf});
})(typeof window==='object'?window:globalThis);
