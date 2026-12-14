(function(root){
'use strict';
if(root.EvolvV110||!root.Evolv?.store)return;
const store=root.Evolv.store,api={version:110,range:30,metric:'weight'};
const state=()=>store.get(),sv=()=>String(state().appLanguage==='auto'?navigator.language:state().appLanguage||'en').toLowerCase().startsWith('sv'),t=(a,b)=>sv()?a:b,today=()=>store.utils.today();
const el=(tag,cls,text)=>{const node=document.createElement(tag);if(cls)node.className=cls;if(text!==undefined)node.textContent=text;return node};
const toast=message=>root.toast?.(message),update=(fn,reason)=>store.update(fn,'v110:'+reason);
let queued=false;function queue(){if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;decorate()})}
const dayDiff=(from,to)=>Math.round((new Date(to+'T12:00:00')-new Date(from+'T12:00:00'))/86400000);
const KG_TO_LB=2.2046226218487757;
const displayWeight=(value,s=state())=>s.units==='imperial'?Math.round(Number(value)*KG_TO_LB*10)/10:Number(value);
const canonicalWeight=(value,s=state())=>s.units==='imperial'?Number(value)/KG_TO_LB:Number(value);
const startupDraft=root.__v110StartupDraft;if(startupDraft?.exercises?.length&&!state().workoutDraft?.exercises?.length)store.training.saveDraft(startupDraft);

function periodStats(){
  const events=store.activity.all(),end=today();
  const sum=days=>{const start=store.utils.shiftDate(end,1-days),rows=events.filter(x=>x.date>=start&&x.date<=end);return{days:new Set(rows.map(x=>x.date)).size,entries:rows.length,meals:rows.filter(x=>x.type==='meal').length,workouts:rows.filter(x=>x.type==='workout').length}};
  return{week:sum(7),month:sum(30)};
}
function renderHome(){
  const card=document.querySelector('#v109ActivityHistory');if(!card)return;const stats=periodStats();let panel=card.querySelector('#v110PeriodSummary');
  if(!panel){panel=el('details','v110-period');panel.id='v110PeriodSummary';panel.append(el('summary','',t('Vecka och månad','Week and month')),el('div','v110-period-grid'));card.append(panel)}
  const key=JSON.stringify(stats);if(panel.dataset.key!==key){panel.dataset.key=key;const grid=panel.querySelector('div');grid.replaceChildren();for(const [label,data] of [[t('Senaste 7 dagarna','Last 7 days'),stats.week],[t('Senaste 30 dagarna','Last 30 days'),stats.month]]){const item=el('article','v110-stat-card');item.append(el('strong','',label),el('span','',data.days+' '+t('loggade dagar','tracked days')),el('small','',data.workouts+' '+t('pass','workouts')+' · '+data.meals+' '+t('matposter','food entries')));grid.append(item)}}
  renderActivityActions(card);
}
function organizeHome(){
  const screen=document.querySelector('#dashboard.active');if(!screen)return;
  const history=screen.querySelector('#v109ActivityHistory');
  const modernHero=screen.querySelector('.v30-hero'),mealHeading=screen.querySelector('.section-head.v38-section'),mealRows=screen.querySelector('.v38-meals'),mealExtras=screen.querySelector('.v38-secondary');
  if(modernHero&&(mealHeading||mealRows)){
    let anchor=modernHero;
    for(const node of [mealHeading,mealRows,mealExtras]){if(node){if(anchor.nextElementSibling!==node)anchor.after(node);anchor=node}}
    if(history&&anchor.nextElementSibling!==history)anchor.after(history);
    return;
  }
  const macro=screen.querySelector('#homeMacroV17'),meals=screen.querySelector('#homeTrackingV17'),friends=screen.querySelector('#friendsV17');
  if(macro&&meals&&macro.nextElementSibling!==meals)macro.after(meals);
  if(meals&&friends&&meals.nextElementSibling!==friends)meals.after(friends);
  if(history){const anchor=friends||meals||macro;if(anchor&&anchor.nextElementSibling!==history)anchor.after(history)}
}
function removeEvent(event){
  if(!confirm(t('Ta bort den här registreringen?','Remove this entry?')))return;
  if(event.type==='meal')store.nutrition.remove(event.id);else if(event.type==='workout')update(next=>next.workoutLogs=next.workoutLogs.filter(x=>x.id!==event.id),'remove-workout');else if(event.type==='weight')store.progress.removeWeight(event.id);else if(['sleep','steps','waist'].includes(event.type))store.progress.removeMetric(event.id);else if(event.type==='checkin')store.recovery.removeCheckin(event.id);else if(event.type==='photo')store.progress.removePhoto(event.id);
  toast(t('Registreringen har tagits bort.','Entry removed.'));queue();
}
function copyEvent(event){
  const s=state();if(event.type==='meal'){const meal=s.meals.find(x=>x.id===event.id);if(meal)store.nutrition.add({...meal,id:undefined,date:today(),copiedFrom:meal.id})}else if(event.type==='workout'){const workout=s.workoutLogs.find(x=>x.id===event.id);if(workout)store.training.saveDraft({name:workout.name,active:false,exercises:workout.exercises.map(exercise=>({name:exercise.name,sets:(exercise.sets||[]).map(set=>({...set,done:false,completed:false}))}))})}
  toast(event.type==='meal'?t('Maten kopierades till idag.','Food copied to today.'):t('Passet är redo under Träning.','Workout is ready in Training.'));queue();
}
function renderActivityActions(card){
  const date=store.utils.validDate(card.dataset.selectedDate)?card.dataset.selectedDate:today(),events=store.activity.forDate(date);let box=card.querySelector('#v110ActivityActions');if(!box){box=el('div','v110-actions');box.id='v110ActivityActions';card.append(box)}const key=date+JSON.stringify(events);if(box.dataset.key===key)return;box.dataset.key=key;box.replaceChildren();
  for(const event of events){const row=el('div','v110-action-row'),body=el('div');body.append(el('strong','',({meal:t('Mat','Food'),workout:t('Träning','Workout'),weight:t('Vikt','Weight'),sleep:t('Sömn','Sleep'),steps:t('Steg','Steps'),waist:t('Midjemått','Waist'),checkin:'Check-in',photo:t('Bild','Photo')}[event.type]||event.type)),el('small','',event.name||String(event.value??'')));const buttons=el('div','v110-row-buttons');if(event.type==='meal'||event.type==='workout'){const copy=el('button','text-btn',t('Kopiera','Copy'));copy.onclick=()=>copyEvent(event);buttons.append(copy)}const remove=el('button','text-btn danger',t('Ta bort','Remove'));remove.onclick=()=>removeEvent(event);buttons.append(remove);row.append(body,buttons);box.append(row)}
}

function foodKey(meal){const product=String(meal.foodId||meal.barcode||'').trim().toLowerCase(),name=String(meal.n||'').trim().toLowerCase().replace(/\s+/g,' ');return product?'product:'+product:'name:'+name}
function foodTime(meal,index){const value=Date.parse(meal.timestamp||meal.createdAt||(meal.date?meal.date+'T12:00:00':''));return Number.isFinite(value)?value:index}
function foodHistory(){return (state().meals||[]).map((meal,index)=>({meal,index,key:foodKey(meal),time:foodTime(meal,index)})).filter(item=>item.key!=='name:').sort((a,b)=>b.time-a.time||b.index-a.index)}
function uniqueRecent(){const seen=new Set(),rows=[];for(const item of foodHistory()){if(seen.has(item.key))continue;seen.add(item.key);rows.push({...item.meal,historyCount:1,lastLogged:item.meal.date||''});if(rows.length===5)break}return rows}
function favourites(){const groups=new Map();for(const item of foodHistory()){const current=groups.get(item.key);if(current)current.historyCount+=1;else groups.set(item.key,{...item.meal,historyCount:1,lastLogged:item.meal.date||'',lastTime:item.time})}return [...groups.values()].filter(item=>item.historyCount>1).sort((a,b)=>b.historyCount-a.historyCount||b.lastTime-a.lastTime).slice(0,5)}
function addMeal(meal){store.nutrition.add({...meal,id:undefined,date:today(),copiedFrom:meal.id});toast(t('Maten har lagts till.','Food added.'));queue()}
function appendFoodRows(card,rows,type){const section=el('div','v141-food-section'),title=el('h3','v141-food-title',type==='favourite'?t('Mest loggade','Most logged'):t('Senaste','Recent'));section.append(title);for(const meal of rows){const row=el('div','v110-food-row'),add=el('button','v110-food-add');const detail=type==='favourite'?meal.historyCount+' '+t('loggningar','logs'):(meal.lastLogged||t('Tidigare loggad','Previously logged'));add.append(el('strong','',meal.n),el('small','',Math.round(meal.cal)+' kcal · '+detail));add.onclick=()=>addMeal(meal);row.append(add);section.append(row)}card.append(section)}
function renderNutrition(){
  const screen=document.querySelector('#nutrition.active'),anchor=screen?.querySelector('#mealList');if(!screen)return;screen.querySelector('#quickFoodTools')?.remove();const oldFavourites=screen.querySelector('.v30-favourites');if(oldFavourites){oldFavourites.hidden=true;const oldHead=oldFavourites.previousElementSibling;if(oldHead?.classList.contains('section-head'))oldHead.hidden=true}let card=screen.querySelector('#v110FoodShortcuts');if(!card){card=el('section','card v110-food');card.id='v110FoodShortcuts';if(anchor)anchor.before(card);else screen.append(card)}const recent=uniqueRecent(),fav=favourites(),key=JSON.stringify([recent,fav,sv()]);if(card.dataset.key===key)return;card.dataset.key=key;card.replaceChildren();
  const head=el('div','section-head compact'),copy=el('div');copy.append(el('span','eyebrow',t('SNABBLOGGNING','QUICK LOGGING')),el('h2','',t('Mest loggade och senaste','Most logged and recent')));const log=el('button','button',t('Logga mat','Log food'));log.onclick=()=>root.openFoodLogger?.()||root.v30OpenMeal?.('Breakfast');head.append(copy,log);card.append(head);if(!recent.length)card.append(el('p','muted',t('När du har loggat mat visas dina egna senaste och mest loggade varor här.','After you log food, your own recent and most logged items appear here.')));else{if(fav.length)appendFoodRows(card,fav,'favourite');appendFoodRows(card,recent,'recent')}
}

function workoutHistory(){return [...state().workoutLogs].sort((a,b)=>b.date.localeCompare(a.date))}
function startSession(){const draft=state().workoutDraft||{};if(!draft.exercises?.length){root.v30ExercisePicker?.();return}root.go?.('training');store.training.saveDraft({...draft,active:true});setTimeout(()=>document.querySelector('#exerciseList,.v30-sessionbar')?.scrollIntoView({behavior:'smooth'}),40)}
function repeatWorkout(item){store.training.saveDraft({name:item.name||t('Kopierat pass','Copied workout'),active:false,exercises:item.exercises.map(exercise=>({name:exercise.name,sets:(exercise.sets||[]).map(set=>({...set,done:false,completed:false}))}))});toast(t('Passet har kopierats och kan redigeras.','Workout copied and ready to edit.'));root.go?.('training')}
function renderTraining(){
  const screen=document.querySelector('#training.active');if(!screen)return;let hub=screen.querySelector('#v110TrainingHub');if(!hub){hub=el('section','card v110-training');hub.id='v110TrainingHub';screen.querySelector('.nav-title')?.after(hub)}const s=state(),draft=s.workoutDraft||{},history=workoutHistory(),key=JSON.stringify([draft.active,draft.name,draft.exercises?.length,s.savedWorkoutTemplates?.length,history.map(x=>[x.id,x.date]),sv()]);if(hub.dataset.key!==key){hub.dataset.key=key;hub.replaceChildren();const head=el('div','v110-training-head'),copy=el('div');copy.append(el('span','eyebrow',draft.active?t('PÅGÅENDE PASS','ACTIVE WORKOUT'):t('NÄSTA STEG','NEXT STEP')),el('h2','',draft.exercises?.length?(draft.name||t('Ditt pass','Your workout')):t('Välj eller bygg ett pass','Choose or build a workout')),el('p','muted',draft.exercises?.length?draft.exercises.length+' '+t('övningar sparade','exercises saved'):t('Välj en mall eller lägg till din första övning.','Choose a template or add your first exercise.')));const button=el('button','button',draft.active?t('Fortsätt pass','Resume workout'):draft.exercises?.length?t('Starta pass','Start workout'):t('Lägg till övning','Add exercise'));button.onclick=startSession;head.append(copy,button);hub.append(head);
    const saved=el('details','v110-folder');saved.append(el('summary','',t('Sparade pass','Saved workouts')+' · '+(s.savedWorkoutTemplates?.length||0)),el('p','muted',t('Öppna programsektionen nedan för att välja eller ändra ett sparat upplägg.','Open programs below to choose or edit a saved routine.')));hub.append(saved);const log=el('details','v110-folder');log.append(el('summary','',t('Träningshistorik','Workout history')+' · '+history.length));if(!history.length)log.append(el('p','muted',t('Inga avslutade pass ännu.','No completed workouts yet.')));for(const item of history.slice(0,15)){const row=el('div','v110-log-row'),body=el('div');body.append(el('strong','',item.name||t('Träningspass','Workout')),el('small','',item.date+' · '+item.exercises.length+' '+t('övningar','exercises')));const repeat=el('button','text-btn',t('Kör igen','Repeat'));repeat.onclick=()=>repeatWorkout(item);row.append(body,repeat);log.append(row)}hub.append(log)}
  const builder=[...screen.querySelectorAll(':scope > .card')].find(card=>card.querySelector('#workoutDescription'));if(builder&&!builder.closest('#v110Builder')){const details=el('details','v110-secondary');details.id='v110Builder';details.append(el('summary','',t('Passbyggare och avancerade verktyg','Workout builder and advanced tools')));builder.before(details);details.append(builder)}const oldHub=screen.querySelector('#trainingHubV37');if(oldHub&&!oldHub.closest('#v110Programs')){const details=el('details','v110-secondary');details.id='v110Programs';details.append(el('summary','',t('Program, splits och sparade upplägg','Programs, splits and saved routines')));oldHub.before(details);details.append(oldHub)}
  for(const b of screen.querySelectorAll('button'))if(/^\+?\s*Add exercise$/i.test(b.textContent.trim())){b.textContent=t('Lägg till övning','Add exercise');b.onclick=()=>root.v30ExercisePicker?.()||root.openExerciseLibraryV24?.()}
}

