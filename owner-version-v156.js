(function () {
  'use strict';

  const OWNER_HASH = 'b3ac916f2659faad0f8e0a5db3a2b72ad3cc0786b391f0462557e5cd4e0abd29';
  const ACCESS_KEY = 'evolvOwnerVersionAccessV160';
  const VERSION_LABEL = 'EVOLV V160 · Phase 4G · Main';

  function toHex(buffer) {
    return Array.from(new Uint8Array(buffer), function (byte) {
      return byte.toString(16).padStart(2, '0');
    }).join('');
  }

  async function hashValue(value) {
    if (!window.crypto || !window.crypto.subtle || !window.TextEncoder) return '';
    const bytes = new TextEncoder().encode(value);
    return toHex(await window.crypto.subtle.digest('SHA-256', bytes));
  }

  function hasOwnerAccess() {
    try {
      return localStorage.getItem(ACCESS_KEY) === OWNER_HASH;
    } catch (error) {
      return false;
    }
  }

  function currentLanguage() {
    let value = '';
    try {
      value =
        (window.Evolv && window.Evolv.store && window.Evolv.store.get &&
          window.Evolv.store.get().appLanguage) ||
        (window.state && window.state.appLanguage) ||
        document.documentElement.lang ||
        'sv';
    } catch (error) {
      value = document.documentElement.lang || 'sv';
    }
    return String(value).toLowerCase().startsWith('sv') ? 'sv' : 'en';
  }

  function addStyles() {
    if (document.getElementById('ownerVersionPanelStyles')) return;
    const style = document.createElement('style');
    style.id = 'ownerVersionPanelStyles';
    style.textContent =
      '#ownerVersionPanel{display:flex;align-items:center;justify-content:space-between;' +
      'gap:16px;min-height:72px;padding:16px 18px;margin-top:16px;overflow:hidden}' +
      '#ownerVersionPanel .owner-version-copy{min-width:0}' +
      '#ownerVersionPanel .owner-version-eyebrow{margin:0 0 4px;font-size:12px;' +
      'font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:var(--muted)}' +
      '#ownerVersionPanel .owner-version-name{display:block;margin:0;font-size:18px;' +
      'line-height:1.2;color:var(--text);overflow-wrap:anywhere}' +
      '#ownerVersionPanel .owner-version-note{margin:5px 0 0;font-size:13px;' +
      'line-height:1.35;color:var(--muted)}' +
      '#ownerVersionPanel .owner-version-badge{display:grid;place-items:center;flex:0 0 auto;' +
      'min-width:58px;min-height:44px;padding:8px 10px;border:1px solid var(--line);' +
      'border-radius:14px;background:var(--raised);color:var(--text);font-size:13px;font-weight:900}' +
      '@media(max-width:380px){#ownerVersionPanel{padding:14px;gap:10px}' +
      '#ownerVersionPanel .owner-version-name{font-size:16px}}';
    document.head.appendChild(style);
  }

  function makeText(tag, className, value) {
    const node = document.createElement(tag);
    node.className = className;
    node.textContent = value;
    return node;
  }

  function renderOwnerPanel() {
    const existing = document.getElementById('ownerVersionPanel');
    if (!hasOwnerAccess()) {
      if (existing) existing.remove();
      return;
    }
    addStyles();
    const profile = document.getElementById('profile');
    if (!profile) return;
    const settingsBody = profile.querySelector(
      '#v124ProfileShell .v124-profile-group[data-group="settings"] .v124-profile-body'
    );
    const host = settingsBody || profile;
    const language = currentLanguage();
    if (existing) {
      if (existing.parentElement !== host) host.appendChild(existing);
      const eyebrow = existing.querySelector('.owner-version-eyebrow');
      const note = existing.querySelector('.owner-version-note');
      const eyebrowText = language === 'sv' ? 'Ägarvy' : 'Owner view';
      const noteText = language === 'sv' ? 'Aktiv mobilversion' : 'Active mobile version';
      if (eyebrow && eyebrow.textContent !== eyebrowText) eyebrow.textContent = eyebrowText;
      if (note && note.textContent !== noteText) note.textContent = noteText;
      return;
    }

    const panel = document.createElement('section');
    panel.id = 'ownerVersionPanel';
    panel.className = 'card owner-version-panel';
    panel.setAttribute('aria-label', language === 'sv' ? 'Versionsinformation för ägare' : 'Owner version information');

    const copy = document.createElement('div');
    copy.className = 'owner-version-copy';
    copy.appendChild(makeText('p', 'owner-version-eyebrow', language === 'sv' ? 'Ägarvy' : 'Owner view'));
    copy.appendChild(makeText('strong', 'owner-version-name', VERSION_LABEL));
    copy.appendChild(makeText('p', 'owner-version-note', language === 'sv' ? 'Aktiv mobilversion' : 'Active mobile version'));

    panel.appendChild(copy);
    panel.appendChild(makeText('span', 'owner-version-badge', 'V160'));
    host.appendChild(panel);
  }

  async function activateOwnerLink() {
    const url = new URL(window.location.href);
    const token = url.searchParams.get('ownerKey');
    const keepForHomeScreen = url.searchParams.get('ownerPinned') === '1';
    if (token) {
      const suppliedHash = await hashValue(token);
      if (suppliedHash === OWNER_HASH) {
        try {
          localStorage.setItem(ACCESS_KEY, OWNER_HASH);
        } catch (error) {
          return;
        }
      }
      if (!keepForHomeScreen || suppliedHash !== OWNER_HASH) {
        url.searchParams.delete('ownerKey');
        window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash);
      }
    }
    renderOwnerPanel();
  }

  const observer = new MutationObserver(renderOwnerPanel);
  observer.observe(document.documentElement, { childList: true, subtree: true });
  window.addEventListener('storage', renderOwnerPanel);
  window.addEventListener('evolv:statechange', renderOwnerPanel);
  document.addEventListener('click', function () {
    window.setTimeout(renderOwnerPanel, 0);
  });

  window.EvolvOwnerVersionV156 = {
    version: 160,
    visible: hasOwnerAccess,
    render: renderOwnerPanel
  };
  window.EvolvOwnerVersionV157 = window.EvolvOwnerVersionV156;
  window.EvolvOwnerVersionV158 = window.EvolvOwnerVersionV156;
  window.EvolvOwnerVersionV160 = window.EvolvOwnerVersionV156;

  activateOwnerLink();
})();
