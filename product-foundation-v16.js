(function(){
  const style=document.createElement('style');
  style.textContent=`
    .test-badge{display:inline-flex;align-items:center;gap:6px;border:1px solid var(--line);border-radius:20px;padding:5px 8px;color:var(--muted);font-size:11px;font-weight:800}
    .test-badge:before{content:'';width:7px;height:7px;border-radius:50%;background:var(--green)}
    #draftStatus{margin:8px 0 0;padding:8px 10px;border-radius:9px;background:color-mix(in srgb,var(--green) 10%,transparent);color:var(--green);font-size:12px}
    .real-shortcuts{display:flex;gap:7px;overflow:auto;margin-top:10px}
    .real-shortcuts button{white-space:nowrap;min-height:40px;border:1px solid var(--line);border-radius:10px;background:var(--raised);color:var(--text);padding:8px 10px;font-size:12px}
    .meal-action-row{display:flex;justify-content:flex-end;gap:4px;margin-top:4px}
    .meal-action-row button{font-size:11px}
    #progress.v16-progress>.card:not(#realProgressFoundation),#progress.v16-progress>.grid{display:none!important}
    #realProgressFoundation{display:block!important}
    .data-line{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:12px}
    .data-line>div{background:var(--raised);padding:11px;border-radius:11px}.data-line b{display:block;font-size:20px}.data-line span{font-size:11px;color:var(--muted)}
    .profile-choice{width:100%;display:flex;align-items:center;gap:10px;text-align:left;background:var(--raised);color:var(--text);border:1px solid var(--line);border-radius:11px;padding:11px;margin-top:8px}
    .profile-choice strong{flex:1}.profile-choice small{display:block;color:var(--muted);margin-top:2px}
  `;document.head.appendChild(style);
  const save=()=>localStorage.setItem('evolvDemo',JSON.stringify(state));
  const clone=x=>JSON.parse(JSON.stringify(x));
  const safe=v=>String(v||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const profileStore=()=>{try{return JSON.parse(localStorage.getItem('evolvProfiles')||'{}')}catch(e){return{}}};
  function saveProfileSnapshot(){if(!state.profileId)state.profileId='profile-'+Date.now();const profiles=profileStore();profiles[state.profileId]=clone(state);localStorage.setItem('evolvProfiles',JSON.stringify(profiles));localStorage.setItem('evolvActiveProfile',state.profileId);save()}
  saveProfileSnapshot();

  window.openProfileSwitcher=function(){
    saveProfileSnapshot();const profiles=profileStore();let m=document.getElementById('switchProfileModal');if(!m){m=document.createElement('div');m.id='switchProfileModal';m.className='modal-wrap';document.body.append(m)}
    m.innerHTML='<div class="modal"><div class="handle"></div><h2>Byt testprofil</h2><p class="muted">Varje profil behåller sin egen mat, vikt och träning på den här enheten.</p>'+Object.values(profiles).map(p=>'<button class="profile-choice" onclick="selectLocalProfile(\''+p.profileId+'\')"><span class="avatar" style="width:36px;height:36px">'+safe((p.name||'A')[0])+'</span><strong>'+safe(p.name||'Namnlös profil')+'<small>'+safe(p.experienceMode||'performance')+'</small></strong>'+(p.profileId===state.profileId?'✓':'')+'</button>').join('')+'<button class="button" style="width:100%;margin-top:12px" onclick="createNewProfile()">+ Skapa ny profil</button><button class="text-btn" style="width:100%;margin-top:10px" onclick="document.getElementById(\'switchProfileModal\').classList.remove(\'open\')">Stäng</button></div>';m.classList.add('open');
  };
  window.selectLocalProfile=function(id){const profile=profileStore()[id];if(!profile)return;state=clone(profile);save();localStorage.setItem('evolvActiveProfile',id);location.reload()};
  window.createNewProfile=function(){saveProfileSnapshot();state={profileId:'profile-'+Date.now(),cal:0,protein:0,carbs:0,fat:0,meals:[],workoutLogs:[],weightHistory:[],setupDone:false,maintenance:0,target:0,experienceMode:'performance'};saveProfileSnapshot();document.getElementById('switchProfileModal')?.remove();go('auth');showStep('loginStep');toast('Ny profil är redo.')};

  function readDraft(){
    const list=document.getElementById('exerciseList');if(!list)return null;
    const exercises=[...list.querySelectorAll('.exercise')].map(ex=>({name:ex.dataset.exercise||ex.querySelector('b')?.textContent||'Övning',sets:[...ex.querySelectorAll('.set-row')].map(row=>{const values=[...row.querySelectorAll('input[type=number]')].map(x=>x.value);return{kg:values[0]||'',reps:values[1]||'',rir:values[2]||'2',failure:row.dataset.failure==='1',completed:!!row.querySelector('input[type=checkbox]')?.checked}})}));
    return exercises.length?{updatedAt:new Date().toISOString(),title:document.getElementById('workoutTitle')?.textContent||'Pågående pass',exercises}:null;
  }
  function persistDraft(){if(!document.getElementById('training')?.classList.contains('active'))return;const draft=readDraft();if(!draft)return;state.workoutDraft=draft;saveProfileSnapshot();showDraftStatus()}
  function showDraftStatus(){let meta=document.getElementById('workoutMeta');if(!meta||document.getElementById('draftStatus'))return;meta.insertAdjacentHTML('afterend','<div id="draftStatus">Pågående pass sparas automatiskt på den här enheten.</div>')}
  function restoreDraft(){
    const draft=state.workoutDraft,list=document.getElementById('exerciseList');if(!draft||!list||!draft.exercises?.length){showDraftStatus();return}
    list.innerHTML=draft.exercises.map(ex=>workoutExerciseHtml(ex.name)).join('');
    [...list.querySelectorAll('.exercise')].forEach((node,i)=>{const saved=draft.exercises[i];const holder=node.querySelector('.workout-sets');holder.innerHTML=saved.sets.map((s,j)=>workoutSetHtml(s,j+1)).join('');[...holder.querySelectorAll('.set-row')].forEach((row,j)=>{const s=saved.sets[j];const check=row.querySelector('input[type=checkbox]');if(check)check.checked=!!s.completed});});
    document.getElementById('workoutTitle').textContent=draft.title||'Pågående pass';showDraftStatus();
  }
  const oldPrepare=window.prepareWorkoutSession;window.prepareWorkoutSession=function(){oldPrepare();restoreDraft()};
  const oldAdjust=window.adjustSet;window.adjustSet=function(){oldAdjust.apply(this,arguments);persistDraft()};
  const oldAddSet=window.addWorkoutSet;window.addWorkoutSet=function(){oldAddSet.apply(this,arguments);persistDraft()};
  const oldRemoveSet=window.removeWorkoutSet;window.removeWorkoutSet=function(){oldRemoveSet.apply(this,arguments);persistDraft()};
  const oldComplete=window.completeWorkout;window.completeWorkout=function(){const before=(state.workoutLogs||[]).length;oldComplete();if((state.workoutLogs||[]).length>before){state.workoutDraft=null;saveProfileSnapshot()}};
  document.addEventListener('input',e=>{if(e.target.closest('#training'))persistDraft()});document.addEventListener('change',e=>{if(e.target.closest('#training'))persistDraft()});

  function enhanceNutrition(){
    const meals=state.meals||[];document.querySelectorAll('#mealList .meal').forEach((row,i)=>{if(row.querySelector('.meal-action-row'))return;const actions=document.createElement('div');actions.className='meal-action-row';actions.innerHTML='<button class="text-btn" onclick="toggleFavouriteFood('+i+')">☆ Favorit</button><button class="text-btn" onclick="duplicateMeal('+i+')">Kopiera</button>';row.querySelector('.right')?.append(actions)});
    const quick=document.getElementById('quickFoodTools');if(!quick)return;const fav=state.foodFavourites||[],recent=meals.slice(-3).reverse();quick.innerHTML='<div class="eyebrow">Snabb loggning</div><h2 style="margin-top:7px">Favoriter och senaste</h2><div class="real-shortcuts">'+(fav.length?fav.map((x,i)=>'<button onclick="addStoredMeal(\'favourite\','+i+')">★ '+safe(x.n)+'</button>').join(''):'<span class="muted">Markera en måltid som favorit.</span>')+'</div><div class="real-shortcuts">'+(recent.length?recent.map((x,i)=>'<button onclick="addStoredMeal(\'recent\','+i+')">↻ '+safe(x.n)+'</button>').join(''):'<span class="muted">Dina senaste livsmedel visas här.</span>')+'</div>';
  }
  const oldRenderNutrition=window.renderNutritionExperience;window.renderNutritionExperience=function(){oldRenderNutrition();enhanceNutrition()};
  window.toggleFavouriteFood=function(i){const meal=(state.meals||[])[i];if(!meal)return;state.foodFavourites=state.foodFavourites||[];if(!state.foodFavourites.some(x=>x.n===meal.n))state.foodFavourites.unshift(clone(meal));saveProfileSnapshot();enhanceNutrition();toast('Sparad som favorit.')};
  window.duplicateMeal=function(i){const meal=(state.meals||[])[i];if(!meal)return;const copy={...clone(meal),date:new Date().toLocaleDateString('sv-SE')};state.meals.push(copy);state.cal+=Number(copy.cal||0);state.protein+=Number(copy.p||0);state.carbs+=Number(copy.c||0);state.fat+=Number(copy.f||0);sync();saveProfileSnapshot();renderNutritionExperience();toast('Måltiden kopierades.')};
  window.addStoredMeal=function(type,i){const source=type==='favourite'?(state.foodFavourites||[]):(state.meals||[]).slice(-3).reverse();const meal=source[i];if(!meal)return;state.meals.push({...clone(meal),date:new Date().toLocaleDateString('sv-SE')});state.cal+=Number(meal.cal||0);state.protein+=Number(meal.p||0);state.carbs+=Number(meal.c||0);state.fat+=Number(meal.f||0);sync();saveProfileSnapshot();renderNutritionExperience();toast('Tillagd i dagens kost.')};
  const oldAddFood=window.addFood;window.addFood=function(){const count=(state.meals||[]).length;oldAddFood();if((state.meals||[]).length>count)state.meals.at(-1).date=new Date().toLocaleDateString('sv-SE');saveProfileSnapshot();enhanceNutrition()};

  function renderRealProgress(){
    const page=document.getElementById('progress');if(!page)return;page.classList.add('v16-progress');document.getElementById('realProgressFoundation')?.remove();const logs=state.workoutLogs||[],meals=state.meals||[],weights=state.weightHistory||[];const last=weights.at(-1),change=weights.length>1?(Number(last[1])-Number(weights[0][1])).toFixed(1):null;const box=document.createElement('div');box.id='realProgressFoundation';box.className='card';box.innerHTML='<div style="display:flex;justify-content:space-between;align-items:center"><div><div class="eyebrow">Din sparade data</div><h2 style="margin-top:7px">Utveckling utan exempelvärden</h2></div><span class="test-badge">Testversion</span></div><div class="data-line"><div><b>'+logs.length+'</b><span>pass</span></div><div><b>'+meals.length+'</b><span>matposter</span></div><div><b>'+weights.length+'</b><span>invägningar</span></div></div><div class="card" style="margin-top:12px"><b>Vikttrend</b><p class="muted" style="margin-top:5px">'+(last?(last[1]+' kg senast'+(change!==null?' · '+change+' kg sedan första':' · fler invägningar behövs')):'Inte tillräckligt med data ännu.')+'</p><button class="text-btn" style="margin-top:7px" onclick="openChart()">Öppna viktloggen →</button></div><div class="card" style="margin-top:10px"><b>Nästa steg</b><p class="muted" style="margin-top:5px">'+(logs.length?'Jämför nästa pass med dina senast sparade set.':'Avsluta ditt första träningspass för att starta historiken.')+'</p></div>';page.querySelector('.range')?.insertAdjacentElement('afterend',box);
  }
  window.addEventListener('beforeunload',()=>{persistDraft();saveProfileSnapshot()});enhanceNutrition();
})();
