(function(){
  const style=document.createElement('style');
  style.textContent=`
    #nutrition .ring{width:104px;height:104px}
    #nutrition .ring>div{width:84px;height:84px}
    #nutrition .ring b{font-size:17px!important;font-weight:900!important;line-height:1.05!important}
    #nutrition .ring div span{font-size:10px!important;font-weight:850!important;line-height:1.15!important}
    #trainingTools{padding:12px 14px}
    #trainingTools .eyebrow{margin-bottom:8px}
    #trainingTools .training-tool-grid{display:flex;gap:7px;overflow:auto}
    #trainingTools .training-tool-grid button{flex:0 0 auto;min-height:38px;padding:8px 10px;font-size:11px;border-radius:10px}
    .exercise-details{margin-top:11px}
    .exercise-details>summary{display:flex;align-items:center;justify-content:space-between;min-height:44px;padding:0 12px;border:1px solid var(--line);border-radius:11px;background:var(--raised);color:var(--glow);font-size:13px;font-weight:850;cursor:pointer;list-style:none}
    .exercise-details>summary::-webkit-details-marker{display:none}
    .exercise-details>summary:after{content:'⌄';font-size:18px}
    .exercise-details[open]>summary:after{content:'⌃'}
    .exercise-details[open]>summary{margin-bottom:10px}
    .effort-row{display:grid;grid-template-columns:repeat(3,1fr);gap:7px;padding-top:8px}
    .effort-choice{min-height:40px;border:1px solid var(--line);border-radius:10px;background:var(--surface);color:var(--muted);font-size:11px;font-weight:850;cursor:pointer}
    .effort-choice.on{background:color-mix(in srgb,var(--blue) 22%,var(--surface));border-color:var(--blue);color:var(--text)}
    #workoutFolderModal .folder-workout{padding:12px 0;border-bottom:1px solid var(--line)}
    #workoutFolderModal .folder-workout:last-child{border:0}
  `;
  document.head.appendChild(style);

  function effort(value,failure){
    const current=failure?0:Number(value??2);
    return '<details class="simple-advanced"><summary>Ansträngning (valfritt)</summary><p class="muted">Välj bara om du vill följa hur hårt setet var.</p><input class="effort-value" type="number" value="'+current+'" hidden><div class="effort-row"><button type="button" class="effort-choice '+(current===2?'on':'')+'" onclick="setEffort(this,2)">2 reps kvar</button><button type="button" class="effort-choice '+(current===1?'on':'')+'" onclick="setEffort(this,1)">1 rep kvar</button><button type="button" class="effort-choice '+(current===0?'on':'')+'" onclick="setEffort(this,0)">Failure</button></div></details>';
  }
  window.setEffort=function(button,value){
    const row=button.closest('.set-row');
    row.querySelector('.effort-value').value=value;
    row.dataset.failure=value===0?'1':'0';
    row.querySelectorAll('.effort-choice').forEach(x=>x.classList.toggle('on',x===button));
  };
  window.workoutSetHtml=function(s,n){
    const failed=Number(s.rir)===0||s.failure;
    return '<div class="set-row simple-set" data-failure="'+(failed?'1':'0')+'"><div class="simple-set-main"><label class="simple-done"><input type="checkbox" aria-label="Set '+n+' klart">Set '+n+'</label>'+simpleControl(s.kg||'',0,.5,'kg')+simpleControl(s.reps||'',1,1,'reps')+'</div>'+effort(s.rir,failed)+'</div>';
  };
  window.simpleControl=function(value,field,step,label){
    return '<div class="simple-field"><span>'+label+'</span><div class="simple-stepper"><button type="button" aria-label="Minska '+label+'" onclick="adjustSet(this,'+field+','+(-step)+')">‹</button><input aria-label="'+label+'" type="number" inputmode="decimal" value="'+value+'"><button type="button" aria-label="Öka '+label+'" onclick="adjustSet(this,'+field+','+step+')">›</button></div></div>';
  };
  window.workoutExerciseHtml=function(name){
    const prev=previousExercise(name);
    const prior=prev?prev.sets.map(s=>s.kg+' kg × '+s.reps).join(' · '):'Ingen tidigare loggning';
    const sets=prev?prev.sets.map(s=>({kg:s.kg,reps:s.reps,rir:s.rir,failure:s.failure})):Array.from({length:3},()=>({kg:'',reps:'',rir:'2'}));
    return '<div class="exercise" data-exercise="'+name+'"><div class="simple-exercise-head"><b>'+name+'</b><span class="chip">Idag</span></div><p class="muted simple-history">Förra gången: '+prior+'</p><details class="exercise-details"><summary>Öppna set · '+sets.length+' st</summary><p class="simple-goal">Fyll i vikt och reps. Bocka av när setet är klart.</p><div class="workout-sets">'+sets.map((s,i)=>workoutSetHtml(s,i+1)).join('')+'</div><div class="simple-set-actions"><button class="text-btn" onclick="addWorkoutSet(this)">+ Lägg till set</button><button class="text-btn" onclick="removeWorkoutSet(this)">Ta bort sista</button></div></details></div>';
  };

  function reorderNutrition(){
    const macro=document.querySelector('#nutrition .macro-row'),tools=document.getElementById('nutritionTools');
    if(macro&&tools&&macro.nextElementSibling!==tools)macro.insertAdjacentElement('afterend',tools);
  }
  const oldNutritionTools=window.renderNutritionTools;
  window.renderNutritionTools=function(){oldNutritionTools();reorderNutrition()};

  const oldTrainingTools=window.renderTrainingTools;
  window.renderTrainingTools=function(){
    oldTrainingTools();
    const box=document.getElementById('trainingTools');
    if(!box)return;
    box.innerHTML='<div class="eyebrow">Grow your training</div><div class="training-tool-grid"><button class="button secondary" onclick="openTool(\'program\')">✦ Program</button><button class="button secondary" onclick="openTool(\'pr\')">🏆 PR</button><button class="button secondary" onclick="openWorkoutFolder()">▣ Sparade pass</button></div>';
  };
  window.openWorkoutFolder=function(){
    let modal=document.getElementById('workoutFolderModal');
    if(!modal){modal=document.createElement('div');modal.id='workoutFolderModal';modal.className='modal-wrap';document.body.append(modal)}
    const saved=Array.isArray(state.savedWorkouts)?state.savedWorkouts:[];
    const history=Array.isArray(state.workoutLogs)?state.workoutLogs:[];
    const items=saved.length?saved.map((w,i)=>'<div class="folder-workout"><b>'+w.name+'</b><p class="muted">'+w.exercises.length+' övningar</p><button class="text-btn" onclick="loadSavedWorkout('+i+')">Öppna pass</button></div>').join(''):'<div class="empty">Inga sparade upplägg ännu.</div>';
    modal.innerHTML='<div class="modal"><div class="handle"></div><h2>Min träningsmapp</h2><p class="muted">Spara ett upplägg och öppna det igen nästa gång.</p><button class="button secondary" style="width:100%;margin-top:12px" onclick="saveCurrentWorkout()">Spara nuvarande upplägg</button><div class="card">'+items+'</div><p class="muted">Genomförda pass i loggboken: '+history.length+'</p><button class="text-btn" style="width:100%;margin-top:10px" onclick="document.getElementById(\'workoutFolderModal\').classList.remove(\'open\')">Stäng</button></div>';
    modal.classList.add('open');
  };
  window.saveCurrentWorkout=function(){
    const exercises=[...document.querySelectorAll('#exerciseList .exercise')].map(ex=>({name:ex.dataset.exercise||ex.querySelector('b').textContent,sets:[...ex.querySelectorAll('.set-row')].map(row=>{const v=[...row.querySelectorAll('input[type=number]')].map(x=>x.value);return{kg:v[0],reps:v[1],rir:v[2]}})}));
    if(!exercises.length){toast('Lägg till minst en övning först.');return}
    state.savedWorkouts=Array.isArray(state.savedWorkouts)?state.savedWorkouts:[];
    state.savedWorkouts.unshift({name:(document.getElementById('workoutTitle')?.textContent||'Sparat pass'),exercises});
    localStorage.setItem('evolvDemo',JSON.stringify(state));
    openWorkoutFolder();toast('Passet är sparat i din träningsmapp.');
  };
  window.loadSavedWorkout=function(index){
    const workout=state.savedWorkouts?.[index];if(!workout)return;
    document.getElementById('workoutTitle').textContent=workout.name;
    document.getElementById('exerciseList').innerHTML=workout.exercises.map(ex=>'<div class="exercise" data-exercise="'+ex.name+'"><div class="simple-exercise-head"><b>'+ex.name+'</b><span class="chip">Sparat</span></div><p class="muted simple-history">Öppnat från din träningsmapp</p><details class="exercise-details"><summary>Öppna set · '+ex.sets.length+' st</summary><p class="simple-goal">Justera vikt och reps för dagens pass.</p><div class="workout-sets">'+ex.sets.map((s,i)=>workoutSetHtml(s,i+1)).join('')+'</div><div class="simple-set-actions"><button class="text-btn" onclick="addWorkoutSet(this)">+ Lägg till set</button><button class="text-btn" onclick="removeWorkoutSet(this)">Ta bort sista</button></div></details></div>').join('');
    document.getElementById('workoutFolderModal').classList.remove('open');toast('Passet är öppnat.');
  };
  setTimeout(()=>{reorderNutrition();window.renderTrainingTools()},0);
})();
