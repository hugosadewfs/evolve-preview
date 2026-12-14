(function(){
'use strict';
function restoreHomeMacros32(){
 const box=document.querySelector('#dashboard .v30-macros');if(!box)return;
 const target=Number(state.target)||0,proteinTarget=Number(state.proteinTarget)||0;
 const carbTarget=Number(state.carbsTarget||state.carbTarget)||(target?Math.round(target*.5/4):0),fatTarget=Number(state.fatTarget)||(target?Math.round(target*.28/9):0);
 const language=state.appLanguage==='auto'?(navigator.language||'en').slice(0,2):(state.appLanguage||'en');
 const labels=language==='sv'?['Protein','Kolhydrater','Fett']:['Protein','Carbs','Fat'],ofWord=language==='sv'?'av':'of';
 const item=(label,value,goal,key)=>'<div class="v32-macro"><div class="v32-macro-top"><span>'+label+'</span><b>'+value+' <small>'+ofWord+' '+(goal||'—')+' g</small></b></div><div class="v32-track"><i class="'+key+'" style="width:'+(goal?Math.min(100,value/goal*100):0)+'%"></i></div></div>';
 box.innerHTML=item(labels[0],Number(state.protein)||0,proteinTarget,'protein')+item(labels[1],Number(state.carbs)||0,carbTarget,'carbs')+item(labels[2],Number(state.fat)||0,fatTarget,'fat');
}
window.EvolvNavigation?.onAfter(id=>{if(id==='dashboard')restoreHomeMacros32()});
const css=document.createElement('style');css.textContent='.v30-macros{gap:12px!important}.v32-macro{display:block!important}.v32-macro-top{display:flex!important;justify-content:space-between;align-items:baseline;gap:8px}.v32-macro-top span{font-size:13px!important;font-weight:700;color:var(--text)!important}.v32-macro-top b{font-size:14px!important;white-space:nowrap}.v32-macro-top small{font-size:10px;color:var(--muted);font-weight:700}.v32-track{height:7px;margin-top:5px;border-radius:8px;background:color-mix(in srgb,var(--text) 12%,var(--raised));overflow:hidden}.v32-track i{display:block;height:100%;border-radius:inherit;background:var(--blue);transform-origin:0 50%;animation:ev-grow .45s cubic-bezier(.32,.72,0,1) both}.v32-track i.carbs{background:color-mix(in srgb,var(--blue) 70%,#9d7cff)}.v32-track i.fat{background:color-mix(in srgb,var(--blue) 58%,#f5a84a)}@media(max-width:390px){.v32-macro-top span{font-size:12px!important}.v32-macro-top b{font-size:12px!important}}';document.head.append(css);
if(document.querySelector('#dashboard.active'))restoreHomeMacros32();
})();
