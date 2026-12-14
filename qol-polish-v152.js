(() => {
  'use strict';

  function polish() {
    document.querySelectorAll('.screen').forEach(screen => screen.dataset.qol = '152');
    const coach = document.getElementById('chatText');
    if (coach) {
      const swedish = String(window.Evolv?.store?.get?.()?.appLanguage || (typeof state !== 'undefined' ? state.appLanguage : '')).startsWith('sv');
      coach.placeholder = swedish ? 'Skriv din fråga till coachen…' : 'Ask your coach…';
      coach.setAttribute('aria-label', coach.placeholder);
    }
  }

  const style = document.createElement('style');
  style.id = 'v152-qol-polish';
  style.textContent = `
    :root{--v152-gutter:clamp(14px,4.25vw,20px);--v152-card-gap:14px;--v152-radius:20px}
    html{-webkit-text-size-adjust:100%;text-size-adjust:100%;scroll-padding-bottom:110px}
    *,*::before,*::after{box-sizing:border-box}
    body,.phone,.screen{max-width:100%;overflow-x:hidden}
    .screen{min-width:0;width:100%;font-size:15px;line-height:1.45;padding-bottom:max(22px,env(safe-area-inset-bottom))}
    .screen>*{min-width:0}
    .screen :is(h1,h2,h3,h4,p,small,strong,span,label,button,a){overflow-wrap:anywhere}
    .screen :is(h1,h2,h3,h4){margin-top:0;text-wrap:balance;text-shadow:none!important;-webkit-text-stroke:0!important}
    .screen>.nav-title{min-height:54px!important;margin:0 0 13px!important;gap:10px!important;align-items:center!important}
    .screen>.nav-title :is(h1,h2),.screen>.nav-title:is(h1,h2){font-size:26px!important;line-height:1.12!important;letter-spacing:-.025em!important;margin:0!important;max-width:100%}
    .screen>.nav-title :is(p,.muted,small){font-size:13px!important;line-height:1.4!important;margin-top:4px!important}
    .screen .section-head{min-height:46px!important;margin:19px 0 9px!important;gap:10px!important;align-items:center!important}
    .screen .section-head h2,#dashboard .v38-section h2,#v109ActivityHistory .v109-diary-head h2{font-size:20px!important;line-height:1.2!important;letter-spacing:-.015em!important;margin:0!important}
    .screen :is(.card,.v30-hero)>h2,.screen :is(.card,.v30-hero)>div>h2,.screen .card header h2{font-size:20px!important;line-height:1.22!important;letter-spacing:-.012em!important;margin-bottom:7px!important}
    .screen .card h3{font-size:16px!important;line-height:1.28!important;margin-bottom:5px!important}
    .screen :is(.eyebrow,.caption){font-size:11px!important;line-height:1.3!important;letter-spacing:.095em!important}
    .screen :is(.muted,.helper,.sub,.meta),.screen small{font-size:12.5px!important;line-height:1.42!important}
    .screen>.card,.screen>.v30-hero{width:100%;margin:0 0 var(--v152-card-gap)!important}
    #nutrition>.card,#training>.card,#recovery>.card,#coach>.card,#progress>.card{padding:17px!important}
    #dashboard .v38-header h1{font-size:26px!important;line-height:1.12!important;margin:0!important}
    #dashboard .v38-header p{font-size:13px!important;margin-top:4px!important}
    #dashboard .v30-hero{padding:20px!important}
    #dashboard .v30-hero h2{font-size:24px!important;line-height:1.16!important;margin:7px 0 20px!important}
    #dashboard .v32-macro-top span{font-size:14px!important}#dashboard .v32-macro-top b{font-size:15px!important}#dashboard .v32-macro-top small{font-size:11.5px!important}
    #dashboard .v38-meal-copy b{font-size:15px!important;line-height:1.25!important}#dashboard .v38-meal-copy small{font-size:12.5px!important;line-height:1.4!important}
    #dashboard :is(.v38-meal,.v109-activity-row,.v110-action-row){min-width:0}
    #nutrition .v30-nutrition{padding:17px!important}
    #nutrition .v30-nutrition .v30-ring>b{font-size:32px!important}
    #nutrition .v30-macro span{font-size:14px!important}#nutrition .v30-macro b{font-size:15px!important}
    #training .v37-start h2,#training .v110-training-head h2{font-size:20px!important;line-height:1.2!important}
    #training .card h2{font-size:19px!important}
    #training :is(.v37-template,.v77-tool,.v110-log-row)>*{min-width:0}
    #recovery .v110-recovery h2,#progress .v110-progress-card h2{font-size:20px!important;line-height:1.2!important}
    #coach .message,#coach .coach-message,#coach .response{font-size:14px!important;line-height:1.52!important;max-width:100%}
    #coach .chat-input{width:100%!important;max-width:100%!important;gap:8px!important;padding-inline:0!important}
    #coach #chatText{min-height:48px!important;max-height:120px!important;padding:12px 14px!important;font-size:16px!important;line-height:1.4!important;resize:none}
    #progress .v110-progress-tabs{scroll-snap-type:x proximity;scrollbar-width:none;-ms-overflow-style:none;padding:1px 0 8px!important}
    #progress .v110-progress-tabs::-webkit-scrollbar{display:none}
    #progress .v110-progress-tabs button{scroll-snap-align:start;flex:0 0 auto;font-size:12.5px!important;padding-inline:12px!important}
    #progress .range{min-width:0;overflow:hidden}
    #progress .range button{min-width:44px!important;flex:1 1 44px!important;font-size:12.5px!important}
    #profile>.v31-head{gap:13px!important;margin:0 0 16px!important}
    #profile>.v31-head h1{font-size:25px!important;line-height:1.12!important;letter-spacing:-.02em!important}
    #profile>.v31-head p{font-size:13px!important;line-height:1.4!important}
    .v124-profile-copy b{font-size:15px!important;line-height:1.25!important}.v124-profile-copy small{font-size:12px!important;line-height:1.4!important}
    .v124-profile-group>summary{padding:13px 12px!important;gap:11px!important;min-height:68px!important}
    .v124-profile-body{padding:0 12px 12px!important}
    .screen :is(button,[role="button"],summary,.button,.text-btn){min-height:44px;touch-action:manipulation}
    .screen :is(input:not([type="checkbox"]):not([type="radio"]),select,textarea){min-height:44px;max-width:100%;font-size:16px!important;color:var(--text)!important;-webkit-text-fill-color:var(--text)!important}
    .screen :is(button,.button,.text-btn){font-size:14px;line-height:1.25;white-space:normal}
    :is(button,a,input,select,textarea,summary):focus-visible{outline:3px solid color-mix(in srgb,var(--primary,var(--blue)) 52%,transparent)!important;outline-offset:2px!important}
    body>.modal-wrap{padding:max(8px,env(safe-area-inset-top)) 8px max(8px,env(safe-area-inset-bottom))!important;align-items:flex-end!important}
    body>.modal-wrap>.modal,.v30-modal>.modal{width:min(100%,480px)!important;max-height:calc(100dvh - max(16px,env(safe-area-inset-top) + env(safe-area-inset-bottom)))!important;overflow-x:hidden!important;overflow-y:auto!important;padding:18px!important;border-radius:22px 22px 16px 16px!important}
    body>.modal-wrap>.modal h2,.v41-sheet h2,.v149-value-dialog h2{font-size:21px!important;line-height:1.2!important;letter-spacing:-.015em!important;overflow-wrap:anywhere}
    body>.modal-wrap>.modal h3,.v41-sheet h3{font-size:16px!important;line-height:1.3!important}
    .v41-modal{position:fixed!important;inset:0!important;height:100dvh!important;max-height:100dvh!important;padding:0!important;overflow:hidden!important}
    .v41-sheet{width:min(100%,480px)!important;max-height:calc(100dvh - 8px)!important;padding-inline:15px!important;overflow-x:hidden!important;overflow-y:auto!important}
    .v41-sheet header h2{font-size:20px!important}.v41-food-main b{font-size:14.5px!important}.v41-food-main small{font-size:11.5px!important}
    .toast{top:auto!important;width:max-content!important;height:auto!important;min-height:0!important;max-width:calc(100vw - 28px)!important;bottom:calc(92px + env(safe-area-inset-bottom))!important;white-space:normal!important;text-align:center!important;pointer-events:none!important}
    .tabs{max-width:100vw!important;padding-inline:max(8px,env(safe-area-inset-left)) max(8px,env(safe-area-inset-right))!important}
    .tabs .tab{min-width:0!important;min-height:54px!important;padding-inline:2px!important}.tabs .tab>span:last-child{font-size:9.5px!important;line-height:1.15!important;white-space:nowrap!important}
    @media(max-width:360px){
      :root{--v152-gutter:14px;--v152-card-gap:12px}
      .screen>.nav-title :is(h1,h2),.screen>.nav-title:is(h1,h2),#dashboard .v38-header h1{font-size:24px!important}
      .screen .section-head h2,#dashboard .v38-section h2,#v109ActivityHistory .v109-diary-head h2{font-size:19px!important}
      .screen :is(.card,.v30-hero)>h2,.screen :is(.card,.v30-hero)>div>h2{font-size:19px!important}
      #dashboard .v30-hero{padding:17px!important}#dashboard .v30-hero h2{font-size:22px!important;margin-bottom:18px!important}
      #nutrition>.card,#training>.card,#recovery>.card,#coach>.card,#progress>.card{padding:15px!important}
      #profile>.v31-head h1{font-size:23px!important}
      .v124-profile-group>summary{padding-inline:10px!important}.v124-profile-body{padding-inline:10px!important}
      body>.modal-wrap>.modal,.v30-modal>.modal{padding:16px!important}
      .tabs .tab>span:last-child{font-size:9px!important}
    }
    @media(min-width:700px){
      .screen>.nav-title :is(h1,h2),.screen>.nav-title:is(h1,h2){font-size:28px!important}
      #dashboard .v38-header h1{font-size:29px!important}#dashboard .v30-hero h2{font-size:27px!important}
      .screen .section-head h2{font-size:22px!important}
    }
    @media(prefers-reduced-motion:reduce){*,*::before,*::after{scroll-behavior:auto!important;animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important}}
  `;
  document.head.append(style);
  const keepFinal = () => { if (document.head.lastElementChild !== style) document.head.append(style); polish(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', keepFinal, { once: true });
  else keepFinal();
  setTimeout(keepFinal, 300);
  polish();
  window.EvolvQolV152 = { version: 152, polish };
})();
