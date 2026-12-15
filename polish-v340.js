/* Evolve polish v340 (dark mode only unless noted):
 * - Coach Premium popup: the inline Coach card already explains Premium, so the automatic popup shows at most once per session
 *   (an explicit tap on "Fråga coachen" still shows it) and it closes when you leave Coach instead of covering Profil/Hem.
 * - Leftover "EVOLV" brand text anywhere in the UI (profile, onboarding, scanner headers) -> "Evolve" (text nodes only, rate-limited, both themes).
 * Never touches purchase logic (premium-iap-v180.js) or stored data.
 */
(function(root){
'use strict';
if(root.EvolvPolishV340)return;
const doc=root.document;
const release=doc.querySelector('meta[name="evolv-release"]')?.content;
{const l=doc.createElement('link');l.rel='stylesheet';l.id='evPolishV340';l.href='polish-v340.css'+(release?'?release='+release:'');doc.head.append(l)}
const on=()=>doc.documentElement.classList.contains('ev3');
let lastCoachNav=0;
function wrapGate(){const base=root.showPremiumGateV138;if(typeof base!=='function'||base.__v340)return false;
  const w=function(feature){const f=feature||'coach';const auto=f==='coach'&&performance.now()-lastCoachNav<1500;
    if(auto){const cur=doc.querySelector('.screen.active')?.id;if(cur!=='coach')return;try{if(sessionStorage.getItem('ev340-coach-gate'))return;sessionStorage.setItem('ev340-coach-gate','1')}catch(e){}}
    return base.apply(this,arguments)};
  Object.keys(base).forEach(k=>{try{w[k]=base[k]}catch(e){}});w.evolvV146=true;w.__v340=1;root.showPremiumGateV138=w;return true}
function hookNav(){const N=root.EvolvNavigation;if(!N||N.__v340||typeof N.onAfter!=='function')return false;N.__v340=1;
  N.onAfter(id=>{if(id==='coach')lastCoachNav=performance.now();else{doc.getElementById('premiumGateV138')?.remove()}schedText()});return true}
const REPL=[[/\bEVOLV:s\b/g,'Evolves'],[/\bEVOLV\b/g,'Evolve']];
function fixText(rootEl){if(!rootEl)return;const w=doc.createTreeWalker(rootEl,NodeFilter.SHOW_TEXT);let n;while((n=w.nextNode())){const t=n.data;if(t.indexOf('EVOLV')<0)continue;if(n.parentElement&&/^(SCRIPT|STYLE|TEXTAREA|NOSCRIPT)$/.test(n.parentElement.tagName))continue;let v=t;for(const [re,s] of REPL)v=v.replace(re,s);if(v!==t)n.data=v}}
let tq=0,last=0;
function schedText(){if(tq)return;const wait=Math.max(0,400-(performance.now()-last));tq=setTimeout(()=>{tq=0;last=performance.now();fixText(doc.body)},wait)}
function start(){let tries=0;const iv=setInterval(()=>{wrapGate();hookNav();if((root.showPremiumGateV138?.__v340&&root.EvolvNavigation?.__v340)||++tries>40)clearInterval(iv)},250);
  new MutationObserver(schedText).observe(doc.body,{childList:true});doc.addEventListener("click",()=>setTimeout(schedText,60),true);const pr=doc.getElementById("profile");if(pr)new MutationObserver(schedText).observe(pr,{childList:true,subtree:true});schedText()}
if(doc.readyState==='complete')start();else root.addEventListener('load',start);
root.EvolvPolishV340=Object.freeze({version:340,fixText});
})(window);
