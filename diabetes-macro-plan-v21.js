(function(){
if(!(typeof window!=='undefined'&&window.evolvFeature&&window.evolvFeature('diabetes')))return; // v180: diabetes feature paused (EVOLV_CONFIG.features.diabetes=false). Code kept, not deleted.
  const save=()=>{localStorage.setItem('evolvDemo',JSON.stringify(state));try{if(state.profileId){const profiles=JSON.parse(localStorage.getItem('evolvProfiles')||'{}');profiles[state.profileId]=JSON.parse(JSON.stringify(state));localStorage.setItem('evolvProfiles',JSON.stringify(profiles))}}catch(e){}};
  const n=value=>Math.max(0,Math.round(Number(value)||0));
  const isDiabetes=text=>/diabet|type\s*1|type\s*2|typ\s*1|typ\s*2/i.test(text||'');
  const defaults=()=>{
    const calories=n(state.target||state.maintenance),protein=n(state.proteinTarget);
    const carbs=n(state.carbsTarget||(calories?calories*.40/4:0));
    const fat=n(state.fatTarget||(calories?Math.max((calories-protein*4-carbs*4)/9,calories*.20/9):0));
    return{calories,protein,carbs,fat,fibre:n(state.fibreTarget||30)};
  };

  window.saveHealthProfileV20=function(){
    if(!document.getElementById('healthConsent').checked){toast('Consent is required before sensitive health details are saved.');return}
    const previous=state.healthProfile||{},conditions=document.getElementById('conditions').value.trim(),medications=document.getElementById('medications').value.trim();
    state.healthProfile={...previous,conditions,medications,consent:true};save();document.getElementById('healthModal')?.remove();
    if(isDiabetes(conditions))openDiabetesDietOffer();else{renderMedicalDietV20();toast('Health profile saved locally.')}
  };

  window.openDiabetesDietOffer=function(){
    const d=defaults();let m=document.getElementById('diabetesOfferV20');if(!m){m=document.createElement('div');m.id='diabetesOfferV20';m.className='modal-wrap';document.body.append(m)}
    m.innerHTML='<div class="modal recipe-modal"><div class="handle"></div><div class="eyebrow">Diabetes-aware targets</div><h2 style="margin-top:7px">Review your daily macro plan</h2><p class="muted">Calories and protein still come from your body, goal and activity profile. EVOLV suggests a reviewable carbohydrate distribution—it does not prescribe a diabetes diet or change medicine.</p>'+
      (!d.calories?'<p class="v21-alert">Calculate your starting maintenance first so EVOLV does not invent targets.</p>':'<div class="v21-target-grid"><label>Calories<input id="v21Calories" type="number" value="'+d.calories+'"><span>kcal/day</span></label><label>Protein<input id="v21Protein" type="number" value="'+d.protein+'"><span>g/day</span></label><label>Carbohydrates<input id="v21Carbs" type="number" value="'+d.carbs+'"><span>g/day</span></label><label>Fat<input id="v21Fat" type="number" value="'+d.fat+'"><span>g/day</span></label><label>Fibre<input id="v21Fibre" type="number" value="'+d.fibre+'"><span>g/day</span></label></div>')+
      '<p class="v20-safety">Check major dietary changes with your diabetes team or dietitian, especially if you use insulin or medication that can cause low blood sugar.</p><div class="v20-health-choice">'+(d.calories?'<button class="button" onclick="applyDiabetesMacroPlanV21()">Apply these targets</button>':'<button class="button" onclick="document.getElementById(\'diabetesOfferV20\').remove();resetOnboarding()">Calculate my starting plan</button>')+'<button class="button secondary" onclick="setDiabetesDietV20(false)">Keep standard targets</button></div></div>';m.classList.add('open');
  };

  window.applyDiabetesMacroPlanV21=function(){
    const calories=n(document.getElementById('v21Calories')?.value),protein=n(document.getElementById('v21Protein')?.value),carbs=n(document.getElementById('v21Carbs')?.value),fat=n(document.getElementById('v21Fat')?.value),fibre=n(document.getElementById('v21Fibre')?.value);
    if(!calories||!protein||!carbs||!fat){toast('Fill in calories, protein, carbohydrates and fat.');return}
    state.healthProfile=state.healthProfile||{};state.healthProfile.dietSupport='diabetes-aware';state.healthProfile.macroPlanAppliedAt=new Date().toISOString();
    state.target=calories;state.proteinTarget=protein;state.carbsTarget=carbs;state.carbTarget=carbs;state.fatTarget=fat;state.fibreTarget=fibre;save();
    document.getElementById('diabetesOfferV20')?.remove();sync();renderMedicalDietV20();toast('Your nutrition targets are updated.');go('nutrition');
  };

  window.setDiabetesDietV20=function(enabled){
    state.healthProfile=state.healthProfile||{};state.healthProfile.dietSupport=enabled?'diabetes-aware':'standard';
    if(!enabled){delete state.carbsTarget;delete state.carbTarget;delete state.fatTarget;delete state.fibreTarget;delete state.healthProfile.macroPlanAppliedAt}
    save();document.getElementById('diabetesOfferV20')?.remove();sync();renderMedicalDietV20();toast(enabled?'Diabetes-aware support enabled. Review and apply your targets.':'Standard nutrition targets restored.');
  };

  window.renderMedicalDietV20=function(){
    document.getElementById('medicalDietV20')?.remove();if(state.healthProfile?.dietSupport!=='diabetes-aware')return;
    const page=document.getElementById('nutrition'),anchor=document.getElementById('nutritionTools')||page?.querySelector('.macro-row');if(!page||!anchor)return;
    const d=defaults(),applied=Boolean(state.healthProfile.macroPlanAppliedAt),card=document.createElement('div');card.id='medicalDietV20';card.className='card';
    card.innerHTML='<div class="eyebrow">Diabetes-aware support</div><h2 style="margin-top:7px">'+(applied?'Your reviewed daily targets':'Targets still need your approval')+'</h2>'+(applied?'<div class="v21-summary"><span><b>'+d.calories+'</b> kcal</span><span><b>'+d.protein+' g</b> protein</span><span><b>'+d.carbs+' g</b> carbs</span><span><b>'+d.fat+' g</b> fat</span><span><b>'+d.fibre+' g</b> fibre</span></div>':'<p class="muted">Open the target review to apply a plan. Nothing changes silently when a diagnosis is entered.</p>')+'<button class="text-btn" style="margin-top:10px" onclick="openDiabetesDietOffer()">'+(applied?'Edit targets →':'Review and apply targets →')+'</button>';
    anchor.insertAdjacentElement('afterend',card);renderMacroTargetsV21();
  };

  window.renderMacroTargetsV21=function(){
    document.querySelectorAll('.v21-inline-target').forEach(x=>x.remove());
    const add=(id,target)=>{const value=document.getElementById(id);if(!value||!target)return;const label=document.createElement('small');label.className='muted v21-inline-target';label.textContent=' / '+target+' g';value.insertAdjacentElement('afterend',label)};
    add('nProtein',n(state.proteinTarget));add('carbs',n(state.carbsTarget));add('fats',n(state.fatTarget));
  };

  const baseSync=window.sync;window.sync=function(){baseSync();const bar=(id,value,target)=>{const el=document.getElementById(id);if(el)el.style.width=target?Math.min((Number(value)||0)/target*100,100)+'%':'0%'};bar('carbBar',state.carbs,state.carbsTarget);bar('fatBar',state.fat,state.fatTarget);renderMacroTargetsV21()};
  const style=document.createElement('style');style.textContent='.v21-target-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:14px 0}.v21-target-grid label{position:relative;color:var(--muted);font-size:12px}.v21-target-grid input{margin:5px 0 2px!important;font-weight:800;font-size:17px}.v21-target-grid span{font-size:11px}.v21-alert{margin:13px 0;padding:11px;border-radius:11px;background:color-mix(in srgb,var(--amber) 12%,var(--raised));color:var(--text);font-size:13px}.v21-summary{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:11px}.v21-summary span{background:var(--raised);padding:9px;border-radius:10px;color:var(--muted);font-size:11px}.v21-summary b{display:block;color:var(--text);font-size:15px}.v21-inline-target{font-size:10px;margin-left:2px}@media(max-width:360px){.v21-target-grid{grid-template-columns:1fr}}';document.head.append(style);
  sync();renderMedicalDietV20();
})();
