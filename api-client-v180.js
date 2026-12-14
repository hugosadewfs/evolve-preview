/* EVOLV API client (v180)
 * - Rewrites same-origin fetch('/api/...') calls to EVOLV_CONFIG.apiBase so the iOS app (capacitor://localhost) reaches the hosted backend.
 * - Attaches a per-install signed token (issued by POST /api/install) to every API call.
 * - Attaches the verified Apple subscription JWS (set by premium-iap-v180.js) so the backend can gate Premium AI.
 * - Asks for explicit consent before the first AI request (health data, GDPR art. 9).
 * Never contains an API key.
 */
(function(root){
  'use strict';
  if (root.EvolvApi) return;
  const cfg = root.EVOLV_CONFIG || { apiBase: '' };
  const base = String(cfg.apiBase || '').replace(/\/+$/, '');
  const nativeFetch = root.fetch.bind(root);
  const ID_KEY = 'evolvInstallIdV1', TOKEN_KEY = 'evolvInstallTokenV1', CONSENT_KEY = 'evolvAiConsentV1';
  const AI_PATHS = /^\/api\/(ai|recipes)(\?|$)/;
  const isNative = () => Boolean(root.Capacitor?.isNativePlatform?.());
  const sv = () => { try { const p = root.Evolv?.store?.get?.() || {}; return String(p.appLanguage || (typeof state !== 'undefined' && state.appLanguage) || document.documentElement.lang || 'en').toLowerCase().startsWith('sv'); } catch { return true; } };
  const read = key => { try { return localStorage.getItem(key); } catch { return null; } };
  const write = (key, value) => { try { value == null ? localStorage.removeItem(key) : localStorage.setItem(key, value); } catch {} };

  function installId(){
    let id = read(ID_KEY);
    if (!id || !/^[0-9a-f-]{36}$/i.test(id)) { id = root.crypto?.randomUUID ? root.crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, () => (Math.random() * 16 | 0).toString(16)); write(ID_KEY, id); }
    return id;
  }
  function cachedToken(){
    try { const t = JSON.parse(read(TOKEN_KEY) || 'null'); if (t && t.token && Number(t.expiresAt) > Date.now() + 60000) return t.token; } catch {}
    return null;
  }
  let pending = null;
  function ensureToken(force){
    if (!force) { const t = cachedToken(); if (t) return Promise.resolve(t); }
    if (pending) return pending;
    pending = nativeFetch(base + '/api/install', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ installId: installId(), platform: isNative() ? 'ios' : 'web' }) })
      .then(async r => { const data = await r.json().catch(() => ({})); if (!r.ok || !data.token) throw new Error(data.error || 'Install token unavailable'); write(TOKEN_KEY, JSON.stringify({ token: data.token, expiresAt: data.expiresAt })); return data.token; })
      .finally(() => { pending = null; });
    return pending;
  }

  function hasAiConsent(){ return read(CONSENT_KEY) === 'yes'; }
  function setAiConsent(on){ write(CONSENT_KEY, on ? 'yes' : null); }
  function askAiConsent(){
    if (hasAiConsent()) return Promise.resolve(true);
    return new Promise(resolve => {
      const s = sv();
      const wrap = document.createElement('div'); wrap.className = 'ev-sheet-wrap open'; wrap.setAttribute('role', 'dialog'); wrap.setAttribute('aria-modal', 'true');
      wrap.innerHTML = '<div class="ev-sheet"><h2 class="ev-sheet-title">' + (s ? 'Använda AI-funktioner?' : 'Use AI features?') + '</h2>' +
        '<p class="ev-sheet-text">' + (s ? 'För att svara skickas din fråga, eventuell bild och ett utdrag ur dina loggar (t.ex. träning, kost, vikt och sömn) via vår server till OpenAI. Det kan vara hälsouppgifter. Inget sparas på vår server.' : 'To answer, your question, any photo and an extract of your logs (e.g. training, nutrition, weight and sleep) are sent via our server to OpenAI. This can include health data. Nothing is stored on our server.') + '</p>' +
        '<p class="ev-sheet-text"><button type="button" class="ev-link" data-ev-privacy>' + (s ? 'Läs integritetspolicyn' : 'Read the privacy policy') + '</button></p>' +
        '<button type="button" class="ev-btn ev-btn-primary" data-yes>' + (s ? 'Jag godkänner' : 'I agree') + '</button>' +
        '<button type="button" class="ev-btn ev-btn-ghost" data-no>' + (s ? 'Inte nu' : 'Not now') + '</button></div>';
      const done = ok => { wrap.remove(); if (ok) setAiConsent(true); resolve(ok); };
      wrap.querySelector('[data-yes]').onclick = () => done(true);
      wrap.querySelector('[data-no]').onclick = () => done(false);
      wrap.querySelector('[data-ev-privacy]').onclick = () => root.openPrivacyPolicy?.();
      document.body.append(wrap);
    });
  }

  function consentResponse(){
    const s = sv();
    return new Response(JSON.stringify({ code: 'AI_CONSENT_REQUIRED', error: s ? 'AI används inte utan ditt godkännande.' : 'AI is not used without your consent.' }), { status: 403, headers: { 'content-type': 'application/json' } });
  }
  function unavailableResponse(){
    const s = sv();
    return new Response(JSON.stringify({ code: 'AI_NOT_CONFIGURED', error: s ? 'AI-tjänsten är inte ansluten i den här versionen.' : 'The AI service is not connected in this build.' }), { status: 503, headers: { 'content-type': 'application/json' } });
  }

  async function apiFetch(path, init){
    init = Object.assign({}, init || {});
    if (AI_PATHS.test(path) && !(await askAiConsent())) return consentResponse();
    if (isNative() && !base) return unavailableResponse();
    let token;
    try { token = await ensureToken(false); } catch { return unavailableResponse(); }
    const send = tok => {
      const headers = new Headers(init.headers || {});
      headers.set('x-evolv-install', tok);
      const jws = root.EvolvEntitlement?.jws?.();
      if (jws) headers.set('x-evolv-transaction', jws);
      return nativeFetch(base + path, Object.assign({}, init, { headers, credentials: 'omit' }));
    };
    let response = await send(token);
    if (response.status === 401) {
      try { token = await ensureToken(true); response = await send(token); } catch {}
    }
    if (response.status === 402) setTimeout(() => root.openPremium?.(), 0);
    return response;
  }

  root.fetch = function(input, init){
    const url = typeof input === 'string' ? input : (input && input.url) || '';
    if (typeof input === 'string' && url.startsWith('/api/') && !url.startsWith('/api/install') && !url.startsWith('/api/product-image/')) return apiFetch(url, init);
    return nativeFetch(input, init);
  };
  root.EvolvApi = Object.freeze({ version: 180, base, installId, ensureToken, hasAiConsent, setAiConsent, askAiConsent, fetch: apiFetch, url: path => base + path });
})(window);
