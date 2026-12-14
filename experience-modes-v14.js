(function(){
  themes.calm={bg:'#111719',surface:'#192326',raised:'#243135',primary:'#6DAFA8',glow:'#B8DDD8',text:'#F3F7F6',secondary:'#AAB9B7',success:'#76C4A4',warning:'#D6A768',danger:'#C97C7C'};
  themes.simple={bg:'#11151A',surface:'#1B2128',raised:'#252D36',primary:'#7CA7C7',glow:'#C4D8E7',text:'#F5F7F9',secondary:'#AFBAC4',success:'#78BFA0',warning:'#D0A66A',danger:'#C97B83'};
  const labels={performance:'Performance',balanced:'Balanced Health',simple:'Simple Start'};
  const style=document.createElement('style');
  style.textContent=`
    .experience-grid{display:grid;gap:10px;margin-top:16px}
    .experience-card{width:100%;display:flex;align-items:center;gap:13px;text-align:left;padding:15px;border:1px solid var(--line);border-radius:15px;background:var(--surface);color:var(--text);cursor:pointer}
    .experience-card:focus-visible{border-color:var(--blue);outline:none;box-shadow:0 0 0 3px color-mix(in srgb,var(--blue) 16%,transparent)}@media (hover:hover){.experience-card:hover{border-color:var(--blue);outline:none;box-shadow:0 0 0 3px color-mix(in srgb,var(--blue) 16%,transparent)}}
    .experience-card.selected{border-color:var(--blue);background:color-mix(in srgb,var(--blue) 11%,var(--surface))}
    .experience-icon{flex:0 0 43px;width:43px;height:43px;border-radius:13px;display:grid;place-items:center;background:var(--raised);color:var(--glow);font-size:20px}
    .experience-card b{display:block;font-size:15px}.experience-card small{display:block;color:var(--muted);font-size:12px;line-height:1.35;margin-top:3px}
    #experienceSettings .experience-mini{display:grid;grid-template-columns:repeat(3,1fr);gap:7px;margin-top:12px}
    #experienceSettings .experience-mini button{min-height:48px;border:1px solid var(--line);border-radius:10px;background:var(--raised);color:var(--muted);font-size:11px;font-weight:800;padding:6px}
    #experienceSettings .experience-mini button.active{border-color:var(--blue);color:var(--text);background:color-mix(in srgb,var(--blue) 16%,var(--raised))}
    body[data-experience=balanced] .eyebrow,body[data-experience=simple] .eyebrow{text-transform:none;letter-spacing:.04em}
    body[data-experience=balanced] #addOnHub,body[data-experience=balanced] #v2Dash{display:none!important}
    body[data-experience=balanced] #training>.card:first-of-type{display:none}
    body[data-experience=balanced] .hero{background:linear-gradient(145deg,color-mix(in srgb,var(--blue) 12%,var(--surface)),var(--surface))}
    body[data-experience=simple] #addOnHub,body[data-experience=simple] #v2Dash,body[data-experience=simple] #trainingTools,body[data-experience=simple] #workoutLogbook{display:none!important}
    body[data-experience=simple] #training>.card:first-of-type,body[data-experience=simple] #nutritionTools{display:none!important}
    body[data-experience=simple] .hero{background:var(--surface)}
    body[data-experience=balanced] .card,body[data-experience=simple] .card{border-color:var(--line);box-shadow:none}
  `;
  document.head.appendChild(style);

  function experienceStep(){
    let step=document.getElementById('experienceStep');
    if(step)return step;
    step=document.createElement('div');step.id='experienceStep';step.className='step onboard';
    step.innerHTML='<p class="eyebrow">Anpassa EVOLV · 2 av 3</p><h1>Hur vill du använda appen?</h1><p class="muted">Du kan ändra detta när som helst i profilen. Dina sparade uppgifter påverkas inte.</p><div class="experience-grid"><button class="experience-card" data-mode="performance" onclick="selectExperience(\'performance\')"><span class="experience-icon">◆</span><span><b>Performance</b><small>Full träningsvy för gym, styrka och detaljerad utveckling.</small></span></button><button class="experience-card" data-mode="balanced" onclick="selectExperience(\'balanced\')"><span class="experience-icon">○</span><span><b>Balanced Health</b><small>Lugnare färger, tydligare vardagshälsa och färre avancerade kort.</small></span></button><button class="experience-card" data-mode="simple" onclick="selectExperience(\'simple\')"><span class="experience-icon">✓</span><span><b>Simple Start</b><small>Enkel mat- och träningslogg med bara de viktigaste funktionerna.</small></span></button></div><button id="experienceContinue" class="button" style="width:100%;margin-top:16px" onclick="continueExperience()" disabled>Fortsätt</button><button class="text-btn" style="width:100%;margin-top:8px" onclick="showStep(\'loginStep\')">Tillbaka</button>';
    document.getElementById('maintenanceStep').insertAdjacentElement('beforebegin',step);return step;
  }
  function applyExperience(){
    const mode=state.experienceMode||'performance';document.body.dataset.experience=mode;
    if(mode==='balanced'){state.theme='calm';if(!state.experienceModeApplied)state.mode='light'}
    if(mode==='simple'){state.theme='simple';if(!state.experienceModeApplied)state.mode='light'}
    if(mode==='performance'&&['calm','simple'].includes(state.theme))state.theme='blue';
    state.experienceModeApplied=true;applyTheme();
    const dashTitle=document.querySelector('#dashboard h1');
    if(dashTitle&&mode==='balanced')dashTitle.textContent='Hur mår du idag?';
    if(dashTitle&&mode==='simple')dashTitle.textContent='Dagens översikt';
  }
  window.selectExperience=function(mode){
    state.experienceMode=mode;
    if(mode==='balanced'||mode==='simple')state.mode='light';
    experienceStep().querySelectorAll('.experience-card').forEach(x=>x.classList.toggle('selected',x.dataset.mode===mode));
    document.getElementById('experienceContinue').disabled=false;
  };
  window.continueExperience=function(){if(!state.experienceMode)return;applyExperience();localStorage.setItem('evolvDemo',JSON.stringify(state));showStep('maintenanceStep')};
  window.nextOnboarding=function(){state.name=document.getElementById('userName').value||'Athlete';experienceStep();showStep('experienceStep')};
  window.changeExperience=function(mode){state.experienceMode=mode;if(mode==='balanced'||mode==='simple')state.mode='light';applyExperience();localStorage.setItem('evolvDemo',JSON.stringify(state));renderExperienceSettings();toast(labels[mode]+' är aktiverat.')};
  window.renderExperienceSettings=function(){
    document.getElementById('experienceSettings')?.remove();
    const profile=document.getElementById('profile');if(!profile)return;
    const box=document.createElement('div');box.id='experienceSettings';box.className='card';
    const mode=state.experienceMode||'performance';
    box.innerHTML='<div class="eyebrow">Appupplevelse</div><h2 style="margin-top:7px">'+labels[mode]+'</h2><p class="muted">Byt mängden funktioner och appens känsla utan att radera data.</p><div class="experience-mini">'+Object.keys(labels).map(k=>'<button class="'+(k===mode?'active':'')+'" onclick="changeExperience(\''+k+'\')">'+labels[k]+'</button>').join('')+'</div>';
    const first=profile.querySelector('.section-head');first?first.insertAdjacentElement('beforebegin',box):profile.append(box);
  };
  experienceStep();applyExperience();
})();