function series(type){const s=state();if(type==='weight')return store.progress.weights().map(x=>({id:x[2],date:x[0],canonicalValue:Number(x[1]),value:displayWeight(x[1],s),unit:s.units==='imperial'?'lb':'kg'}));if(type==='training')return s.workoutLogs.map(log=>({id:log.id,date:log.date,value:log.exercises.reduce((a,e)=>a+(e.sets||[]).reduce((b,set)=>b+(Number(set.kg)||0)*(Number(set.reps)||0),0),0),unit:'kg'})).sort((a,b)=>a.date.localeCompare(b.date));return store.progress.metrics(type).map(x=>({id:x.id,date:x.date,value:Number(x.value),unit:type==='sleep'?'h':type==='waist'?'cm':''})).sort((a,b)=>a.date.localeCompare(b.date))}
function editPoint(point,type){document.querySelector('#v110Edit')?.remove();const wrap=el('div','modal-wrap open v110-modal');wrap.id='v110Edit';const modal=el('div','modal'),date=el('input'),value=el('input'),error=el('p','v110-edit-error'),save=el('button','button',t('Spara','Save')),cancel=el('button','button secondary',t('Avbryt','Cancel'));date.type='date';date.max=today();date.value=point.date;value.type='number';value.inputMode='decimal';value.value=point.value;save.onclick=()=>{const shown=Number(value.value),number=type==='weight'?canonicalWeight(shown):shown,result=type==='weight'?store.progress.upsertWeight(number,date.value):store.progress.upsertMetric(type,number,date.value);if(!result?.ok){error.textContent=t('Kontrollera datum och värde.','Check the date and value.');return}wrap.remove();queue()};cancel.onclick=()=>wrap.remove();modal.append(el('h2','',t('Redigera registrering','Edit entry')),date,value,error,save,cancel);wrap.append(modal);document.body.append(wrap);value.focus()}
function renderProgress(){
  const screen=document.querySelector('#progress.active');if(!screen)return;let panel=screen.querySelector('#v110Progress');if(!panel){panel=el('section','v110-progress');panel.id='v110Progress';screen.querySelector('.nav-title')?.after(panel)}const cutoff=store.utils.shiftDate(today(),1-api.range),points=series(api.metric).filter(x=>x.date>=cutoff&&x.date<=today()),key=JSON.stringify([api.metric,api.range,points,sv()]);if(panel.dataset.key===key)return;panel.dataset.key=key;panel.replaceChildren();const labels={weight:t('Vikt','Weight'),training:t('Träningsvolym','Training volume'),sleep:t('Sömn','Sleep'),steps:t('Steg','Steps'),waist:t('Midjemått','Waist')};const tabs=el('div','v110-progress-tabs');for(const type of Object.keys(labels)){const b=el('button',api.metric===type?'active':'',labels[type]);b.onclick=()=>{api.metric=type;panel.dataset.key='';renderProgress()};tabs.append(b)}panel.append(tabs);const ranges=el('div','range');for(const range of [7,30,90]){const b=el('button',api.range===range?'active':'',range+'D');b.onclick=()=>{api.range=range;panel.dataset.key='';renderProgress()};ranges.append(b)}panel.append(ranges);const card=el('div','card v110-progress-card');card.append(el('h2','',labels[api.metric]),el('p','muted',points.length?points.length+' '+t('registreringar i perioden','entries in this period'):t('Inte tillräckligt med data ännu','Not enough data yet')));if(!points.length){const empty=el('div','v110-empty');empty.append(el('strong','',t('Inte tillräckligt med data ännu','Not enough data yet')),el('p','muted',t('Registrera ett värde för att börja bygga din riktiga trend.','Log a value to start building your real trend.')));card.append(empty);panel.append(card);return}
  const values=points.map(x=>x.value),min=Math.min(...values),span=Math.max(1,Math.max(...values)-min),svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 320 170');svg.classList.add('v110-chart');const coords=points.map((point,i)=>({x:points.length===1?160:12+i*296/(points.length-1),y:150-(point.value-min)/span*125,point})),line=document.createElementNS(svg.namespaceURI,'polyline');line.setAttribute('points',coords.map(p=>p.x+','+p.y).join(' '));line.setAttribute('fill','none');line.setAttribute('stroke','var(--blue)');line.setAttribute('stroke-width','3');svg.append(line);const footer=el('div','v110-chart-footer'),readout=el('strong','',points.at(-1).date+' · '+points.at(-1).value.toLocaleString(sv()?'sv-SE':'en-GB')+' '+points.at(-1).unit),edit=el('button','text-btn',t('Redigera','Edit'));edit.hidden=api.metric==='training';edit.onclick=()=>editPoint(points.at(-1),api.metric);footer.append(readout,edit);for(const item of coords){const dot=document.createElementNS(svg.namespaceURI,'circle');dot.setAttribute('cx',item.x);dot.setAttribute('cy',item.y);dot.setAttribute('r','7');dot.setAttribute('tabindex','0');dot.setAttribute('role','button');dot.onclick=()=>{readout.textContent=item.point.date+' · '+item.point.value.toLocaleString(sv()?'sv-SE':'en-GB')+' '+item.point.unit;if(api.metric!=='training')edit.onclick=()=>editPoint(item.point,api.metric)};dot.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();dot.onclick()}};svg.append(dot)}card.append(svg,footer);if(api.metric==='weight'){const rawStart=state().startWeight??series('weight')[0]?.canonicalValue,start=displayWeight(rawStart),delta=Math.round((points.at(-1).value-start)*10)/10;if(Number.isFinite(delta))card.append(el('p','muted',t('Förändring från start: ','Change from start: ')+(delta>0?'+':'')+delta+' '+points.at(-1).unit))}panel.append(card)
}

const muscles={chest:/bench|chest|fly|push[- ]?up|dip/i,back:/row|pulldown|pull[- ]?up|deadlift|back/i,shoulders:/shoulder|overhead|lateral|front raise|arnold/i,biceps:/curl|chin[- ]?up/i,triceps:/pushdown|extension|skull|dip|bench/i,quads:/squat|leg press|extension|lunge|split squat/i,hamstrings:/romanian|rdl|leg curl|deadlift|good morning/i,glutes:/squat|hip thrust|glute|lunge|split squat/i,calves:/calf/i,core:/crunch|plank|ab |sit[- ]?up|leg raise/i};
function recoveryData(){const out={};for(const log of workoutHistory())for(const exercise of log.exercises||[])for(const [group,pattern] of Object.entries(muscles))if(pattern.test(exercise.name||'')&&(!out[group]||log.date>out[group].date))out[group]={date:log.date,workout:log.name||exercise.name};return out}
function recoveryStatus(record){if(!record)return{label:t('Saknar data','No data'),color:'var(--muted)',reason:t('Ingen registrerad träning.','No logged training.')};const days=Math.max(0,dayDiff(record.date,today()));if(days<=1)return{label:t('Inte redo','Not ready'),color:'var(--red)',reason:t('Tränad nyligen','Trained recently')+' · '+record.date};if(days<=3)return{label:t('På väg','Recovering'),color:'var(--amber)',reason:t('Senast tränad','Last trained')+' '+record.date};return{label:t('Uppskattat redo','Estimated ready'),color:'var(--green)',reason:t('Senast tränad','Last trained')+' '+record.date}}
function renderRecovery(){
  const content=document.querySelector('#recovery.active #recoveryContent');if(!content)return;const data=recoveryData(),s=state(),key=JSON.stringify([data,s.sex,s.gender,sv()]);if(content.dataset.v110===key)return;content.dataset.v110=key;content.replaceChildren();const hero=el('section','card v110-recovery'),head=el('div');head.append(el('span','eyebrow',t('LOKAL UPPSKATTNING','LOCAL ESTIMATE')),el('h2','',t('Din muskelåterhämtning','Your muscle recovery')),el('p','muted',workoutHistory().length?t('Bygger på dina sparade träningspass.','Based on your saved workouts.'):t('Inte tillräckligt med data ännu','Not enough data yet')));hero.append(head);const body=el('div','v110-body '+((s.sex||s.gender)==='female'?'female':'male')),svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 240 420');const shapes=[['head','circle',{cx:120,cy:35,r:25}],['shoulders','path',{d:'M65 95 Q120 58 175 95 L160 135 L80 135 Z'}],['chest','path',{d:'M82 105 Q120 90 158 105 L150 170 L90 170 Z'}],['core','path',{d:'M95 168 L145 168 L150 245 L90 245 Z'}],['biceps','path',{d:'M72 115 L92 130 L78 220 L55 205 Z'}],['triceps','path',{d:'M168 115 L148 130 L162 220 L185 205 Z'}],['quads','path',{d:'M92 242 L119 245 L110 350 L78 350 Z M121 245 L148 242 L162 350 L130 350 Z'}],['hamstrings','path',{d:'M80 255 L105 250 L105 350 L78 350 Z M135 250 L160 255 L162 350 L135 350 Z'}],['calves','path',{d:'M80 352 L110 352 L103 410 L83 410 Z M130 352 L160 352 L157 410 L137 410 Z'}]];for(const [group,tag,attrs] of shapes){const node=document.createElementNS(svg.namespaceURI,tag);for(const [name,value] of Object.entries(attrs))node.setAttribute(name,value);node.setAttribute('fill',group==='head'?'var(--raised)':recoveryStatus(data[group]).color);node.setAttribute('opacity','.86');svg.append(node)}body.append(svg);hero.append(body);const legend=el('div','v110-legend');for(const [color,label] of [['var(--red)',t('Nyligen tränad','Recently trained')],['var(--amber)',t('På väg','Recovering')],['var(--green)',t('Uppskattat redo','Estimated ready')],['var(--muted)',t('Saknar data','No data')]]){const item=el('span','',label);item.style.setProperty('--dot',color);legend.append(item)}hero.append(legend);content.append(hero);const details=el('details','card v110-muscles');details.append(el('summary','',t('Visa alla muskelgrupper','Show all muscle groups')));const grid=el('div','v110-muscle-grid');for(const group of Object.keys(muscles)){const status=recoveryStatus(data[group]),row=el('article','v110-muscle-row');row.style.setProperty('--status',status.color);row.append(el('strong','',group.charAt(0).toUpperCase()+group.slice(1)),el('span','',status.label),el('small','',status.reason));grid.append(row)}details.append(grid);content.append(details,el('p','notice',t('Detta är en lokal träningsbaserad uppskattning, inte medicinsk information.','This is a local training-based estimate, not medical information.')))
}
function honestHome(){const screen=document.querySelector('#dashboard.active'),draft=state().workoutDraft,workout=[...(screen?.querySelectorAll('.workout')||[])].find(x=>!x.closest('#v109ActivityHistory'));if(!workout)return;const title=workout.querySelector('b'),meta=workout.querySelector('.muted');if(!draft?.exercises?.length){if(title)title.textContent=t('Inget pass planerat','No workout planned');if(meta)meta.textContent=t('Välj ett pass i Träning','Choose a workout in Training')}else{if(title)title.textContent=draft.name||t('Planerat pass','Planned workout');if(meta)meta.textContent=draft.exercises.length+' '+t('övningar','exercises')}}
function localizeNav(){const labels={dashboard:['Idag','Today'],nutrition:['Kost','Nutrition'],training:['Träning','Training'],recovery:['Återhämtning','Recovery'],coach:['Coach','Coach'],progress:['Utveckling','Progress']};for(const b of document.querySelectorAll('.tabs .tab')){const pair=labels[b.dataset.tab];if(!pair)continue;const text=[...b.childNodes].find(n=>n.nodeType===Node.TEXT_NODE);if(text)text.nodeValue=' '+pair[sv()?0:1]}}
function decorate(){root.EvolvReleaseVersion=110;honestHome();renderHome();organizeHome();renderNutrition();renderTraining();renderProgress();renderRecovery();localizeNav()}
const mobileChromeCss=el('style');mobileChromeCss.textContent=`html{min-height:100%;background:var(--bg,#080b10);overscroll-behavior:none;scrollbar-width:none}body{min-height:100%;background:var(--bg,#080b10)!important;overscroll-behavior:none;scrollbar-width:none;-ms-overflow-style:none}html::-webkit-scrollbar,body::-webkit-scrollbar,.phone::-webkit-scrollbar{display:none;width:0;height:0}.phone{overscroll-behavior:none;scrollbar-width:none;-ms-overflow-style:none}.phone .card,#dashboard #homeMacroV17,#dashboard #homeTrackingV17>.card,#dashboard #friendsV17,#dashboard #v109ActivityHistory{border-radius:22px!important;overflow:hidden}.phone .metric,.phone .v17-meal-row,.phone .v109-diary-stats>div,.phone .v109-day-total>div{border-radius:14px!important}#dashboard #homeTrackingV17{margin-top:14px}#dashboard #v109ActivityHistory{margin-top:18px}
/* Keep every design distinct without thick, partly filled dashboard rails. */
html[data-design="ocean"] body :is(#dashboard,#nutrition,#training,#recovery,#coach,#progress,#profile) :is(.card,.v30-hero,.v30-water,.v30-streak,.v38-water,.v38-streak,.v77-training-tools,.v36-entry),html[data-design="ocean"] body>.modal-wrap .modal{border:1px solid color-mix(in srgb,var(--blue) 28%,var(--line))!important;border-left-width:1px!important}
html[data-design="ember"] body :is(#dashboard,#nutrition,#training,#recovery,#coach,#progress,#profile) :is(.card,.v30-hero,.v30-water,.v30-streak,.v38-water,.v38-streak,.v77-training-tools,.v36-entry),html[data-design="ember"] body>.modal-wrap .modal{border:1px solid color-mix(in srgb,var(--blue) 28%,var(--line))!important;border-left-width:1px!important;border-radius:12px!important}
html[data-design="ember"] body .screen :is(.button,.v30-main,.v41-cta,.primary){border:1px solid color-mix(in srgb,var(--blue) 68%,#fff0)!important;border-bottom-width:1px!important;border-radius:10px!important}
body[data-layout="minimal"] :is(.card,.v30-hero,.v30-water,.v30-streak,.v77-training-tools){border:0!important;border-bottom:0!important;border-radius:16px!important;background:color-mix(in srgb,var(--surface) 58%,transparent)!important;padding-left:14px!important;padding-right:14px!important}
html[data-design] #dashboard :is(.card,#homeMacroV17,#homeTrackingV17>.card,#friendsV17,#v109ActivityHistory){background-clip:padding-box!important;outline:0!important}
/* The home calorie and water indicators stay circular in every visual preset. */
#dashboard :is(.v30-ring,.v17-cal-ring,.v17-water-ring),#dashboard :is(.v30-ring,.v17-cal-ring,.v17-water-ring)::before{border-radius:50%!important;aspect-ratio:1/1!important}`;document.head.append(mobileChromeCss);
store.subscribe(queue);new MutationObserver(queue).observe(document.body,{childList:true,subtree:true});root.EvolvV110=Object.assign(api,{decorate,periodStats,series,recoveryData,recoveryStatus,copyEvent,removeEvent});queue();
const css=el('style');css.textContent=`html{-webkit-text-size-adjust:100%;text-size-adjust:100%}body,.phone{overflow-x:hidden}.screen>.nav-title :is(h1,h2),.screen>.nav-title:is(h1,h2){font-size:24px!important;line-height:1.15!important}.screen .section-head h2{font-size:20px!important;line-height:1.2!important}.screen .nav-title .eyebrow,.screen .section-head .eyebrow{font-size:11px!important;line-height:1.2!important}.screen .v30-hero h2{font-size:25px!important;line-height:1.18!important}.tabs .tab,.tabs .tab>span:last-child{font-size:10px!important;line-height:1.1!important}.v110-period{margin-top:12px;border-top:1px solid var(--line)}.v110-period summary,.v110-folder summary,.v110-secondary>summary,.v110-muscles>summary{min-height:48px;display:flex;align-items:center;font-weight:850;cursor:pointer}.v110-period-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px}.v110-stat-card{display:grid;gap:3px;padding:11px;border:1px solid var(--line);border-radius:12px;background:var(--raised)}.v110-stat-card span,.v110-stat-card small{color:var(--muted)}.v110-actions{border-top:1px solid var(--line);margin-top:12px}.v110-action-row,.v110-log-row,.v110-food-row{min-height:52px;display:flex;align-items:center;justify-content:space-between;gap:10px;border-bottom:1px solid var(--line)}.v110-action-row>div:first-child,.v110-log-row>div{display:grid}.v110-action-row small,.v110-log-row small{color:var(--muted)}.v110-row-buttons{display:flex}.v110-food .section-head{margin:0}.v110-food-add{flex:1;min-height:52px;text-align:left;display:grid;gap:3px;border:0;background:transparent;color:var(--text)}.v110-food-add small{color:var(--muted)}.v110-star{width:44px;height:44px;border:0;border-radius:12px;background:var(--raised);color:var(--amber);font-size:22px}.v110-training{padding:14px}.v110-training-head{display:flex;align-items:center;justify-content:space-between;gap:12px}.v110-training-head h2{margin:4px 0}.v110-training-head .button{min-width:120px;min-height:48px}.v110-folder{border-top:1px solid var(--line)}.v110-secondary{margin-top:14px;border:1px solid var(--line);border-radius:16px;padding:0 14px;background:var(--surface)}.v110-secondary>.card,.v110-secondary>#trainingHubV37{margin:0 -14px;border-left:0;border-right:0;border-bottom:0;border-radius:0 0 16px 16px}.v110-progress-tabs{display:flex;gap:6px;overflow:auto;padding-bottom:8px}.v110-progress-tabs button{min-height:44px;padding:0 12px;border-radius:22px;border:1px solid var(--line);background:var(--raised);color:var(--text);white-space:nowrap}.v110-progress-tabs button.active{background:var(--blue);color:#07111d}.v110-progress-card{display:block!important}.v110-chart{width:100%;height:190px;margin-top:12px;background:repeating-linear-gradient(to bottom,transparent 0 46px,color-mix(in srgb,var(--text) 7%,transparent) 47px);border-bottom:1px solid var(--line)}.v110-chart circle{fill:var(--glow);stroke:var(--surface);stroke-width:3;cursor:pointer}.v110-chart circle:focus{stroke:var(--amber);stroke-width:5}.v110-chart-footer{display:flex;justify-content:space-between;align-items:center;min-height:48px}.v110-empty{padding:28px 10px;text-align:center}.v110-body{max-width:220px;margin:8px auto}.v110-body.female{max-width:205px}.v110-body svg{width:100%;filter:drop-shadow(0 12px 20px rgba(0,0,0,.22))}.v110-legend{display:grid;grid-template-columns:1fr 1fr;gap:6px}.v110-legend span{font-size:12px;color:var(--muted)}.v110-legend span:before{content:'';display:inline-block;width:9px;height:9px;margin-right:6px;border-radius:50%;background:var(--dot)}.v110-muscles{padding:14px}.v110-muscle-grid{display:grid;gap:7px}.v110-muscle-row{display:grid;grid-template-columns:1fr auto;gap:2px 8px;padding:10px 12px;border-left:4px solid var(--status);background:var(--raised);border-radius:10px}.v110-muscle-row small{grid-column:1/-1;color:var(--muted)}#progress.active>:not(.nav-title):not(#v110Progress):not(.v30-modal){display:none!important}#progress.active #v110Progress{display:block!important}.text-btn,.v110-row-buttons button{min-height:44px;min-width:44px}button:focus-visible,input:focus-visible,select:focus-visible,textarea:focus-visible,summary:focus-visible{outline:3px solid color-mix(in srgb,var(--blue) 55%,transparent);outline-offset:2px}@media(max-width:480px){input,select,textarea{font-size:16px!important}.v110-period-grid{grid-template-columns:1fr}.v110-training-head{align-items:stretch;flex-direction:column}.v110-training-head .button{width:100%}.v110-legend{grid-template-columns:1fr}.modal{max-height:88vh;overflow:auto;padding-bottom:max(28px,env(safe-area-inset-bottom))}.tabs{padding-bottom:env(safe-area-inset-bottom);height:calc(82px + env(safe-area-inset-bottom))}.phone{padding-bottom:calc(104px + env(safe-area-inset-bottom))}}@media(min-width:900px){.phone{max-width:920px}.tabs{width:min(920px,100%)}.v110-muscle-grid{grid-template-columns:1fr 1fr}.v110-progress{max-width:760px;margin:auto}}`;document.head.append(css);
const foodHistoryCss=el('style');foodHistoryCss.textContent=`.v141-food-section{margin-top:14px}.v141-food-section+.v141-food-section{padding-top:12px;border-top:1px solid var(--line)}.v141-food-title{margin:0 0 3px;font-size:14px;color:var(--muted)}.v141-food-section .v110-food-add{width:100%}`;document.head.append(foodHistoryCss);
})(globalThis);

