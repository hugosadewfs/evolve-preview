(function(){
  const style=document.createElement('style');
  style.textContent=`
    .v18-water-controls{display:flex;justify-content:center;margin-top:2px}
    .v18-water-minus{min-height:44px;padding:8px 14px;border:1px solid var(--line);border-radius:11px;background:var(--raised);color:var(--text);font-size:13px;font-weight:850;cursor:pointer}
    .v18-water-minus:focus-visible,.v18-balanced-card:focus-visible,.v18-device-card:focus-visible{outline:3px solid color-mix(in srgb,var(--blue) 38%,transparent);outline-offset:2px}
    #balancedHomeV18{display:grid;gap:10px;margin-top:12px}
    .v18-balanced-pair{display:grid;grid-template-columns:1fr 1fr;gap:10px}
    .v18-balanced-card{min-height:126px;text-align:left;border:1px solid var(--line);border-radius:15px;background:linear-gradient(145deg,color-mix(in srgb,var(--blue) 9%,var(--surface)),var(--surface));color:var(--text);padding:14px;cursor:pointer}
    .v18-balanced-card span{display:grid;place-items:center;width:36px;height:36px;border-radius:11px;background:var(--raised);color:var(--glow);font-size:18px}
    .v18-balanced-card b{display:block;font-size:15px;margin-top:10px}.v18-balanced-card small{display:block;color:var(--muted);font-size:12px;line-height:1.35;margin-top:4px}
    .v18-device-card{width:100%;display:grid;grid-template-columns:auto 1fr auto;gap:11px;align-items:center;text-align:left;border:1px solid var(--line);border-radius:14px;background:var(--surface);color:var(--text);padding:11px 12px;cursor:pointer}
    .v18-device-icons{display:flex}.v18-device-icons i{width:27px;height:27px;margin-left:-5px;border:2px solid var(--surface);border-radius:9px;background:var(--raised);display:grid;place-items:center;color:var(--glow);font-size:10px;font-style:normal;font-weight:900}.v18-device-icons i:first-child{margin-left:0}
    .v18-device-card b{display:block;font-size:13px}.v18-device-card small{display:block;color:var(--muted);font-size:11px;margin-top:2px}.v18-device-arrow{color:var(--glow);font-size:20px}
    #profileDevicesV18{scroll-margin-top:16px}
    @media(max-width:380px){.v18-balanced-pair{grid-template-columns:1fr}.v18-device-card{grid-template-columns:auto 1fr auto}}
  `;document.head.appendChild(style);
  const num=value=>Number(value)||0;
  const save=()=>{localStorage.setItem('evolvDemo',JSON.stringify(state));try{if(state.profileId){const profiles=JSON.parse(localStorage.getItem('evolvProfiles')||'{}');profiles[state.profileId]=JSON.parse(JSON.stringify(state));localStorage.setItem('evolvProfiles',JSON.stringify(profiles))}}catch(e){}};
  function addWaterMinus(){
    const wrap=document.querySelector('#homeTrackingV17 .v17-water-wrap');if(!wrap||wrap.querySelector('.v18-water-controls'))return;
    const controls=document.createElement('div');controls.className='v18-water-controls';controls.innerHTML='<button class="v18-water-minus" aria-label="Remove 0.5 litres of water" onclick="updateWaterV18(-500)">− 0.5 L</button>';wrap.append(controls);
  }
  window.updateWaterV18=function(delta){const goal=num(state.waterGoal)||2000;state.waterGoal=goal;state.waterMl=Math.max(0,Math.min(goal,num(state.waterMl)+delta));save();renderHomeV17();toast(delta<0?'Removed 0.5 L water.':'Water updated.')};
  function nextWorkoutAnchor(){
    const dash=document.getElementById('dashboard');if(!dash)return null;
    const head=[...dash.querySelectorAll(':scope > .section-head')].find(x=>x.querySelector('h2')?.textContent.trim()==='Next workout');return head?.nextElementSibling||head;
  }
  function renderBalancedHome(){
    document.getElementById('balancedHomeV18')?.remove();addWaterMinus();
    if((state.experienceMode||'performance')!=='balanced')return;
    const anchor=nextWorkoutAnchor();if(!anchor)return;
    const water=num(state.waterMl),goal=num(state.waterGoal)||2000,workouts=(state.workoutLogs||[]).length,weights=(state.weightHistory||[]).length,meals=(state.meals||[]).length;
    const box=document.createElement('div');box.id='balancedHomeV18';
    box.innerHTML='<div class="v18-balanced-pair"><button class="v18-balanced-card" onclick="go(\'nutrition\')"><span>♡</span><b>Health</b><small>'+(water?((water/1000).toFixed(1)+' of '+(goal/1000).toFixed(1)+' L water'):'Log water, meals and daily habits')+'</small></button><button class="v18-balanced-card" onclick="go(\'progress\')"><span>↗</span><b>Development</b><small>'+activityCopy(workouts,weights,meals)+'</small></button></div><button class="v18-device-card" onclick="openDevicesFromHome()"><span class="v18-device-icons"><i>fb</i><i>⌚</i><i>G</i></span><span><b>Health devices</b><small>Fitbit, Apple Health, Google Fit and Garmin · manage in Profile</small></span><span class="v18-device-arrow">›</span></button>';
    anchor.insertAdjacentElement('afterend',box);
  }
  function kilogramLabel(value){return value===1?'weigh-in':'weigh-ins'}
  function workoutLabel(value){return value===1?'workout':'workouts'}
  function activityCopy(workouts,weights,meals){if(workouts||weights)return workouts+' '+workoutLabel(workouts)+' · '+weights+' '+kilogramLabel(weights);if(meals)return meals+' meals logged';return'Your progress appears after you start logging'}
  window.openDevicesFromHome=function(){go('profile');setTimeout(()=>{const heading=[...document.querySelectorAll('#profile h2')].find(x=>x.textContent.trim()==='Connected devices');if(!heading)return;const section=heading.closest('.section-head')||heading;section.id='profileDevicesV18';section.scrollIntoView({behavior:'smooth',block:'start'});section.animate([{background:'transparent'},{background:'color-mix(in srgb,var(--blue) 18%,transparent)'},{background:'transparent'}],{duration:1200})},80)};
  const oldRenderHome=window.renderHomeV17;
  window.renderHomeV17=function(){oldRenderHome();renderBalancedHome()};
  const oldChange=window.changeExperience;
  window.changeExperience=function(next){oldChange(next);if(next==='balanced')setTimeout(()=>{if(document.getElementById('dashboard')?.classList.contains('active'))renderHomeV17()},0)};
  renderBalancedHome();
})();
