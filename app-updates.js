(function () {
  'use strict';
  if (window.EvolvUpdates) return;
  const current = document.querySelector('meta[name="evolv-release"]')?.content;
  if (!/^[a-f0-9]{20}$/.test(current || '')) return;
  const endpoint = new URL('test-v110.html', location.href.split(/[?#]/)[0].replace(/[^/]*$/, '')).pathname; // relative to the page's folder (works under a subpath like GitHub Pages)
  const interval = 5 * 60 * 1000;
  let candidate = null, dismissed = null, pending = null, lastCheck = 0;
  let status = 'idle', detail = '', applying = false, storageFailed = false;
  const edits = new Map();
  const text = (sv, en) => {
    let lang = document.documentElement.lang;
    try { lang = window.Evolv?.store?.get().appLanguage || lang; } catch (_) {}
    if (lang === 'auto') lang = navigator.language;
    return String(lang || 'en').startsWith('sv') ? sv : en;
  };
  const setText = (node, value) => { if (node.textContent !== value) node.textContent = value; };
  const visible = node => node?.getClientRects().length > 0 && getComputedStyle(node).visibility !== 'hidden';
  function value(node) { return node.type === 'checkbox' || node.type === 'radio' ? node.checked : node.isContentEditable ? node.textContent : node.value; }
  function remember(event) {
    const node = event.target;
    if (node.matches?.('input,textarea,select,[contenteditable="true"]') && !edits.has(node)) edits.set(node, value(node));
  }
  document.addEventListener('focusin', remember, true);
  document.addEventListener('beforeinput', remember, true);
  window.addEventListener('evolv-storage-error', () => { storageFailed = true; });
  function blocked() {
    if (storageFailed) return text('Uppdatering pausad: appen har rapporterat ett sparfel. Säkerhetskopiera dina uppgifter först.', 'Update paused: the app reported a save error. Back up your data first.');
    if (!window.Evolv?.store) return text('Vänta tills appen har laddats klart.', 'Wait until the app has finished loading.');
    if (window.Evolv.store.get().workoutDraft?.active) return text('Avsluta ditt pågående pass innan du uppdaterar.', 'Finish your active workout before updating.');
    if (visible(document.querySelector('#auth.active,#onboarding.active'))) return text('Slutför din profil innan du uppdaterar.', 'Complete your profile before updating.');
    if ([...document.querySelectorAll('[role="dialog"],dialog[open],.modal,.modal-backdrop,.v41-overlay,[aria-busy="true"]')].some(visible)) return text('Spara och stäng den öppna dialogen eller vänta tills arbetet är klart.', 'Save and close the open dialog or wait for the current action to finish.');
    for (const [node, original] of edits) {
      if (!node.isConnected) { edits.delete(node); continue; }
      if (value(node) !== original) return text('Du har ändrat ett textfält. Spara eller stäng redigeringen innan du uppdaterar.', 'You changed a field. Save or close the editor before updating.');
    }
    // Chat responses and capture flows may still be running without an ARIA busy flag.
    if (visible(document.querySelector('#coach.active'))) return text('Låt coachen svara klart och öppna Profil innan du uppdaterar.', 'Let the coach finish responding and open Profile before updating.');
    return '';
  }
  function message() {
    if (detail) return detail;
    if (status === 'checking') return text('Kontrollerar uppdateringar…', 'Checking for updates…');
    if (status === 'error') return text('Kunde inte kontrollera just nu. Du kan fortsätta använda appen och försöka igen.', 'Could not check right now. Keep using the app and try again later.');
    if (candidate) return text('En annan publicerad version finns. Uppdatera när du är klar; appen laddas aldrig om automatiskt.', 'Another published version is available. Update when ready; the app never reloads automatically.');
    if (status === 'current') return text('Du använder den senaste publicerade versionen.', 'You are using the latest published version.');
    return text('Uppdateringar kontrolleras när appen öppnas eller återupptas.', 'Updates are checked when the app opens or resumes.');
  }
  function button(label, action) { const node = document.createElement('button'); node.type = 'button'; node.className = 'button secondary'; node.textContent = label; node.onclick = action; return node; }
  function panel(id, banner) {
    const node = document.createElement('section'); node.id = id; node.className = 'evolv-update-panel';
    const title = document.createElement('strong'), copy = document.createElement('p'), actions = document.createElement('div');
    copy.setAttribute('role', 'status'); copy.setAttribute('aria-live', 'polite'); actions.className = 'evolv-update-actions';
    const check = button('', () => checkNow(true)), apply = button('', applyUpdate);
    check.dataset.action = 'check'; apply.dataset.action = 'apply'; actions.append(check, apply);
    if (banner) { const later = button('', () => { dismissed = candidate; render(); }); later.dataset.action = 'later'; actions.append(later); }
    node.append(title, copy, actions); return node;
  }
  function updatePanel(node, banner) {
    setText(node.querySelector('strong'), banner ? text('Uppdatering tillgänglig', 'Update available') : text('Appuppdateringar', 'App updates') + ' · ' + current.slice(0, 8));
    setText(node.querySelector('p'), message());
    const check = node.querySelector('[data-action="check"]'), apply = node.querySelector('[data-action="apply"]'), later = node.querySelector('[data-action="later"]');
    setText(check, text('Sök uppdatering', 'Check for updates')); check.disabled = !!pending || applying; check.hidden = banner;
    setText(apply, text('Uppdatera', 'Update')); apply.hidden = !candidate; apply.disabled = !!pending || applying;
    if (later) { setText(later, text('Senare', 'Later')); later.disabled = applying; }
  }
  function render() {
    for (const node of edits.keys()) if (!node.isConnected) edits.delete(node);
    const profile = document.getElementById('profile');
    const host = profile?.querySelector('#v124ProfileShell .v124-profile-group[data-group="settings"] .v124-profile-body') || profile;
    if (host) {
      let settings = document.getElementById('evolvUpdateSettings');
      if (!settings) settings = panel('evolvUpdateSettings', false);
      if (settings.parentElement !== host) host.append(settings);
      updatePanel(settings, false);
    }
    let banner = document.getElementById('evolvUpdateNotice');
    if (candidate && dismissed !== candidate) {
      if (!banner) { banner = panel('evolvUpdateNotice', true); (document.querySelector('.phone') || document.body).prepend(banner); }
      updatePanel(banner, true);
    } else banner?.remove();
  }
  async function fetchRelease() {
    const controller = new AbortController(), timer = setTimeout(() => controller.abort(), 10000);
    try {
      const url = new URL(endpoint, location.origin); url.searchParams.set('releaseCheck', String(Date.now()));
      const response = await fetch(url, { cache: 'no-store', credentials: 'same-origin', signal: controller.signal });
      if (!response.ok || new URL(response.url).origin !== location.origin || !response.headers.get('content-type')?.includes('text/html')) throw Error('Invalid release response');
      const source = await response.text();
      if (source.length > 2 * 1024 * 1024) throw Error('Unexpected response size');
      const match = source.match(/<meta name="evolv-release" content="([a-f0-9]{20})">/);
      if (!match) throw Error('Release marker missing');
      return match[1];
    } finally { clearTimeout(timer); }
  }
  function checkNow(manual = false) {
    if (pending) return pending;
    if (!manual && Date.now() - lastCheck < interval) return Promise.resolve(false);
    lastCheck = Date.now(); status = 'checking'; detail = '';
    pending = fetchRelease().then(release => { candidate = release === current ? null : release; status = 'current'; return true; })
      .catch(() => { status = 'error'; candidate = null; return false; })
      .finally(() => { pending = null; render(); });
    render(); return pending;
  }
  async function applyUpdate() {
    if (applying || pending || !candidate) return;
    detail = blocked(); if (detail) { render(); return; }
    applying = true; render();
    try {
      // Revalidate after the click: a deployment may have been rolled back meanwhile.
      if (!await checkNow(true) || !candidate) return;
      detail = blocked(); if (detail) return;
      const url = new URL(location.href);
      // Keep the same origin and path: changing paths can select a different storage namespace.
      url.searchParams.set('update', candidate);
      location.assign(url.href);
    } catch (_) { status = 'error'; }
    finally { applying = false; render(); }
  }
  const style = document.createElement('style');
  style.textContent = '.evolv-update-panel{box-sizing:border-box;min-width:0;margin:12px 0;padding:14px;border:1px solid var(--line);border-radius:16px;background:var(--surface);color:var(--text);text-align:left;box-shadow:none}.evolv-update-panel strong{display:block;font-size:15px;line-height:1.4;overflow-wrap:anywhere}.evolv-update-panel p{font-size:13px;line-height:1.5;margin:6px 0 10px;color:var(--muted);overflow-wrap:anywhere}.evolv-update-actions{display:flex;flex-wrap:wrap;gap:8px}.evolv-update-panel button{min-height:44px;min-width:44px;max-width:100%;white-space:normal;font-size:14px}.evolv-update-panel [hidden]{display:none!important}';
  document.head.append(style);
  // No full-document observer or polling loop: render only after actual app interactions.
  document.addEventListener('click', () => requestAnimationFrame(render));
  window.addEventListener('evolv:statechange', render);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) checkNow(); });
  window.addEventListener('pageshow', () => checkNow());
  window.addEventListener('online', () => checkNow());
  window.EvolvUpdates = Object.freeze({ current, check: () => checkNow(true) });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => { render(); checkNow(); }, { once: true });
  else { render(); checkNow(); }
})();