/* V117: keep the main navigation in its own bottom row so it never covers content. */
(()=>{
  const style=document.createElement('style');
  style.textContent=`body{height:100dvh;min-height:100dvh;display:grid;grid-template-rows:minmax(0,1fr) auto;overflow:hidden!important}.phone{grid-row:1;align-self:stretch!important;min-height:0!important;height:100%!important;max-height:100%!important;width:100%;overflow-x:hidden;overflow-y:auto!important;overscroll-behavior-y:contain;padding-bottom:20px!important}.tabs{grid-row:2;position:relative!important;inset:auto!important;left:auto!important;bottom:auto!important;transform:none!important;justify-self:center;flex:0 0 auto}@media(max-width:480px){.phone{padding-bottom:20px!important}}`;
  document.head.append(style);
  document.querySelector('.tabs')?.addEventListener('click',()=>requestAnimationFrame(()=>{
    const phone=document.querySelector('.phone');
    if(phone)phone.scrollTop=0;
  }));
})();

/* V135 - Stable coach composer. Keep the input in the document flow so it never
   covers generated replies or fights the mobile software keyboard. */
(()=>{
  const css=document.createElement('style');css.dataset.evolvV135='coach-composer';css.textContent=`
    #coach{padding-bottom:108px!important}
    #coach #messages{padding-bottom:0!important}
    #coach .chat-input{
      position:relative!important;
      inset:auto!important;
      width:100%!important;
      margin:16px 0 0!important;
      padding:8px!important;
      display:grid!important;
      grid-template-columns:minmax(0,1fr) 48px!important;
      align-items:end!important;
      gap:8px!important;
      z-index:2!important;
      border:1px solid var(--line)!important;
      border-radius:17px!important;
      background:color-mix(in srgb,var(--surface) 92%,var(--bg))!important;
      box-shadow:none!important
    }
    #coach #chatText{
      display:block!important;
      width:100%!important;
      min-width:0!important;
      min-height:48px!important;
      height:48px;
      max-height:112px!important;
      margin:0!important;
      padding:12px 14px!important;
      overflow-y:auto!important;
      resize:none!important;
      border:1px solid var(--line)!important;
      border-radius:12px!important;
      background:var(--raised)!important;
      color:var(--text)!important;
      font:inherit!important;
      font-size:16px!important;
      line-height:1.4!important;
      caret-color:var(--primary)!important;
      box-shadow:none!important;
      outline:0!important
    }
    #coach #chatText:focus{
      border-color:var(--primary)!important;
      box-shadow:0 0 0 3px color-mix(in srgb,var(--primary) 18%,transparent)!important
    }
    #coach #chatText:disabled{opacity:.65!important}
    #coach .send{
      width:48px!important;
      min-width:48px!important;
      height:48px!important;
      min-height:48px!important;
      padding:0!important;
      align-self:end!important;
      border-radius:12px!important;
      font-size:20px!important;
      line-height:1!important
    }
    #coach .message{overflow-wrap:anywhere!important}
    #coach .message:last-child{scroll-margin-bottom:112px!important}
    @media(max-width:375px){
      #coach .chat-input{grid-template-columns:minmax(0,1fr) 46px!important;padding:7px!important}
      #coach .send{width:46px!important;min-width:46px!important;height:48px!important}
    }
  `;document.head.append(css);
  const upgradeComposer=()=>{
    const current=document.querySelector('#coach #chatText');
    if(!current||current.tagName==='TEXTAREA')return;
    const input=document.createElement('textarea');
    input.id='chatText';input.rows=1;input.placeholder=current.placeholder||'Ask your coach…';input.setAttribute('aria-label',current.getAttribute('aria-label')||input.placeholder);
    input.value=current.value||'';
    input.addEventListener('input',()=>{input.style.height='auto';input.style.height=Math.min(input.scrollHeight,112)+'px'});
    input.addEventListener('keydown',event=>{if(event.key==='Enter'&&!event.shiftKey){event.preventDefault();globalThis.ask?.(input.value)}});
    current.replaceWith(input);
  };
  upgradeComposer();new MutationObserver(upgradeComposer).observe(document.getElementById('coach'),{childList:true,subtree:true});
  globalThis.EvolvV135={version:135,upgradeComposer};
})();

/* V125: readable Home dashboard and an uncramped macro overview. */
(()=>{
  const css=document.createElement('style');css.id='v125-dashboard-scale';css.textContent=`
    #dashboard .v38-header{margin-bottom:18px!important}
    #dashboard .v38-header h1{font-size:clamp(27px,4.5vw,34px)!important;line-height:1.08!important;letter-spacing:-.025em!important}
    #dashboard .v38-header p{font-size:14px!important;line-height:1.45!important;margin-top:5px!important}
    #dashboard .v30-hero{padding:clamp(22px,4vw,30px)!important}
    #dashboard .v30-hero>.eyebrow{font-size:13px!important;line-height:1.2!important}
    #dashboard .v30-hero h2{font-size:clamp(27px,4.4vw,36px)!important;line-height:1.12!important;letter-spacing:-.025em!important;margin:8px 0 24px!important}
    #dashboard .v30-rings{display:grid!important;grid-template-columns:minmax(155px,180px) minmax(0,1fr)!important;align-items:center!important;gap:clamp(22px,4vw,38px)!important}
    #dashboard .v30-ring{width:160px!important;height:160px!important;justify-self:center!important}
    #dashboard .v30-ring:before{inset:12px!important}
    #dashboard .v30-ring b{font-size:32px!important;line-height:1!important}
    #dashboard .v30-ring small{font-size:13px!important;line-height:1.25!important;margin-top:7px!important}
    #dashboard .v30-macros{width:100%!important;gap:17px!important;min-width:0!important}
    #dashboard .v32-macro{min-width:0!important}
    #dashboard .v32-macro-top{gap:12px!important;align-items:baseline!important}
    #dashboard .v32-macro-top span{font-size:16px!important;line-height:1.25!important}
    #dashboard .v32-macro-top b{font-size:17px!important;line-height:1.25!important}
    #dashboard .v32-macro-top small{font-size:12px!important;line-height:1.25!important}
    #dashboard .v32-track{height:9px!important;margin-top:8px!important}
    #dashboard .v38-section{margin-top:30px!important;margin-bottom:5px!important}
    #dashboard .v38-section h2{font-size:24px!important;line-height:1.15!important;letter-spacing:-.015em!important}
    #dashboard .v38-section .text-btn{font-size:14px!important;font-weight:800!important}
    #dashboard .v38-meal-row{min-height:78px!important}
    #dashboard .v38-meal-copy b{font-size:17px!important;line-height:1.25!important}
    #dashboard .v38-meal-copy small{font-size:14px!important;line-height:1.35!important}
    #dashboard .v38-water span,#dashboard .v38-streak span,#dashboard .v38-streak small{font-size:13px!important}
    #dashboard .v38-water b,#dashboard .v38-streak b{font-size:25px!important}
    @media(min-width:521px) and (max-width:699px){html body[data-layout] .phone{max-width:100%!important;padding-inline:24px!important}}
    @media(max-width:480px){
      #dashboard .v30-hero{padding:20px!important}
      #dashboard .v30-hero h2{font-size:28px!important;margin-bottom:22px!important}
      #dashboard .v30-rings{grid-template-columns:minmax(0,1fr)!important;gap:24px!important}
      #dashboard .v30-ring{width:150px!important;height:150px!important}
      #dashboard .v30-macros{gap:16px!important}
      #dashboard .v32-macro-top span{font-size:15px!important}
      #dashboard .v32-macro-top b{font-size:16px!important}
      #dashboard .v32-macro-top small{font-size:12px!important}
      #dashboard .v38-section h2{font-size:22px!important}
      #dashboard .v38-meal-row{grid-template-columns:44px minmax(0,1fr) 44px!important;gap:10px!important}
    }
  `;document.head.append(css);globalThis.EvolvV125={version:125};
})();

/* V123: keep every theme readable while colour remains an accent. */
(()=>{
  const root=globalThis,store=root.Evolv?.store;if(!store)return;
  const css=document.createElement('style');css.id='v123-theme-contrast';css.textContent=`
    html[data-mode="dark"]{--heading-contrast:#FFFFFF;--body-contrast:#F4F8FC;--secondary-contrast:#B5C2D1;--on-accent:#071019}
    html[data-mode="light"]{--heading-contrast:var(--text);--body-contrast:var(--text);--secondary-contrast:var(--muted);--on-accent:#FFFFFF}
    html[data-mode] body[data-mode],html[data-mode] body[data-mode] .phone{transition:none!important}
    html[data-mode] body[data-mode] :is(#dashboard,#nutrition,#training,#recovery,#coach,#progress,#profile,.tabs,.bottom-nav,.navigation) :is(.card,.metric,.panel,.tile,.modal,.sheet,h1,h2,h3,h4,h5,h6,p,small,label,strong,button,input,select,textarea){transition-property:transform,opacity!important}
    html[data-mode] body[data-mode] :is(#dashboard,#nutrition,#training,#recovery,#coach,#progress,#profile) :is(h1,h2,h3,h4,h5,h6,.nav-title,.section-title,.section-head,.card-title,.metric-title,.modal-title,.sheet-title,.value,.brand,strong,label,legend){color:var(--heading-contrast)!important;-webkit-text-fill-color:var(--heading-contrast)!important;opacity:1!important;text-shadow:none!important;background-image:none!important;background-clip:border-box!important;-webkit-background-clip:border-box!important}
    html[data-mode] body[data-mode] :is(#dashboard,#nutrition,#training,#recovery,#coach,#progress,#profile) :is(p,.body-copy,.description,.meal-name,.exercise-name,.workout-name,.message,.coach-message){color:var(--body-contrast)!important;-webkit-text-fill-color:var(--body-contrast)!important;opacity:1!important;text-shadow:none!important}
    html[data-mode] body[data-mode] :is(#dashboard,#nutrition,#training,#recovery,#coach,#progress,#profile) :is(.muted,.sub,.helper,.caption,small,.meta,.secondary-text){color:var(--secondary-contrast)!important;-webkit-text-fill-color:var(--secondary-contrast)!important;opacity:1!important;text-shadow:none!important}
    html[data-mode] body[data-mode] :is(#dashboard,#nutrition,#training,#recovery,#coach,#progress,#profile) :is(button,input,select,textarea,[role="button"]){text-shadow:none!important}
    html[data-mode] body[data-mode] :is(#dashboard,#nutrition,#training,#recovery,#coach,#progress,#profile) :is(.button,.primary,.v30-main,.v41-cta){color:var(--on-accent)!important;-webkit-text-fill-color:var(--on-accent)!important}
    html[data-mode] body[data-mode] :is(#dashboard,#nutrition,#training,#recovery,#coach,#progress,#profile) :is(.button,.primary,.v30-main,.v41-cta) *{color:inherit!important;-webkit-text-fill-color:inherit!important}
    html[data-mode] body[data-mode] :is(.tabs,.bottom-nav,.navigation) :is(.tab,button){color:var(--secondary-contrast)!important;-webkit-text-fill-color:var(--secondary-contrast)!important;opacity:1!important}
    html[data-mode] body[data-mode] :is(.tabs,.bottom-nav,.navigation) :is(.tab.active,button.active,[aria-current="page"]){color:var(--primary)!important;-webkit-text-fill-color:var(--primary)!important}
    html[data-mode] body[data-mode] :is(input,select,textarea,[contenteditable="true"]){color:var(--body-contrast)!important;-webkit-text-fill-color:var(--body-contrast)!important;opacity:1!important}
    html[data-mode] body[data-mode] :is(input,textarea)::placeholder{color:var(--secondary-contrast)!important;-webkit-text-fill-color:var(--secondary-contrast)!important;opacity:.9!important}
    html[data-mode] body[data-mode] :is(svg text){fill:var(--body-contrast)!important;opacity:1!important}
    html[data-mode="dark"] body[data-mode="dark"] :is(.eyebrow,.accent-text,.tab.active){color:var(--primary)!important;-webkit-text-fill-color:var(--primary)!important}
    html[data-mode="dark"] body[data-mode="dark"] :is(.card,.metric,.panel,.tile,.modal,.sheet){--local-heading:#FFFFFF}
    #v119ThemeStudio :is(h2,strong),#v122DesignStudio :is(h2,strong){color:var(--heading-contrast)!important;-webkit-text-fill-color:var(--heading-contrast)!important}
    #v119ThemeStudio :is(p,small),#v122DesignStudio :is(p,small){color:var(--secondary-contrast)!important;-webkit-text-fill-color:var(--secondary-contrast)!important}
    @media(forced-colors:active){html[data-mode]{--heading-contrast:CanvasText;--body-contrast:CanvasText;--secondary-contrast:CanvasText;--on-accent:ButtonText}}
  `;queueMicrotask(()=>document.head.append(css));
  function apply(){const dark=(document.body?.dataset.mode||document.documentElement.dataset.mode)==='dark';document.documentElement.dataset.contrast=dark?'dark-readable':'light-readable'}
  store.subscribe(()=>requestAnimationFrame(apply));new MutationObserver(()=>requestAnimationFrame(apply)).observe(document.documentElement,{attributes:true,attributeFilter:['data-mode']});apply();root.EvolvV123={applyContrast:apply};
})();

