(function () {
  'use strict';

  const VERSION = 'EVOLV V160 · Main · Training C';
  let queued = false;

  function language() {
    try {
      const value = window.Evolv?.store?.get?.().appLanguage || window.state?.appLanguage || document.documentElement.lang || 'sv';
      return String(value).toLowerCase().startsWith('sv') ? 'sv' : 'en';
    } catch (error) {
      return 'sv';
    }
  }

  function addStyles() {
    if (document.getElementById('v160SafeVersionStyles')) return;
    const style = document.createElement('style');
    style.id = 'v160SafeVersionStyles';
    style.textContent =
      '#v160SafeVersion{display:flex;align-items:center;justify-content:space-between;gap:12px;' +
      'min-height:68px;margin-top:14px;padding:14px 16px;border:1px solid var(--line);border-radius:16px;' +
      'background:var(--surface);color:var(--text);box-shadow:none}' +
      '#v160SafeVersion div{min-width:0}#v160SafeVersion p{margin:0;color:var(--muted);font-size:12px}' +
      '#v160SafeVersion strong{display:block;margin-top:4px;overflow-wrap:anywhere;font-size:15px;line-height:1.3}' +
      '#v160SafeVersion span{flex:0 0 auto;display:grid;place-items:center;min-width:54px;min-height:44px;' +
      'padding:7px 9px;border:1px solid var(--line);border-radius:13px;background:var(--raised);font-weight:900}' +
      '@media(max-width:360px){#v160SafeVersion{padding:13px;gap:8px}#v160SafeVersion strong{font-size:14px}}';
    document.head.appendChild(style);
  }

  function render() {
    const profile = document.getElementById('profile');
    if (!profile) return;
    addStyles();
    const settings = profile.querySelector('#v124ProfileShell .v124-profile-group[data-group="settings"] .v124-profile-body');
    const host = settings || profile;
    let panel = document.getElementById('v160SafeVersion');
    const sv = language() === 'sv';
    if (!panel) {
      panel = document.createElement('section');
      panel.id = 'v160SafeVersion';
      const copy = document.createElement('div');
      const label = document.createElement('p');
      const version = document.createElement('strong');
      const badge = document.createElement('span');
      copy.append(label, version);
      panel.append(copy, badge);
    }
    panel.querySelector('p').textContent = sv ? 'Aktiv mobilversion' : 'Active mobile version';
    panel.querySelector('strong').textContent = VERSION;
    panel.querySelector('span').textContent = 'V160';
    panel.setAttribute('aria-label', sv ? 'Versionsinformation' : 'Version information');
    if (panel.parentElement !== host || host.firstElementChild !== panel) host.prepend(panel);
  }

  function queue() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(function () {
      queued = false;
      render();
    });
  }

  document.addEventListener('DOMContentLoaded', queue, { once: true });
  document.addEventListener('click', queue);
  window.addEventListener('evolv:statechange', queue);
  new MutationObserver(queue).observe(document.documentElement, { childList: true, subtree: true });
  window.EvolvVersionDisplayV160 = { version: VERSION, render: queue };
  queue();
})();
