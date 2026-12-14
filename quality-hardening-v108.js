(function(){
'use strict';
// Keep the established v57 isolated-storage/test namespace intact while
// exposing the user-facing release number separately.
window.EvolvReleaseVersion=108;
const q=selector=>document.querySelector(selector);
const hasEntries=value=>Array.isArray(value)&&value.length>0;
const support={
  nutrition:()=>hasEntries(state.meals),
  training:()=>hasEntries(state.workoutLogs),
  weight:()=>hasEntries(state.weightHistory),
  recovery:()=>hasEntries(state.workoutLogs)&&hasEntries(state.checkinHistory)
};
function removeFabricatedLegacyViews(){
  q('#v2Dash')?.remove();
  q('#progressHelper')?.remove();
  const legacyFuel=q('#dashboard #fuelScore');
  if(legacyFuel)legacyFuel.closest('.card.hero')?.remove();
}
function keepEmptyStatesHonest(){
  const maintenance=q('#profileMaintenance'),value=Number(state.maintenance)||0;
  if(maintenance&&maintenance.textContent!==(value?value.toLocaleString()+' kcal':'— kcal'))maintenance.textContent=value?value.toLocaleString()+' kcal':'— kcal';
}
function apply(){removeFabricatedLegacyViews();keepEmptyStatesHonest()}
window.renderV2Dashboard=function(){removeFabricatedLegacyViews()};
window.openProfileSwitcher=function(){
  q('#switchProfileModal')?.remove();
  const wrap=document.createElement('div'),modal=document.createElement('div'),handle=document.createElement('div'),title=document.createElement('h2'),copy=document.createElement('p'),current=document.createElement('button'),create=document.createElement('button'),cancel=document.createElement('button');
  wrap.id='switchProfileModal';wrap.className='modal-wrap open';modal.className='modal';handle.className='handle';title.textContent='Switch profile';copy.className='muted';copy.textContent='Profiles on this device keep separate nutrition, training and progress data.';
  current.type='button';current.className='button secondary';current.style.width='100%';current.textContent=String(state.name||'Current profile');current.onclick=()=>{window.toast?.('You are already using this profile.');wrap.remove()};
  create.type='button';create.className='button';create.style.cssText='width:100%;margin-top:9px';create.textContent='+ Create new profile';create.onclick=()=>{wrap.remove();window.createNewProfile?.()};
  cancel.type='button';cancel.className='text-btn';cancel.style.cssText='width:100%;margin-top:10px';cancel.textContent='Cancel';cancel.onclick=()=>wrap.remove();
  modal.append(handle,title,copy,current,create,cancel);wrap.append(modal);document.body.append(wrap);
};
let queued=false;
new MutationObserver(()=>{if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;apply()})}).observe(document.body,{childList:true,subtree:true});
const css=document.createElement('style');
css.textContent=`
:where(button,[role="button"],input[type="button"],input[type="submit"]){min-width:44px!important;min-height:44px!important}
:where(button[aria-label],.v31-swatches button,.fab,.send,.v103-global-profile){min-width:44px!important;min-height:44px!important}
.v31-swatches button{width:44px!important;height:44px!important}
.v31-head{min-width:0}.v31-head>div:last-child{min-width:0}.v31-head h1,.v31-row small,.v31-row b{overflow-wrap:anywhere;word-break:break-word}
.v31-row>.text-btn{flex:0 0 auto;padding:10px 8px}
@media(max-width:390px){.v31-swatches{flex-wrap:wrap}.v31-row{align-items:center}}
`;
document.head.append(css);
apply();
window.EvolvQualityV108={apply,support};
})();
