(function(){
'use strict';
const q=id=>document.getElementById(id);
const save=()=>localStorage.setItem('evolvDemo',JSON.stringify(state));
const latestWeight=()=>{
  const history=Array.isArray(state.weightHistory)?state.weightHistory:[];
  return Number(history.at(-1)?.[1])||Number(state.weight)||Number(state.startWeight)||'';
};
function setValue(id,value){const el=q(id);if(el&&value!==undefined&&value!==null&&value!=='')el.value=String(value)}
function ensureCancel(){
  const step=q('maintenanceStep');
  if(!step||q('recalculateCancelV107'))return;
  const button=document.createElement('button');
  button.id='recalculateCancelV107';
  button.className='text-btn v107-cancel';
  button.type='button';
  button.textContent='‹ Tillbaka till profilen';
  button.onclick=()=>window.cancelRecalculatePlanV107();
  step.prepend(button);
}
function prefill(){
  const profile=state.trainingProfile||{};
  setValue('age',state.age);
  setValue('sex',state.sex);
  setValue('height',state.height);
  setValue('weight',latestWeight());
  setValue('goal',state.goal||profile.goal);
  setValue('activity',state.activity||profile.weeklySessions);
}
window.resetOnboarding=function(){
  ensureCancel();
  prefill();
  state.recalculatingPlan=true;
  save();
  showStep('maintenanceStep');
  go('auth');
  q('recalculateCancelV107')?.classList.add('show');
  q('maintenanceStep')?.scrollIntoView({block:'start'});
};
window.cancelRecalculatePlanV107=function(){
  state.recalculatingPlan=false;
  save();
  q('recalculateCancelV107')?.classList.remove('show');
  showStep('loginStep');
  go('profile');
};
const previousNext=window.nextOnboarding;
window.nextOnboarding=function(){q('recalculateCancelV107')?.classList.remove('show');return previousNext.apply(this,arguments)};
const previousCalculate=window.calculateMaintenance;
window.calculateMaintenance=function(){
  const before=q('resultStep')?.classList.contains('active');
  const result=previousCalculate.apply(this,arguments);
  const completed=!before&&q('resultStep')?.classList.contains('active');
  if(completed){
    state.age=Number(q('age')?.value)||null;
    state.sex=q('sex')?.value||state.sex||null;
    state.height=Number(q('height')?.value)||null;
    state.weight=Number(q('weight')?.value)||state.weight||null;
    state.activity=Number(q('activity')?.value)||null;
    state.goal=q('goal')?.value||state.goal||null;
    save();
  }
  return result;
};
window.finishOnboarding=function(){
  if(typeof captureTrainingProfile==='function')captureTrainingProfile();
  state.trainingProfile=state.trainingProfile||{};
  state.trainingProfile.goal=q('goal')?.value||state.goal||'maintain';
  state.recalculatingPlan=false;
  state.setupDone=true;
  const profileName=q('profileName');if(profileName)profileName.textContent=state.name||'Athlete';
  if(typeof sync==='function')sync();
  q('v2Dash')?.remove();
  if(typeof renderV2Dashboard==='function')renderV2Dashboard();
  q('recalculateCancelV107')?.classList.remove('show');
  showStep('loginStep');
  save();
  go('dashboard');
  toast(state.appLanguage==='sv'?'Ditt uppdaterade kcal-mål är klart.':'Your updated calorie target is ready.');
};
ensureCancel();
const css=document.createElement('style');
css.textContent='#recalculateCancelV107{display:none;min-height:44px;margin:0 0 10px;padding:8px 0;font-size:14px}#recalculateCancelV107.show{display:inline-flex;align-items:center}';
document.head.append(css);
window.EvolvRecalculatePlanV107={prefill};
})();
