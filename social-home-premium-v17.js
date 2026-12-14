(function(){
  const style=document.createElement('style');
  style.textContent=`
    body[data-premium="false"] .tab[data-tab="coach"],body[data-premium="false"] #dashboard [onclick*="coach"],body[data-premium="false"] #addOnHub{display:none!important}
    #dashboard>div.card.hero{display:none!important}
    .v17-lock{display:inline-flex;align-items:center;border:1px solid color-mix(in srgb,var(--blue) 45%,var(--line));border-radius:999px;padding:3px 7px;color:var(--glow);font-size:9px;font-weight:900;text-transform:uppercase;letter-spacing:.06em}
    #homeMacroV17{padding:15px;background:linear-gradient(145deg,color-mix(in srgb,var(--blue) 10%,var(--surface)),var(--surface))}
    .v17-macro-layout{display:grid;grid-template-columns:112px 1fr;gap:15px;align-items:center}
    .v17-cal-ring,.v17-water-ring{position:relative;border-radius:50%;display:grid;place-items:center;background:conic-gradient(var(--blue) var(--progress),var(--line) 0)}
    .v17-cal-ring{width:108px;height:108px}.v17-water-ring{width:116px;height:116px;background:conic-gradient(#54b8db var(--progress),var(--line) 0)}
    .v17-cal-ring:before,.v17-water-ring:before{content:'';position:absolute;inset:9px;border-radius:50%;background:var(--surface)}
    .v17-ring-copy{position:relative;z-index:1;text-align:center}.v17-ring-copy b{display:block;font-size:22px;line-height:1;font-weight:950}.v17-ring-copy span{display:block;color:var(--muted);font-size:10px;font-weight:800;margin-top:4px}
    .v17-macro-stats{display:grid;gap:8px}.v17-macro-stat{display:grid;grid-template-columns:1fr auto;gap:8px;align-items:center}.v17-macro-stat b{font-size:13px}.v17-macro-stat span{font-size:11px;color:var(--muted)}
    .v17-mini-bar{grid-column:1/-1;height:5px;border-radius:9px;background:var(--line);overflow:hidden}.v17-mini-bar i{display:block;height:100%;border-radius:9px;background:var(--blue)}
    .v17-home-grid{display:grid;grid-template-columns:1.2fr .8fr;gap:10px;margin-top:10px}.v17-home-grid .card{margin:0}
    .v17-meal-list{display:grid;gap:8px;margin-top:12px}.v17-meal-row{display:grid;grid-template-columns:38px 1fr 44px;gap:10px;align-items:center;background:var(--raised);border-radius:12px;padding:9px 9px 9px 11px}.v17-meal-row strong{display:block;font-size:13px}.v17-meal-row small{display:block;color:var(--muted);font-size:10px;margin-top:2px}.v17-meal-add{width:42px;height:42px;border:1px solid var(--line);border-radius:11px;background:var(--surface);color:var(--glow);font-size:24px;cursor:pointer}
    .v17-water-wrap{text-align:center;display:grid;justify-items:center;gap:9px}.v17-water-button{border:0;padding:0;background:transparent;color:var(--text);cursor:pointer;touch-action:none;border-radius:50%}.v17-water-button:focus-visible{outline:3px solid color-mix(in srgb,var(--blue) 45%,transparent);outline-offset:4px}.v17-water-help{font-size:10px;line-height:1.35;color:var(--muted)}
    #friendsV17{padding:14px}.v17-streak-head{display:flex;align-items:center;justify-content:space-between;gap:12px}.v17-streak{display:flex;gap:9px;align-items:center}.v17-streak-icon{width:43px;height:43px;border-radius:13px;display:grid;place-items:center;background:color-mix(in srgb,#ff8736 18%,var(--raised));font-size:22px}.v17-streak b{display:block;font-size:18px}.v17-streak small{color:var(--muted);font-size:10px}.v17-leaders{display:grid;gap:7px;margin-top:12px}.v17-leader{display:grid;grid-template-columns:24px 34px 1fr auto;gap:9px;align-items:center;padding:8px;border-radius:10px;background:var(--raised)}.v17-leader .avatar{width:34px;height:34px;font-size:12px}.v17-leader b{font-size:12px}.v17-leader small{display:block;color:var(--muted);font-size:10px}.v17-rank{color:var(--muted);font-size:11px;text-align:center}
    .v17-modal-list{display:grid;gap:8px;margin:12px 0}.v17-friend-card{display:grid;grid-template-columns:42px 1fr auto;gap:10px;align-items:center;padding:10px;border-radius:12px;background:var(--raised)}.v17-friend-card .avatar{width:42px;height:42px}.v17-friend-card small{display:block;color:var(--muted);margin-top:3px}
    .v17-workout-actions{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.v17-workout-actions button{min-height:40px}.v17-edit-exercise{padding:11px;margin-top:9px;border-radius:12px;background:var(--raised)}.v17-edit-set{display:grid;grid-template-columns:28px 1fr 1fr;gap:7px;align-items:center;margin-top:7px}.v17-edit-set input{margin:0;min-width:0}.v17-edit-set span{font-size:11px;color:var(--muted)}
    .v17-reward{text-align:center}.v17-reward-icon{width:68px;height:68px;margin:4px auto 12px;border-radius:22px;display:grid;place-items:center;background:linear-gradient(145deg,#ffb335,#ff7137);font-size:32px;box-shadow:0 12px 36px rgba(255,126,48,.25)}
    @media(max-width:520px){.v17-home-grid{grid-template-columns:1fr}.v17-macro-layout{grid-template-columns:104px 1fr}.v17-cal-ring{width:100px;height:100px}}
  `;
  document.head.appendChild(style);

  const save=()=>localStorage.setItem('evolvDemo',JSON.stringify(state));
  const safe=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const clone=value=>JSON.parse(JSON.stringify(value));
  const today=()=>new Date().toLocaleDateString('sv-SE');
  const num=value=>Number(value)||0;
  const mode=()=>state.experienceMode||'performance';
  const isPremium=()=>!!state.premium;
  function syncProfileCopy(){
    save();
    try{if(state.profileId){const profiles=JSON.parse(localStorage.getItem('evolvProfiles')||'{}');profiles[state.profileId]=clone(state);localStorage.setItem('evolvProfiles',JSON.stringify(profiles))}}catch(e){}
  }
  function allActivityDates(){
    const dates=new Set(Array.isArray(state.activityDates)?state.activityDates:[]);
    (state.workoutLogs||[]).forEach(x=>{if(/^\d{4}-\d{2}-\d{2}$/.test(x.date||''))dates.add(x.date)});
    (state.meals||[]).forEach(x=>{if(/^\d{4}-\d{2}-\d{2}$/.test(x.date||''))dates.add(x.date)});
    (state.weightHistory||[]).forEach(x=>{if(/^\d{4}-\d{2}-\d{2}$/.test(x[0]||''))dates.add(x[0])});
    return [...dates].sort();
  }
  function markActivity(){state.activityDates=allActivityDates();if(!state.activityDates.includes(today()))state.activityDates.push(today());syncProfileCopy()}
  function streak(){
    const dates=new Set(allActivityDates()),cursor=new Date();let count=0;
    if(!dates.has(today()))cursor.setDate(cursor.getDate()-1);
    while(dates.has(cursor.toLocaleDateString('sv-SE'))){count++;cursor.setDate(cursor.getDate()-1)}
    return count;
  }
  function nutritionTargets(){
    const kcal=num(state.target)||num(state.maintenance),protein=num(state.proteinTarget),carbs=num(state.carbTarget)||(kcal?Math.round(kcal*.5/4):0),fat=num(state.fatTarget)||(kcal?Math.round(kcal*.25/9):0);
    return{kcal,protein,carbs,fat};
  }
  function pct(value,target){return target?Math.min(100,Math.max(0,value/target*100)):0}

  function applyPremiumUI(){
    document.body.dataset.premium=isPremium()?'true':'false';
    const coachTab=document.querySelector('.tab[data-tab="coach"]');
    if(coachTab)coachTab.title=isPremium()?'AI Coach':'Premium feature';
    document.querySelectorAll('[onclick*="openFoodPhoto"],[onclick*="openPantryAI"]').forEach(button=>{
      if(!isPremium()&&!button.querySelector('.v17-lock'))button.insertAdjacentHTML('beforeend',' <span class="v17-lock">Premium</span>');
      if(isPremium())button.querySelector('.v17-lock')?.remove();
    });
  }
  window.showPremiumGate=function(feature){
    let modal=document.getElementById('premiumGateV17');if(!modal){modal=document.createElement('div');modal.id='premiumGateV17';modal.className='modal-wrap';document.body.append(modal)}
    modal.innerHTML='<div class="modal"><div class="handle"></div><div class="eyebrow">EVOLV Premium</div><h2 style="margin-top:7px">'+safe(feature)+' is a Premium feature</h2><p class="muted">Upgrade to unlock the AI Coach, meal-photo estimates and Cook from my fridge.</p><button class="button" style="width:100%;margin-top:14px" onclick="document.getElementById(\'premiumGateV17\').classList.remove(\'open\');openPremium()">View Premium</button><button class="text-btn" style="width:100%;margin-top:9px" onclick="document.getElementById(\'premiumGateV17\').classList.remove(\'open\')">Not now</button></div>';
    modal.classList.add('open');
  };
  const basePremium=window.startPremium;
  window.startPremium=function(plan){basePremium(plan);syncProfileCopy();applyPremiumUI();renderHomeV17();toast('Premium is active in this test profile.')};
  const baseFoodPhoto=window.openFoodPhoto;
  window.openFoodPhoto=function(){if(!isPremium())return showPremiumGate('Meal photo');return baseFoodPhoto()};
  const basePantry=window.openPantryAI;
  window.openPantryAI=function(){if(!isPremium())return showPremiumGate('Cook from my fridge');return basePantry()};

  function mealSummary(label){
    const list=(state.meals||[]).filter(x=>(x.m||'Snack').toLowerCase()===label.toLowerCase());
    return{count:list.length,kcal:list.reduce((sum,x)=>sum+num(x.cal),0)};
  }
  window.openMealSlot=function(label){showFoodModal();setTimeout(()=>{const select=document.getElementById('foodMeal');if(select)select.value=label},0)};
  function homeMacroCard(){
    const target=nutritionTargets(),cal=num(state.cal),protein=num(state.protein),carbs=num(state.carbs),fat=num(state.fat);
    return '<div id="homeMacroV17" class="card"><div class="v17-macro-layout"><div class="v17-cal-ring" style="--progress:'+pct(cal,target.kcal)+'%"><div class="v17-ring-copy"><b>'+cal.toLocaleString()+'</b><span>'+(target.kcal?'of '+target.kcal.toLocaleString()+' kcal':'set a kcal goal')+'</span></div></div><div class="v17-macro-stats">'+[['Protein',protein,target.protein],['Carbs',carbs,target.carbs],['Fat',fat,target.fat]].map(x=>'<div class="v17-macro-stat"><b>'+x[0]+'</b><span>'+x[1]+' g'+(x[2]?' / '+x[2]+' g':'')+'</span><div class="v17-mini-bar"><i style="width:'+pct(x[1],x[2])+'%"></i></div></div>').join('')+'</div></div></div>';
  }
  function homeTrackingCard(){
    const water=num(state.waterMl),goal=num(state.waterGoal)||2000,labels=[['Breakfast','☀'],['Lunch','◐'],['Dinner','◑'],['Snack','✦']];
    return '<div id="homeTrackingV17" class="v17-home-grid"><div class="card"><div class="eyebrow">Today’s meals</div><h2 style="margin-top:7px">Log where it belongs</h2><div class="v17-meal-list">'+labels.map(([label,icon])=>{const summary=mealSummary(label);return '<div class="v17-meal-row"><span class="meal-icon">'+icon+'</span><div><strong>'+label+'</strong><small>'+(summary.count?summary.count+' logged · '+summary.kcal+' kcal':'Nothing logged yet')+'</small></div><button class="v17-meal-add" aria-label="Add '+label+'" onclick="openMealSlot(\''+label+'\')">+</button></div>'}).join('')+'</div></div><div class="card"><div class="eyebrow">Water</div><div class="v17-water-wrap"><button id="waterButtonV17" class="v17-water-button" aria-label="Add 0.5 litres of water"><div class="v17-water-ring" style="--progress:'+pct(water,goal)+'%"><div class="v17-ring-copy"><b>'+(water/1000).toFixed(1)+' L</b><span>of '+(goal/1000).toFixed(1)+' L</span></div></div></button><b>'+(water>=goal?'Goal reached ✓':'Tap to add water')+'</b><p class="v17-water-help">Tap: +0.5 L<br>Hold: +1.0 L</p></div></div></div>';
  }
  function leaderboardRows(limit){
    const own={name:state.name||'You',streak:streak(),days:allActivityDates().length,self:true};
    return [own,...(state.friends||[])].sort((a,b)=>num(b.streak)-num(a.streak)||num(b.days)-num(a.days)).slice(0,limit).map((x,i)=>'<div class="v17-leader"><span class="v17-rank">'+(i+1)+'</span><span class="avatar">'+safe((x.name||'?').charAt(0).toUpperCase())+'</span><div><b>'+safe(x.name)+(x.self?' · You':'')+'</b><small>'+num(x.days)+' days logged</small></div><b>🔥 '+num(x.streak)+'</b></div>').join('');
  }
  function friendsCard(){
    const count=(state.friends||[]).length,current=streak(),days=allActivityDates().length;
    return '<div id="friendsV17" class="card"><div class="v17-streak-head"><div class="v17-streak"><span class="v17-streak-icon">🔥</span><div><b>'+(current?current+' day hot streak':'Start your streak')+'</b><small>'+days+' days logged</small></div></div><button class="button secondary" onclick="openFriends()">Friends · '+count+'</button></div><div class="v17-leaders">'+leaderboardRows(4)+'</div></div>';
  }
  function attachWaterControl(){
    const button=document.getElementById('waterButtonV17');if(!button)return;let timer=null,long=false;
    const start=e=>{e.preventDefault();long=false;clearTimeout(timer);timer=setTimeout(()=>{long=true;updateWaterV17(1000)},600)};
    const end=e=>{e.preventDefault();clearTimeout(timer);if(!long)updateWaterV17(500)};
    const cancel=()=>clearTimeout(timer);
    button.addEventListener('pointerdown',start);button.addEventListener('pointerup',end);button.addEventListener('pointercancel',cancel);
    button.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();updateWaterV17(500)}});
  }
  window.updateWaterV17=function(amount){const goal=num(state.waterGoal)||2000;state.waterGoal=goal;state.waterMl=Math.min(goal,num(state.waterMl)+amount);markActivity();renderHomeV17();if(state.waterMl>=goal)toast('Water goal reached — great work.');else toast('Added '+(amount/1000).toFixed(1)+' L water.')};
  window.renderHomeV17=function(){
    const dash=document.getElementById('dashboard');if(!dash)return;
    ['homeMacroV17','homeTrackingV17','friendsV17'].forEach(id=>document.getElementById(id)?.remove());
    const quick=document.getElementById('quickActionsHome'),top=dash.querySelector('.top');
    const macro=document.createRange().createContextualFragment(homeMacroCard());(quick||top).insertAdjacentElement(quick?'beforebegin':'afterend',macro.firstElementChild);
    const anchor=document.getElementById('quickActionsHome')||document.getElementById('homeMacroV17');anchor.insertAdjacentHTML('afterend',homeTrackingCard()+friendsCard());
    const headings=[...dash.querySelectorAll(':scope > .section-head')],oldToday=headings.find(x=>x.querySelector('h2')?.textContent.trim()==='Today');if(oldToday){oldToday.style.display='none';if(oldToday.nextElementSibling?.classList.contains('grid'))oldToday.nextElementSibling.style.display='none'}
    const pageTitle=dash.querySelector(':scope > h1'),dateLine=[...dash.querySelectorAll(':scope > p.muted')][0],macroCard=document.getElementById('homeMacroV17');if(pageTitle&&dateLine&&macroCard){dateLine.textContent=new Date().toLocaleDateString(undefined,{weekday:'long',day:'numeric',month:'long'});top.insertAdjacentElement('afterend',pageTitle);pageTitle.insertAdjacentElement('afterend',dateLine);dateLine.insertAdjacentElement('afterend',macroCard)}
    attachWaterControl();applyPremiumUI();
  };

  window.openFriends=function(){
    let modal=document.getElementById('friendsModalV17');if(!modal){modal=document.createElement('div');modal.id='friendsModalV17';modal.className='modal-wrap';document.body.append(modal)}
    const friends=state.friends||[];
    modal.innerHTML='<div class="modal"><div class="handle"></div><div class="eyebrow">Friends</div><h2 style="margin-top:7px">Your circle</h2><p class="muted">This test list is stored only on this device. Live profiles and automatic streak syncing need the future database.</p><div class="v17-modal-list">'+(friends.length?friends.map((x,i)=>'<div class="v17-friend-card"><span class="avatar">'+safe((x.name||'?').charAt(0).toUpperCase())+'</span><div><b>'+safe(x.name)+'</b><small>🔥 '+num(x.streak)+' day streak · '+num(x.days)+' days logged</small></div><button class="text-btn" onclick="viewFriend('+i+')">View</button></div>').join(''):'<div class="empty">No friends added yet.</div>')+'</div><button class="button" style="width:100%" onclick="openAddFriend()">+ Add test friend</button><button class="text-btn" style="width:100%;margin-top:9px" onclick="document.getElementById(\'friendsModalV17\').classList.remove(\'open\')">Close</button></div>';
    modal.classList.add('open');
  };
  window.openAddFriend=function(){
    let modal=document.getElementById('addFriendModalV17');if(!modal){modal=document.createElement('div');modal.id='addFriendModalV17';modal.className='modal-wrap';document.body.append(modal)}
    modal.innerHTML='<div class="modal"><div class="handle"></div><h2>Add a test friend</h2><p class="muted">Use this to test the friends layout before real accounts are connected.</p><input id="friendNameV17" placeholder="Friend’s name" maxlength="30"><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><input id="friendStreakV17" type="number" min="0" value="0" placeholder="Streak"><input id="friendDaysV17" type="number" min="0" value="0" placeholder="Days logged"></div><button class="button" style="width:100%;margin-top:10px" onclick="addFriendV17()">Add friend</button><button class="text-btn" style="width:100%;margin-top:9px" onclick="document.getElementById(\'addFriendModalV17\').classList.remove(\'open\')">Cancel</button></div>';modal.classList.add('open');
  };
  window.addFriendV17=function(){const name=document.getElementById('friendNameV17').value.trim();if(!name){toast('Enter a name first.');return}state.friends=state.friends||[];state.friends.push({name,streak:Math.max(0,num(document.getElementById('friendStreakV17').value)),days:Math.max(0,num(document.getElementById('friendDaysV17').value))});syncProfileCopy();document.getElementById('addFriendModalV17').remove();openFriends();renderHomeV17();toast('Friend added to the test leaderboard.')};
  window.viewFriend=function(index){const friend=(state.friends||[])[index];if(!friend)return;let modal=document.getElementById('viewFriendModalV17');if(!modal){modal=document.createElement('div');modal.id='viewFriendModalV17';modal.className='modal-wrap';document.body.append(modal)}modal.innerHTML='<div class="modal v17-reward"><div class="handle"></div><span class="avatar" style="width:70px;height:70px;margin:auto;font-size:25px">'+safe(friend.name.charAt(0).toUpperCase())+'</span><h2 style="margin-top:12px">'+safe(friend.name)+'</h2><p class="muted">🔥 '+num(friend.streak)+' day streak<br>'+num(friend.days)+' days logged</p><button class="button secondary" style="width:100%;margin-top:14px" onclick="removeFriendV17('+index+')">Remove friend</button><button class="text-btn" style="width:100%;margin-top:9px" onclick="document.getElementById(\'viewFriendModalV17\').classList.remove(\'open\')">Close</button></div>';modal.classList.add('open')};
  window.removeFriendV17=function(index){state.friends.splice(index,1);syncProfileCopy();document.getElementById('viewFriendModalV17')?.remove();openFriends();renderHomeV17();toast('Friend removed.')};

  window.openWorkoutFolder=function(){
    let modal=document.getElementById('workoutFolderModal');if(!modal){modal=document.createElement('div');modal.id='workoutFolderModal';modal.className='modal-wrap';document.body.append(modal)}
    const saved=Array.isArray(state.savedWorkouts)?state.savedWorkouts:[];
    const items=saved.length?saved.map((w,i)=>'<div class="folder-workout"><b>'+safe(w.name||'Saved workout')+'</b><p class="muted">'+(w.exercises||[]).length+' exercises · editable weights and reps</p><div class="v17-workout-actions"><button class="button secondary" onclick="loadSavedWorkout('+i+')">Open</button><button class="text-btn" onclick="editSavedWorkout('+i+')">Edit</button><button class="text-btn" onclick="deleteSavedWorkout('+i+')">Delete</button></div></div>').join(''):'<div class="empty">No saved workouts yet. Build a workout and save it here.</div>';
    modal.innerHTML='<div class="modal"><div class="handle"></div><div class="eyebrow">Workout folder</div><h2 style="margin-top:7px">Saved workouts</h2><p class="muted">Open a template in one tap or edit its planned weights and reps.</p><button class="button" style="width:100%;margin-top:12px" onclick="saveCurrentWorkout()">Save current workout</button><div class="card">'+items+'</div><button class="text-btn" style="width:100%;margin-top:10px" onclick="document.getElementById(\'workoutFolderModal\').classList.remove(\'open\')">Close</button></div>';modal.classList.add('open');
  };
  window.editSavedWorkout=function(index){
    const workout=(state.savedWorkouts||[])[index];if(!workout)return;let modal=document.getElementById('editWorkoutModalV17');if(!modal){modal=document.createElement('div');modal.id='editWorkoutModalV17';modal.className='modal-wrap';document.body.append(modal)}
    modal.innerHTML='<div class="modal"><div class="handle"></div><h2>Edit saved workout</h2><input id="editWorkoutNameV17" value="'+safe(workout.name||'Saved workout')+'" aria-label="Workout name"><div id="editWorkoutExercisesV17">'+(workout.exercises||[]).map((ex,i)=>'<div class="v17-edit-exercise" data-edit-ex><input class="v17-edit-name" value="'+safe(ex.name||'Exercise')+'" aria-label="Exercise '+(i+1)+' name">'+(ex.sets||[]).map((set,j)=>'<div class="v17-edit-set"><span>Set '+(j+1)+'</span><input class="v17-edit-kg" type="number" inputmode="decimal" value="'+safe(set.kg)+'" placeholder="kg" aria-label="Kilograms"><input class="v17-edit-reps" type="number" inputmode="numeric" value="'+safe(set.reps)+'" placeholder="reps" aria-label="Repetitions"></div>').join('')+'</div>').join('')+'</div><button class="button" style="width:100%;margin-top:12px" onclick="saveWorkoutChangesV17('+index+')">Save changes</button><button class="text-btn" style="width:100%;margin-top:9px" onclick="document.getElementById(\'editWorkoutModalV17\').classList.remove(\'open\')">Cancel</button></div>';modal.classList.add('open');
  };
  window.saveWorkoutChangesV17=function(index){const workout=(state.savedWorkouts||[])[index];if(!workout)return;workout.name=document.getElementById('editWorkoutNameV17').value.trim()||'Saved workout';workout.exercises=[...document.querySelectorAll('#editWorkoutExercisesV17 [data-edit-ex]')].map(ex=>({name:ex.querySelector('.v17-edit-name').value.trim()||'Exercise',sets:[...ex.querySelectorAll('.v17-edit-set')].map(row=>({kg:row.querySelector('.v17-edit-kg').value,reps:row.querySelector('.v17-edit-reps').value,rir:'2'}))}));syncProfileCopy();document.getElementById('editWorkoutModalV17').remove();openWorkoutFolder();toast('Saved workout updated.')};
  window.deleteSavedWorkout=function(index){state.savedWorkouts.splice(index,1);syncProfileCopy();openWorkoutFolder();toast('Saved workout deleted.')};
  const baseSaveCurrent=window.saveCurrentWorkout;
  window.saveCurrentWorkout=function(){const before=(state.savedWorkouts||[]).length;baseSaveCurrent();if((state.savedWorkouts||[]).length>before)syncProfileCopy()};

  function previousBest(exercise,logs){
    for(const log of logs){const match=(log.exercises||[]).find(x=>(x.name||'').toLowerCase()===(exercise.name||'').toLowerCase());if(match)return Math.max(0,...(match.sets||[]).map(x=>num(x.kg)))}return 0;
  }
  function reward(improvements){
    let modal=document.getElementById('progressRewardV17');if(!modal){modal=document.createElement('div');modal.id='progressRewardV17';modal.className='modal-wrap';document.body.append(modal)}
    modal.innerHTML='<div class="modal v17-reward"><div class="handle"></div><div class="v17-reward-icon">↗</div><div class="eyebrow">Progress detected</div><h2 style="margin-top:7px">You moved forward</h2><p class="muted">'+improvements.map(x=>safe(x.name)+': '+x.before+' → '+x.after+' kg').join('<br>')+'</p><p style="margin-top:12px">Strong work. EVOLV compared this workout with your latest logged result for the same exercise.</p><button class="button" style="width:100%;margin-top:14px" onclick="document.getElementById(\'progressRewardV17\').classList.remove(\'open\')">Nice — continue</button></div>';modal.classList.add('open');
  }
  const baseComplete=window.completeWorkout;
  window.completeWorkout=function(){
    const before=clone(state.workoutLogs||[]),count=before.length;baseComplete();
    if((state.workoutLogs||[]).length>count){markActivity();const latest=state.workoutLogs[0],improvements=[];(latest.exercises||[]).forEach(ex=>{const old=previousBest(ex,before),now=Math.max(0,...(ex.sets||[]).map(x=>num(x.kg)));if(old>0&&now>old)improvements.push({name:ex.name,before:old,after:now})});syncProfileCopy();if(improvements.length)setTimeout(()=>reward(improvements),450)}
  };
  const baseAddFood=window.addFood;
  window.addFood=function(){const before=JSON.stringify(state.meals||[]);baseAddFood();if(JSON.stringify(state.meals||[])!==before){markActivity();renderHomeV17()}};
  const baseDeleteMeal=window.deleteMeal;
  if(baseDeleteMeal)window.deleteMeal=function(){baseDeleteMeal.apply(this,arguments);syncProfileCopy();renderHomeV17()};
  const baseWeight=window.addWeightEntry;
  window.addWeightEntry=function(){const before=(state.weightHistory||[]).length;baseWeight();if((state.weightHistory||[]).length>before)markActivity()};

  applyPremiumUI();
  renderHomeV17();
})();