/* V119: one complete appearance system for every EVOLV view. */
(()=>{
  const root=globalThis,store=root.Evolv?.store;
  if(!store)return;
  const palettes={
    midnight:{name:'Midnight',mode:'dark',bg:'#070B12',surface:'#101722',raised:'#182333',text:'#F4F8FC',muted:'#9BAABD',line:'#273447',primary:'#4DA8FF',glow:'#A7D7FF',success:'#55D6A0',warning:'#F0B65B',danger:'#F07D8E'},
    forest:{name:'Forest Night',mode:'dark',bg:'#07100D',surface:'#101D18',raised:'#182B23',text:'#F2FAF6',muted:'#A3BBAF',line:'#294238',primary:'#62D39F',glow:'#B7F1D4',success:'#62D39F',warning:'#E5B866',danger:'#EA7D8C'},
    amethyst:{name:'Amethyst',mode:'dark',bg:'#0D0A16',surface:'#171225',raised:'#251D38',text:'#F8F3FF',muted:'#B8ABC9',line:'#3B2D52',primary:'#B69CFF',glow:'#E3D8FF',success:'#6DD4AC',warning:'#E7B76D',danger:'#EE7F9F'},
    graphite:{name:'Graphite',mode:'dark',bg:'#0C0D0F',surface:'#17191C',raised:'#23262B',text:'#F5F5F4',muted:'#AAAEB5',line:'#34383E',primary:'#D2D7DE',glow:'#FFFFFF',success:'#70D1A5',warning:'#E5B76C',danger:'#E47B86'},
    burgundy:{name:'Burgundy',mode:'dark',bg:'#12090D',surface:'#211117',raised:'#321B23',text:'#FFF4F6',muted:'#C4A5AE',line:'#4A2934',primary:'#E68AA5',glow:'#FFD3DF',success:'#71D0A4',warning:'#E8B766',danger:'#F07887'},
    cloud:{name:'Cloud Blue',mode:'light',bg:'#F2F7FB',surface:'#FFFFFF',raised:'#E6F0F7',text:'#142534',muted:'#607486',line:'#CEDCE7',primary:'#277FC2',glow:'#B9DCF4',success:'#24895E',warning:'#A96817',danger:'#B94355'},
    sage:{name:'Sage Mist',mode:'light',bg:'#F1F6F1',surface:'#FCFEFC',raised:'#E4EEE5',text:'#1D2C23',muted:'#65766B',line:'#CAD9CD',primary:'#3D8B67',glow:'#BDE0CB',success:'#2D8B61',warning:'#9C6B1E',danger:'#B84B5D'},
    peach:{name:'Peach Cream',mode:'light',bg:'#FFF6F0',surface:'#FFFCF9',raised:'#F8E8DE',text:'#36241E',muted:'#7D675F',line:'#E8D3C8',primary:'#C66D4E',glow:'#F4C8B7',success:'#3E8965',warning:'#A26918',danger:'#B84A58'},
    lilac:{name:'Lilac Haze',mode:'light',bg:'#F8F4FC',surface:'#FFFDFE',raised:'#EDE5F5',text:'#2B2135',muted:'#74667E',line:'#DCCFE7',primary:'#8660AD',glow:'#DCC8EF',success:'#378963',warning:'#9D691E',danger:'#B74761'},
    sandstone:{name:'Sandstone',mode:'light',bg:'#F8F4EC',surface:'#FFFDF8',raised:'#ECE4D5',text:'#302B23',muted:'#746D61',line:'#DDD2BE',primary:'#8D6C3E',glow:'#E2CFAB',success:'#3E8562',warning:'#936319',danger:'#AD4956'}
  };
  const darkKeys=['midnight','forest','amethyst','graphite','burgundy'],lightKeys=['cloud','sage','peach','lilac','sandstone'];
  const legacy={blue:'midnight',green:'forest',spacePurple:'amethyst',spaceBlue:'midnight'};
  const counterparts={midnight:'cloud',forest:'sage',amethyst:'lilac',graphite:'sandstone',burgundy:'peach',cloud:'midnight',sage:'forest',peach:'burgundy',lilac:'amethyst',sandstone:'graphite'};
  const css=document.createElement('style');css.id='v119-complete-theme';css.textContent=`
    :root{color-scheme:dark}html,body,.phone{background:var(--bg)!important;color:var(--text)!important}html[data-mode] body[data-mode],html[data-mode] body[data-mode] .phone{background:var(--bg)!important;color:var(--text)!important}body[data-mode="light"]{color-scheme:light}body[data-mode="dark"]{color-scheme:dark}
    .screen{color:var(--text)!important;background:transparent!important}:where(h1,h2,h3,h4,h5,h6,b,strong,label,legend,.nav-title,.section-head){color:var(--text)!important;text-shadow:none!important}:where(p,small,.muted,.sub,.helper,.caption){text-shadow:none!important}
    :where(.card,.metric,.modal,.sheet,.panel,.tile,.workout,.meal,.prompt,.v30-hero,.v30-water,.v30-streak,.v38-water,.v38-streak,.v77-training-tools,.v36-entry,.v109-diary-stats>div,.v109-day-total>div,.v110-stat-card,.v110-muscle-row,.v110-secondary,.v110-star){background-color:var(--surface)!important;color:var(--text)!important;border-color:var(--line)!important;box-shadow:none!important}
    html[data-mode] body[data-mode] :is(#dashboard,#nutrition,#training,#recovery,#coach,#progress,#profile) :is(.card,.metric,.modal,.sheet,.panel,.tile,.workout,.meal,.prompt,.v30-hero,.v30-water,.v30-streak,.v38-water,.v38-streak,.v77-training-tools,.v36-entry,.v109-diary-stats>div,.v109-day-total>div,.v110-stat-card,.v110-muscle-row,.v110-secondary,.v110-star){background:var(--surface)!important;color:var(--text)!important;border-color:var(--line)!important;box-shadow:none!important}
    :where(.raised,.score,.range,.chip,.pill,.tag,.badge,.v17-meal-row,.v110-progress-tabs button,.v110-food-add,.v110-folder,.coach-prompts){background-color:var(--raised)!important;color:var(--text)!important;border-color:var(--line)!important;box-shadow:none!important}
    :where(input,select,textarea,.chat-input input,.chat-input textarea,[contenteditable="true"]){background:var(--raised)!important;color:var(--text)!important;border-color:var(--line)!important;box-shadow:none!important;caret-color:var(--primary)!important}:where(input,textarea)::placeholder{color:var(--muted)!important;opacity:.9}
    :where(.tabs,.bottom-nav,.navigation){background:color-mix(in srgb,var(--surface) 96%,transparent)!important;border-color:var(--line)!important;box-shadow:0 -6px 22px color-mix(in srgb,var(--text) 8%,transparent)!important}:where(.tab,.text-btn,.secondary){color:var(--muted)!important;text-shadow:none!important}:where(.tab.active,.text-btn.active){color:var(--primary)!important}
    :where(.button,.primary,.v30-main,.v41-cta){background:var(--primary)!important;color:var(--primary-ink)!important;border-color:color-mix(in srgb,var(--primary) 75%,var(--line))!important;text-shadow:none!important;box-shadow:none!important}html[data-mode] body[data-mode] .screen :is(.button,.primary,.v30-main,.v41-cta){background:var(--primary)!important;color:var(--primary-ink)!important;border-color:color-mix(in srgb,var(--primary) 75%,var(--line))!important;box-shadow:none!important}:where(.button.secondary,button.secondary){background:var(--raised)!important;color:var(--text)!important;border-color:var(--line)!important}
    :where(.meal-icon,.workout-icon,.device-icon,.icon-box,.avatar){background:var(--raised)!important;color:var(--primary)!important;border-color:var(--line)!important;box-shadow:none!important}:where(.message.ai,.coach-message.ai){background:var(--surface)!important;color:var(--text)!important;border-color:var(--line)!important}:where(.message.user,.coach-message.user){background:color-mix(in srgb,var(--primary) 18%,var(--surface))!important;color:var(--text)!important;border-color:color-mix(in srgb,var(--primary) 42%,var(--line))!important}
    :where(.diet-hero,#nutrition,.hero){background-image:linear-gradient(145deg,color-mix(in srgb,var(--primary) 14%,var(--surface)),var(--surface) 62%,color-mix(in srgb,var(--glow) 10%,var(--surface)))!important}:where(.modal-wrap,.overlay,.backdrop){background-color:color-mix(in srgb,var(--bg) 70%,transparent)!important}:where(hr,.divider){border-color:var(--line)!important}:where(svg text){fill:var(--text)!important}
    body[data-mode="light"] :where(img,video,canvas){filter:none}body[data-mode="light"] .v110-body svg{filter:drop-shadow(0 12px 18px rgba(45,57,66,.13))}body[data-mode="light"] :where(.notice,.info,.empty-state){background:color-mix(in srgb,var(--primary) 8%,var(--surface))!important;color:var(--text)!important;border-color:color-mix(in srgb,var(--primary) 24%,var(--line))!important}body[data-mode="light"] :where(.phone,.screen,#dashboard,#nutrition,#training,#recovery,#coach,#progress,#profile){background-color:var(--bg)!important}
    html[data-mode="light"] body[data-mode="light"] :is(#dashboard,#nutrition,#training,#recovery,#coach,#progress,#profile) :is(h1,h2,h3,h4,h5,h6,.nav-title,.section-head,.value,.brand){color:var(--text)!important;-webkit-text-fill-color:var(--text)!important;background:none!important;background-image:none!important;background-clip:border-box!important;-webkit-background-clip:border-box!important;opacity:1!important;text-shadow:none!important}
    html[data-mode="light"] body[data-mode="light"] :is(#dashboard,#nutrition,#training,#recovery,#coach,#progress,#profile) :is(.eyebrow,.tab.active){color:var(--primary)!important;-webkit-text-fill-color:var(--primary)!important;opacity:1!important;text-shadow:none!important}
    html[data-mode="light"] body[data-mode="light"] :is(#dashboard,#nutrition,#training,#recovery,#coach,#progress,#profile) :is(.muted,small,.helper,.caption,.tab){color:var(--muted)!important;-webkit-text-fill-color:var(--muted)!important;opacity:1!important;text-shadow:none!important}
    #v119ThemeStudio{display:grid;gap:16px;margin:14px 0;padding:16px}#v119ThemeStudio .v119-theme-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px}#v119ThemeStudio .v119-theme-head h2{margin:3px 0 0}#v119ThemeStudio .v119-mode{display:grid;grid-template-columns:1fr 1fr;gap:8px}#v119ThemeStudio .v119-mode button{min-height:48px;border:1px solid var(--line);border-radius:14px;background:var(--raised);color:var(--text);font-weight:800}#v119ThemeStudio .v119-mode button.active{background:var(--primary);color:var(--primary-ink);border-color:var(--primary)}
    #v119ThemeStudio .v119-group{display:grid;gap:9px}#v119ThemeStudio .v119-swatches{display:grid;grid-template-columns:repeat(5,minmax(48px,1fr));gap:8px}#v119ThemeStudio .v119-swatch{min-width:48px;min-height:62px;padding:5px 2px;border:2px solid transparent;border-radius:14px;background:var(--raised);color:var(--muted);font-size:9px;font-weight:750;line-height:1.1;display:grid;place-items:center;gap:3px}#v119ThemeStudio .v119-swatch:before{content:'';display:block;width:28px;height:28px;border-radius:50%;background:var(--swatch);border:2px solid color-mix(in srgb,var(--swatch) 65%,var(--text));box-shadow:inset 0 0 0 4px color-mix(in srgb,var(--swatch) 70%,var(--surface))}#v119ThemeStudio .v119-swatch.active{border-color:var(--primary);color:var(--text);background:color-mix(in srgb,var(--primary) 10%,var(--surface))}#themeMode{display:none!important}@media(max-width:380px){#v119ThemeStudio .v119-swatches{grid-template-columns:repeat(3,1fr)}}`;
  document.head.append(css);
  const current=()=>store.get()||{};
  function resolve(s=current()){let key=s.appearanceTheme||legacy[s.theme]||s.theme;if(!palettes[key])key=s.mode==='light'?'cloud':'midnight';const wanted=s.mode==='light'?'light':'dark';if(palettes[key].mode!==wanted)key=counterparts[key]||(wanted==='light'?'cloud':'midnight');return key}
  function apply(forcedKey){const s=current(),key=palettes[forcedKey]?forcedKey:resolve(s),p=palettes[key],r=document.documentElement,b=document.body,vars={bg:p.bg,surface:p.surface,raised:p.raised,text:p.text,muted:p.muted,line:p.line,blue:p.primary,primary:p.primary,glow:p.glow,green:p.success,success:p.success,amber:p.warning,warning:p.warning,red:p.danger,danger:p.danger,'primary-ink':p.mode==='light'?'#FFFFFF':'#071019'},paint=()=>{for(const [name,value] of Object.entries(vars)){r.style.setProperty('--'+name,value,'important');b?.style.setProperty('--'+name,value,'important')}if(b)b.style.setProperty('background-color',p.bg,'important');document.querySelector('.phone')?.style.setProperty('background-color',p.bg,'important')};paint();requestAnimationFrame(paint);r.dataset.theme=key;r.dataset.mode=p.mode;r.style.colorScheme=p.mode;if(b){b.dataset.theme=key;b.dataset.mode=p.mode}let meta=document.querySelector('meta[name="theme-color"]');if(!meta){meta=document.createElement('meta');meta.name='theme-color';document.head.append(meta)}meta.content=p.bg;document.querySelector('.phone')?.style.setProperty('font-size',s.density==='comfortable'?'17px':'16px');renderStudio()}
  function saveTheme(key){const p=palettes[key];if(!p)return;store.update(next=>{next.appearanceTheme=key;next.mode=p.mode;next.theme=key},'v119:appearance');apply(key);root.toast?.((p.mode==='light'?'Ljust':'Mörkt')+' tema: '+p.name)}
  function saveMode(mode){const old=resolve(),next=palettes[old].mode===mode?old:(counterparts[old]||(mode==='light'?'cloud':'midnight'));saveTheme(next)}
  function makeButton(label,className,onClick){const b=document.createElement('button');b.type='button';b.className=className;b.textContent=label;b.onclick=onClick;return b}
  function renderStudio(){const profile=document.getElementById('profile');if(!profile)return;const controls=document.getElementById('profileControls');if(controls){const oldLabel=[...controls.querySelectorAll('p')].find(x=>x.textContent.trim()==='App colour');if(oldLabel){oldLabel.hidden=true;if(oldLabel.nextElementSibling)oldLabel.nextElementSibling.hidden=true}}let card=document.getElementById('v119ThemeStudio');if(!card){card=document.createElement('section');card.id='v119ThemeStudio';card.className='card';const anchor=controls||profile.querySelector('.nav-title');if(anchor)anchor.insertAdjacentElement('afterend',card);else profile.prepend(card)}const key=resolve(),mode=palettes[key].mode,renderKey=key+'|'+mode;if(card.dataset.renderKey===renderKey)return;card.dataset.renderKey=renderKey;card.replaceChildren();const head=document.createElement('div');head.className='v119-theme-head';const copy=document.createElement('div'),eye=document.createElement('span'),title=document.createElement('h2'),desc=document.createElement('p');eye.className='eyebrow';eye.textContent='APPENS UTSEENDE';title.textContent='Tema och färger';desc.className='muted';desc.textContent='Valet ändrar hela appen och sparas automatiskt.';copy.append(eye,title,desc);head.append(copy);card.append(head);const modes=document.createElement('div');modes.className='v119-mode';modes.append(makeButton('☾  Mörkt',mode==='dark'?'active':'',()=>saveMode('dark')),makeButton('☀  Ljust',mode==='light'?'active':'',()=>saveMode('light')));card.append(modes);for(const [label,keys] of [['Ljusa färger',lightKeys],['Mörka färger',darkKeys]]){const group=document.createElement('div');group.className='v119-group';const name=document.createElement('strong');name.textContent=label;const swatches=document.createElement('div');swatches.className='v119-swatches';for(const paletteKey of keys){const p=palettes[paletteKey],swatch=makeButton(p.name,'v119-swatch'+(key===paletteKey?' active':''),()=>saveTheme(paletteKey));swatch.style.setProperty('--swatch',p.primary);swatch.setAttribute('aria-label','Välj '+p.name);swatches.append(swatch)}group.append(name,swatches);card.append(group)}}
  root.applyTheme=apply;root.setMode=saveMode;root.setTheme=key=>saveTheme(legacy[key]||key);store.subscribe(()=>requestAnimationFrame(apply));new MutationObserver(()=>requestAnimationFrame(()=>{apply();renderStudio()})).observe(document.body,{childList:true,subtree:true});if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',apply,{once:true});else apply();root.EvolvV119={palettes,applyTheme:apply,setTheme:saveTheme,setMode:saveMode};
})();

