/* EVOLV Premium via Apple In-App Purchase (v180)
 * Uses the Capacitor plugin @capgo/native-purchases (StoreKit 2, no third-party account).
 * - Premium state comes ONLY from StoreKit's current entitlements (verified by StoreKit on device).
 *   Any premium flag in localStorage / the profile store is overwritten by the entitlement.
 * - The signed transaction (JWS) is sent to the backend with each AI call (x-evolv-transaction),
 *   where it is verified against Apple's root certificate. The backend is the real gate.
 * - On web/preview there is no App Store: Premium is shown as unavailable, never faked.
 */
(function(root){
  'use strict';
  if (root.EvolvPremiumV180) return;
  const cfg = root.EVOLV_CONFIG || {};
  const PRODUCTS = (cfg.iap && cfg.iap.products) || [];
  const IDS = PRODUCTS.map(p => p.id);
  const S = () => root.EvolvSheet;
  const sv = () => S()?.sv?.() ?? false;
  const t = (a, b) => sv() ? a : b;
  const esc = v => (S()?.esc || String)(v);
  const isNative = () => Boolean(root.Capacitor?.isNativePlatform?.());
  let plugin = null;
  function store(){
    if (!isNative()) return null;
    if (!plugin) plugin = root.Capacitor.Plugins?.NativePurchases || root.Capacitor.registerPlugin?.('NativePurchases') || null;
    return plugin;
  }

  const ent = { active: false, productId: null, expiresAt: null, jws: null, checked: false, error: null };
  const prices = {};
  // Full StoreKit product info (localized price, numeric price, currency, introductory offer) keyed by product id.
  const offers = {};

  function activePurchase(list){
    const now = Date.now();
    return (list || []).filter(p => IDS.includes(p.productIdentifier) && !p.revocationDate && p.isActive !== false &&
      (!p.expirationDate || Date.parse(p.expirationDate) > now) &&
      !['expired', 'revoked'].includes(p.subscriptionState))
      .sort((a, b) => Date.parse(b.expirationDate || 0) - Date.parse(a.expirationDate || 0))[0] || null;
  }

  async function refresh(){
    const np = store();
    if (!np) { set(null); ent.checked = true; return ent; }
    try {
      const res = await np.getPurchases({ productType: 'subs', onlyCurrentEntitlements: true });
      set(activePurchase(res && res.purchases));
      ent.error = null;
    } catch (e) { ent.error = String(e && e.message || e); }
    ent.checked = true;
    return ent;
  }
  function set(p){
    ent.active = Boolean(p);
    ent.productId = p ? p.productIdentifier : null;
    ent.expiresAt = p ? (p.expirationDate || null) : null;
    ent.jws = p ? (p.jwsRepresentation || null) : null;
    apply();
  }

  // Make every legacy premium check (state.premium, store profile premium/premiumAccessVersion) follow the entitlement.
  function planName(){ const p = PRODUCTS.find(x => x.id === ent.productId); return p ? (p.key === 'yearly' ? 'Yearly' : 'Monthly') : null; }
  function wanted(){ return ent.active ? { premium: true, premiumPlan: planName(), premiumAccessVersion: 139 } : { premium: false, premiumPlan: null }; }
  let basePatch = null;
  function hookStore(){
    const profile = root.Evolv?.store?.profile;
    if (!profile?.patch || profile.patch.evolvV180) return;
    basePatch = profile.patch.bind(profile);
    const guarded = function(patch){ const next = Object.assign({}, patch || {}); if ('premium' in next || 'premiumPlan' in next || 'premiumAccessVersion' in next) Object.assign(next, wanted()); return basePatch(next); };
    guarded.evolvV180 = true; profile.patch = guarded;
  }
  function apply(){
    hookStore();
    const w = wanted();
    try {
      const cur = root.Evolv?.store?.get?.() || {};
      if (basePatch && (Boolean(cur.premium) !== w.premium || (w.premium && Number(cur.premiumAccessVersion) < 139))) { const saved = basePatch(w); if (typeof state !== 'undefined' && saved) state = saved; }
    } catch {}
    try { if (typeof state !== 'undefined' && state) { state.premium = w.premium; state.premiumPlan = w.premiumPlan; if (w.premium) state.premiumAccessVersion = 139; } } catch {}
    const coach = document.getElementById('coach'); if (coach && ent.active) coach.inert = false;
    try { root.applyPremiumUI?.(); } catch {}
  }

  async function loadPrices(){
    const np = store(); if (!np || Object.keys(prices).length) return;
    try {
      const res = await np.getProducts({ productIdentifiers: IDS, productType: 'subs' });
      for (const p of (res && res.products) || []) {
        prices[p.identifier] = p.priceString;
        offers[p.identifier] = { priceString: p.priceString, price: Number(p.price), currencyCode: p.currencyCode || null, intro: p.introductoryPrice || null, introEligibility: p.introEligibility };
      }
    } catch {}
  }
  function priceFor(p){ return prices[p.id] || p.fallbackPrice; }

  // ui (optional) lets another surface (the Premium page) show status/busy/success; default = the legacy sheet.
  async function purchase(productId, ui){
    const np = store(); if (!np) return false;
    const status = document.getElementById('evPremiumStatus');
    const say = msg => { if (ui && ui.status) ui.status(msg); else if (status) status.textContent = msg; };
    const busy = on => { if (ui && ui.busy) ui.busy(on); else document.querySelectorAll('#evPremium .ev-btn').forEach(b => { b.disabled = on; }); };
    busy(true); say(t('Öppnar App Store…', 'Opening the App Store…'));
    try {
      const appAccountToken = root.EvolvApi?.installId?.();
      await np.purchaseProduct({ productIdentifier: productId, productType: 'subs', quantity: 1, appAccountToken });
      await refresh();
      if (ent.active) { closeSheet(); if (ui && ui.success) ui.success(); rerender(); root.toast?.(t('Premium är aktivt. Tack!', 'Premium is active. Thank you!')); return true; }
      say(t('Köpet är inte klart än. Om det väntar på godkännande låses Premium upp när det är klart.', 'The purchase is not complete yet. If it is waiting for approval, Premium unlocks when it is done.'));
    } catch (e) {
      const msg = String(e && (e.message || e.code) || e);
      say(/cancel/i.test(msg) ? t('Köpet avbröts.', 'Purchase cancelled.') : t('Köpet gick inte igenom. Försök igen.', 'The purchase did not go through. Please try again.'));
    } finally { busy(false); }
    return false;
  }
  async function restore(ui){
    const np = store(); if (!np) return;
    const status = document.getElementById('evPremiumStatus');
    const say = msg => { if (ui && ui.status) ui.status(msg); else if (status) status.textContent = msg; };
    say(t('Återställer köp…', 'Restoring purchases…'));
    try { await np.restorePurchases(); } catch {}
    await refresh();
    say(ent.active ? t('Premium återställt.', 'Premium restored.') : t('Inget aktivt Premium hittades för ditt Apple-ID.', 'No active Premium found for your Apple ID.'));
    if (ent.active) { rerender(); if (ui && ui.success) setTimeout(ui.success, 900); setTimeout(closeSheet, 900); }
  }
  async function manage(){ const np = store(); if (np) { try { await np.manageSubscriptions(); } catch {} } }

  let sheet = null;
  function closeSheet(){ sheet?.close(); sheet = null; }
  function rerender(){
    try { const active = document.querySelector('.screen.active')?.id; if (active && typeof root.go === 'function') root.go(active); } catch {}
    try { root.renderHomeV17?.(); } catch {}
    try { root.renderProfile31?.(); } catch {}
  }

  function openPremium(){
    // The full Premium sales page (premium-page-v210.js) replaces the old sheet when it is loaded.
    if (root.EvolvPremiumPage?.open) return root.EvolvPremiumPage.open();
    return openPremiumSheet();
  }
  function openPremiumSheet(){
    if (!S()) return;
    const native = Boolean(store());
    const body = document.createElement('div');
    const plans = PRODUCTS.map((p, i) => '<button type="button" class="ev-plan" data-plan="' + esc(p.id) + '" aria-pressed="' + (i === 0) + '"><span><b>' + (p.key === 'yearly' ? t('Årsvis', 'Yearly') : t('Månadsvis', 'Monthly')) + '</b><small>' + (p.key === 'yearly' ? t('Förnyas varje år', 'Renews every year') : t('Förnyas varje månad', 'Renews every month')) + '</small></span><span class="ev-price">' + esc(priceFor(p)) + ' / ' + esc(sv() ? p.periodSv : p.periodEn) + '</span></button>').join('');
    if (ent.active) {
      const exp = ent.expiresAt ? new Date(ent.expiresAt).toLocaleDateString(sv() ? 'sv-SE' : 'en-GB') : '';
      body.innerHTML = '<p class="ev-sheet-text">' + t('Premium är aktivt', 'Premium is active') + (exp ? ' · ' + t('förnyas eller löper ut ', 'renews or ends ') + esc(exp) : '') + '.</p>' +
        '<button type="button" class="ev-btn ev-btn-secondary" data-act="manage">' + t('Hantera prenumeration', 'Manage subscription') + '</button>' +
        '<button type="button" class="ev-btn ev-btn-ghost" data-act="restore">' + t('Återställ köp', 'Restore purchases') + '</button><p class="ev-status" id="evPremiumStatus" role="status"></p>' + legal();
    } else {
      body.innerHTML = '<ul class="ev-list"><li>' + t('AI-coach som utgår från dina egna loggar', 'AI coach based on your own logs') + '</li><li>' + t('AI-analys av måltidsfoton och näringsetiketter', 'AI analysis of meal photos and nutrition labels') + '</li><li>' + t('Veckogenomgångar och platådetektion', 'Weekly reviews and plateau detection') + '</li></ul>' +
        plans +
        (native ? '<button type="button" class="ev-btn ev-btn-primary" data-act="buy">' + t('Prenumerera', 'Subscribe') + '</button>' +
          '<button type="button" class="ev-btn ev-btn-ghost" data-act="restore">' + t('Återställ köp', 'Restore purchases') + '</button>'
          : '<p class="ev-status">' + t('Premium köps i Evolve-appen för iPhone via App Store. Det går inte att köpa i webbversionen.', 'Premium is purchased in the Evolve iPhone app through the App Store. It is not available in the web version.') + '</p>') +
        '<p class="ev-status" id="evPremiumStatus" role="status"></p>' + legal();
    }
    sheet = S().open({ id: 'evPremium', title: 'Evolve Premium', body, onClose: () => { sheet = null; } });
    body.addEventListener('click', e => {
      const plan = e.target.closest('[data-plan]');
      if (plan) { body.querySelectorAll('[data-plan]').forEach(b => b.setAttribute('aria-pressed', String(b === plan))); return; }
      const act = e.target.closest('[data-act]')?.dataset.act;
      if (act === 'buy') purchase(body.querySelector('[data-plan][aria-pressed="true"]')?.dataset.plan || IDS[0]);
      if (act === 'restore') restore();
      if (act === 'manage') manage();
      if (act === 'privacy') root.openPrivacyPolicy?.();
    });
    if (native && !Object.keys(prices).length) loadPrices().then(() => { if (sheet && document.getElementById('evPremium')) body.querySelectorAll('[data-plan]').forEach(b => { const p = PRODUCTS.find(x => x.id === b.dataset.plan); const el = b.querySelector('.ev-price'); if (p && el) el.textContent = priceFor(p) + ' / ' + (sv() ? p.periodSv : p.periodEn); }); });
  }
  function legal(){
    return '<p class="ev-sheet-fine">' + t('Prenumerationen förnyas automatiskt till samma pris och period tills du säger upp den. Betalningen dras från ditt Apple-ID när du bekräftar köpet. Prenumerationen förnyas om den inte sägs upp senast 24 timmar före periodens slut. Hantera eller säg upp den i App Store under Inställningar → ditt namn → Prenumerationer.', 'The subscription renews automatically at the same price and period until you cancel. Payment is charged to your Apple ID when you confirm the purchase. It renews unless cancelled at least 24 hours before the end of the period. Manage or cancel it in Settings → your name → Subscriptions.') + '</p>' +
      '<p class="ev-sheet-fine"><button type="button" class="ev-link" data-act="privacy">' + t('Integritetspolicy', 'Privacy policy') + '</button> · <a class="ev-link" href="' + esc(cfg.termsUrl || '#') + '" target="_blank" rel="noopener">' + t('Användarvillkor (EULA)', 'Terms of use (EULA)') + '</a></p>';
  }

  function startPremium(plan){
    const key = /year/i.test(String(plan || '')) ? 'yearly' : 'monthly';
    const p = PRODUCTS.find(x => x.key === key);
    if (!store() || !p) return openPremium();
    return purchase(p.id);
  }
  // Flags stop older modules (v138/v146) from wrapping these with their own fake unlock logic.
  for (const fn of [openPremium, startPremium]) { fn.evolvV138 = true; fn.evolvV146 = true; fn.evolvV180 = true; }
  function install(){
    if (root.openPremium !== openPremium) root.openPremium = openPremium;
    if (root.startPremium !== startPremium) root.startPremium = startPremium;
    hookStore();
  }
  install();
  apply();
  root.addEventListener('load', () => { install(); apply(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
  if (root.EvolvNavigation?.onAfter) root.EvolvNavigation.onAfter(() => { install(); apply(); });
  const np = store();
  if (np?.addListener) { try { np.addListener('transactionUpdated', () => refresh().then(rerender)); } catch {} }
  refresh().then(() => { if (ent.active) rerender(); });

  root.EvolvEntitlement = Object.freeze({ isActive: () => ent.active, jws: () => ent.jws, productId: () => ent.productId, expiresAt: () => ent.expiresAt, refresh });
  // Read-only product info for the Premium page. fromStore=false in the browser: prices are then config placeholders.
  async function productInfo(){
    await loadPrices();
    return PRODUCTS.map(p => { const o = offers[p.id]; return { key: p.key, id: p.id, fromStore: Boolean(o), priceString: o ? o.priceString : p.fallbackPrice, amount: o ? o.price : Number(p.fallbackAmount), currency: (o && o.currencyCode) || p.fallbackCurrency || 'SEK', intro: o ? o.intro : null, introEligibility: o ? o.introEligibility : undefined }; });
  }
  root.EvolvPremiumV180 = Object.freeze({ version: 180, openPremium, openPremiumSheet, startPremium, purchase, restore, manage, refresh, productInfo, isNative: () => Boolean(store()), entitlement: () => Object.assign({}, ent, { jws: undefined }), products: PRODUCTS });
})(window);
