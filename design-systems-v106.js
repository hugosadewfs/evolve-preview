(function(){
'use strict';
const root=document.documentElement;
function sv(){return state.appLanguage==='sv'||(state.appLanguage==='auto'&&(navigator.language||'').startsWith('sv'))}
function applyStructure(){document.body.dataset.layout=state.layoutV24||'cards';root.dataset.design=state.designPreset||'original'}
function refreshCopy(){
 const modal=document.querySelector('#designModalV36');if(!modal)return;
 const copy={aurora:['Futuristisk coachingvy med neon, glasytor och flytande navigation.','Futuristic coaching with neon, glass surfaces and floating navigation.'],ocean:['Lugn biometrisk dashboard med turkosa statuslinjer och kompakt struktur.','Calm biometric dashboard with teal status rails and compact structure.'],ember:['Rå styrkeestetik med skarpa kort, kolsvart yta och orange kraft.','Raw strength aesthetic with sharp cards, carbon black surfaces and orange intensity.'],frost:['Ljus premium-wellness med mjuka vita kort, mer luft och lugn typografi.','Bright premium wellness with soft white cards, more space and calm typography.']};
 Object.entries(copy).forEach(([key,text])=>{const el=modal.querySelector('.v36-option.'+key+' small'),next=text[sv()?0:1];if(el&&el.textContent!==next)el.textContent=next});
}
const previousLayout=window.setLayout31;
window.setLayout31=function(layout){previousLayout(layout);applyStructure()};
const previousDesign=window.setDesign36;
window.setDesign36=function(key){previousDesign(key);applyStructure();requestAnimationFrame(refreshCopy)};
new MutationObserver(()=>{applyStructure();refreshCopy()}).observe(document.body,{childList:true,subtree:true});
applyStructure();
const css=document.createElement('style');css.id='evolvDesignSystemsV106';css.textContent=`
/* Shared motion and shell */
html[data-design] body,html[data-design] .phone,html[data-design] .card,html[data-design] .tabs,html[data-design] button{transition:background-color .25s ease,border-color .25s ease,color .25s ease,transform .18s ease}
html[data-design] body:before{content:"";position:fixed;inset:0;pointer-events:none;z-index:-1}
html[data-design] .phone{isolation:isolate}

/* Aurora: futuristic coaching lab */
html[data-design="aurora"]{--bg:#070817!important;--surface:#111126!important;--raised:#1b1938!important;--text:#fbf9ff!important;--muted:#aaa8c9!important;--line:#39345d!important;--blue:#a66cff!important;--glow:#67e8f9!important}
html[data-design="aurora"] body{background:radial-gradient(circle at 12% 4%,#7c3aed55 0,transparent 30%),radial-gradient(circle at 88% 28%,#06b6d455 0,transparent 27%),linear-gradient(155deg,#03040c,#0a0d22 45%,#160a29)!important}
html[data-design="aurora"] body:before{background:linear-gradient(90deg,transparent 49.7%,#a66cff10 50%,transparent 50.3%),linear-gradient(0deg,transparent 49.7%,#67e8f90d 50%,transparent 50.3%);background-size:42px 42px;mask-image:linear-gradient(to bottom,#0008,transparent 78%)}
html[data-design="aurora"] body :is(#dashboard,#nutrition,#training,#recovery,#coach,#progress,#profile) :is(.card,.v30-hero,.v30-water,.v30-streak,.v38-water,.v38-streak,.v77-training-tools,.v36-entry),html[data-design="aurora"] body>.modal-wrap .modal{background:linear-gradient(145deg,#1d1940cc,#0d1024d9)!important;border:1px solid #a78bfa45!important;border-radius:26px!important;box-shadow:none!important;backdrop-filter:blur(20px) saturate(125%)}
html[data-design="aurora"] :is(h1,.nav-title h1,.v30-hero h2){letter-spacing:-.035em;background:linear-gradient(95deg,#fff 20%,#d8b4fe 58%,#67e8f9);-webkit-background-clip:text;background-clip:text;color:transparent!important}
html[data-design="aurora"] body .screen :is(.button,.v30-main,.v41-cta,.primary){border-radius:999px!important;background:linear-gradient(110deg,#8b5cf6,#a855f7 46%,#22d3ee)!important;color:#fff!important;box-shadow:none!important}
html[data-design="aurora"] .tabs{bottom:12px;width:min(448px,calc(100% - 24px));height:72px;border:1px solid #a78bfa45!important;border-radius:24px!important;background:#111126dc!important;box-shadow:none!important;backdrop-filter:blur(22px)}
html[data-design="aurora"] .tabs .tab.active{color:#67e8f9!important}html[data-design="aurora"] .tabs .tab.active .v82-nav-icon{background:#8b5cf633;border-radius:12px}
html[data-design="aurora"] :is(.v30-ring,.score,.metric){border-radius:24px!important}

/* Ocean: calm biometric dashboard */
html[data-design="ocean"]{--bg:#031317!important;--surface:#092329!important;--raised:#10343b!important;--text:#effffc!important;--muted:#8cb6b5!important;--line:#194a50!important;--blue:#2dd4bf!important;--glow:#7ef4df!important}
html[data-design="ocean"] body{background:radial-gradient(ellipse at 85% 0,#0d948855 0,transparent 32%),radial-gradient(ellipse at 2% 82%,#155e7555 0,transparent 38%),linear-gradient(165deg,#020b0d,#062127 60%,#031317)!important}
html[data-design="ocean"] body:before{background:repeating-radial-gradient(circle at 85% 16%,transparent 0 36px,#5eead40b 37px 38px)}
html[data-design="ocean"] body :is(#dashboard,#nutrition,#training,#recovery,#coach,#progress,#profile) :is(.card,.v30-hero,.v30-water,.v30-streak,.v38-water,.v38-streak,.v77-training-tools,.v36-entry),html[data-design="ocean"] body>.modal-wrap .modal{background:linear-gradient(160deg,#0d3037e8,#071d22e8)!important;border:0!important;border-left:3px solid #2dd4bf!important;border-radius:14px!important;box-shadow:none!important}
html[data-design="ocean"] :is(.card,.v30-hero)>.eyebrow,html[data-design="ocean"] .section-head:after{color:#5eead4!important}
html[data-design="ocean"] body .screen :is(.button,.v30-main,.v41-cta,.primary){border-radius:12px!important;background:#2dd4bf!important;color:#02201e!important;box-shadow:none!important}
html[data-design="ocean"] .tabs{height:78px;border-top:2px solid #2dd4bf66!important;background:#061c21f2!important;box-shadow:none!important}
html[data-design="ocean"] .tabs .tab.active{color:#5eead4!important}html[data-design="ocean"] .bar{height:9px!important;background:#123940!important}html[data-design="ocean"] .bar i{background:linear-gradient(90deg,#14b8a6,#5eead4)!important}
html[data-design="ocean"] :is(h1,h2){letter-spacing:-.02em}html[data-design="ocean"] .v30-ring{box-shadow:none!important;outline:1px solid #5eead433;outline-offset:4px}

/* Ember: hard-edged strength mode */
html[data-design="ember"]{--bg:#050505!important;--surface:#11100f!important;--raised:#1c1917!important;--text:#fff8ed!important;--muted:#b8a999!important;--line:#40342a!important;--blue:#ff6a1a!important;--glow:#ff9a52!important}
html[data-design="ember"] body{background:radial-gradient(circle at 90% 4%,#f9731640 0,transparent 24%),linear-gradient(155deg,#030303,#0d0906 52%,#050505)!important}
html[data-design="ember"] body:before{background:repeating-linear-gradient(125deg,transparent 0 54px,#f9731609 55px 56px)}
html[data-design="ember"] body :is(#dashboard,#nutrition,#training,#recovery,#coach,#progress,#profile) :is(.card,.v30-hero,.v30-water,.v30-streak,.v38-water,.v38-streak,.v77-training-tools,.v36-entry),html[data-design="ember"] body>.modal-wrap .modal{background:#12100ff2!important;border:1px solid #4b392c!important;border-left:5px solid #ff6a1a!important;border-radius:4px!important;box-shadow:none!important;backdrop-filter:none!important}
html[data-design="ember"] :is(h1,h2,h3,.eyebrow,.button,.v30-main,.tabs .tab){text-transform:uppercase;letter-spacing:.055em;font-family:Inter,ui-sans-serif,system-ui,sans-serif!important;font-weight:900!important}
html[data-design="ember"] body .screen :is(.button,.v30-main,.v41-cta,.primary){border:1px solid #ff9a52!important;border-bottom:5px solid #9a3412!important;border-radius:2px!important;background:#ff6a1a!important;color:#120700!important;box-shadow:none!important}
html[data-design="ember"] body .screen :is(.button,.v30-main,.v41-cta,.primary):active{transform:translateY(3px)!important;border-bottom-width:2px!important;box-shadow:none!important}
html[data-design="ember"] .tabs{height:76px;border-radius:0!important;border-top:3px solid #ff6a1a!important;background:#090807fa!important;box-shadow:none!important}
html[data-design="ember"] .tabs .tab{font-size:9px!important}html[data-design="ember"] .tabs .tab.active{color:#ff7a2f!important}html[data-design="ember"] :is(.bar,.bar i){border-radius:0!important}
html[data-design="ember"] .v30-ring{border-radius:8px!important;background:linear-gradient(135deg,#ff6a1a var(--pct),#201b17 0)!important}html[data-design="ember"] .v30-ring:before{border-radius:4px!important}

/* Frost: bright premium wellness */
html[data-design="frost"]{--bg:#eef6fb!important;--surface:#ffffff!important;--raised:#e6f0f6!important;--text:#10263a!important;--muted:#5f7588!important;--line:#cbdce8!important;--blue:#3a8fd8!important;--glow:#287cc2!important}
html[data-design="frost"] body{background:radial-gradient(circle at 8% 3%,#ffffff 0,transparent 31%),radial-gradient(circle at 92% 18%,#a7dcff88 0,transparent 30%),linear-gradient(160deg,#ddecf7,#f8fbfd 56%,#e7f2f8)!important}
html[data-design="frost"] body:before{background:radial-gradient(circle at 18% 86%,#7dd3fc22 0,transparent 26%)}
html[data-design="frost"] body :is(#dashboard,#nutrition,#training,#recovery,#coach,#progress,#profile) :is(.card,.v30-hero,.v30-water,.v30-streak,.v38-water,.v38-streak,.v77-training-tools,.v36-entry),html[data-design="frost"] body>.modal-wrap .modal{background:#ffffffde!important;border:1px solid #d7e5ee!important;border-radius:28px!important;box-shadow:none!important;backdrop-filter:blur(18px)}
html[data-design="frost"] :is(h1,h2,h3){color:#10263a!important;letter-spacing:-.025em}html[data-design="frost"] .eyebrow{color:#287cc2!important}
html[data-design="frost"] body .screen :is(.button,.v30-main,.v41-cta,.primary){border-radius:16px!important;background:linear-gradient(135deg,#64b5f6,#2f83ca)!important;color:#fff!important;box-shadow:none!important}
html[data-design="frost"] .tabs{bottom:12px;width:min(448px,calc(100% - 24px));height:72px;border:1px solid #d7e5ee!important;border-radius:24px!important;background:#fffffff2!important;box-shadow:none!important;backdrop-filter:blur(20px)}
html[data-design="frost"] .tabs .tab{color:#6d8192!important}html[data-design="frost"] .tabs .tab.active{color:#287cc2!important}html[data-design="frost"] .tabs .tab.active .v82-nav-icon{background:#dceefa;border-radius:12px}
html[data-design="frost"] :is(input,select,textarea){background:#f3f8fb!important;color:#10263a!important;border-color:#cbdce8!important}

/* Layout model: Focus */
body[data-layout="focus"] .phone{max-width:540px!important;padding-inline:20px!important}
body[data-layout="focus"] .screen.active>.v30-hero,body[data-layout="focus"] #dashboard .v30-hero{padding:26px!important;min-height:230px;display:flex;flex-direction:column;justify-content:center}
body[data-layout="focus"] .screen.active>.section-head{margin-top:30px!important}
body[data-layout="focus"] .screen.active>.card:not(:first-of-type){box-shadow:none!important}
body[data-layout="focus"] .tabs{width:min(510px,calc(100% - 20px))!important}
body[data-layout="focus"]>.v103-global-profile{right:max(16px,calc((100vw - 540px)/2 + 20px))!important}

/* Layout model: Cards / desktop dashboard */
body[data-layout="cards"] .phone{max-width:720px!important;padding-inline:24px!important}
body[data-layout="cards"] .screen.active>.card,body[data-layout="cards"] .screen.active>.v30-hero{padding:20px!important}
body[data-layout="cards"] .tabs{width:min(720px,100%)!important}
body[data-layout="cards"]>.v103-global-profile{right:max(16px,calc((100vw - 720px)/2 + 24px))!important}
@media(min-width:700px){body[data-layout="cards"] #dashboard .v38-meals{display:grid;grid-template-columns:1fr 1fr;column-gap:20px}body[data-layout="cards"] #dashboard .v38-meal-row:nth-child(odd){border-right:1px solid var(--line);padding-right:18px}body[data-layout="cards"] .v30-toolrow{gap:12px!important}body[data-layout="cards"] .v30-two{grid-template-columns:1.2fr 1fr!important}}

/* Layout model: Minimal */
body[data-layout="minimal"] .phone{max-width:600px!important;padding-inline:20px!important}
body[data-layout="minimal"] :is(.card,.v30-hero,.v30-water,.v30-streak,.v77-training-tools){background:transparent!important;box-shadow:none!important;border:0!important;border-bottom:1px solid var(--line)!important;border-radius:0!important;padding-left:0!important;padding-right:0!important;backdrop-filter:none!important}
body[data-layout="minimal"] .section-head{margin-top:30px!important}body[data-layout="minimal"] .tabs{height:68px!important;border-radius:0!important;box-shadow:none!important;background:var(--bg)!important}
body[data-layout="minimal"] :is(.button,.v30-main,.v41-cta){box-shadow:none!important}
body[data-layout="minimal"]>.v103-global-profile{right:max(16px,calc((100vw - 600px)/2 + 20px))!important}

/* Design chooser previews now mirror the real systems */
.v36-option.aurora{border-radius:24px!important;background:linear-gradient(135deg,#1c1537,#0b1932)!important}.v36-option.aurora .v36-scene{box-shadow:inset 0 0 22px #a855f755}
.v36-option.ocean{border-radius:12px!important;border-left:4px solid #2dd4bf!important;background:#09262c!important}.v36-option.ocean .v36-scene i{border-radius:1px!important}
.v36-option.ember{border-radius:3px!important;border-left:5px solid #ff6a1a!important;background:#100d0b!important;box-shadow:6px 6px #000!important}.v36-option.ember .v36-scene,.v36-option.ember .v36-scene i{border-radius:1px!important}
.v36-option.frost{border-radius:24px!important;background:#f7fbfe!important;color:#17324a!important;box-shadow:0 12px 30px #52799422!important}
@media(max-width:699px){body[data-layout] .phone{max-width:480px!important;padding-inline:16px!important}body[data-layout] .tabs{width:100%!important}body[data-layout]>.v103-global-profile{right:16px!important}body[data-layout="focus"] .screen.active>.v30-hero{min-height:0}}
`;document.head.append(css);
window.EvolvDesignSystems={applyStructure};
})();
