(function(){
'use strict';
function profileLabel(){const swedish=state.appLanguage==='sv'||(state.appLanguage==='auto'&&(navigator.language||'').startsWith('sv'));return swedish?'Profil':'Profile'}
function repairProfileHeader(screenId){
  const screen=document.querySelector('#'+screenId);if(!screen)return;
  screen.querySelector('.v83-recovery-profile')?.remove();
  const header=screen.querySelector('.nav-title');if(!header)return;
  const candidates=[...screen.querySelectorAll(':scope > .v24-profile'),...header.querySelectorAll(':scope > .v24-profile,:scope > .v30-profile')];
  const button=header.querySelector(':scope > .v30-profile')||candidates[0];if(!button)return;
  candidates.filter(candidate=>candidate!==button).forEach(candidate=>candidate.remove());
  button.className='v30-profile';
  if(button.parentElement!==header)header.append(button);
  const label=profileLabel(),initial=((state.name||'?').trim()[0]||'?').toUpperCase();
  if(button.getAttribute('aria-label')!==label)button.setAttribute('aria-label',label);
  if(button.textContent!==initial)button.textContent=initial;
}
function repairProfileHeaders(){['nutrition','training','recovery','coach','progress'].forEach(repairProfileHeader)}
function ensureGlobalProfile(){
  let button=document.querySelector('body>.v101-global-profile');
  if(!button){button=document.createElement('button');button.type='button';button.className='v101-global-profile';button.onclick=()=>window.go('profile');document.body.append(button)}
  const active=document.querySelector('.screen.active')?.id||'';
  button.hidden=!state.setupDone||active==='auth'||active==='profile';
  const label=profileLabel(),initial=((state.name||'?').trim()[0]||'?').toUpperCase();
  if(button.getAttribute('aria-label')!==label)button.setAttribute('aria-label',label);
  if(button.textContent!==initial)button.textContent=initial;
}
window.EvolvNavigation?.onAfter(()=>requestAnimationFrame(()=>{repairProfileHeaders();ensureGlobalProfile()}));
window.EvolvDomUpdates?.onUpdate(()=>{if(document.querySelector('.screen.active:not(#auth):not(#profile)'))repairProfileHeaders();ensureGlobalProfile()});
const css=document.createElement('style');css.textContent=`
.v82-nav-icon{width:30px!important;height:30px!important;min-width:30px!important;min-height:30px!important}.tabs .v82-nav-icon svg{width:20px!important;height:20px!important}
html[data-nav-icons="outline"] .tabs{background:color-mix(in srgb,var(--surface) 90%,transparent)!important;border-top:1px solid var(--line)!important;box-shadow:none!important}
html[data-nav-icons="outline"] .tabs .tab{position:relative;font-weight:650;letter-spacing:.01em}
html[data-nav-icons="outline"] .v82-nav-icon{background:transparent!important;border:0!important;border-radius:0!important}
html[data-nav-icons="outline"] .v82-nav-icon svg{width:24px;height:24px;stroke-width:1.55}
html[data-nav-icons="outline"] .tab.active{color:var(--blue)!important}
html[data-nav-icons="outline"] .tab.active:after{content:'';position:absolute;bottom:2px;width:24px;height:3px;border-radius:3px;background:var(--blue);box-shadow:0 0 12px color-mix(in srgb,var(--blue) 70%,transparent)}
html[data-nav-icons="soft"] .tabs{margin:0 9px max(8px,env(safe-area-inset-bottom));width:calc(100% - 18px);height:72px;border:1px solid color-mix(in srgb,var(--text) 9%,transparent)!important;border-radius:24px!important;background:color-mix(in srgb,var(--surface) 84%,transparent)!important;backdrop-filter:blur(22px);box-shadow:0 12px 34px #0005!important}
html[data-nav-icons="soft"] .v82-nav-icon{border:1px solid color-mix(in srgb,var(--text) 7%,transparent);border-radius:12px!important;background:color-mix(in srgb,var(--text) 5%,transparent)!important}
html[data-nav-icons="soft"] .tab.active .v82-nav-icon{background:linear-gradient(145deg,color-mix(in srgb,var(--blue) 34%,var(--surface)),color-mix(in srgb,var(--blue) 13%,var(--surface)))!important;color:var(--glow);box-shadow:0 7px 18px color-mix(in srgb,var(--blue) 22%,transparent)}
html[data-nav-icons="bold"] .tabs{height:80px;background:#06080d!important;border-top:3px solid var(--blue)!important;box-shadow:0 -10px 28px #0008!important}
html[data-nav-icons="bold"] .tabs .tab{gap:2px!important;color:#9da7b8!important;font-weight:950;text-transform:uppercase;letter-spacing:.075em;font-size:9px!important}
html[data-nav-icons="bold"] .v82-nav-icon{border-radius:8px!important;border:2px solid #2b3340;background:#111722!important;color:#dce4ef}
html[data-nav-icons="bold"] .v82-nav-icon svg{width:21px;height:21px;stroke-width:2.7}
html[data-nav-icons="bold"] .tab.active{color:#fff!important}
html[data-nav-icons="bold"] .tab.active .v82-nav-icon{background:var(--blue)!important;color:#07111d;border-color:var(--blue);border-radius:8px!important;box-shadow:0 7px 18px color-mix(in srgb,var(--blue) 28%,transparent)}
.v82-preview.outline{border-bottom:3px solid var(--blue);border-radius:0}.v82-preview.outline svg{stroke-width:1.55}.v82-preview.soft{box-shadow:0 7px 16px color-mix(in srgb,var(--blue) 20%,transparent)}.v82-preview.bold{border-radius:7px!important;box-shadow:0 7px 16px color-mix(in srgb,var(--blue) 24%,transparent)}
html[data-design="aurora"]{--blue:#9d6bff;--glow:#c8adff}html[data-design="aurora"] main{max-width:500px}
html[data-design="aurora"] .card,html[data-design="aurora"] .v30-hero,html[data-design="aurora"] .v38-water,html[data-design="aurora"] .v38-streak,html[data-design="aurora"] .v77-training-tools{border-radius:30px!important;border:1px solid rgba(190,150,255,.32)!important;background:linear-gradient(145deg,rgba(43,29,76,.78),rgba(12,20,47,.72))!important;box-shadow:none!important;backdrop-filter:blur(24px)}
html[data-design="aurora"] h1,html[data-design="aurora"] h2{letter-spacing:-.035em}html[data-design="aurora"] .button:not(.secondary),html[data-design="aurora"] .v30-actions .primary{border-radius:999px!important;background:linear-gradient(105deg,#a96fff,#55a9ff)!important;color:#fff!important;box-shadow:0 10px 30px rgba(146,91,255,.32)}html[data-design="aurora"] input,html[data-design="aurora"] select,html[data-design="aurora"] textarea{border-radius:18px!important}
html[data-design="ocean"]{--blue:#20d8c8;--glow:#74fff1}html[data-design="ocean"] body{background-image:linear-gradient(rgba(39,216,200,.035) 1px,transparent 1px),linear-gradient(90deg,rgba(39,216,200,.035) 1px,transparent 1px),radial-gradient(circle at 85% 8%,rgba(45,226,207,.24),transparent 30%),linear-gradient(160deg,#021217,#041f28 55%,#06131e)!important;background-size:24px 24px,24px 24px,auto,auto!important}
html[data-design="ocean"] .card,html[data-design="ocean"] .v30-hero,html[data-design="ocean"] .v38-water,html[data-design="ocean"] .v38-streak,html[data-design="ocean"] .v77-training-tools{border-radius:9px!important;border:1px solid rgba(45,226,207,.22)!important;border-left:5px solid #20d8c8!important;background:rgba(4,29,37,.9)!important;box-shadow:none!important;backdrop-filter:none}html[data-design="ocean"] .eyebrow{font-family:ui-monospace,SFMono-Regular,Consolas,monospace;letter-spacing:.12em;color:#74fff1}html[data-design="ocean"] .button:not(.secondary),html[data-design="ocean"] .v30-actions .primary{border-radius:7px!important;background:#20d8c8!important;color:#021217!important;box-shadow:none}html[data-design="ocean"] input,html[data-design="ocean"] select,html[data-design="ocean"] textarea{border-radius:6px!important}
html[data-design="ember"]{--blue:#ff6b24;--glow:#ffad73}html[data-design="ember"] .card,html[data-design="ember"] .v30-hero,html[data-design="ember"] .v38-water,html[data-design="ember"] .v38-streak,html[data-design="ember"] .v77-training-tools{position:relative;border-radius:2px!important;border:1px solid rgba(255,107,36,.34)!important;background:#100d0c!important;box-shadow:none!important;backdrop-filter:none}html[data-design="ember"] h1,html[data-design="ember"] h2,html[data-design="ember"] h3{font-family:Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif!important;font-weight:850!important;text-transform:uppercase;letter-spacing:.015em;text-shadow:none!important;-webkit-text-stroke:0!important}html[data-design="ember"] .eyebrow{font-family:Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif!important;text-transform:uppercase;letter-spacing:.12em;color:#ffad73;text-shadow:none!important;-webkit-text-stroke:0!important}html[data-design="ember"] .screen button,html[data-design="ember"] .button:not(.secondary),html[data-design="ember"] .v30-actions .primary{font-family:Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif!important;font-weight:800!important;text-shadow:none!important;-webkit-text-stroke:0!important}html[data-design="ember"] .button:not(.secondary),html[data-design="ember"] .v30-actions .primary{border-radius:1px!important;background:#ff6b24!important;color:#160b05!important;box-shadow:none!important;text-transform:uppercase;letter-spacing:.025em}html[data-design="ember"] input,html[data-design="ember"] select,html[data-design="ember"] textarea{border-radius:1px!important;border-color:#57301d!important}
html[data-design="frost"]{--blue:#4d91c9;--glow:#226a9e}html[data-design="frost"] main{max-width:540px}html[data-design="frost"] .card,html[data-design="frost"] .v30-hero,html[data-design="frost"] .v38-water,html[data-design="frost"] .v38-streak,html[data-design="frost"] .v77-training-tools{border-radius:25px!important;border:1px solid rgba(64,119,159,.16)!important;background:rgba(255,255,255,.84)!important;box-shadow:none!important;backdrop-filter:blur(18px)}html[data-design="frost"] h1,html[data-design="frost"] h2{font-weight:720;letter-spacing:-.025em;color:#132d40}html[data-design="frost"] .button:not(.secondary),html[data-design="frost"] .v30-actions .primary{border-radius:16px!important;background:#4d91c9!important;color:#fff!important;box-shadow:none!important}html[data-design="frost"] input,html[data-design="frost"] select,html[data-design="frost"] textarea{border-radius:15px!important;background:#f7fbff!important}
#dashboard .card,#nutrition .card,#training .card,#progress .card,#profile .card,#recovery .card,
.v30-hero,.v38-water,.v38-streak,.v77-training-tools{box-shadow:none!important}
.screen .card,.screen .v30-hero,.screen .v30-nutrition,.screen .v38-water,.screen .v38-streak,
.screen .v77-training-tools,.screen .v30-evidence,.screen .v30-paywall,.screen .s63-card{
  background-color:var(--surface)!important;background-image:none!important;box-shadow:none!important;backdrop-filter:none!important
}
html[data-design="aurora"] .screen .card,html[data-design="aurora"] .screen .v30-hero,html[data-design="aurora"] .screen .v30-nutrition,html[data-design="aurora"] .screen .v38-water,html[data-design="aurora"] .screen .v38-streak,html[data-design="aurora"] .screen .v77-training-tools,html[data-design="aurora"] .screen .v30-evidence,html[data-design="aurora"] .screen .v30-paywall,html[data-design="aurora"] .screen .s63-card{background-color:#1d1734!important;background-image:none!important}
html[data-design="ocean"] .screen .card,html[data-design="ocean"] .screen .v30-hero,html[data-design="ocean"] .screen .v30-nutrition,html[data-design="ocean"] .screen .v38-water,html[data-design="ocean"] .screen .v38-streak,html[data-design="ocean"] .screen .v77-training-tools,html[data-design="ocean"] .screen .v30-evidence,html[data-design="ocean"] .screen .v30-paywall,html[data-design="ocean"] .screen .s63-card{background-color:#041d25!important}
html[data-design="ember"] .screen .card,html[data-design="ember"] .screen .v30-hero,html[data-design="ember"] .screen .v30-nutrition,html[data-design="ember"] .screen .v38-water,html[data-design="ember"] .screen .v38-streak,html[data-design="ember"] .screen .v77-training-tools,html[data-design="ember"] .screen .v30-evidence,html[data-design="ember"] .screen .v30-paywall,html[data-design="ember"] .screen .s63-card{background-color:#100d0c!important}
html[data-design="frost"] .screen .card,html[data-design="frost"] .screen .v30-hero,html[data-design="frost"] .screen .v30-nutrition,html[data-design="frost"] .screen .v38-water,html[data-design="frost"] .screen .v38-streak,html[data-design="frost"] .screen .v77-training-tools,html[data-design="frost"] .screen .v30-evidence,html[data-design="frost"] .screen .v30-paywall,html[data-design="frost"] .screen .s63-card{background-color:#f8fbfe!important}
.screen h1,.screen h2,.screen h3,.screen .nav-title,.screen .brand,.screen .eyebrow,.screen .value,
#resultStep #maintenanceResult,#resultStep #targetResult,#resultStep #proteinResult,
.v17-ring-copy b,.v30-ring b{font-family:Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif!important;text-shadow:none!important;-webkit-text-stroke:0!important}
.screen .button,.screen .v30-main,.screen .v30-actions .primary{box-shadow:none!important;text-shadow:none!important;-webkit-text-stroke:0!important}
#nutrition>.nav-title,#training>.nav-title,#recovery>.nav-title,#coach>.nav-title,#progress>.nav-title{position:relative!important;display:flex!important;align-items:flex-start!important;justify-content:space-between!important;gap:14px!important;min-height:44px!important;margin-top:max(4px,env(safe-area-inset-top))!important;padding-right:48px!important}
#nutrition>.nav-title>div:first-child,#training>.nav-title>div:first-child,#recovery>.nav-title>div:first-child,#coach>.nav-title>div:first-child,#progress>.nav-title>div:first-child{min-width:0!important;flex:1 1 auto!important}
.screen .v30-profile{visibility:hidden!important;pointer-events:none!important}
body>.v101-global-profile{position:fixed!important;right:max(16px,calc((100vw - 480px)/2 + 16px))!important;top:calc(28px + env(safe-area-inset-top))!important;z-index:24!important;display:grid!important;place-items:center!important;box-sizing:border-box!important;width:44px!important;min-width:44px!important;max-width:44px!important;height:44px!important;min-height:44px!important;max-height:44px!important;aspect-ratio:1/1!important;margin:0!important;padding:0!important;border:1px solid var(--line)!important;border-radius:50%!important;background:var(--raised)!important;background-image:none!important;color:var(--text)!important;font-size:16px!important;font-weight:900!important;line-height:1!important;box-shadow:none!important;transform:none!important}
body>.v101-global-profile[hidden]{display:none!important}
#nutrition>.nav-title>.v77-target-button{margin-left:auto!important;margin-right:0!important}
@media(min-width:700px){.v82-nav-icon{width:26px!important;height:26px!important;min-width:26px!important;min-height:26px!important}.tabs .v82-nav-icon svg{width:18px!important;height:18px!important}}
@media(max-width:390px){html[data-nav-icons="soft"] .tabs{margin-left:6px;margin-right:6px;width:calc(100% - 12px)}html[data-nav-icons="bold"] .tabs .tab{letter-spacing:.04em;font-size:8px!important}}
`;document.head.append(css);repairProfileHeaders();ensureGlobalProfile();
})();