/* V122: design changes visual language; layout changes information structure. */
(()=>{
  const root=globalThis,store=root.Evolv?.store;if(!store)return;
  const designs={
    original:{name:'Classic',note:'Runda kort och EVOLV:s rena grunddesign.'},
    aurora:{name:'Glass',note:'Flytande glaskort, mjuka lager och pillformade knappar.'},
    ocean:{name:'Data Grid',note:'Teknisk struktur med linjer, rails och kompakt information.'},
    ember:{name:'Power',note:'Kantiga kort, tung typografi och tydliga handlingar.'},
    frost:{name:'Wellness',note:'Mjuka former, lugn typografi och extra luft.'}
  };
  const layouts={focus:{name:'Spotlight',note:'En sak i taget med större huvudkort.'},cards:{name:'Dashboard',note:'Fler värden samtidigt och bredare överblick.'},minimal:{name:'Flow',note:'Platt, enkel lista med färre visuella behållare.'}};
  const css=document.createElement('style');css.id='v122-design-layout';css.textContent=`
    #v122DesignStudio{display:grid;gap:17px;margin:14px 0;padding:16px}#v122DesignStudio h2{margin:3px 0 0}#v122DesignStudio .v122-note{padding:10px 12px;border-left:3px solid var(--primary);border-radius:9px;background:var(--raised);color:var(--muted);font-size:12px;line-height:1.4}
    .v122-design-grid{display:grid;grid-template-columns:1fr 1fr;gap:9px}.v122-design{min-height:108px;padding:10px;text-align:left;border:2px solid transparent;border-radius:16px;background:var(--raised);color:var(--text);display:grid;gap:7px}.v122-design:last-child{grid-column:1/-1}.v122-design.active{border-color:var(--primary);background:color-mix(in srgb,var(--primary) 9%,var(--surface))}.v122-design b,.v122-design small{display:block}.v122-design small{color:var(--muted);line-height:1.3}.v122-scene{height:37px;display:flex;align-items:stretch;gap:5px;padding:5px;background:var(--bg);border:1px solid var(--line)}.v122-scene i{display:block;background:var(--primary);opacity:.72}.v122-scene i:first-child{width:58%}.v122-scene i:last-child{flex:1;background:var(--surface);border:1px solid var(--line)}
    .v122-design[data-value="original"] .v122-scene{border-radius:12px}.v122-design[data-value="original"] .v122-scene i{border-radius:7px}.v122-design[data-value="aurora"] .v122-scene{border-radius:18px;transform:perspective(80px) rotateX(3deg);box-shadow:0 7px 14px color-mix(in srgb,var(--primary) 20%,transparent)}.v122-design[data-value="aurora"] .v122-scene i{border-radius:14px;opacity:.45}.v122-design[data-value="ocean"] .v122-scene{border-radius:5px;border-left:4px solid var(--primary);background-image:linear-gradient(color-mix(in srgb,var(--primary) 10%,transparent) 1px,transparent 1px);background-size:100% 8px}.v122-design[data-value="ocean"] .v122-scene i{border-radius:1px}.v122-design[data-value="ember"] .v122-scene{border-radius:1px;border:2px solid var(--text)}.v122-design[data-value="ember"] .v122-scene i{border-radius:0}.v122-design[data-value="frost"] .v122-scene{border-radius:20px;padding:7px}.v122-design[data-value="frost"] .v122-scene i{border-radius:14px}
    .v122-layout-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.v122-layout{min-height:76px;padding:8px 5px;border:1px solid var(--line);border-radius:13px;background:var(--raised);color:var(--text);display:grid;place-items:center;align-content:center;gap:5px;font-weight:800}.v122-layout small{font-size:9px;color:var(--muted)}.v122-layout.active{border-color:var(--primary);background:color-mix(in srgb,var(--primary) 12%,var(--surface))}
    #designLabV36,#designStudioV24,.v122-legacy-appearance{display:none!important}
    html[data-design="original"] body[data-mode] :is(.card,.v30-hero,.modal){border-radius:20px!important}html[data-design="original"] body[data-mode] .screen :is(.button,.primary,.v30-main){border-radius:13px!important;text-transform:none!important;letter-spacing:normal!important}
    html[data-design="aurora"] body[data-mode] :is(#dashboard,#nutrition,#training,#recovery,#coach,#progress,#profile) :is(.card,.v30-hero,.v30-water,.v30-streak,.v38-water,.v38-streak,.v77-training-tools,.v36-entry),html[data-design="aurora"] body[data-mode]>.modal-wrap .modal{border-radius:30px!important;border:1px solid color-mix(in srgb,var(--primary) 38%,var(--line))!important;background:color-mix(in srgb,var(--surface) 76%,transparent)!important;backdrop-filter:blur(24px) saturate(125%)!important;box-shadow:0 16px 34px color-mix(in srgb,var(--text) 10%,transparent)!important}html[data-design="aurora"] body[data-mode] .screen :is(.button,.primary,.v30-main,.v41-cta){border-radius:999px!important}html[data-design="aurora"] body[data-mode] .tabs{border-radius:25px!important;margin:0 10px 8px;width:calc(100% - 20px)!important}
    html[data-design="ocean"] body[data-mode] :is(#dashboard,#nutrition,#training,#recovery,#coach,#progress,#profile) :is(.card,.v30-hero,.v30-water,.v30-streak,.v38-water,.v38-streak,.v77-training-tools,.v36-entry){border-radius:8px!important;border:2px solid color-mix(in srgb,var(--primary) 42%,var(--line))!important;background:repeating-linear-gradient(0deg,color-mix(in srgb,var(--primary) 3%,transparent) 0 1px,transparent 1px 12px),var(--surface)!important;box-shadow:none!important}html[data-design="ocean"] body[data-mode] :is(.eyebrow,.caption){font-family:ui-monospace,SFMono-Regular,Consolas,monospace!important;letter-spacing:.13em!important}html[data-design="ocean"] body[data-mode] .screen :is(.button,.primary,.v30-main,.v41-cta),html[data-design="ocean"] body[data-mode] :is(input,select,textarea){border-radius:6px!important}html[data-design="ocean"] body[data-mode] .tabs{border-radius:0!important;border-top:2px solid var(--primary)!important}
    html[data-design="ember"] body[data-mode] :is(#dashboard,#nutrition,#training,#recovery,#coach,#progress,#profile) :is(.card,.v30-hero,.v30-water,.v30-streak,.v38-water,.v38-streak,.v77-training-tools,.v36-entry){border-radius:3px!important;border:2px solid color-mix(in srgb,var(--primary) 56%,var(--line))!important;background:var(--surface)!important;box-shadow:none!important}html[data-design="ember"] body[data-mode] :is(h1,h2,h3,.eyebrow,.tabs .tab){font-family:Inter,ui-sans-serif,system-ui,sans-serif!important;font-weight:950!important;text-transform:uppercase!important;letter-spacing:.045em!important}html[data-design="ember"] body[data-mode] .screen :is(.button,.primary,.v30-main,.v41-cta){border-radius:2px!important;border:2px solid var(--text)!important;border-bottom-width:5px!important;text-transform:uppercase!important;font-weight:950!important}html[data-design="ember"] body[data-mode] :is(input,select,textarea,.tabs){border-radius:0!important}
    html[data-design="frost"] body[data-mode] :is(#dashboard,#nutrition,#training,#recovery,#coach,#progress,#profile) :is(.card,.v30-hero,.v30-water,.v30-streak,.v38-water,.v38-streak,.v77-training-tools,.v36-entry),html[data-design="frost"] body[data-mode]>.modal-wrap .modal{border-radius:30px!important;border:1px solid color-mix(in srgb,var(--primary) 15%,var(--line))!important;background:color-mix(in srgb,var(--surface) 92%,transparent)!important;box-shadow:none!important}html[data-design="frost"] body[data-mode] :is(h1,h2,h3){font-weight:680!important;letter-spacing:-.025em!important;text-transform:none!important}html[data-design="frost"] body[data-mode] .screen :is(.button,.primary,.v30-main,.v41-cta),html[data-design="frost"] body[data-mode] :is(input,select,textarea){border-radius:17px!important}
    html[data-design="original"] body[data-mode] #dashboard :is(.card,#homeMacroV17,#homeTrackingV17>.card,#friendsV17,#v109ActivityHistory){border-radius:20px!important}html[data-design="aurora"] body[data-mode] #dashboard :is(.card,#homeMacroV17,#homeTrackingV17>.card,#friendsV17,#v109ActivityHistory){border-radius:30px!important}html[data-design="ocean"] body[data-mode] #dashboard :is(.card,#homeMacroV17,#homeTrackingV17>.card,#friendsV17,#v109ActivityHistory){border-radius:8px!important}html[data-design="ember"] body[data-mode] #dashboard :is(.card,#homeMacroV17,#homeTrackingV17>.card,#friendsV17,#v109ActivityHistory){border-radius:3px!important}html[data-design="frost"] body[data-mode] #dashboard :is(.card,#homeMacroV17,#homeTrackingV17>.card,#friendsV17,#v109ActivityHistory){border-radius:30px!important}
    body[data-layout="focus"] .phone{max-width:540px!important;padding-inline:20px!important}body[data-layout="focus"] .screen.active>.v30-hero,body[data-layout="focus"] #dashboard>.v30-hero{min-height:235px!important;padding:30px!important;display:flex!important;flex-direction:column!important;justify-content:center!important}body[data-layout="focus"] .screen.active>:is(.card,.section-head){margin-top:24px!important}body[data-layout="focus"] .screen.active>.card{padding:22px!important}
    body[data-layout="cards"] .phone{max-width:860px!important;padding-inline:24px!important}body[data-layout="cards"] .screen.active>.card,body[data-layout="cards"] .screen.active>.v30-hero{padding:20px!important}@media(min-width:700px){body[data-layout="cards"] :is(.v30-two,.v38-meals,.v109-diary-stats,.v110-period-grid){display:grid!important;grid-template-columns:1fr 1fr!important;gap:16px!important}}
    body[data-layout="minimal"] .phone{max-width:660px!important;padding-inline:20px!important}body[data-layout="minimal"] .screen.active :is(.card,.v30-hero,.v30-water,.v30-streak,.v38-water,.v38-streak,.v77-training-tools){border:0!important;border-bottom:1px solid var(--line)!important;border-radius:0!important;background:transparent!important;box-shadow:none!important;padding-left:0!important;padding-right:0!important;backdrop-filter:none!important}body[data-layout="minimal"] .section-head{margin-top:34px!important}body[data-layout="minimal"] .tabs{border-radius:0!important}
    @media(max-width:699px){body[data-layout] .phone{max-width:480px!important;padding-inline:16px!important}.v122-design-grid{grid-template-columns:1fr 1fr}.v122-design{min-height:104px}.v122-layout-grid{grid-template-columns:1fr 1fr}.v122-layout:last-child{grid-column:1/-1}}
  `;document.head.append(css);
  const st=()=>store.get()||{},sv=()=>{const s=st();return s.appLanguage==='sv'||(s.appLanguage==='auto'&&(navigator.language||'').startsWith('sv'))};
  function applyStructure(){const s=st();document.documentElement.dataset.design=designs[s.designPreset]?s.designPreset:'original';document.body.dataset.layout=layouts[s.layoutV24]?s.layoutV24:'cards'}
  function chooseDesign(key){if(!designs[key])return;store.update(next=>{next.designPreset=key},'v122:design');applyStructure();render();root.toast?.((sv()?'Design: ':'Design: ')+designs[key].name)}
  function chooseLayout(key){if(!layouts[key])return;store.update(next=>{next.layoutV24=key},'v122:layout');applyStructure();render();root.toast?.((sv()?'Layout: ':'Layout: ')+layouts[key].name)}
  function button(className,label,click){const b=document.createElement('button');b.type='button';b.className=className;b.onclick=click;b.textContent=label;return b}
  function cleanLegacy(profile){for(const selector of ['#designLabV36','#designStudioV24']){const node=profile.querySelector(selector);if(node)node.hidden=true}for(const head of profile.querySelectorAll(':scope > .section-head')){const text=head.textContent.trim().toLowerCase();if(text.includes('utseende och layout')||text.includes('appearance and layout')){head.classList.add('v122-legacy-appearance');head.nextElementSibling?.classList.add('v122-legacy-appearance')}}const controls=profile.querySelector('#profileControls');if(controls){const density=[...controls.querySelectorAll('span')].find(x=>/layout density/i.test(x.textContent));density?.closest('.section-head')?.classList.add('v122-legacy-appearance')}}
  function render(){const profile=document.getElementById('profile');if(!profile)return;cleanLegacy(profile);let card=document.getElementById('v122DesignStudio');if(!card){card=document.createElement('section');card.id='v122DesignStudio';card.className='card';const theme=document.getElementById('v119ThemeStudio');(theme||profile.querySelector('.v31-head')||profile.querySelector('.nav-title'))?.insertAdjacentElement('afterend',card)}const s=st(),design=designs[s.designPreset]?s.designPreset:'original',layout=layouts[s.layoutV24]?s.layoutV24:'cards',key=design+'|'+layout+'|'+(sv()?'sv':'en');if(card.dataset.key===key)return;card.dataset.key=key;card.replaceChildren();const eye=document.createElement('span');eye.className='eyebrow';eye.textContent=sv()?'DESIGN OCH LAYOUT':'DESIGN AND LAYOUT';const title=document.createElement('h2');title.textContent=sv()?'Ändra hur appen är uppbyggd':'Change how the app is built';const note=document.createElement('p');note.className='v122-note';note.textContent=sv()?'Färger väljs ovan. Här ändrar du former, typografi, avstånd och placering.':'Choose colours above. Here you change shapes, typography, spacing and placement.';card.append(eye,title,note);const designTitle=document.createElement('strong');designTitle.textContent=sv()?'Designstil':'Design style';card.append(designTitle);const dg=document.createElement('div');dg.className='v122-design-grid';for(const [value,item] of Object.entries(designs)){const b=button('v122-design'+(design===value?' active':''),'',()=>chooseDesign(value));b.dataset.value=value;const scene=document.createElement('span');scene.className='v122-scene';scene.append(document.createElement('i'),document.createElement('i'));const text=document.createElement('span'),name=document.createElement('b'),small=document.createElement('small');name.textContent=item.name;small.textContent=item.note;text.append(name,small);b.append(scene,text);dg.append(b)}card.append(dg);const layoutTitle=document.createElement('strong');layoutTitle.textContent=sv()?'Informationslayout':'Information layout';card.append(layoutTitle);const lg=document.createElement('div');lg.className='v122-layout-grid';for(const [value,item] of Object.entries(layouts)){const b=button('v122-layout'+(layout===value?' active':''),item.name,()=>chooseLayout(value));const small=document.createElement('small');small.textContent=item.note;b.append(small);lg.append(b)}card.append(lg)}
  root.setDesign36=chooseDesign;root.setLayout31=chooseLayout;root.setLayoutV24=chooseLayout;store.subscribe(()=>requestAnimationFrame(()=>{applyStructure();render()}));new MutationObserver(()=>requestAnimationFrame(()=>{applyStructure();render()})).observe(document.body,{childList:true,subtree:true});applyStructure();render();root.EvolvV122={designs,layouts,applyStructure,setDesign:chooseDesign,setLayout:chooseLayout};
})();

