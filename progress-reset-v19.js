(function(){
  const style=document.createElement('style');
  style.textContent=`
    #progressHelper .v19-focus-card{margin-top:12px}
    .v19-focus-tabs{display:flex;gap:7px;overflow:auto;padding:2px 0 5px;margin-top:10px}
    .v19-focus-tabs button{flex:0 0 auto;min-height:44px;border:1px solid var(--line);border-radius:12px;background:var(--raised);color:var(--muted);padding:9px 11px;font-size:12px;font-weight:850;cursor:pointer}
    .v19-focus-tabs button.active{border-color:var(--blue);background:color-mix(in srgb,var(--blue) 16%,var(--raised));color:var(--text)}
    .v19-progress-value{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:16px}.v19-progress-value>div>b{display:block;font-size:27px;line-height:1.1}.v19-progress-value small{color:var(--muted);display:block;margin-top:5px}
    .v19-delta{flex:0 0 auto;border-radius:999px;padding:7px 10px;font-size:13px;font-weight:950}.v19-delta.up{background:color-mix(in srgb,var(--green) 17%,var(--raised));color:var(--green)}.v19-delta.down{background:color-mix(in srgb,var(--amber) 17%,var(--raised));color:var(--amber)}.v19-delta.none{background:var(--raised);color:var(--muted)}
    .v19-overview{display:grid;grid-template-columns:repeat(2,1fr);gap:8px;margin-top:12px}.v19-overview>div{padding:11px;border-radius:11px;background:var(--raised)}.v19-overview span{display:block;color:var(--muted);font-size:11px}.v19-overview b{display:block;font-size:15px;margin-top:5px}
    .v19-baseline{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:12px;padding:12px;border:1px solid var(--line);border-radius:12px;background:var(--raised)}.v19-baseline b{font-size:18px}.v19-baseline small{display:block;color:var(--muted);margin-top:3px}
  `;document.head.appendChild(style);
  const clone=value=>JSON.parse(JSON.stringify(value));
  const num=value=>Number(value)||0;
  const dateLabel=()=>new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10);
  const save=()=>{localStorage.setItem('evolvDemo',JSON.stringify(state));try{if(state.profileId){const profiles=JSON.parse(localStorage.getItem('evolvProfiles')||'{}');profiles[state.profileId]=clone(state);localStorage.setItem('evolvProfiles',JSON.stringify(profiles))}}catch(e){}};
  const signed=(value,unit,decimals=1)=>{if(value===null||!Number.isFinite(value))return null;if(Math.abs(value)<Math.pow(10,-decimals)/2)return'No change yet';return(value>0?'+':'−')+Math.abs(value).toFixed(decimals)+(unit?' '+unit:'')};
  const deltaClass=value=>value===null||Math.abs(value)<.0001?'none':value>0?'up':'down';

  const baseCalculate=window.calculateMaintenance;
  window.calculateMaintenance=function(){
    const input=document.getElementById('weight'),weight=num(input?.value);baseCalculate();
    if(!weight||!num(state.maintenance))return;
    if(!num(state.startWeight))state.startWeight=weight;
    state.weightHistory=Array.isArray(state.weightHistory)?state.weightHistory:[];
    if(!state.weightHistory.length)state.weightHistory.push([dateLabel(),weight,'Starting weight']);
    save();
  };
  if(!num(state.startWeight)&&Array.isArray(state.weightHistory)&&state.weightHistory.length)state.startWeight=num(state.weightHistory[0][1]);
  if(!num(state.startWeight)&&!(state.weightHistory||[]).length&&num(state.weight)){state.startWeight=num(state.weight);state.weightHistory=[[dateLabel(),state.startWeight,'Starting weight']];save()}

  const baseCheckin=window.saveCheckin;
  if(baseCheckin)window.saveCheckin=function(){baseCheckin();if(state.checkin){state.checkinHistory=Array.isArray(state.checkinHistory)?state.checkinHistory:[];state.checkinHistory.push(clone(state.checkin));state.checkinHistory=state.checkinHistory.slice(-30);save()}};

  window.resetWholeProfile=async function(){
    if(!confirm('Start over? This deletes all saved local meals, workouts, photos and settings from this profile.'))return;
    const profileId=state.profileId||'default';
    try{await window.EvolvPhotoStore?.clearProfile(profileId)}catch(error){if(typeof window.toast==='function')window.toast('Photo storage could not be cleared. Your profile data was not reset.');return}
    try{const profiles=JSON.parse(localStorage.getItem('evolvProfiles')||'{}');if(state.profileId)delete profiles[state.profileId];localStorage.setItem('evolvProfiles',JSON.stringify(profiles));localStorage.removeItem('evolvActiveProfile')}catch(e){}
    localStorage.removeItem('evolvDemo');localStorage.setItem('evolvResetToLogin','1');location.reload();
  };

  function weightData(){
    const weights=Array.isArray(state.weightHistory)?state.weightHistory:[],start=num(state.startWeight)||(weights.length?num(weights[0][1]):0),latest=weights.length?num(weights.at(-1)[1]):start;
    return{label:'My weight',value:latest?latest.toFixed(1)+' kg':'No weight yet',delta:start&&latest?latest-start:null,unit:'kg',detail:start?'Starting weight: '+start.toFixed(1)+' kg':'Your starting weight will be saved during onboarding.',action:latest?'Add a new weigh-in to update the change from your starting weight.':'Log your weight to create a baseline.'};
  }
  function strengthData(){
    const logs=state.workoutLogs||[];if(logs.length<2)return{label:'My strength',value:'Not enough data yet',delta:null,unit:'%',detail:'Two comparable workouts are needed.',action:'Finish the same exercise in another workout.'};
    const latest=logs[0],previous=logs.slice(1).find(log=>(latest.exercises||[]).some(ex=>(log.exercises||[]).some(old=>(old.name||'').toLowerCase()===(ex.name||'').toLowerCase())));if(!previous)return{label:'My strength',value:'Not enough data yet',delta:null,unit:'%',detail:'No matching exercise was found in an earlier workout.',action:'Repeat one of your logged exercises.'};
    const changes=[];(latest.exercises||[]).forEach(ex=>{const old=(previous.exercises||[]).find(x=>(x.name||'').toLowerCase()===(ex.name||'').toLowerCase()),a=Math.max(0,...(ex.sets||[]).map(x=>num(x.kg))),b=Math.max(0,...(old?.sets||[]).map(x=>num(x.kg)));if(a&&b)changes.push((a-b)/b*100)});const delta=changes.length?changes.reduce((a,b)=>a+b,0)/changes.length:null;
    return{label:'My strength',value:changes.length+' exercise'+(changes.length===1?'':'s')+' compared',delta,unit:'%',detail:'Compared with your last workout containing the same exercise.',action:delta!==null&&delta>0?'Keep the increase controlled and repeatable.':'Log another comparable session before changing the plan.'};
  }
  function foodData(){
    const groups={};(state.meals||[]).forEach(meal=>{if(!meal.date)return;groups[meal.date]=(groups[meal.date]||0)+num(meal.cal)});const days=Object.keys(groups);if(days.length<2)return{label:'My food',value:days.length?groups[days.at(-1)].toLocaleString()+' kcal':'Not enough data yet',delta:null,unit:'kcal',detail:'Two dated food-log days are needed.',action:'Keep logging meals for another day.'};const current=groups[days.at(-1)],previous=groups[days.at(-2)];return{label:'My food',value:current.toLocaleString()+' kcal',delta:current-previous,unit:'kcal',decimals:0,detail:'Compared with your previous logged day.',action:'Use the full-day total as context, not a reason to chase perfect numbers.'};
  }
  function recoveryData(){
    const history=state.checkinHistory||[];if(history.length<2)return{label:'My recovery',value:state.checkin?.sleep?num(state.checkin.sleep).toFixed(1)+' h sleep':'Not enough data yet',delta:null,unit:'h',detail:'Two daily check-ins are needed.',action:'Add another sleep and readiness check-in.'};const current=num(history.at(-1).sleep),previous=num(history.at(-2).sleep);return{label:'My recovery',value:current.toFixed(1)+' h sleep',delta:current-previous,unit:'h',detail:'Sleep compared with your previous check-in.',action:'Combine the sleep change with how you feel before adjusting training.'};
  }
  function focusData(key){return{weight:weightData,strength:strengthData,food:foodData,recovery:recoveryData}[key]()}
  function deltaText(data){return data.delta===null?'Not enough data':signed(data.delta,data.unit,data.decimals??1)}
  window.renderProgressControls=function(){
    const page=document.getElementById('progress');if(!page)return;let panel=document.getElementById('progressHelper');if(!panel){panel=document.createElement('div');panel.id='progressHelper';page.querySelector('h1')?.insertAdjacentElement('afterend',panel)}
    const key=window.progressFocusV19||'weight',data=focusData(key),display=deltaText(data);
    panel.innerHTML='<div class="card v19-focus-card"><div class="eyebrow">Your progress</div><h2 style="margin-top:7px">Choose what to compare</h2><div class="v19-focus-tabs">'+[['weight','⚖ My weight'],['strength','↗ My strength'],['food','◌ My food'],['recovery','☾ My recovery']].map(x=>'<button class="'+(key===x[0]?'active':'')+'" onclick="setProgressFocusV19(\''+x[0]+'\')">'+x[1]+'</button>').join('')+'</div><div class="v19-progress-value"><div><span class="muted">'+data.label+'</span><b>'+data.value+'</b><small>'+data.detail+'</small></div><span class="v19-delta '+deltaClass(data.delta)+'">'+display+'</span></div><div class="insight" style="margin-top:12px"><b>Next step:</b> '+data.action+'</div></div>';
  };
  window.setProgressFocusV19=function(key){window.progressFocusV19=key;renderProgressControls()};
  window.setProgressFocus=window.setProgressFocusV19;
  function renderProgressSummary(){
    const page=document.getElementById('progress');if(!page)return;page.classList.add('v16-progress');document.getElementById('realProgressFoundation')?.remove();const weights=weightData(),strength=strengthData(),food=foodData(),recovery=recoveryData(),logs=state.workoutLogs||[],meals=state.meals||[],entries=state.weightHistory||[];
    const box=document.createElement('div');box.id='realProgressFoundation';box.className='card';box.innerHTML='<div class="eyebrow">Saved progress</div><h2 style="margin-top:7px">Only changes from your data</h2><div class="v19-overview">'+[[weights,'Weight'],[strength,'Strength'],[food,'Food'],[recovery,'Recovery']].map(([x,label])=>'<div><span>'+label+'</span><b>'+deltaText(x)+'</b></div>').join('')+'</div><div class="v19-baseline"><div><span class="muted">My weight</span><b>'+weights.value+'</b><small>'+weights.detail+'</small></div><button class="button secondary" onclick="openChart()">Update</button></div><div class="data-line"><div><b>'+logs.length+'</b><span>workouts</span></div><div><b>'+meals.length+'</b><span>food entries</span></div><div><b>'+entries.length+'</b><span>weigh-ins</span></div></div>';
    page.querySelector('.range')?.insertAdjacentElement('afterend',box);
  }
  const baseAddWeightV19=window.addWeightEntry;
  window.addWeightEntry=function(){const before=(state.weightHistory||[]).length;baseAddWeightV19();if((state.weightHistory||[]).length>before){renderProgressControls();renderProgressSummary();save()}};
  if(localStorage.getItem('evolvResetToLogin')==='1'||!state.setupDone){localStorage.removeItem('evolvResetToLogin');showStep('loginStep');go('auth')}
})();
