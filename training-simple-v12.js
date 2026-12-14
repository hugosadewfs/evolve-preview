(function(){
  const style=document.createElement('style');
  style.textContent=`
    #training .exercise{padding:16px 0}
    .simple-exercise-head{display:flex;align-items:center;justify-content:space-between;gap:12px}
    .simple-exercise-head b{font-size:17px}
    .simple-history{margin-top:6px!important}
    .simple-goal{margin-top:8px;color:var(--muted);font-size:12px;line-height:1.4}
    .set-grid.set-row.simple-set{display:block!important;background:var(--raised);border:1px solid var(--line);border-radius:14px;padding:12px;margin-top:10px}
    .simple-set-main{display:grid;grid-template-columns:64px minmax(0,1fr) minmax(0,1fr);gap:10px;align-items:end}
    .simple-done{height:44px;display:flex;align-items:center;justify-content:center;gap:6px;background:var(--surface);border:1px solid var(--line);border-radius:10px;color:var(--text);font-size:12px;font-weight:800}
    .simple-done input{width:18px!important;height:18px!important;margin:0}
    .simple-field>span{display:block;margin:0 0 5px;text-align:center;color:var(--muted);font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:.06em}
    .simple-stepper{display:grid;grid-template-columns:36px minmax(38px,1fr) 36px;height:44px;border:1px solid var(--line);border-radius:10px;overflow:hidden;background:var(--surface)}
    .simple-stepper button{display:grid;place-items:center;border:0;background:var(--surface);color:var(--glow);font-size:22px;font-weight:900;cursor:pointer;min-width:36px}
    .simple-stepper button:first-child{border-right:1px solid var(--line)}
    .simple-stepper button:last-child{border-left:1px solid var(--line)}
    .simple-stepper input{min-width:0!important;width:100%!important;border:0!important;background:var(--surface)!important;color:var(--text)!important;padding:0 3px!important;text-align:center!important;font-size:15px!important;font-weight:800!important;outline:0}
    .simple-stepper input:focus{box-shadow:inset 0 0 0 2px var(--blue)}
    .simple-advanced{margin-top:10px;border-top:1px solid var(--line);padding-top:9px}
    .simple-advanced summary{color:var(--muted);font-size:12px;font-weight:750;cursor:pointer;min-height:34px;display:flex;align-items:center}
    .simple-advanced-row{display:grid;grid-template-columns:1fr 1fr;gap:10px;align-items:end;padding-top:8px}
    .simple-failure{height:44px;border:1px solid var(--line);border-radius:10px;background:var(--surface);color:var(--muted);font-size:12px;font-weight:850;cursor:pointer}
    .simple-failure.on{background:var(--red);border-color:var(--red);color:#fff}
    .simple-set-actions{display:grid!important;grid-template-columns:1fr 1fr;gap:8px!important;margin-top:12px!important}
    .simple-set-actions .text-btn{min-height:44px;border:1px solid var(--line);border-radius:10px;background:var(--raised)}
    @media(max-width:370px){.simple-set-main{grid-template-columns:58px minmax(0,1fr) minmax(0,1fr);gap:6px}.simple-stepper{grid-template-columns:32px minmax(32px,1fr) 32px}.simple-stepper button{min-width:32px}}
  `;
  document.head.appendChild(style);

  function control(value,field,step,label){
    return '<div class="simple-field"><span>'+label+'</span><div class="simple-stepper"><button type="button" aria-label="Minska '+label+'" onclick="adjustSet(this,'+field+','+(-step)+')">‹</button><input aria-label="'+label+'" type="number" inputmode="decimal" value="'+value+'"><button type="button" aria-label="Öka '+label+'" onclick="adjustSet(this,'+field+','+step+')">›</button></div></div>';
  }
  window.workoutSetHtml=function(s,n){
    const failed=Number(s.rir)===0||s.failure;
    return '<div class="set-row simple-set" data-failure="'+(failed?'1':'0')+'"><div class="simple-set-main"><label class="simple-done"><input type="checkbox" aria-label="Set '+n+' klart">Set '+n+'</label>'+control(s.kg||'',0,.5,'kg')+control(s.reps||'',1,1,'reps')+'</div><details class="simple-advanced"><summary>Avancerat: RIR och failure</summary><p class="muted">RIR = hur många repetitioner du hade kvar.</p><div class="simple-advanced-row">'+control(s.rir??2,2,.5,'RIR')+'<button type="button" class="simple-failure '+(failed?'on':'')+'" onclick="toggleFailure(this)">Till failure</button></div></details></div>';
  };
  window.workoutExerciseHtml=function(name){
    const prev=previousExercise(name);
    const prior=prev?prev.sets.map(s=>s.kg+' kg × '+s.reps).join(' · '):'Ingen tidigare loggning';
    const sets=prev?prev.sets.map(s=>({kg:s.kg,reps:s.reps,rir:s.rir,failure:s.failure})):Array.from({length:3},()=>({kg:'',reps:'',rir:'2'}));
    return '<div class="exercise" data-exercise="'+name+'"><div class="simple-exercise-head"><b>'+name+'</b><span class="chip">Idag</span></div><p class="muted simple-history">Förra gången: '+prior+'</p><p class="simple-goal">Fyll i vikt och reps. Bocka av när setet är klart.</p><div class="workout-sets">'+sets.map((s,i)=>workoutSetHtml(s,i+1)).join('')+'</div><div class="simple-set-actions"><button class="text-btn" onclick="addWorkoutSet(this)">+ Lägg till set</button><button class="text-btn" onclick="removeWorkoutSet(this)">Ta bort sista</button></div></div>';
  };
})();
