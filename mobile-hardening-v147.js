/* EVOLV V147 - mobile interaction guardrails shared by every main view. */
(() => {
  const style = document.createElement('style');
  style.dataset.evolvV147 = 'mobile';
  style.textContent = `
    @media (max-width: 600px) {
      html,body{max-width:100%;overflow-x:clip}
      body,.phone,.screen{overscroll-behavior-x:none}
      button,[role="button"],summary,label.button{min-height:44px;touch-action:manipulation}
      button:where(.text-btn,.v109-icon-button,.v110-star,.v42-fav,.send),
      [role="button"]:empty{min-width:44px}
      input,select,textarea{font-size:16px!important}
      .modal-wrap,.v42-modal,.v61-scan{overscroll-behavior:contain}
      .modal,.v42-sheet,.v61-body{padding-bottom:max(24px,env(safe-area-inset-bottom))}
      .tabs{padding-bottom:max(6px,env(safe-area-inset-bottom))}
    }
  `;
  document.head.append(style);
  globalThis.EvolvV147 = { version: 147, mobile: true };
})();
