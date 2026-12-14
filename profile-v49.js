(function(){
'use strict';
const app=window.Evolv;if(!app?.store)return;const store=app.store;app.modules=app.modules||{};app.modules.profile={name:'profile',store:store.profile};
const refresh=()=>{if(typeof window.go==='function')window.go('profile')};
window.savePersonal31=function(){store.profile.patch({name:document.getElementById('p31Name')?.value.trim()||'',email:document.getElementById('p31Email')?.value.trim()||'',country:document.getElementById('p31Country')?.value.trim()||'',goal:document.getElementById('p31Goal')?.value||'maintain'});document.querySelector('.v30-modal')?.remove();refresh();window.toast?.('Personuppgifterna har sparats.')};
window.setUnits31=units=>{store.profile.patch({units});document.querySelector('.v30-modal')?.remove();refresh();window.toast?.('Enhetsvalet har sparats.')};
window.setMode31=experienceMode=>{store.profile.patch({experienceMode,experience:experienceMode});if(window.changeExperience)window.changeExperience(experienceMode);refresh()};
window.setDisplay31=mode=>{store.profile.patch({mode});window.applyTheme?.();refresh()};
window.setLayout31=layoutV24=>{store.profile.patch({layoutV24});document.body.dataset.layout=layoutV24;refresh();window.toast?.('Layouten har uppdaterats.')};
window.setDensity31=density=>{store.profile.patch({density});window.applyTheme?.();refresh()};
})();
