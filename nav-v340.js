/* Evolve navigation v340: press-and-slide ("scrub") across the bottom tab bar, like an iOS segmented control.
 * - Hold a tab (~250 ms) or start sliding sideways: a soft highlight follows the finger, a light haptic ticks on every tab change,
 *   releasing switches to the tab under the finger. Sliding over the raised "+" keeps the last tab (never opens quick-add).
 * - Normal taps are untouched (nav-v310 handles them). Tap on "+" still opens its overlay.
 * - No page scroll while scrubbing: touch-action:none on the bar + preventDefault on touchmove (passive:false).
 * Dark mode only (the bar only exists in html.ev3). Uses Capacitor Haptics when present, else navigator.vibrate.
 */
(function(root){
'use strict';
if(root.EvolvNavV340)return;
const doc=root.document;
const release=doc.querySelector('meta[name="evolv-release"]')?.content;
{const l=doc.createElement('link');l.rel='stylesheet';l.id='evNavV340';l.href='nav-v340.css'+(release?'?release='+release:'');doc.head.append(l)}
function haptic(){try{const H=root.Capacitor?.Plugins?.Haptics;if(H?.selectionChanged){H.selectionChanged();return}root.navigator?.vibrate?.(6)}catch(e){}}
const activeScreen=()=>{const c=doc.querySelector('.screen.active')?.id||'';return c==='recovery'?'training':c};
const HOLD=250,SLOP=10;
let nav=null,pill=null,S=null,swallowUntil=0;
function geometry(){const nr=nav.getBoundingClientRect();const tabs=[...nav.querySelectorAll('.e3-tab')].map(el=>{const r=el.getBoundingClientRect();return{el,id:el.dataset.go,l:r.left,r:r.right,w:r.width}});const p=nav.querySelector('.e3-plus-slot')?.getBoundingClientRect();return{nr,tabs,plus:p?{l:p.left,r:p.right}:null}}
function pick(x){const g=S.g;if(g.plus&&x>=g.plus.l&&x<=g.plus.r)return S.cur;let best=null,bd=1e9;for(const t of g.tabs){if(x>=t.l&&x<=t.r)return t;const d=Math.min(Math.abs(x-t.l),Math.abs(x-t.r));if(d<bd){bd=d;best=t}}return best}
function show(t){if(!t)return;const g=S.g;if(!pill){pill=doc.createElement('span');pill.className='e3-scrub-pill';pill.setAttribute('aria-hidden','true');nav.prepend(pill)}pill.style.width=Math.max(44,t.w-10)+'px';pill.style.transform='translateX('+(t.l-g.nr.left+(t.w-Math.max(44,t.w-10))/2)+'px)';
  if(S.cur!==t){S.cur?.el.classList.remove('scrub-on');t.el.classList.add('scrub-on');if(S.cur)haptic();S.cur=t}}
function begin(){if(!S||S.active)return;S.active=true;nav.classList.add('is-scrub');const t=pick(S.x)||S.g.tabs.find(x=>x.id===activeScreen());S.cur=null;show(t);haptic()}
function end(commit){if(!S)return;clearTimeout(S.timer);const s=S;S=null;if(!s.active)return;nav.classList.remove('is-scrub');s.cur?.el.classList.remove('scrub-on');swallowUntil=Date.now()+450;
  if(commit&&s.cur&&s.cur.id){if(s.cur.id!==activeScreen()){try{root.go?.(s.cur.id);root.scrollTo?.(0,0)}catch(e){}}try{root.EvolvNavV310?.refresh?.()}catch(e){}}}
function wire(n){nav=n;
  nav.addEventListener('touchstart',e=>{if(e.touches.length!==1){end(false);return}const t=e.touches[0];S={x0:t.clientX,y0:t.clientY,x:t.clientX,active:false,cur:null,g:geometry(),onPlus:!!e.target.closest('.e3-plus')};S.timer=setTimeout(()=>{if(S&&!S.active&&!S.onPlus)begin()},HOLD)},{passive:true});
  nav.addEventListener('touchmove',e=>{if(!S)return;const t=e.touches[0];S.x=t.clientX;const dx=Math.abs(t.clientX-S.x0),dy=Math.abs(t.clientY-S.y0);
    if(!S.active){if(dx>SLOP&&dx>dy)begin();else if(dy>18){end(false);return}else return}
    if(e.cancelable)e.preventDefault();show(pick(S.x))},{passive:false});
  nav.addEventListener('touchend',e=>{if(S&&S.active&&e.cancelable)e.preventDefault();end(true)},{passive:false});
  nav.addEventListener('touchcancel',()=>end(false),{passive:true});
  nav.addEventListener('contextmenu',e=>{if(S||Date.now()<swallowUntil)e.preventDefault()});
  /* the synthetic click after a scrub must not open "+" or re-tap a tab */
  nav.addEventListener('click',e=>{if(Date.now()<swallowUntil){e.preventDefault();e.stopImmediatePropagation()}},true);
}
function find(){const n=doc.getElementById('e3Tabs');if(n&&n!==nav)wire(n);return !!n}
if(!find()){const iv=setInterval(()=>{if(find())clearInterval(iv)},400);setTimeout(()=>clearInterval(iv),60000)}
root.EvolvNavV340=Object.freeze({version:340,state:()=>S?{active:S.active,tab:S.cur?.id||null}:null});
})(window);