/* V124: a calmer profile hub. Existing controls are reorganised, never removed. */
(()=>{
  const root=globalThis;
  const css=document.createElement('style');css.id='v124-profile-clean';css.textContent=`
    #profile{max-width:760px;margin-inline:auto!important;padding-bottom:88px!important}
    #profile>.nav-title{min-height:48px;margin-bottom:8px!important}
    #profile>.v31-head{margin:10px 0 18px!important;padding:4px 2px;align-items:center!important}
    #profile>.v31-head .avatar{width:54px!important;height:54px!important;border-radius:17px!important;font-size:19px!important;flex:0 0 54px}
    #profile>.v31-head h1{margin:0!important;font-size:24px!important;line-height:1.12!important;text-transform:none!important}
    #profile>.v31-head p{margin:4px 0 0!important}
    #v124ProfileShell{display:grid;gap:10px;margin-top:8px}
    .v124-profile-group{margin:0;border:1px solid var(--line);border-radius:18px;background:var(--surface);overflow:hidden;box-shadow:none!important}
    .v124-profile-group>summary{list-style:none;display:flex;align-items:center;gap:12px;min-height:70px;padding:12px 14px;cursor:pointer;user-select:none;color:var(--text)}
    .v124-profile-group>summary::-webkit-details-marker{display:none}
    .v124-profile-group>summary:focus-visible{outline:3px solid color-mix(in srgb,var(--primary) 65%,transparent);outline-offset:-3px}
    .v124-profile-icon{width:42px;height:42px;flex:0 0 42px;border-radius:13px;display:grid;place-items:center;background:color-mix(in srgb,var(--primary) 12%,var(--raised));color:var(--primary);font-size:17px;font-weight:900}
    .v124-profile-copy{min-width:0;flex:1}.v124-profile-copy b{display:block;font-size:15px;line-height:1.2}.v124-profile-copy small{display:block;margin-top:4px;color:var(--muted);font-size:11px;line-height:1.35;font-weight:550}
    .v124-profile-chevron{width:28px;height:28px;display:grid;place-items:center;color:var(--muted);font-size:20px;transition:transform .18s ease}.v124-profile-group[open] .v124-profile-chevron{transform:rotate(90deg)}
    .v124-profile-body{padding:0 14px 14px;border-top:1px solid var(--line)}
    .v124-profile-body>.card{margin:12px 0 0!important;padding:2px 0!important;border:0!important;border-radius:0!important;background:transparent!important;box-shadow:none!important;backdrop-filter:none!important}
    .v124-profile-body>.section-head,.v124-profile-body>.v124-hidden-heading{display:none!important}
    #profile .v31-row{min-height:62px;padding:9px 0!important;gap:11px}
    #profile .v31-row .v31-icon{width:38px;height:38px;flex:0 0 38px;border-radius:12px}
    #profile .v31-row>.text-btn{min-width:58px;min-height:44px;padding:8px 10px;border-radius:11px}
    #profile .v31-row b{font-size:14px;line-height:1.25}#profile .v31-row small{font-size:11px;line-height:1.35}
    #v124ProfileShell #v119ThemeStudio,#v124ProfileShell #v122DesignStudio,#v124ProfileShell #v82IconPicker,#v124ProfileShell #v57ConnectionStatus,#v124ProfileShell #v57Backup{margin:12px 0 0!important;border:0!important;border-radius:14px!important;background:var(--raised)!important;box-shadow:none!important}
    #v124ProfileShell #v119ThemeStudio,#v124ProfileShell #v122DesignStudio{padding:14px!important}
    #v124ProfileShell #v119ThemeStudio .v119-theme-head .eyebrow,#v124ProfileShell #v122DesignStudio>.eyebrow{display:none}
    #v124ProfileShell #v119ThemeStudio h2,#v124ProfileShell #v122DesignStudio h2{font-size:17px!important;text-transform:none!important;letter-spacing:-.01em!important}
    #v124ProfileShell #v82IconPicker,#v124ProfileShell #v57ConnectionStatus,#v124ProfileShell #v57Backup{padding:14px!important}
    #v124ProfileShell #v57ConnectionStatus p{font-size:11px;line-height:1.5;margin:7px 0}
    #profile .v124-legacy-design{display:none!important}
    @media(max-width:430px){#profile{padding-inline:0!important}.v124-profile-group{border-radius:16px}.v124-profile-group>summary{min-height:66px;padding:10px 12px}.v124-profile-body{padding:0 12px 12px}.v124-profile-copy small{max-width:220px}.v122-design-grid{grid-template-columns:1fr!important}.v122-design:last-child{grid-column:auto!important}.v119-swatches{grid-template-columns:repeat(5,minmax(42px,1fr))!important}}
  `;document.head.append(css);
  const copy=()=>{const s=root.Evolv?.store?.get?.()||root.state||{},sv=s.appLanguage==='sv'||(s.appLanguage==='auto'&&(navigator.language||'').toLowerCase().startsWith('sv'));return sv?{
    account:['Konto','Medlemskap, personuppgifter och inloggning'],goals:['Mål och appupplevelse','Kalorimål och vilken typ av EVOLV du använder'],appearance:['Utseende','Tema, färger, design och navigationsikoner'],health:['Hälsa och anslutningar','Hälsoprofil och träningsklockor'],social:['Vänner och bilder','Sociala funktioner och bilddagbok'],settings:['Inställningar','Språk, enheter, genvägar och påminnelser'],data:['Data och status','Export, backup och anslutningsstatus'],risk:['Återställning','Åtgärder som tar bort lokala uppgifter']
  }:{account:['Account','Membership, personal details and sign-in'],goals:['Goals and experience','Calorie target and your EVOLV experience'],appearance:['Appearance','Theme, colours, design and navigation icons'],health:['Health and connections','Health profile and fitness devices'],social:['Friends and photos','Social features and photo journal'],settings:['Settings','Language, units, shortcuts and reminders'],data:['Data and status','Export, backup and connection status'],risk:['Reset','Actions that remove local data']}};
  const icons={account:'●',goals:'◎',appearance:'✦',health:'♡',social:'◇',settings:'⚙',data:'⇩',risk:'↻'};
  function detail(key,labels){const d=document.createElement('details');d.className='v124-profile-group';d.dataset.group=key;if(key==='account')d.open=true;const sum=document.createElement('summary'),ic=document.createElement('span'),tx=document.createElement('span'),title=document.createElement('b'),sub=document.createElement('small'),chev=document.createElement('span'),body=document.createElement('div');ic.className='v124-profile-icon';ic.textContent=icons[key];tx.className='v124-profile-copy';title.textContent=labels[0];sub.textContent=labels[1];tx.append(title,sub);chev.className='v124-profile-chevron';chev.textContent='›';sum.append(ic,tx,chev);body.className='v124-profile-body';d.append(sum,body);return d}
  function sectionKey(text){text=text.toLowerCase();if(/konto|account|membership/.test(text))return'account';if(/mål|goals|experience/.test(text))return'goals';if(/utseende|design|layout|appearance/.test(text))return'appearance';if(/hälsa|health|connection/.test(text))return'health';if(/vänner|friends|personal content/.test(text))return'social';if(/inställningar|settings|preferences/.test(text))return'settings';if(/risk|reset/.test(text))return'risk';return''}
  let scheduled=false,busy=false;
  function organize(){scheduled=false;if(busy)return;const profile=document.getElementById('profile');if(!profile)return;busy=true;try{
    const labels=copy();let shell=document.getElementById('v124ProfileShell');if(!shell){shell=document.createElement('div');shell.id='v124ProfileShell';const nav=profile.querySelector(':scope>.nav-title'),head=profile.querySelector(':scope>.v31-head');(head||nav)?.insertAdjacentElement('afterend',shell);for(const key of ['account','goals','appearance','health','social','settings','data','risk'])shell.append(detail(key,labels[key]))}
    const head=profile.querySelector(':scope>.v31-head');if(head&&head.nextElementSibling!==shell){profile.querySelector(':scope>.nav-title')?.insertAdjacentElement('afterend',head);head.insertAdjacentElement('afterend',shell)}
    for(const [key,text] of Object.entries(labels)){const d=shell.querySelector(`[data-group="${key}"]`);if(d){d.querySelector('.v124-profile-copy b').textContent=text[0];d.querySelector('.v124-profile-copy small').textContent=text[1]}}
    const bodies=Object.fromEntries([...shell.querySelectorAll('.v124-profile-group')].map(d=>[d.dataset.group,d.querySelector('.v124-profile-body')]));
    for(const heading of [...profile.querySelectorAll(':scope>.section-head')]){const key=sectionKey(heading.textContent);const card=heading.nextElementSibling;if(!key||!bodies[key])continue;if(key==='appearance'&&card?.querySelector('.v31-swatches')){heading.classList.add('v124-legacy-design');card.classList.add('v124-legacy-design');continue}heading.classList.add('v124-hidden-heading');bodies[key].append(heading);if(card&&card.classList.contains('card'))bodies[key].append(card)}
    const appearance=bodies.appearance,data=bodies.data;
    for(const id of ['v119ThemeStudio','v122DesignStudio','v82IconPicker']){const node=document.getElementById(id);if(node&&appearance&&!appearance.contains(node))appearance.append(node)}
    for(const id of ['v57ConnectionStatus','v57Backup']){const node=document.getElementById(id);if(node&&data&&!data.contains(node))data.append(node)}
    const legacy=[...profile.querySelectorAll('.section-head')].find(h=>/design and layout|utseende och layout/i.test(h.textContent)&&h.parentElement===profile);if(legacy){legacy.classList.add('v124-legacy-design');legacy.nextElementSibling?.classList.add('v124-legacy-design')}
  }finally{busy=false}}
  function schedule(){if(scheduled)return;scheduled=true;requestAnimationFrame(()=>requestAnimationFrame(organize))}
  new MutationObserver(schedule).observe(document.body,{childList:true,subtree:true});root.addEventListener('evolv:storechange',schedule);schedule();root.EvolvV124={organize};
})();

/* V126: one proportional type, spacing and metric system across every view. */
(()=>{
  const css=document.createElement('style');css.id='v126-proportional-ui';css.textContent=`
    :root{--v126-space-1:8px;--v126-space-2:12px;--v126-space-3:16px;--v126-space-4:20px;--v126-space-5:24px}
    .screen{font-size:16px;line-height:1.45}
    .screen>.nav-title{min-height:58px!important;margin-bottom:14px!important;gap:12px!important;align-items:center!important}
    .screen>.nav-title :is(h1,h2),.screen>.nav-title:is(h1,h2){font-size:clamp(26px,4.2vw,30px)!important;line-height:1.08!important;letter-spacing:-.025em!important}
    .screen>.nav-title p,.screen>.nav-title .muted{font-size:14px!important;line-height:1.4!important}
    .screen .section-head{min-height:48px;gap:12px;align-items:center;margin-top:24px!important;margin-bottom:10px!important}
    .screen .section-head h2{font-size:clamp(20px,3.4vw,23px)!important;line-height:1.18!important;letter-spacing:-.015em!important}
    .screen :is(.card,.v30-hero)>h2,.screen :is(.card,.v30-hero)>div>h2{font-size:20px!important;line-height:1.22!important;letter-spacing:-.012em!important}
    .screen :is(.eyebrow,.caption){font-size:12px!important;line-height:1.3!important}
    .screen :is(.muted,.helper,.sub,.meta),.screen small{font-size:13px!important;line-height:1.45!important}
    .screen :is(button,.button,.text-btn,input,select,textarea){font-size:14px;line-height:1.25}
    body>.v101-global-profile{display:none!important}
    .screen :is(.card,.v30-hero,.v30-water,.v30-streak,.v38-water,.v38-streak){box-sizing:border-box;max-width:100%}
    .screen>.card,.screen>.v30-hero{margin-bottom:16px}
    #nutrition>.card,#training>.card,#recovery>.card,#coach>.card,#progress>.card{padding:18px!important}

    #nutrition .v30-nutrition{display:grid!important;grid-template-columns:142px minmax(0,1fr)!important;align-items:center!important;gap:22px!important;min-height:206px!important;padding:20px!important}
    #nutrition .v30-nutrition .v30-ring{width:142px!important;height:142px!important;min-width:142px!important}
    #nutrition .v30-nutrition .v30-ring>b{font-size:35px!important;line-height:1!important}
    #nutrition .v30-nutrition .v30-ring>small{font-size:13px!important;margin-top:6px!important}
    #nutrition .v30-macro{display:grid!important;gap:8px!important;margin:0 0 14px!important}
    #nutrition .v30-macro:last-child{margin-bottom:0!important}
    #nutrition .v30-macro>div:first-child{display:flex!important;justify-content:space-between!important;align-items:baseline!important;gap:12px!important}
    #nutrition .v30-macro span{font-size:15px!important;line-height:1.25!important}
    #nutrition .v30-macro b{font-size:16px!important;line-height:1.25!important;white-space:nowrap}
    #nutrition .v30-macro .bar{height:9px!important;border-radius:99px!important;overflow:hidden}

    #training .v37-start{padding:18px!important}
    #training .v37-start h2,#training .v110-training-head h2{font-size:21px!important;line-height:1.2!important}
    #training .v37-start small,#training .card small{font-size:12.5px!important;line-height:1.4!important}
    #training .card h2{font-size:19px!important;line-height:1.22!important}
    #training :is(input[type="number"],.set-input,.weight-input,.reps-input){font-size:16px!important;font-weight:800!important;min-height:44px!important}
    #training .v110-training{padding:18px!important}
    #training .v110-training-head{gap:16px!important}
    #training .v110-folder summary,#training .v110-secondary>summary{font-size:15px!important;line-height:1.3!important}

    #recovery .v110-recovery{padding:20px!important}
    #recovery .v110-recovery h2,#progress .v110-progress-card h2{font-size:21px!important;line-height:1.2!important}
    #recovery .v110-legend{gap:9px 14px!important;margin-top:12px!important}
    #recovery .v110-legend span{font-size:13px!important;line-height:1.35!important}
    #recovery .v110-muscles>summary{font-size:15px!important}
    #recovery .v110-muscle-row strong{font-size:15px!important}#recovery .v110-muscle-row span{font-size:13px!important}

    #coach .v30-paywall{padding:22px!important}
    #coach .v30-paywall h2{font-size:clamp(22px,3.8vw,26px)!important;line-height:1.16!important}
    #coach :is(.coach-message,.message,.response,p){font-size:15px;line-height:1.55}
    #coach :is(input,textarea){font-size:16px!important;line-height:1.45!important}

    #progress .v110-progress{display:grid;gap:12px}
    #progress .v110-progress-tabs{gap:8px!important;padding:2px 0 8px!important}
    #progress .v110-progress-tabs button,#progress .range button{font-size:13px!important;font-weight:750!important}
    #progress .v110-progress-card{padding:20px!important}
    #progress .v110-chart{height:220px!important;margin-top:16px!important}
    #progress .v110-chart-footer{font-size:13px!important}

    #profile>.v31-head h1{font-size:28px!important;line-height:1.1!important}
    #profile>.v31-head p{font-size:14px!important}
    .v124-profile-group>summary{min-height:76px!important;padding:14px 16px!important}
    .v124-profile-icon{width:44px!important;height:44px!important;flex-basis:44px!important}
    .v124-profile-copy b{font-size:16px!important;line-height:1.25!important}
    .v124-profile-copy small{font-size:12.5px!important;line-height:1.4!important;margin-top:4px!important}
    .v124-profile-body{padding:0 16px 16px!important}
    #profile .v31-row{min-height:68px!important;padding:11px 0!important}
    #profile .v31-row b{font-size:15px!important}#profile .v31-row small{font-size:12.5px!important;line-height:1.4!important}
    #v124ProfileShell #v119ThemeStudio h2,#v124ProfileShell #v122DesignStudio h2,#v124ProfileShell #v82IconPicker h2,#v124ProfileShell #v57ConnectionStatus h2,#v124ProfileShell #v57Backup h2{font-size:19px!important;line-height:1.2!important}
    #v124ProfileShell :is(#v119ThemeStudio,#v122DesignStudio,#v82IconPicker,#v57ConnectionStatus,#v57Backup) small,
    #v124ProfileShell #v57ConnectionStatus p{font-size:12.5px!important;line-height:1.45!important}
    #v122DesignStudio .v122-layout small{font-size:11.5px!important;line-height:1.3!important}

    @media(max-width:480px){
      .screen>.nav-title :is(h1,h2),.screen>.nav-title:is(h1,h2){font-size:26px!important}
      .screen .section-head h2{font-size:20px!important}
      #nutrition .v30-nutrition{grid-template-columns:1fr!important;justify-items:center!important;gap:18px!important;padding:20px 17px!important}
      #nutrition .v30-nutrition>.grow{width:100%!important}
      #nutrition .v30-nutrition .v30-ring{width:152px!important;height:152px!important;min-width:152px!important}
      #training .v110-training-head{align-items:stretch!important}
      #progress .v110-chart{height:190px!important}
      .v124-profile-group>summary{padding:12px!important;min-height:72px!important}
      .v124-profile-body{padding:0 12px 12px!important}
    }
  `;document.head.append(css);globalThis.EvolvV126={version:126};
})();

