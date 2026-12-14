(function(){
'use strict';
const $=(selector,root=document)=>root.querySelector(selector);
const esc=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const sv=()=>state.appLanguage==='sv'||(state.appLanguage==='auto'&&(navigator.language||'').startsWith('sv'));
const t=(se,en)=>sv()?se:en;
function save(reason){
  localStorage.setItem('evolvDemo',JSON.stringify(state));
  try{window.Evolv?.store?.commit(reason||'ui:update')}catch(error){}
}

window.v77OpenCalorieTarget=function(){
  $('.v77-target-modal')?.remove();
  const modal=document.createElement('div');
  modal.className='modal-wrap open v30-modal v77-target-modal';
  modal.innerHTML='<div class="modal"><div class="handle"></div><div class="section-head compact"><div><span class="eyebrow">'+t('Personligt mål','Personal target')+'</span><h2>'+t('Ändra ditt kcal-mål','Change your calorie target')+'</h2></div><button class="text-btn" onclick="this.closest(\'.v77-target-modal\').remove()">'+t('Stäng','Close')+'</button></div><p class="muted">'+t('Välj ett mål som passar din plan. Du kan ändra det när som helst.','Choose a target that suits your plan. You can change it at any time.')+'</p><label class="v77-target-field"><span>'+t('Kalorier per dag','Calories per day')+'</span><div><input id="v77TargetInput" type="number" inputmode="numeric" min="800" max="6000" step="25" value="'+(Number(state.target)||2000)+'"><b>kcal</b></div></label><p id="v77TargetError" class="v77-error" role="alert"></p><button class="button v30-main" onclick="v77SaveCalorieTarget()">'+t('Spara kcal-mål','Save calorie target')+'</button></div>';
  document.body.append(modal);
  requestAnimationFrame(()=>$('#v77TargetInput')?.select());
};
window.v77SaveCalorieTarget=function(){
  const value=Math.round(Number($('#v77TargetInput')?.value));
  if(!Number.isFinite(value)||value<800||value>6000){$('#v77TargetError').textContent=t('Ange ett mål mellan 800 och 6 000 kcal.','Enter a target between 800 and 6,000 kcal.');return}
  state.target=value;
  if(window.Evolv?.store?.update){
    window.Evolv.store.update(next=>{next.target=value},'nutrition:target');
  }else{
    localStorage.setItem('evolvDemo',JSON.stringify(state));
  }
  $('.v77-target-modal')?.remove();window.go?.('nutrition');window.toast?.(t('Ditt kcal-mål är uppdaterat.','Your calorie target was updated.'));
};
function addTargetButton(){
  const dashboard=$('#nutrition .v30-nutrition');
  if(!dashboard)return;
  document.querySelectorAll('#nutrition>.nav-title>.v77-target-button').forEach(button=>button.remove());
  dashboard.classList.add('v77-target-dashboard');
  let row=$('.v77-target-row',dashboard);
  if(!row){
    row=document.createElement('div');row.className='v77-target-row';
    row.innerHTML='<div><span class="eyebrow">'+t('Kalorimål','Calorie target')+'</span><b class="v77-target-value"></b></div><button class="v77-target-button" type="button"><span aria-hidden="true">✎</span><span>'+t('Ändra mål','Change target')+'</span></button>';
    row.querySelector('.v77-target-button').onclick=window.v77OpenCalorieTarget;
    dashboard.prepend(row);
  }
  const button=$('.v77-target-button',row),value=$('.v77-target-value',row),target=Number(state.target)||0;
  if(button){button.title=t('Ändra kcal-mål','Edit calorie target');button.setAttribute('aria-label',button.title)}
  if(value)value.textContent=target?target.toLocaleString(sv()?'sv-SE':'en-US')+' kcal':t('Inte angivet','Not set');
}

window.v77ExerciseGuide=function(index){
  const card=document.querySelectorAll('#training .v30-exercise')[index],exercise=state.workoutDraft?.exercises?.[index];
  const name=card?.querySelector('.section-head h2,.section-head b')?.textContent?.trim()||exercise?.name;
  if(name&&typeof window.v91OpenExerciseVideo==='function')return window.v91OpenExerciseVideo(name);
  window.toast?.(t('Teknikguiden laddas. Försök igen om en stund.','The technique guide is loading. Please try again shortly.'));
};
function addTechniqueButtons(){
  document.querySelectorAll('#training .v30-exercise').forEach((exercise,index)=>{
    const head=$('.section-head',exercise);if(!head||head.querySelector('.v77-technique'))return;
    const name=$('h2,b',head)?.textContent?.trim()||state.workoutDraft?.exercises?.[index]?.name||'';
    const button=document.createElement('a');button.className='v77-technique';button.href='exercise-guide.html?exercise='+encodeURIComponent(name);button.setAttribute('aria-label',t('Visa ExerciseDB-guide för ','Show ExerciseDB guide for ')+name);button.innerHTML='<span>▶</span>'+t('Teknik','Technique');head.append(button);
  });
}

let organizing=false;
function organizeTraining(){
  if(organizing)return;const page=$('#training');if(!page?.classList.contains('active'))return;organizing=true;
  try{
    const nav=$(':scope > .nav-title',page),workout=[...page.children].find(element=>element.matches('.card')&&element.querySelector('.v30-workout-name'));
    const splitCard=$(':scope > .v77-splits-visible',page)||$('#trainingHubV37 .v37-start',page);
    if(splitCard&&nav){if(!splitCard.classList.contains('v77-splits-visible'))splitCard.classList.add('v77-splits-visible');if(nav.nextElementSibling!==splitCard)nav.insertAdjacentElement('afterend',splitCard)}
    const anchor=splitCard||nav;
    if(anchor&&workout&&anchor.nextElementSibling!==workout)anchor.insertAdjacentElement('afterend',workout);
    let details=$('#v77TrainingTools',page);
    if(!details){details=document.createElement('details');details.id='v77TrainingTools';details.className='v77-training-tools';details.innerHTML='<summary><span><b>'+t('Program, sparade pass och verktyg','Programs, saved workouts and tools')+'</b><small>'+t('Öppna när du vill planera eller se historik','Open when you want to plan or view history')+'</small></span><span class="v77-chevron">⌄</span></summary><div class="v77-tools-content"></div>';(workout||nav)?.insertAdjacentElement('afterend',details)}
    const content=$('.v77-tools-content',details),secondary=[...page.children].filter(element=>element!==nav&&element!==workout&&element!==details&&(element.id==='trainingHubV37'||element.id==='v57FolderLaunch'||element.id==='v57Training'||element.classList.contains('s63-launch')));
    secondary.forEach(element=>content.append(element));
    addTechniqueButtons();
  }finally{organizing=false}
}
window.EvolvDomUpdates?.onUpdate(()=>{organizeTraining();addTargetButton()});
window.EvolvNavigation?.onAfter(id=>requestAnimationFrame(()=>{if(id==='training')organizeTraining();if(id==='nutrition')addTargetButton()}));
if($('#training.active'))requestAnimationFrame(organizeTraining);if($('#nutrition.active'))requestAnimationFrame(addTargetButton);

const style=document.createElement('style');style.textContent=`
.v30-nutrition.v77-target-dashboard{flex-wrap:wrap}.v77-target-row{flex:0 0 100%;display:flex;align-items:center;justify-content:space-between;gap:12px;padding-bottom:13px;margin-bottom:2px;border-bottom:1px solid color-mix(in srgb,var(--line) 76%,transparent)}.v77-target-row>div{min-width:0;display:grid;gap:3px}.v77-target-row .eyebrow{font-size:10px}.v77-target-value{font-size:17px;line-height:1.1;color:var(--text)}.v77-target-button{min-width:116px;min-height:44px;display:inline-flex;align-items:center;justify-content:center;gap:7px;flex:0 0 auto;padding:0 13px;border:1px solid color-mix(in srgb,var(--glow) 34%,var(--line));border-radius:12px;background:color-mix(in srgb,var(--glow) 11%,var(--raised));color:var(--glow);font-size:13px;font-weight:850;box-shadow:none}.v77-target-button>span:first-child{font-size:16px}.v77-target-button:active{transform:scale(.97)}.v77-target-field{display:block;margin-top:18px;color:var(--muted);font-size:14px}.v77-target-field>div{display:grid;grid-template-columns:1fr auto;align-items:center;margin-top:7px;border:1px solid var(--line);border-radius:12px;background:var(--raised);overflow:hidden}.v77-target-field input{margin:0!important;border:0!important;background:transparent!important;color:var(--text)!important;font-size:20px!important;font-weight:900}.v77-target-field b{padding-right:14px;color:var(--muted)}.v77-error{min-height:20px;margin-top:8px;color:var(--red);font-size:13px}
#training>.card:has(.v30-workout-name){margin-top:12px}.v77-training-tools{margin-top:12px;border:1px solid var(--line);border-radius:16px;background:var(--surface);overflow:hidden}.v77-training-tools>summary{min-height:64px;padding:12px 14px;display:flex;align-items:center;justify-content:space-between;gap:12px;cursor:pointer;list-style:none}.v77-training-tools>summary::-webkit-details-marker{display:none}.v77-training-tools summary b,.v77-training-tools summary small{display:block}.v77-training-tools summary small{margin-top:4px;color:var(--muted);font-size:12px}.v77-chevron{font-size:20px;color:var(--glow);transition:transform .2s}.v77-training-tools[open] .v77-chevron{transform:rotate(180deg)}.v77-tools-content{padding:0 12px 12px}.v77-tools-content>#trainingHubV37 .v37-summary{margin-top:4px}.v77-tools-content>.s63-launch,.v77-tools-content>.card,.v77-tools-content>#trainingHubV37 .card{margin-top:10px}.v77-tools-content>#v57FolderLaunch{width:100%;margin-top:10px}
.v77-splits-visible{margin-top:12px}.v77-splits-visible .v37-templates{grid-template-columns:repeat(2,minmax(0,1fr))}.v77-splits-visible .v37-templates button{min-height:88px}
.v30-exercise{margin-top:12px;padding:14px!important;border:1px solid var(--line)!important;border-radius:15px;background:color-mix(in srgb,var(--raised) 45%,transparent)}.v30-exercise>.section-head{display:grid;grid-template-columns:minmax(0,1fr) auto auto auto;gap:5px}.v77-technique{display:inline-flex;align-items:center;justify-content:center;min-height:40px;padding:0 10px;border:1px solid color-mix(in srgb,var(--blue) 38%,var(--line));border-radius:10px;background:color-mix(in srgb,var(--blue) 11%,var(--surface));color:var(--glow);font-weight:800;text-decoration:none}.v77-technique span{margin-right:5px}.v77-warmup{background:color-mix(in srgb,var(--amber) 8%,transparent);border-radius:11px;padding:3px}.v77-warmup .v30-check span{color:var(--amber);font-weight:900}.v77-remove-warmup{min-height:48px;border:1px solid color-mix(in srgb,var(--amber) 38%,var(--line));border-radius:11px;background:color-mix(in srgb,var(--amber) 10%,var(--raised));color:var(--amber);font-size:10px;font-weight:900}.v30-number input{color:var(--text)!important;-webkit-text-fill-color:var(--text)!important;opacity:1}body[data-mode="light"] .v30-number input{color:#101820!important;-webkit-text-fill-color:#101820!important}body:not([data-mode="light"]) .v30-number input{color:#f7fbff!important;-webkit-text-fill-color:#f7fbff!important}
@media(max-width:420px){.v30-exercise>.section-head{grid-template-columns:1fr auto}.v30-exercise>.section-head>div{grid-column:1/-1}.v77-technique{grid-column:1/-1}.v77-tools-content{padding:0 8px 8px}.v77-target-button{min-width:108px;padding:0 11px}.v77-target-value{font-size:16px}}
`;document.head.append(style);
})();
