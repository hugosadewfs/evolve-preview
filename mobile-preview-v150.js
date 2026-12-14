(() => {
  const params = new URLSearchParams(location.search);
  if (params.get('mobile') !== '1') return;

  document.documentElement.dataset.evolvPreview = 'mobile';
  const style = document.createElement('style');
  style.id = 'evolv-mobile-preview-v150';
  style.textContent = `
    html[data-evolv-preview="mobile"] { background: #020407 !important; }
    html[data-evolv-preview="mobile"] body {
      width: 100% !important;
      max-width: none !important;
      margin: 0 !important;
      background: radial-gradient(circle at 50% -10%, color-mix(in srgb, var(--blue) 12%, transparent), transparent 34%), #020407 !important;
    }
    html[data-evolv-preview="mobile"] .phone {
      width: min(430px, 100vw) !important;
      max-width: 430px !important;
      margin-inline: auto !important;
      padding-inline: 16px !important;
      border-inline: 1px solid color-mix(in srgb, var(--line) 72%, transparent);
      box-shadow: 0 0 54px rgba(0, 0, 0, .42);
    }
    html[data-evolv-preview="mobile"] .tabs {
      width: min(430px, 100vw) !important;
      max-width: 430px !important;
      margin-inline: auto !important;
    }
    html[data-evolv-preview="mobile"] .modal-wrap { justify-content: center !important; }
    html[data-evolv-preview="mobile"] .modal {
      width: min(430px, 100vw) !important;
      max-width: 430px !important;
    }
    html[data-evolv-preview="mobile"] .chat-input {
      left: 50% !important;
      right: auto !important;
      width: min(398px, calc(100vw - 32px)) !important;
      transform: translateX(-50%) !important;
    }
    html[data-evolv-preview="mobile"] .fab,
    html[data-evolv-preview="mobile"] .recipe-launcher {
      right: max(16px, calc(50vw - 199px)) !important;
    }
    @media (max-width: 430px) {
      html[data-evolv-preview="mobile"] .phone { border-inline: 0; box-shadow: none; }
    }
  `;
  document.head.append(style);
})();