/* V127: mobile gutters and comfortable edge spacing. */
(()=>{
  const css=document.createElement('style');css.id='v127-mobile-gutters';css.textContent=`
    @media(max-width:480px){
      body[data-layout] .phone{padding-left:max(16px,env(safe-area-inset-left))!important;padding-right:max(16px,env(safe-area-inset-right))!important}
      .screen{min-width:0!important;width:100%!important}
      .screen>:is(.card,.v30-hero,.v38-secondary,.v109-activity,.v110-progress){max-width:100%!important;min-width:0!important}
      #dashboard .v38-secondary{grid-template-columns:minmax(0,1fr)!important;gap:12px!important;margin-top:20px!important}
      #dashboard .v38-water,#dashboard .v38-streak{width:100%!important;min-width:0!important;min-height:88px!important;padding:18px!important;box-sizing:border-box!important}
      #dashboard .v38-water{gap:16px!important}
      #dashboard .v38-water>div:first-child{min-width:62px!important;padding-left:2px!important}
      #dashboard .v38-water>div:last-child{gap:8px!important;flex:0 0 auto!important}
      #dashboard .v38-water b{font-size:26px!important;line-height:1.1!important;margin-top:7px!important}
      #dashboard .v38-water button{width:46px!important;height:46px!important;min-width:46px!important;min-height:46px!important}
      #dashboard .v38-streak{display:grid!important;grid-template-columns:1fr auto auto!important;align-items:center!important;gap:8px!important;text-align:left!important}
      #dashboard .v38-streak span{font-size:14px!important}#dashboard .v38-streak b{margin:0!important;font-size:24px!important}#dashboard .v38-streak small{font-size:13px!important}
      #dashboard .v38-meal-row{padding-inline:2px!important}
      #dashboard #v109ActivityHistory{margin-inline:0!important}
      #nutrition .v30-nutrition,#training .card,#recovery .card,#coach .card,#progress .card{margin-left:0!important;margin-right:0!important}
    }
    @media(max-width:350px){
      body[data-layout] .phone{padding-left:max(14px,env(safe-area-inset-left))!important;padding-right:max(14px,env(safe-area-inset-right))!important}
      #dashboard .v38-water,#dashboard .v38-streak{padding:16px!important}
    }
  `;document.head.append(css);globalThis.EvolvV127={version:127};
})();

/* V128: one shared calorie-ring design on Home and Nutrition. */
(()=>{
  const css=document.createElement('style');css.id='v128-calorie-ring-parity';css.textContent=`
    #dashboard .v30-ring,
    #nutrition .v30-nutrition .v30-ring{
      width:160px!important;
      height:160px!important;
      min-width:160px!important;
      aspect-ratio:1/1!important;
      border-radius:50%!important;
      justify-self:center!important;
      flex:0 0 160px!important;
      text-align:center!important
    }
    #dashboard .v30-ring:before,
    #nutrition .v30-nutrition .v30-ring:before{
      inset:12px!important;
      border-radius:50%!important
    }
    #dashboard .v30-ring>b,
    #nutrition .v30-nutrition .v30-ring>b{
      font-size:32px!important;
      line-height:1!important
    }
    #dashboard .v30-ring>small,
    #nutrition .v30-nutrition .v30-ring>small{
      font-size:13px!important;
      line-height:1.25!important;
      margin-top:7px!important
    }
    #nutrition .v30-nutrition{grid-template-columns:160px minmax(0,1fr)!important}
    @media(max-width:480px){
      #dashboard .v30-ring,
      #nutrition .v30-nutrition .v30-ring{
        width:150px!important;
        height:150px!important;
        min-width:150px!important;
        flex-basis:150px!important
      }
      #nutrition .v30-nutrition{grid-template-columns:minmax(0,1fr)!important}
    }
  `;document.head.append(css);globalThis.EvolvV128={version:128};
})();

