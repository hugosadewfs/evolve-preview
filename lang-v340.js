/* Evolve language default v340: the app is Swedish. "auto" (and a missing choice) now means Swedish instead of following the
 * phone's language, because many old modules fell back to English on English-language iPhones. English stays selectable.
 * Runs in <head> right after the storage namespace, before the app state is read. Only touches appLanguage/language.
 */
(function(root){
'use strict';
if(root.EvolvLangV340)return;
const KEYS=['evolvDemo','evolvCanonicalV109'];
const fix=s=>{if(!s||typeof s!=='object')return false;let c=false;if(!s.appLanguage||s.appLanguage==='auto'){s.appLanguage='sv';c=true}if(s.language==='auto'||(!s.language&&s.appLanguage==='sv')){s.language='sv';c=true}return c};
try{for(const k of KEYS){const raw=root.localStorage.getItem(k);if(!raw)continue;const s=JSON.parse(raw);if(fix(s))root.localStorage.setItem(k,JSON.stringify(s))}}catch(e){}
try{const h=root.document.documentElement;if(!h.lang||h.lang==='en')h.lang='sv'}catch(e){}
/* after load: choosing "Automatiskt" maps to Swedish, and that option is hidden so nothing promises phone-language detection */
function wrap(){const f=root.setAppLanguage;if(typeof f==='function'&&!f.__v340){const w=function(l){return f.call(this,l==='auto'?'sv':l)};w.__v340=1;root.setAppLanguage=w}
  try{if(root.state&&(!root.state.appLanguage||root.state.appLanguage==='auto'))root.state.appLanguage='sv'}catch(e){}}
function relabel(){root.document.querySelectorAll('[onclick*="\'auto\'"]').forEach(b=>{if(/Automatiskt|Automatic/.test(b.textContent)&&!b.__v340){b.__v340=1;b.hidden=true}})}
root.addEventListener('load',()=>{wrap();setTimeout(wrap,1500);new MutationObserver(relabel).observe(root.document.body,{childList:true})});
root.EvolvLangV340=Object.freeze({version:340,fix});
})(window);
