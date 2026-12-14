(() => {
  'use strict';
  const $ = (selector, root = document) => root.querySelector(selector);
  const localDate = () => {
    const date = new Date(), pad = value => String(value).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  };
  const number = value => Number.isFinite(Number(value)) ? Number(value) : 0;
  const clamp = value => Math.max(0, number(value));
  const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[character]);
  const language = () => {
    const chosen = window.Evolv?.store?.get?.()?.appLanguage || (typeof state !== 'undefined' ? state.appLanguage : '') || document.documentElement.lang;
    return chosen === 'auto' ? (navigator.language || 'en').slice(0, 2) : (chosen || 'en').slice(0, 2);
  };
  const copy = {
    sv: { water: 'Vatten', waterLeft: 'kvar', why: 'Varför?', baseline: 'grundmål', trainingExtra: 'för dagens träning', waterTitle: 'Så räknas vätskemålet', waterBody: 'Grundmålet följer EFSA:s riktvärden för totalt vatten från dryck och mat. När ett avslutat pass finns idag lägger EVOLV till 0,5 L som en försiktig träningsjustering. Behovet påverkas också av svettning, temperatur och hälsa.', close: 'Stäng', source: 'Källor', estimateNote: 'Detta är en startuppskattning, inte medicinsk rådgivning.' },
    en: { water: 'Water', waterLeft: 'left', why: 'Why?', baseline: 'baseline', trainingExtra: "for today's training", waterTitle: 'How the hydration target is estimated', waterBody: "The baseline follows EFSA's adequate total-water values from drinks and food. When a completed workout is logged today, EVOLV adds 0.5 L as a conservative training adjustment. Sweat rate, temperature and health also affect individual needs.", close: 'Close', source: 'Sources', estimateNote: 'This is a starting estimate, not medical advice.' },
    es: { water: 'Agua', waterLeft: 'restante', why: '¿Por qué?', baseline: 'base', trainingExtra: 'por el entrenamiento de hoy', waterTitle: 'Cómo se estima la hidratación', waterBody: 'La base sigue los valores de agua total de la EFSA, incluida comida y bebida. EVOLV añade 0,5 L cuando hay un entrenamiento completado hoy. El sudor, la temperatura y la salud también influyen.', close: 'Cerrar', source: 'Fuentes', estimateNote: 'Es una estimación inicial, no consejo médico.' },
    de: { water: 'Wasser', waterLeft: 'übrig', why: 'Warum?', baseline: 'Grundwert', trainingExtra: 'für das heutige Training', waterTitle: 'So wird das Flüssigkeitsziel geschätzt', waterBody: 'Der Grundwert folgt den EFSA-Richtwerten für Gesamtwasser aus Getränken und Nahrung. Bei einem heute abgeschlossenen Training fügt EVOLV vorsichtig 0,5 L hinzu. Schweiß, Temperatur und Gesundheit beeinflussen den Bedarf ebenfalls.', close: 'Schließen', source: 'Quellen', estimateNote: 'Dies ist eine Startschätzung, keine medizinische Beratung.' }
  };
  const text = () => copy[language()] || copy.en;
  const stateSnapshot = () => window.Evolv?.store?.get?.() || window.state || {};
  const workoutSummary = (data, date) => {
    const workouts = (data.workoutLogs || []).filter(item => item.date === date);
    const sets = workouts.reduce((total, workout) => total + (workout.exercises || []).reduce((count, exercise) => count + (exercise.sets || []).filter(set => set.done || set.completed || number(set.reps) > 0).length, 0), 0);
    return { count: workouts.length, sets, names: workouts.map(item => item.name || 'Workout') };
  };
  const format = value => new Intl.NumberFormat(language() === 'sv' ? 'sv-SE' : language() === 'de' ? 'de-DE' : language() === 'es' ? 'es-ES' : 'en-GB', { maximumFractionDigits: 1 }).format(number(value));

  function buildPlan() {
    const data = stateSnapshot(), date = localDate(), workout = workoutSummary(data, date);
    return { data, date, workout };
  }
  function hydrationTarget(model) {
    const sex = String(model.data.sex || model.data.gender || model.data.profile?.sex || '').toLowerCase();
    const baseline = sex === 'male' ? 2500 : sex === 'female' ? 2000 : 2250;
    return { baseline, extra: model.workout.count ? 500 : 0, target: baseline + (model.workout.count ? 500 : 0) };
  }
  function renderWater(model) {
    const card = $('#dashboard .v38-water'); if (!card) return;
    const t = text(), water = hydrationTarget(model), current = clamp(window.Evolv?.store?.nutrition?.water?.() ?? model.data.waterMl), left = clamp(water.target - current), percent = Math.min(100, current / water.target * 100);
    card.classList.add('v151-water'); card.dataset.v151 = `${current}|${water.target}|${language()}`;
    card.innerHTML = `<div class="v151-water-top"><div><span>${escapeHtml(t.water)}</span><b>${format(current / 1000)} / ${format(water.target / 1000)} L</b></div><button class="v151-why" onclick="EvolvRecommendationsV151.waterInfo()">${escapeHtml(t.why)}</button></div>
      <div class="v151-water-track" role="progressbar" aria-label="${escapeHtml(t.water)}" aria-valuemin="0" aria-valuemax="${water.target}" aria-valuenow="${current}"><i style="width:${percent}%"></i></div>
      <div class="v151-water-bottom"><small>${format(left / 1000)} L ${escapeHtml(t.waterLeft)} · ${format(water.baseline / 1000)} L ${escapeHtml(t.baseline)}${water.extra ? ` + ${format(water.extra / 1000)} L ${escapeHtml(t.trainingExtra)}` : ''}</small><div><button aria-label="Minus 0.5 litre" onclick="v38Water(-500)">−</button><button aria-label="Plus 0.5 litre" onclick="v38Water(500)">＋</button></div></div>`;
  }
  function render() {
    const dashboard = $('#dashboard');
    if (!dashboard || !$('.v38-water', dashboard)) return;
    $('#v151Recommendations', dashboard)?.remove();
    const model = buildPlan();
    const signature = JSON.stringify([model.workout.count, model.workout.sets, window.Evolv?.store?.nutrition?.water?.() ?? model.data.waterMl, model.data.sex, language()]);
    if (dashboard.dataset.v151 === signature && $('.v151-water', dashboard)) return;
    dashboard.dataset.v151 = signature;
    window.EvolvRecommendationsV151.current = model;
    renderWater(model);
  }
  function schedule() { clearTimeout(schedule.timer); schedule.timer = setTimeout(render, 30); }
  function waterInfo() {
    const t = text(), modal = document.createElement('div'); modal.className = 'modal-wrap open v30-modal v151-water-modal';
    modal.innerHTML = `<div class="modal"><div class="handle"></div><span class="eyebrow">${escapeHtml(t.water)}</span><h2>${escapeHtml(t.waterTitle)}</h2><p>${escapeHtml(t.waterBody)}</p><p class="notice">${escapeHtml(t.estimateNote)}</p><div class="v151-sources"><strong>${escapeHtml(t.source)}</strong><a href="https://www.efsa.europa.eu/en/press/news/nda100326" target="_blank" rel="noopener">EFSA — Dietary reference values for water</a><a href="https://pubmed.ncbi.nlm.nih.gov/17277604/" target="_blank" rel="noopener">ACSM — Exercise and fluid replacement</a></div><button class="button secondary" onclick="this.closest('.v30-modal').remove()">${escapeHtml(t.close)}</button></div>`;
    document.body.append(modal);
  }

  window.EvolvRecommendationsV151 = { version: 151, render, buildPlan, hydrationTarget, waterInfo, current: null };
  window.EvolvNavigation?.onAfter?.(id => { if (id === 'dashboard') schedule(); });
  window.Evolv?.store?.subscribe?.(() => schedule());
  new MutationObserver(mutations => { if (mutations.some(item => item.target.closest?.('#dashboard') || item.target.id === 'dashboard')) schedule(); }).observe(document.body, { childList: true, subtree: true });
  const style = document.createElement('style'); style.id = 'v151-adaptive-style'; style.textContent = `
    #dashboard .v38-secondary{grid-template-columns:1fr!important}.v151-water{min-height:0!important;display:grid!important;gap:10px!important;padding:16px!important}.v151-water-top,.v151-water-bottom{display:flex;justify-content:space-between;align-items:center;gap:12px}.v151-water-top>div span,.v151-water-top>div b{display:block}.v151-water-top>div span{font-size:13px;color:var(--muted)}.v151-water-top>div b{font-size:23px;margin-top:3px}.v151-why{min-width:58px;min-height:44px;border:0;border-radius:12px;background:transparent;color:var(--primary,var(--glow));font-weight:800}.v151-water-track{height:10px;border-radius:999px;overflow:hidden;background:var(--raised);border:1px solid var(--line)}.v151-water-track i{display:block;height:100%;border-radius:inherit;background:linear-gradient(90deg,var(--primary,var(--blue)),var(--glow));transition:width .22s ease}.v151-water-bottom small{font-size:11px;line-height:1.35;color:var(--muted)}.v151-water-bottom>div{display:flex;gap:7px;flex:0 0 auto}.v151-water-bottom button{width:44px!important;height:44px!important;min-width:44px!important;min-height:44px!important;border:1px solid var(--line)!important;border-radius:12px!important;background:var(--raised)!important;color:var(--text)!important;font-size:20px!important}.v151-water-modal .modal{max-height:88vh;overflow:auto}.v151-water-modal h2{font-size:21px!important;line-height:1.25!important;margin:8px 0 12px!important}.v151-water-modal p{font-size:14px;line-height:1.55}.v151-sources{display:grid;gap:8px;margin:14px 0}.v151-sources a{color:var(--primary,var(--glow));font-size:13px}.v151-water-modal .button{width:100%;min-height:48px}
    @media(max-width:370px){.v151-water-bottom{align-items:flex-end}.v151-water-bottom small{max-width:175px}}
  `; document.head.append(style);
  schedule();
})();