/* V133: zero-drag swipe recognition. Long screens never move while a finger moves. */
(()=>{
  const phone=document.querySelector('.phone');
  if(!phone)return;
  const mainViews=['dashboard','nutrition','training','recovery','coach','progress'];
  const blockedSelector='input,textarea,select,button,a,[contenteditable="true"],.modal-wrap,.modal,.coach-prompts,.range,[data-no-swipe]';
  let gesture=null,cueTimer=0;
  const visibleViews=()=>mainViews.filter(id=>{
    const tab=document.querySelector(`.tab[data-tab="${id}"]`);
    return tab&&getComputedStyle(tab).display!=='none'&&getComputedStyle(tab).visibility!=='hidden';
  });
  const activeView=()=>document.querySelector('.screen.active')?.id||'';
  const targetFor=(current,dx)=>{
    const views=visibleViews(),index=views.indexOf(current),next=index+(dx<0?1:-1);
    return index>=0&&next>=0&&next<views.length?views[next]:null;
  };
  phone.addEventListener('pointerdown',event=>{
    if(event.pointerType==='mouse'||!event.isPrimary||event.button!==0)return;
    const current=activeView();
    if(!mainViews.includes(current)||event.target.closest(blockedSelector)||document.querySelector('.modal-wrap.open,[role="dialog"][open]'))return;
    gesture={id:event.pointerId,current,x:event.clientX,y:event.clientY,time:performance.now()};
  },{passive:true});
  phone.addEventListener('pointerup',event=>{
    if(!gesture||event.pointerId!==gesture.id)return;
    const start=gesture;gesture=null;
    const dx=event.clientX-start.x,dy=event.clientY-start.y,duration=Math.max(1,performance.now()-start.time);
    const target=targetFor(start.current,dx);
    const horizontal=Math.abs(dx)>Math.abs(dy)*1.25;
    const committed=horizontal&&target&&(Math.abs(dx)>=64||(Math.abs(dx)>=36&&Math.abs(dx)/duration>=.28));
    if(!committed)return;
    window.go?.(target);
    const tab=document.querySelector(`.tab[data-tab="${target}"]`);
    if(!tab||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
    clearTimeout(cueTimer);
    document.querySelectorAll('.tab.v133-swipe-cue').forEach(node=>node.classList.remove('v133-swipe-cue'));
    tab.classList.add('v133-swipe-cue');
    cueTimer=setTimeout(()=>tab.classList.remove('v133-swipe-cue'),150);
  },{passive:true});
  phone.addEventListener('pointercancel',()=>{gesture=null},{passive:true});
  const css=document.createElement('style');css.id='v133-swipe-navigation';css.textContent=`
    .phone{overscroll-behavior-x:contain;touch-action:pan-y}
    .tab.v133-swipe-cue{animation:v133-tab-cue .14s ease-out!important}
    @keyframes v133-tab-cue{0%{transform:scale(.92)}65%{transform:scale(1.08)}100%{transform:scale(1)}}
    @media(prefers-reduced-motion:reduce){.tab.v133-swipe-cue{animation:none!important}}
  `;document.head.append(css);globalThis.EvolvV133={version:133};
})();

/* V134: calmer, proportional Activity history card. */
(()=>{
  const css=document.createElement('style');css.id='v134-activity-history-clean';css.textContent=`
    #v109ActivityHistory{
      padding:22px!important;
      overflow:visible!important
    }
    #v109ActivityHistory .v109-diary-head{
      align-items:center!important;
      gap:16px!important;
      margin-bottom:18px!important
    }
    #v109ActivityHistory .v109-diary-head .eyebrow{
      margin:0 0 5px!important;
      font-size:12px!important;
      line-height:1.2!important;
      letter-spacing:.12em!important
    }
    #v109ActivityHistory .v109-diary-head h2{
      margin:0!important;
      font-size:24px!important;
      line-height:1.12!important;
      letter-spacing:-.025em!important
    }
    #v109ActivityHistory .v109-all-days>summary{
      min-width:106px!important;
      min-height:44px!important;
      padding:0 14px!important;
      border-radius:13px!important;
      font-size:14px!important;
      line-height:1!important
    }
    #v109ActivityHistory .v109-diary-stats{
      grid-template-columns:repeat(3,minmax(0,1fr))!important;
      gap:10px!important;
      margin:0 0 14px!important
    }
    #v109ActivityHistory .v109-diary-stats>div{
      display:flex!important;
      min-width:0!important;
      min-height:82px!important;
      padding:13px 8px!important;
      flex-direction:column!important;
      align-items:center!important;
      justify-content:center!important;
      border:1px solid color-mix(in srgb,var(--line) 82%,transparent)!important;
      border-radius:14px!important;
      background:color-mix(in srgb,var(--raised) 82%,var(--surface))!important
    }
    #v109ActivityHistory .v109-diary-stats strong{
      font-size:25px!important;
      line-height:1!important;
      font-variant-numeric:tabular-nums!important
    }
    #v109ActivityHistory .v109-diary-stats span{
      margin-top:7px!important;
      font-size:13px!important;
      line-height:1.25!important;
      text-wrap:balance!important
    }
    #v109ActivityHistory .v109-empty-day{
      padding:24px 14px 20px!important
    }
    #v109ActivityHistory .v109-empty-day>strong{
      display:block!important;
      font-size:16px!important;
      line-height:1.3!important
    }
    #v109ActivityHistory .v109-empty-day p{
      max-width:470px!important;
      margin:7px auto 0!important;
      font-size:14px!important;
      line-height:1.5!important
    }
    #v109ActivityHistory .v109-activity-list{margin-top:14px!important}
    #v109ActivityHistory .v109-activity-row{min-height:64px!important}
    #v109ActivityHistory .v109-activity-row strong{font-size:15px!important;line-height:1.3!important}
    #v109ActivityHistory .v109-activity-row div>span{font-size:13px!important;line-height:1.4!important}
    #v109ActivityHistory .v110-period{
      margin-top:4px!important;
      padding-top:4px!important;
      border-top:1px solid var(--line)!important
    }
    #v109ActivityHistory .v110-period>summary{
      min-height:52px!important;
      font-size:15px!important;
      line-height:1.3!important
    }
    #v109ActivityHistory .v110-action-row{min-height:58px!important}
    @media(max-width:480px){
      #v109ActivityHistory{padding:17px!important}
      #v109ActivityHistory .v109-diary-head{align-items:flex-start!important;margin-bottom:15px!important}
      #v109ActivityHistory .v109-diary-head h2{font-size:22px!important}
      #v109ActivityHistory .v109-all-days>summary{min-width:92px!important;padding:0 10px!important}
      #v109ActivityHistory .v109-diary-stats{gap:7px!important}
      #v109ActivityHistory .v109-diary-stats>div{min-height:76px!important;padding:11px 5px!important}
      #v109ActivityHistory .v109-diary-stats strong{font-size:22px!important}
      #v109ActivityHistory .v109-diary-stats span{font-size:12px!important}
      #v109ActivityHistory .v109-empty-day{padding:21px 4px 17px!important}
    }
  `;document.head.append(css);globalThis.EvolvV134={version:134};
})();

/* V136 - Clean, touch-first workout logging. */
(()=>{
  const css=document.createElement('style');css.dataset.evolvV136='training-log';css.textContent=`
    #training .v30-exercise{
      padding:16px!important;
      margin-top:14px!important;
      border-radius:18px!important;
      background:var(--surface)!important
    }
    #training .v30-exercise>.section-head{
      display:grid!important;
      grid-template-columns:minmax(0,1fr) auto auto auto!important;
      align-items:center!important;
      gap:8px!important;
      margin-bottom:14px!important
    }
    #training .v30-exercise>.section-head h2{
      margin:0 0 4px!important;
      font-size:20px!important;
      line-height:1.2!important
    }
    #training .v30-exercise>.section-head small{
      display:block!important;
      color:var(--muted)!important;
      font-size:13px!important;
      line-height:1.35!important
    }
    #training .v30-exercise>.section-head :is(button,.v77-technique){
      min-width:44px!important;
      min-height:44px!important;
      padding:0 11px!important;
      border-radius:11px!important;
      font-size:13px!important
    }
    #training .v30-setlabels{display:none!important}
    #training .v30-set{
      display:block!important;
      margin-top:10px!important;
      padding:11px!important;
      border:1px solid var(--line)!important;
      border-radius:15px!important;
      background:color-mix(in srgb,var(--raised) 76%,var(--surface))!important
    }
    #training .v30-set.v77-warmup{
      border-color:color-mix(in srgb,var(--amber) 38%,var(--line))!important;
      background:color-mix(in srgb,var(--amber) 8%,var(--surface))!important
    }
    #training .v136-sethead{
      display:grid!important;
      grid-template-columns:minmax(0,1fr) auto auto!important;
      align-items:center!important;
      gap:8px!important;
      margin-bottom:9px!important
    }
    #training .v136-sethead>strong{
      min-width:0!important;
      font-size:14px!important;
      line-height:1.2!important
    }
    #training .v30-check{display:block!important;margin:0!important}
    #training .v30-check input{position:absolute!important;opacity:0!important;pointer-events:none!important}
    #training .v30-check span{
      display:flex!important;
      align-items:center!important;
      justify-content:center!important;
      min-width:76px!important;
      height:44px!important;
      padding:0 11px!important;
      border:1px solid var(--line)!important;
      border-radius:11px!important;
      background:var(--surface)!important;
      color:var(--muted)!important;
      font-size:13px!important;
      font-weight:850!important
    }
    #training .v30-check input:checked+span{
      background:var(--blue)!important;
      border-color:var(--blue)!important;
      color:#07111d!important
    }
    #training :is(.v30-failure,.v77-remove-warmup){
      min-width:68px!important;
      min-height:44px!important;
      padding:0 10px!important;
      border-radius:11px!important;
      font-size:12px!important;
      font-weight:850!important
    }
    #training .v30-failure.on{background:var(--red)!important;color:#fff!important;border-color:var(--red)!important}
    #training .v136-setcontrols{
      display:grid!important;
      grid-template-columns:minmax(0,1fr) minmax(0,1fr)!important;
      gap:12px!important
    }
    #training .v149-setfield{
      display:grid!important;
      gap:6px!important;
      min-width:0!important
    }
    #training .v149-fieldlabel{
      color:var(--muted)!important;
      font-size:12px!important;
      font-weight:850!important;
      letter-spacing:.01em!important
    }
    #training .v30-number{
      display:grid!important;
      grid-template-columns:44px minmax(0,1fr) 44px!important;
      width:100%!important;
      height:60px!important;
      min-width:0!important;
      overflow:hidden!important;
      border:1px solid var(--line)!important;
      border-radius:12px!important;
      background:var(--surface)!important
    }
    #training .v30-number button{
      width:44px!important;
      min-width:44px!important;
      height:58px!important;
      min-height:58px!important;
      padding:0!important;
      border:0!important;
      border-radius:0!important;
      background:color-mix(in srgb,var(--blue) 13%,var(--surface))!important;
      color:var(--glow)!important;
      font-size:27px!important;
      font-weight:750!important;
      touch-action:none!important;
      user-select:none!important;
      -webkit-user-select:none!important
    }
    #training .v30-number button.is-holding{
      background:color-mix(in srgb,var(--blue) 32%,var(--surface))!important;
      color:var(--text)!important
    }
    #training .v30-number label{
      display:flex!important;
      flex-direction:column!important;
      align-items:center!important;
      justify-content:center!important;
      min-width:0!important;
      margin:0!important;
      background:color-mix(in srgb,var(--blue) 6%,var(--surface))!important
    }
    #training .v30-number input{
      width:100%!important;
      min-width:0!important;
      height:27px!important;
      margin:0!important;
      padding:0 2px!important;
      border:0!important;
      background:transparent!important;
      color:var(--text)!important;
      -webkit-text-fill-color:var(--text)!important;
      text-align:center!important;
      font-size:20px!important;
      font-weight:900!important;
      line-height:1!important
    }
    #training .v30-number input[readonly]{
      cursor:pointer!important;
      caret-color:transparent!important
    }
    #training .v30-number input[type="number"]{-moz-appearance:textfield!important;appearance:textfield!important}
    #training .v30-number input[type="number"]::-webkit-inner-spin-button,
    #training .v30-number input[type="number"]::-webkit-outer-spin-button{-webkit-appearance:none!important;margin:0!important}
    #training .v30-number small{
      color:var(--muted)!important;
      font-size:10px!important;
      font-weight:750!important;
      line-height:1!important
    }
    #training .v149-sethint{
      margin:8px 2px 0!important;
      color:var(--muted)!important;
      font-size:11px!important;
      font-weight:700!important;
      line-height:1.3!important
    }
    .v149-value-dialog{width:min(420px,calc(100vw - 28px))!important}
    .v149-value-dialog .section-head{align-items:flex-start!important}
    .v149-value-dialog h2{margin:3px 0 4px!important;font-size:23px!important}
    .v149-value-dialog .section-head .text-btn{min-width:44px!important;min-height:44px!important;font-size:20px!important}
    .v149-value-input{display:grid!important;gap:7px!important;margin-top:18px!important;color:var(--muted)!important;font-size:13px!important;font-weight:800!important}
    .v149-value-input>div{display:grid!important;grid-template-columns:minmax(0,1fr) auto!important;align-items:center!important;border:1px solid color-mix(in srgb,var(--blue) 45%,var(--line))!important;border-radius:14px!important;background:var(--raised)!important;overflow:hidden!important}
    .v149-value-input input{width:100%!important;min-height:60px!important;margin:0!important;padding:0 16px!important;border:0!important;background:transparent!important;color:var(--text)!important;-webkit-text-fill-color:var(--text)!important;font-size:25px!important;font-weight:900!important}
    .v149-value-input b{padding:0 16px!important;color:var(--muted)!important;font-size:15px!important}
    .v149-value-actions{display:grid!important;grid-template-columns:1fr 1fr!important;gap:10px!important;margin-top:16px!important}
    .v149-value-actions .button{min-height:52px!important}
    #training .v30-exercise>.text-btn[onclick*="v30AddSet"]{
      width:100%!important;
      min-height:46px!important;
      margin-top:10px!important;
      border:1px dashed color-mix(in srgb,var(--blue) 45%,var(--line))!important;
      border-radius:12px!important;
      background:color-mix(in srgb,var(--blue) 7%,transparent)!important
    }
    #training .v30-help{margin-top:8px!important;padding:0 3px!important}
    #training .v30-help>summary{min-height:44px!important;display:flex!important;align-items:center!important;cursor:pointer!important}
    @media(max-width:520px){
      #training .v30-exercise>.section-head{grid-template-columns:repeat(3,minmax(0,1fr))!important}
      #training .v30-exercise>.section-head>div{grid-column:1/-1!important}
      #training .v30-exercise>.section-head :is(button,.v77-technique){width:100%!important;padding:0 6px!important}
    }
    @media(max-width:430px){
      #training .v136-setcontrols{grid-template-columns:1fr!important}
    }
    @media(max-width:340px){
      #training .v30-exercise{padding:13px!important}
      #training .v136-sethead{grid-template-columns:1fr auto!important}
      #training .v136-sethead>strong{grid-column:1/-1!important}
      #training .v136-setcontrols{grid-template-columns:1fr!important}
    }
  `;document.head.append(css);globalThis.EvolvV136={version:136};
})();

globalThis.EvolvV137={version:137};

/* V138 - One Premium gate for Coach and AI meal photos, plus an uncropped
   square meal-photo preview. This intentionally wraps the final public
   functions so older feature layers cannot bypass or replace the gate. */
(()=>{
  const root=globalThis;
  const current=()=>root.Evolv?.store?.get?.()||{};
  const sv=()=>String(current().appLanguage||state?.appLanguage||'en').toLowerCase().startsWith('sv');
  const t=(swedish,english)=>sv()?swedish:english;
  const premium=()=>{
    const profile=current(),legacy=typeof state!=='undefined'?state:{};
    return Boolean((profile.premium||legacy.premium)&&Number(profile.premiumAccessVersion||legacy.premiumAccessVersion)>=139);
  };
  const syncPremium=()=>{
    if(!premium())return false;
    if(typeof state!=='undefined')state.premium=true;
    return true;
  };

  const css=document.createElement('style');css.dataset.evolvV138='meal-photo-premium';css.textContent=`
    #premiumGateV138{z-index:1000!important;position:fixed!important;inset:0!important}
    #premiumGateV138 .modal{max-width:430px}
    .v138-premium-icon{width:54px;height:54px;display:grid;place-items:center;border-radius:17px;background:color-mix(in srgb,var(--blue) 18%,var(--surface));color:var(--glow);font-size:25px;margin-bottom:14px}
    .v138-benefits{display:grid;gap:9px;margin:16px 0;padding:0;list-style:none}
    .v138-benefits li{display:grid;grid-template-columns:25px 1fr;gap:8px;align-items:start;color:var(--text);font-size:14px;line-height:1.4}
    .v138-benefits li:before{content:'✓';display:grid;place-items:center;width:21px;height:21px;border-radius:50%;background:color-mix(in srgb,var(--green) 18%,var(--surface));color:var(--green);font-weight:950}
    #foodPhotoModal .modal{width:min(100%,470px);max-height:min(92dvh,820px);overflow:auto;padding-bottom:max(24px,env(safe-area-inset-bottom))}
    #foodPhotoModal h2{font-size:25px;line-height:1.16;margin-top:6px}
    #foodPhotoModal .v138-photo-intro{font-size:13px;line-height:1.5;margin-top:7px}
    #foodPhotoModal #foodPhotoInput{position:absolute!important;width:1px!important;height:1px!important;opacity:0!important;pointer-events:none!important}
    #foodPhotoModal .v24-photo-actions{display:none!important}
    .v138-photo-actions{display:grid;grid-template-columns:1fr 1fr;gap:9px;margin:13px 0 12px}
    .v138-photo-actions button{min-height:48px;border:1px solid var(--line);border-radius:13px;background:var(--raised);color:var(--text);font:inherit;font-weight:850}
    .v138-photo-actions button:first-child{background:var(--blue);border-color:var(--blue);color:#07111d}
    #photoPreview{margin:0 0 13px}
    .v138-photo-frame{position:relative;width:100%;aspect-ratio:1/1;display:grid;place-items:center;overflow:hidden;border:1px dashed color-mix(in srgb,var(--blue) 46%,var(--line));border-radius:18px;background:color-mix(in srgb,var(--raised) 82%,var(--surface))}
    .v138-photo-frame img{display:block;width:100%;height:100%;object-fit:contain;background:#0b1018}
    .v138-photo-empty{text-align:center;color:var(--muted);padding:24px}
    .v138-photo-empty span{display:grid;place-items:center;width:54px;height:54px;margin:0 auto 10px;border-radius:17px;background:color-mix(in srgb,var(--blue) 14%,var(--surface));color:var(--glow);font-size:25px}
    .v138-photo-empty b{display:block;color:var(--text);font-size:15px;margin-bottom:4px}
    #foodPhotoModal :is(textarea,input[type=number]){font-size:16px!important}
    #foodPhotoModal .v20-photo-status{margin:9px 0 0}
    .v61-scan .v61-body{width:min(100%,470px)!important;padding:16px!important}
    .v61-scan .v61-camera{width:100%!important;height:auto!important;aspect-ratio:1/1!important;border-radius:18px!important;background:#0b1018!important}
    .v61-scan .v61-camera video{width:100%!important;height:100%!important;object-fit:contain!important}
    .v61-scan .v61-preview{display:block!important;width:100%!important;height:auto!important;aspect-ratio:1/1!important;object-fit:contain!important;border-radius:18px!important;background:#0b1018!important;margin:12px 0!important}
    .v61-scan .v61-actions{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:9px!important}
    .v61-scan .v61-actions button{min-height:48px!important;border-radius:13px!important}
    .v61-scan .v61-status{line-height:1.45!important}
    @media(max-width:360px){.v138-photo-actions{grid-template-columns:1fr}.v138-photo-frame{border-radius:15px}}
  `;document.head.append(css);

  function featureCopy(feature){
    const photo=feature==='photo';
    return photo?{
      icon:'▣',
      title:t('Matfoto med AI är Premium','AI meal photo is Premium'),
      body:t('Uppgradera för att fotografera en måltid och få en AI-uppskattning av kalorier och makron.','Upgrade to photograph a meal and receive an AI estimate of calories and macros.')
    }:{
      icon:'✦',
      title:t('AI Coach är Premium','AI Coach is Premium'),
      body:t('Uppgradera för personliga svar som använder din mat-, tränings- och utvecklingsdata.','Upgrade for personal answers based on your nutrition, training and progress data.')
    };
  }
  root.showPremiumGateV138=function(feature='coach'){
    const copy=featureCopy(feature);
    document.getElementById('premiumGateV138')?.remove();
    const modal=document.createElement('div');modal.id='premiumGateV138';modal.className='modal-wrap open';modal.setAttribute('role','dialog');modal.setAttribute('aria-modal','true');
    const panel=document.createElement('div');panel.className='modal';
    const icon=document.createElement('div');icon.className='v138-premium-icon';icon.textContent=copy.icon;
    const eyebrow=document.createElement('div');eyebrow.className='eyebrow';eyebrow.textContent='EVOLV PREMIUM';
    const title=document.createElement('h2');title.style.marginTop='7px';title.textContent=copy.title;
    const body=document.createElement('p');body.className='muted';body.textContent=copy.body;
    const benefits=document.createElement('ul');benefits.className='v138-benefits';
    [t('AI Coach med dina egna loggar','AI Coach using your own logs'),t('AI-analys av måltidsbilder','AI analysis of meal photos'),t('Tydliga uppskattningar som du granskar före loggning','Clear estimates you review before logging')].forEach(text=>{const li=document.createElement('li');li.textContent=text;benefits.append(li)});
    const upgrade=document.createElement('button');upgrade.type='button';upgrade.className='button';upgrade.style.cssText='width:100%;min-height:48px';upgrade.textContent=t('Se Premium','View Premium');upgrade.onclick=()=>{modal.remove();if(typeof root.openPremium==='function')root.openPremium()};
    const later=document.createElement('button');later.type='button';later.className='text-btn';later.style.cssText='width:100%;min-height:44px;margin-top:7px';later.textContent=t('Inte nu','Not now');later.onclick=()=>modal.remove();
    panel.append(icon,eyebrow,title,body,benefits,upgrade,later);modal.append(panel);document.body.append(modal);upgrade.focus();
  };

  function decoratePhotoModal(){
    const modal=document.getElementById('foodPhotoModal'),input=document.getElementById('foodPhotoInput'),preview=document.getElementById('photoPreview');if(!modal||!input||!preview)return;
    modal.querySelector('.v138-photo-actions')?.remove();
    const intro=modal.querySelector('h2')?.nextElementSibling;if(intro)intro.classList.add('v138-photo-intro');
    input.hidden=true;input.setAttribute('aria-hidden','true');
    const actions=document.createElement('div');actions.className='v138-photo-actions';
    const camera=document.createElement('button');camera.type='button';camera.textContent=t('📷 Ta bild','📷 Take photo');camera.onclick=()=>{input.setAttribute('capture','environment');input.click()};
    const library=document.createElement('button');library.type='button';library.textContent=t('▣ Välj från bilder','▣ Choose photo');library.onclick=()=>{input.removeAttribute('capture');input.click()};
    actions.append(camera,library);input.insertAdjacentElement('afterend',actions);
    preview.replaceChildren();const frame=document.createElement('div');frame.className='v138-photo-frame';const empty=document.createElement('div');empty.className='v138-photo-empty';empty.innerHTML='<span>▣</span><b>'+t('Hela måltiden visas här','Your full meal appears here')+'</b><small>'+t('Kvadratisk 1:1-förhandsvisning utan beskärning','Square 1:1 preview without cropping')+'</small>';frame.append(empty);preview.append(frame);
  }

  root.previewFoodPhotoV20=function(input){
    const file=input?.files?.[0];if(!file)return;const reader=new FileReader();reader.onload=()=>{
      if(typeof state!=='undefined')state.pendingPhoto=reader.result;
      const preview=document.getElementById('photoPreview');if(!preview)return;preview.replaceChildren();
      const frame=document.createElement('div');frame.className='v138-photo-frame';const image=document.createElement('img');image.src=reader.result;image.alt=t('Förhandsvisning av måltid','Meal preview');frame.append(image);preview.append(frame);
      const status=document.createElement('p');status.className='v20-photo-status';status.textContent=t('Hela bilden visas. Kontrollera måltiden och låt AI göra en uppskattning innan du loggar.','The full image is shown. Review the meal and let AI create an estimate before logging.');preview.append(status);
    };reader.readAsDataURL(file);
  };

  function installWrappers(){
    if(!root.startPremium?.evolvV138){
      const baseStartPremium=root.startPremium;
      const wrappedStartPremium=function(plan){
        const result=baseStartPremium?.apply(this,arguments);
        if(root.Evolv?.store?.profile?.patch){const saved=root.Evolv.store.profile.patch({premium:true,premiumPlan:String(plan||'Premium'),premiumAccessVersion:139});if(typeof state!=='undefined')state=saved}
        return result;
      };wrappedStartPremium.evolvV138=true;root.startPremium=wrappedStartPremium;
    }
    if(!root.openFoodPhoto?.evolvV138){
      const basePhoto=root.openFoodPhoto;
      const wrappedPhoto=function(){
        if(!premium())return root.showPremiumGateV138('photo');
        syncPremium();const result=basePhoto?.apply(this,arguments);requestAnimationFrame(decoratePhotoModal);return result;
      };wrappedPhoto.evolvV138=true;root.openFoodPhoto=wrappedPhoto;
    }
    if(!root.estimatePhotoMacrosV20?.evolvV138){
      const baseEstimate=root.estimatePhotoMacrosV20;
      const wrappedEstimate=function(){if(!premium())return root.showPremiumGateV138('photo');syncPremium();return baseEstimate?.apply(this,arguments)};
      wrappedEstimate.evolvV138=true;root.estimatePhotoMacrosV20=wrappedEstimate;
    }
    if(root.EvolvNavigation&&!root.EvolvNavigation.evolvV138){
      root.EvolvNavigation.evolvV138=true;
      root.EvolvNavigation.onAfter(id=>{
        if(id!=='coach')return;
        if(!premium())requestAnimationFrame(()=>root.showPremiumGateV138('coach'));else syncPremium();
      });
    }
  }
  installWrappers();
  const savedProfile=current();
  if((savedProfile.premium||(typeof state!=='undefined'&&state.premium))&&Number(savedProfile.premiumAccessVersion||(typeof state!=='undefined'&&state.premiumAccessVersion))<139&&root.Evolv?.store?.profile?.patch){
    const migrated=root.Evolv.store.profile.patch({premium:false,premiumPlan:null,premiumAccessVersion:139});if(typeof state!=='undefined')state=migrated;
  }
  if(document.readyState==='complete')setTimeout(installWrappers,0);else root.addEventListener('load',()=>setTimeout(installWrappers,0),{once:true});
  const scriptObserver=new MutationObserver(records=>{if(records.some(record=>[...record.addedNodes].some(node=>node.tagName==='SCRIPT')))setTimeout(installWrappers,0)});scriptObserver.observe(document.documentElement,{childList:true,subtree:true});
  globalThis.EvolvV138={version:138,premium,decoratePhotoModal,installWrappers};
})();

globalThis.EvolvV139={version:139};
globalThis.EvolvV140={version:140,navigation:globalThis.EvolvNavigation};
globalThis.EvolvV141={version:141,foodShortcuts:'history-only'};
globalThis.EvolvV142={version:142,onboarding:'empty-ai-message-scrollable-country-list'};
globalThis.EvolvV143={version:143,coach:'empty-until-user-message'};
