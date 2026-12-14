/* EVOLV privacy (v180)
 * - Shared bottom-sheet UI (EvolvSheet) used by privacy + premium.
 * - openPrivacyPolicy(): in-app policy (dist/privacy.html in an iframe, same file that is hosted publicly).
 * - openDataPrivacy(): real "Data & privacy" settings: policy, export backup, AI consent, install ID, delete all data.
 * - Turns the dead "terms and privacy policy" sentence on onboarding into real links.
 */
(function(root){
  'use strict';
  if (root.EvolvPrivacyV180) return;
  const cfg = root.EVOLV_CONFIG || {};
  const sv = () => { try { const p = root.Evolv?.store?.get?.() || {}; return String(p.appLanguage || (typeof state !== 'undefined' && state.appLanguage) || 'en').toLowerCase().startsWith('sv'); } catch { return true; } };
  const t = (s, e) => sv() ? s : e;
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const isPlaceholder = url => !url || /\[[^\]]+\]/.test(url);

  const css = document.createElement('style'); css.dataset.evolv = 'v180-sheet';
  css.textContent = [
    '.ev-sheet-wrap{position:fixed;inset:0;z-index:2000;display:flex;align-items:flex-end;justify-content:center;background:rgba(3,6,10,.64)}',
    '.ev-sheet{width:min(480px,100%);max-height:92vh;max-height:92dvh;overflow:auto;background:var(--surface,#111722);color:var(--text,#f5f8fc);border:1px solid var(--line,#263142);border-bottom:0;border-radius:20px 20px 0 0;padding:20px 20px calc(20px + env(safe-area-inset-bottom));box-sizing:border-box;-webkit-overflow-scrolling:touch}',
    '.ev-sheet.ev-full{height:92vh;height:92dvh;display:flex;flex-direction:column;padding:0}',
    '.ev-sheet-head{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 12px 12px 20px;border-bottom:1px solid var(--line,#263142)}',
    '.ev-sheet-title{font-size:20px;line-height:1.25;font-weight:700;margin:0 0 8px}',
    '.ev-sheet-head .ev-sheet-title{margin:0}',
    '.ev-sheet-text{font-size:15px;line-height:1.5;color:var(--muted,#9caabd);margin:0 0 12px}',
    '.ev-sheet-fine{font-size:12px;line-height:1.5;color:var(--muted,#9caabd);margin:12px 0 0}',
    '.ev-sheet iframe{flex:1;width:100%;border:0;background:#fff}',
    '.ev-btn{display:flex;align-items:center;justify-content:center;width:100%;min-height:48px;margin-top:10px;border-radius:12px;font:inherit;font-size:16px;font-weight:650;cursor:pointer;border:1px solid transparent}',
    '.ev-btn-primary{background:var(--blue,#36a3ff);color:#07111d}',
    '.ev-btn-secondary{background:var(--raised,#182130);color:var(--text,#f5f8fc);border-color:var(--line,#263142)}',
    '.ev-btn-ghost{background:transparent;color:var(--text,#f5f8fc)}',
    '.ev-btn-danger{background:transparent;color:var(--red,#ff6b7a);border-color:color-mix(in srgb,var(--red,#ff6b7a) 45%,transparent)}',
    '.ev-btn[disabled]{opacity:.5;cursor:default}',
    '.ev-close{min-width:44px;min-height:44px;border:0;border-radius:12px;background:var(--raised,#182130);color:var(--text,#f5f8fc);font-size:15px;font-weight:650;cursor:pointer;padding:0 14px}',
    '.ev-link{display:inline;min-height:0;padding:0;border:0;background:none;color:var(--blue,#36a3ff);font:inherit;text-decoration:underline;text-underline-offset:2px;cursor:pointer}',
    '.ev-rows{margin:8px 0 0;border-top:1px solid var(--line,#263142)}',
    '.ev-row{display:flex;align-items:center;gap:12px;min-height:56px;padding:8px 0;border-bottom:1px solid var(--line,#263142)}',
    '.ev-row-text{flex:1;min-width:0}.ev-row-text b{display:block;font-size:15px;font-weight:650}.ev-row-text small{display:block;font-size:13px;color:var(--muted,#9caabd);overflow-wrap:anywhere}',
    '.ev-row .ev-btn{width:auto;min-width:96px;margin:0;padding:0 14px;font-size:14px}',
    '.ev-plan{display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;min-height:64px;margin-top:10px;padding:12px 16px;border-radius:14px;border:1px solid var(--line,#263142);background:var(--raised,#182130);color:var(--text,#f5f8fc);font:inherit;text-align:left;cursor:pointer}',
    '.ev-plan b{font-size:16px}.ev-plan small{display:block;color:var(--muted,#9caabd);font-size:13px}.ev-plan .ev-price{font-weight:700;font-size:16px;white-space:nowrap}',
    '.ev-plan[aria-pressed="true"]{border-color:var(--blue,#36a3ff);box-shadow:inset 0 0 0 1px var(--blue,#36a3ff)}',
    '.ev-list{margin:4px 0 8px;padding-left:20px;color:var(--text,#f5f8fc);font-size:15px;line-height:1.6}',
    '.ev-status{margin:12px 0 0;font-size:14px;color:var(--muted,#9caabd);min-height:20px}',
    'body.light .ev-sheet-wrap{background:rgba(20,30,40,.4)}'
  ].join('\n');
  document.head.append(css);

  function openSheet(opts){
    const wrap = document.createElement('div'); wrap.className = 'ev-sheet-wrap'; wrap.setAttribute('role', 'dialog'); wrap.setAttribute('aria-modal', 'true');
    if (opts.id) { document.getElementById(opts.id)?.remove(); wrap.id = opts.id; }
    const sheet = document.createElement('div'); sheet.className = 'ev-sheet' + (opts.full ? ' ev-full' : '');
    if (opts.full) {
      sheet.innerHTML = '<div class="ev-sheet-head"><h2 class="ev-sheet-title">' + esc(opts.title) + '</h2><button type="button" class="ev-close" data-close>' + t('Stäng', 'Close') + '</button></div>';
    } else if (opts.title) {
      sheet.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px"><h2 class="ev-sheet-title">' + esc(opts.title) + '</h2><button type="button" class="ev-close" data-close aria-label="' + t('Stäng', 'Close') + '">' + t('Stäng', 'Close') + '</button></div>';
    }
    if (opts.body) sheet.append(opts.body);
    wrap.append(sheet);
    const close = () => { wrap.remove(); opts.onClose?.(); };
    wrap.addEventListener('click', e => { if (e.target === wrap || e.target.closest('[data-close]')) close(); });
    document.body.append(wrap);
    return { wrap, sheet, close };
  }
  root.EvolvSheet = Object.freeze({ open: openSheet, esc, t, sv });

  function openPrivacyPolicy(){
    const frame = document.createElement('iframe');
    frame.title = t('Integritetspolicy', 'Privacy policy');
    frame.src = 'privacy.html?embed=1' + (sv() ? '' : '&lang=en#en');
    const s = openSheet({ id: 'evPrivacyPolicy', full: true, title: t('Integritetspolicy', 'Privacy policy'), body: frame });
    if (!isPlaceholder(cfg.privacyUrl)) {
      const foot = document.createElement('div'); foot.style.cssText = 'padding:8px 20px calc(8px + env(safe-area-inset-bottom));border-top:1px solid var(--line,#263142)';
      foot.innerHTML = '<a class="ev-link" href="' + esc(cfg.privacyUrl) + '" target="_blank" rel="noopener">' + t('Öppna i webbläsaren', 'Open in browser') + '</a>';
      s.sheet.append(foot);
    }
  }

  async function deleteAllData(){
    if (!confirm(t('Radera ALL data i Evolve på den här enheten? Måltider, träning, vikt, foton och inställningar tas bort. Det går inte att ångra.', 'Delete ALL Evolve data on this device? Meals, workouts, weight, photos and settings are removed. This cannot be undone.'))) return;
    if (!confirm(t('Är du säker? Ladda ner en säkerhetskopia först om du vill behålla något.', 'Are you sure? Download a backup first if you want to keep anything.'))) return;
    try { localStorage.clear(); sessionStorage.clear(); } catch {}
    try {
      const names = indexedDB.databases ? (await indexedDB.databases()).map(d => d.name).filter(Boolean) : [];
      if (!names.includes('evolvMediaV160')) names.push('evolvMediaV160');
      await Promise.all(names.map(name => new Promise(res => { const req = indexedDB.deleteDatabase(name); req.onsuccess = req.onerror = req.onblocked = () => res(); })));
    } catch {}
    try { if (root.caches?.keys) for (const k of await caches.keys()) await caches.delete(k); } catch {}
    location.replace(location.pathname);
  }

  function exportData(){
    if (root.EvolvPhase4G1?.exportBackup) return root.EvolvPhase4G1.exportBackup();
    if (root.v57ExportBackup) return root.v57ExportBackup();
    alert(t('Exporten är inte tillgänglig just nu.', 'Export is not available right now.'));
  }

  function openDataPrivacy(){
    const body = document.createElement('div');
    const api = root.EvolvApi;
    const id = api?.installId?.() || '—';
    const consent = api?.hasAiConsent?.();
    body.innerHTML = '<p class="ev-sheet-text">' + t('Dina loggar sparas bara på den här enheten. Inget konto och ingen molnsynk.', 'Your logs are stored only on this device. No account and no cloud sync.') + '</p>' +
      '<div class="ev-rows">' +
      row(t('Integritetspolicy', 'Privacy policy'), t('Vad som sparas och vart det skickas', 'What is stored and where it goes'), t('Läs', 'Read'), 'policy') +
      row(t('Exportera data', 'Export data'), t('Ladda ner en säkerhetskopia (kan innehålla hälsodata)', 'Download a backup (may contain health data)'), t('Exportera', 'Export'), 'export') +
      row(t('AI-funktioner', 'AI features'), consent ? t('Godkänt. Data skickas till OpenAI när du använder AI.', 'Allowed. Data is sent to OpenAI when you use AI.') : t('Inte godkänt. Du får frågan första gången du använder AI.', 'Not allowed. You will be asked the first time you use AI.'), consent ? t('Återkalla', 'Withdraw') : t('Godkänn', 'Allow'), 'consent') +
      row(t('Installations-id', 'Installation ID'), esc(id), t('Kopiera', 'Copy'), 'copy') +
      '</div><button type="button" class="ev-btn ev-btn-danger" data-act="delete" style="margin-top:20px">' + t('Radera all data', 'Delete all data') + '</button>' +
      '<p class="ev-sheet-fine">' + t('Ange installations-id om du vill att vi raderar teknisk information på vår server: ', 'Include the installation ID if you want us to delete technical data on our server: ') + esc(cfg.supportEmail || '') + '</p>';
    const s = openSheet({ id: 'evDataPrivacy', title: t('Data och integritet', 'Data & privacy'), body });
    body.addEventListener('click', async e => {
      const act = e.target.closest('[data-act]')?.dataset.act; if (!act) return;
      if (act === 'policy') openPrivacyPolicy();
      if (act === 'export') exportData();
      if (act === 'consent') { api?.setAiConsent?.(!consent); s.close(); openDataPrivacy(); }
      if (act === 'copy') { try { await navigator.clipboard.writeText(id); root.toast?.(t('Kopierat', 'Copied')); } catch { prompt('ID', id); } }
      if (act === 'delete') deleteAllData();
    });
  }
  function row(title, sub, action, act){
    return '<div class="ev-row"><div class="ev-row-text"><b>' + esc(title) + '</b><small>' + sub + '</small></div><button type="button" class="ev-btn ev-btn-secondary" data-act="' + act + '">' + esc(action) + '</button></div>';
  }

  // Turn "terms and privacy policy" sentences into real links (onboarding variants in several modules/languages).
  const PHRASES = [/privacy policy/i, /integritetspolicyn?/i, /política de privacidad/i, /Datenschutzrichtlinie/i];
  function linkify(){
    document.querySelectorAll('p.muted, .g1-legal').forEach(p => {
      if (p.querySelector('[data-ev-privacy]')) return;
      const text = p.textContent || '';
      const hit = PHRASES.find(rx => rx.test(text));
      if (hit) {
        const m = text.match(hit), i = m.index;
        p.textContent = '';
        p.append(document.createTextNode(text.slice(0, i)));
        const b = document.createElement('button'); b.type = 'button'; b.className = 'ev-link'; b.dataset.evPrivacy = '1'; b.textContent = m[0];
        p.append(b, document.createTextNode(text.slice(i + m[0].length)));
        p.append(document.createTextNode(' '));
        const terms = document.createElement('a'); terms.className = 'ev-link'; terms.href = cfg.termsUrl || '#'; terms.target = '_blank'; terms.rel = 'noopener'; terms.textContent = t('Användarvillkor', 'Terms of use');
        p.append(terms);
      } else if (p.classList.contains('g1-legal')) {
        p.append(document.createTextNode(' '));
        const b = document.createElement('button'); b.type = 'button'; b.className = 'ev-link'; b.dataset.evPrivacy = '1'; b.textContent = t('Integritetspolicy', 'Privacy policy');
        p.append(b);
      }
    });
  }
  document.addEventListener('click', e => { if (e.target.closest('[data-ev-privacy]')) { e.preventDefault(); openPrivacyPolicy(); } });
  let queued = false;
  const schedule = () => { if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; linkify(); }); };
  new MutationObserver(schedule).observe(document.documentElement, { childList: true, subtree: true });
  schedule();

  root.openPrivacyPolicy = openPrivacyPolicy;
  root.openDataPrivacy = openDataPrivacy;
  root.evolvDeleteAllData = deleteAllData;
  root.EvolvPrivacyV180 = Object.freeze({ version: 180, openPrivacyPolicy, openDataPrivacy, deleteAllData, linkify });
})(window);
