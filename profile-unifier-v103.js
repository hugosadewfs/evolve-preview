(function(){
'use strict';
const ids=['dashboard','nutrition','training','recovery','coach','progress'];
const style=document.createElement('style');
style.textContent=`
${ids.map(id=>'#'+id+' .v30-profile').join(',')}{visibility:hidden!important;pointer-events:none!important}
body>.v103-global-profile{position:fixed!important;right:max(16px,calc((100vw - 480px)/2 + 16px))!important;top:calc(28px + env(safe-area-inset-top))!important;z-index:120!important;display:grid!important;place-items:center!important;box-sizing:border-box!important;width:44px!important;min-width:44px!important;max-width:44px!important;height:44px!important;min-height:44px!important;max-height:44px!important;aspect-ratio:1/1!important;margin:0!important;padding:0!important;border:1px solid var(--line)!important;border-radius:50%!important;background:var(--raised)!important;background-image:none!important;color:var(--text)!important;font:900 16px/1 Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif!important;box-shadow:none!important;transform:none!important}
body>.v103-global-profile[hidden]{display:none!important}
`;
document.head.append(style);
function language(){return state.appLanguage==='sv'||(state.appLanguage==='auto'&&(navigator.language||'').startsWith('sv'))?'Profil':'Profile'}
function update(){
  let button=document.querySelector('body>.v103-global-profile');
  if(!button){button=document.createElement('button');button.type='button';button.className='v103-global-profile';button.addEventListener('click',()=>window.go('profile'));document.body.append(button)}
  const active=document.querySelector('.screen.active')?.id||'';
  button.hidden=!state.setupDone||active==='auth'||active==='profile';
  const label=language(),initial=((state.name||'?').trim()[0]||'?').toUpperCase();
  if(button.getAttribute('aria-label')!==label)button.setAttribute('aria-label',label);
  if(button.textContent!==initial)button.textContent=initial;
}
window.EvolvNavigation?.onAfter(()=>requestAnimationFrame(update));
window.EvolvDomUpdates?.onUpdate(update);
update();
window.EvolvProfileUnifier={update};
})();
