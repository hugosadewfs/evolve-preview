(function () {
  'use strict';
  const $ = (selector) => document.querySelector(selector);
  const safe = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
  const language = () => state.appLanguage === 'auto' ? ((navigator.language || 'en').split('-')[0]) : (state.appLanguage || 'en');
  const labels = {
    sv: { loading: 'EVOLV AI arbetar…', error: 'AI-tjänsten kunde inte svara just nu. Försök igen.', add: 'Lägg till', method: 'Gör så här', ingredients: 'Ingredienser', sources: 'Källa', more: 'Hämta fler recept', search: 'Sök på nätet', estimate: 'AI-analys · kontrollera värdena', data: 'Baserat på dina verkliga EVOLV-loggar' },
    en: { loading: 'EVOLV AI is working…', error: 'The AI service could not answer right now. Try again.', add: 'Add', method: 'Method', ingredients: 'Ingredients', sources: 'Source', more: 'Find more recipes', search: 'Search the web', estimate: 'AI estimate · review the values', data: 'Based on your real EVOLV logs' },
    es: { loading: 'EVOLV AI está trabajando…', error: 'El servicio de IA no pudo responder. Inténtalo de nuevo.', add: 'Añadir', method: 'Preparación', ingredients: 'Ingredientes', sources: 'Fuente', more: 'Buscar más recetas', search: 'Buscar en internet', estimate: 'Estimación de IA · revisa los valores', data: 'Basado en tus registros reales de EVOLV' },
    de: { loading: 'EVOLV AI arbeitet…', error: 'Der KI-Dienst konnte gerade nicht antworten. Versuche es erneut.', add: 'Hinzufügen', method: 'Zubereitung', ingredients: 'Zutaten', sources: 'Quelle', more: 'Mehr Rezepte finden', search: 'Im Internet suchen', estimate: 'KI-Schätzung · Werte prüfen', data: 'Basierend auf deinen echten EVOLV-Protokollen' }
  };
  const copy = () => labels[language()] || labels.en;

  async function api(path, body) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 45000);
    try {
      const response = await fetch(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: controller.signal });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'Request failed');
      return data;
    } finally { clearTimeout(timeout); }
  }

  function setBusy(button, busy, text) {
    if (!button) return;
    if (busy) { button.dataset.previous = button.textContent; button.textContent = text || copy().loading; button.disabled = true; }
    else { button.textContent = button.dataset.previous || button.textContent; button.disabled = false; }
  }

  /* Live recipe search with web sources. */
  let liveRecipes = [], recipePage = 0, lastRecipeQuery = '', liveRecipeCategory = 'All';
  function prepareRecipeModal() {
    const modal = $('#recipeModal'); if (!modal) return;
    const input = $('#recipeSearch'); if (!input || $('#liveRecipeSearchButton')) return;
    input.removeAttribute('oninput');
    input.addEventListener('keydown', (event) => { if (event.key === 'Enter') window.searchRecipesLive(false); });
    const button = document.createElement('button');
    button.id = 'liveRecipeSearchButton'; button.className = 'button'; button.style.width = '100%'; button.textContent = '⌕ ' + copy().search;
    button.onclick = () => window.searchRecipesLive(false);
    input.insertAdjacentElement('afterend', button);
    const intro = modal.querySelector('p.muted');
    if (intro) intro.textContent = language() === 'sv' ? 'Sök efter en rätt eller en råvara, till exempel “kyckling och ris”. EVOLV hämtar nya recept från nätet.' : 'Search for a dish or ingredient, such as “chicken and rice”. EVOLV finds fresh recipes online.';
  }
  const oldOpenRecipes = window.openRecipes;
  window.openRecipes = function () { oldOpenRecipes(); prepareRecipeModal(); $('#recipeSearch')?.focus(); };
  window.renderRecipes = function () {
    prepareRecipeModal();
    const result = $('#recipeResults'); if (!result) return;
    if (!($('#recipeSearch')?.value || '').trim()) result.innerHTML = '<p class="empty">' + (language() === 'sv' ? 'Skriv en maträtt eller råvara och tryck Sök på nätet.' : 'Enter a dish or ingredient, then search the web.') + '</p>';
  };
  window.setRecipeCategory = function (category, element) {
    liveRecipeCategory = category || 'All';
    document.querySelectorAll('#recipeCats button').forEach((button) => button.classList.toggle('active', button === element));
    if (($('#recipeSearch')?.value || '').trim()) window.searchRecipesLive(false);
    else window.renderRecipes();
  };
  window.searchRecipesLive = async function (append) {
    const query = ($('#recipeSearch')?.value || '').trim();
    if (!query) { toast(language() === 'sv' ? 'Skriv vad du vill laga först.' : 'Enter what you want to cook first.'); return; }
    const result = $('#recipeResults'), button = $('#liveRecipeSearchButton');
    if (!append) { recipePage = 0; liveRecipes = []; lastRecipeQuery = query; }
    recipePage += 1; setBusy(button, true);
    if (!append) result.innerHTML = '<p class="empty">' + copy().loading + '</p>';
    try {
      const data = await api('/api/recipes', { query: lastRecipeQuery, category: liveRecipeCategory, page: recipePage, language: language() });
      liveRecipes = liveRecipes.concat(data.recipes || []); renderLiveRecipes();
    } catch (error) { result.innerHTML = '<p class="empty">' + safe(copy().error) + '</p>'; }
    finally { setBusy(button, false); }
  };
  function renderLiveRecipes() {
    const result = $('#recipeResults'); if (!result) return;
    result.innerHTML = liveRecipes.map((recipe, index) => '<article class="live-recipe card"><div class="live-recipe-head"><div><span class="eyebrow">' + safe(recipe.category || '') + '</span><h2>' + safe(recipe.name) + '</h2></div><button class="recipe-add" onclick="addLiveRecipe(' + index + ')">' + copy().add + '</button></div><p class="muted">' + safe(recipe.summary || '') + '</p><div class="live-macros"><b>' + Number(recipe.calories || 0) + ' kcal</b><span>' + Number(recipe.protein || 0) + ' g protein</span><span>' + Number(recipe.carbs || 0) + ' g carbs</span><span>' + Number(recipe.fat || 0) + ' g fat</span></div><details><summary>' + copy().ingredients + ' & ' + copy().method + '</summary><ul>' + (recipe.ingredients || []).map((item) => '<li>' + safe(item) + '</li>').join('') + '</ul><ol>' + (recipe.steps || []).map((step) => '<li>' + safe(step) + '</li>').join('') + '</ol>' + (recipe.source_url ? '<a class="recipe-source" href="' + safe(recipe.source_url) + '" target="_blank" rel="noopener">' + copy().sources + ': ' + safe(recipe.source_title || recipe.source_url) + ' ↗</a>' : '') + '</details></article>').join('') + '<button class="button secondary" style="width:100%;margin-top:12px" onclick="searchRecipesLive(true)">' + copy().more + '</button>';
  }
  window.addLiveRecipe = function (index) {
    const recipe = liveRecipes[index]; if (!recipe) return;
    const meal = { n: recipe.name, m: 'Dinner', cal: Number(recipe.calories) || 0, p: Number(recipe.protein) || 0, c: Number(recipe.carbs) || 0, f: Number(recipe.fat) || 0, date: window.Evolv?.store?.utils?.today?.(), source: recipe.source_url || '' };
    window.Evolv?.store?.nutrition?.add(meal); sync(); window.renderNutritionExperience?.(); toast(language() === 'sv' ? 'Receptet har lagts till i Kost.' : 'Recipe added to Nutrition.');
  };

  /* Real AI pantry recipe. */
  window.buildPantryMeal = async function () {
    const input = ($('#pantryItems')?.value || '').trim(); if (!input) { toast(language() === 'sv' ? 'Skriv minst en råvara först.' : 'Add at least one ingredient first.'); return; }
    const result = $('#pantryResult'), button = $('#pantryModal .v35-main'); setBusy(button, true);
    result.innerHTML = '<div class="card"><p class="muted">' + copy().loading + '</p></div>';
    try {
      const data = await api('/api/ai', { task: 'pantry', language: language(), ingredients: input, targets: { calories: Number(state.target) || null, protein: Number(state.proteinTarget) || null } });
      window.pantryMealLive = data;
      result.innerHTML = '<div class="card v35-result"><span class="eyebrow">EVOLV AI</span><h2>' + safe(data.name) + '</h2><p class="muted">' + safe(data.summary || '') + '</p><div class="v35-macros"><div><b>' + data.calories + '</b><span>kcal</span></div><div><b>' + data.protein + ' g</b><span>protein</span></div><div><b>' + data.carbs + ' g</b><span>carbs</span></div><div><b>' + data.fat + ' g</b><span>fat</span></div></div><h3>' + copy().ingredients + '</h3><ul>' + data.ingredients.map((item) => '<li>' + safe(item) + '</li>').join('') + '</ul><h3>' + copy().method + '</h3><ol>' + data.steps.map((step) => '<li>' + safe(step) + '</li>').join('') + '</ol><p class="v35-note">' + safe(data.estimate_note || '') + '</p><button class="button v35-main" onclick="savePantryMealLive()">＋ ' + copy().add + '</button></div>';
    } catch (error) { result.innerHTML = '<p class="empty">' + safe(copy().error) + '</p>'; }
    finally { setBusy(button, false); }
  };
  window.savePantryMealLive = function () {
    const recipe = window.pantryMealLive; if (!recipe) return;
    const meal = { n: recipe.name, m: 'Dinner', cal: recipe.calories, p: recipe.protein, c: recipe.carbs, f: recipe.fat, date: window.Evolv?.store?.utils?.today?.(), aiEstimated: true };
    window.Evolv?.store?.nutrition?.add(meal); $('#pantryModal')?.remove(); sync(); go('nutrition'); toast(language() === 'sv' ? 'AI-receptet har lagts till i Kost.' : 'AI recipe added to Nutrition.');
  };

  /* Actual image analysis, with client-side compression. */
  async function compressImage(dataUrl) {
    const image = new Image(); image.src = dataUrl; await image.decode();
    const scale = Math.min(1, 1280 / Math.max(image.width, image.height));
    const canvas = document.createElement('canvas'); canvas.width = Math.round(image.width * scale); canvas.height = Math.round(image.height * scale);
    canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height); return canvas.toDataURL('image/jpeg', .78);
  }
  window.estimatePhotoMacrosV20 = async function () {
    if (!state.pendingPhoto) { toast(language() === 'sv' ? 'Ta eller ladda upp en bild först.' : 'Take or upload a photo first.'); return; }
    const button = $('#foodPhotoModal .button'), output = $('#photoPreview'); setBusy(button, true);
    output.insertAdjacentHTML('beforeend', '<p id="livePhotoThinking" class="v20-photo-status">' + copy().loading + '</p>');
    try {
      const image = await compressImage(state.pendingPhoto), data = await api('/api/ai', { task: 'food_photo', language: language(), image, description: ($('#foodDescription')?.value || '').trim(), portion_grams: Number($('#photoPortionV20')?.value) || null });
      window.photoEstimateV20 = { name: data.name, grams: data.portion_grams || Number($('#photoPortionV20')?.value) || 0, k: data.calories, p: data.protein, c: data.carbs, f: data.fat };
      $('#photoEstimateResultV20')?.remove(); const box = document.createElement('div'); box.id = 'photoEstimateResultV20'; box.className = 'card';
      box.innerHTML = '<div class="eyebrow">' + copy().estimate + '</div><h2 style="margin-top:7px">' + safe(data.name) + '</h2><p class="muted">' + safe(data.detected_foods.join(', ')) + '</p><div class="v20-estimate-grid"><div><b>' + data.calories + '</b><span>kcal</span></div><div><b>' + data.protein + ' g</b><span>protein</span></div><div><b>' + data.carbs + ' g</b><span>carbs</span></div><div><b>' + data.fat + ' g</b><span>fat</span></div></div><p class="v20-photo-status">' + safe(data.confidence_note) + '</p><button class="button" style="width:100%;margin-top:9px" onclick="reviewPhotoMealV20()">' + (language() === 'sv' ? 'Granska och logga' : 'Review and log') + '</button>';
      output.insertAdjacentElement('afterend', box);
    } catch (error) { toast(copy().error); }
    finally { $('#livePhotoThinking')?.remove(); setBusy(button, false); }
  };

  /* Coach grounded in the user's actual local logs. */
  function coachSnapshot() {
    const date=new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10);
    const meals=(state.meals||[]).filter(m=>m.date===date);
    const totals=meals.reduce((a,m)=>({calories:a.calories+(Number(m.cal)||0),protein:a.protein+(Number(m.p)||0),carbs:a.carbs+(Number(m.c)||0),fat:a.fat+(Number(m.f)||0)}),{calories:0,protein:0,carbs:0,fat:0});
    return {
      profile: { age: state.age || null, sex: state.sex || null, height_cm: state.height || null, current_weight_kg: state.weight || null, goal: state.goal || null, training_days: state.activity || null, calorie_target: state.target || null, protein_target: state.proteinTarget || null, carbs_target: state.carbsTarget || state.carbTarget || null, fat_target: state.fatTarget || null, maintenance_kcal: state.maintenance || null, body_fat_pct: state.bodyFat ?? null, goal_weight_kg: state.goalWeight || null, goal_rate_pct_per_week: state.goalRatePct ?? null, diet_type: state.dietType || null, lifting_experience: state.trainingProfile?.liftingExperience || null, cardio_experience: state.trainingProfile?.cardioExperience || null, session_minutes: state.trainingProfile?.sessionMinutes || null, training_location: state.trainingProfile?.location || null, equipment: state.trainingProfile?.equipment || null, daily_macro_plan: state.macroPlan?.days || null },
      today: { date,...totals, meals: meals.map(({ n, m, date, cal, p, c, f }) => ({ name: n, meal: m, date, calories: cal, protein: p, carbs: c, fat: f })) },
      weight_history: (state.weightHistory || state.weightEntries || []).slice(-30),
      workouts: (state.workoutLogs || []).slice(0, 12),
      checkins: (state.checkinHistory || state.checkins || []).slice(-14),
      progress_metrics: (state.progressMetrics || []).slice(-90)
    };
  }
  window.ask = async function (question) {
    const q = String(question || '').trim(); if (!q) return;
    const box = $('#messages'), input = $('#chatText'), send = $('#coach .send'); const composer = $('#coach .chat-input'); const user = document.createElement('div'); user.className = 'message user'; user.textContent = q; box.append(user); input.value = ''; input.style.height = ''; input.disabled = true; send.disabled = true;
    const keepComposerVisible = () => requestAnimationFrame(() => composer?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }));
    const thinking = document.createElement('div'); thinking.className = 'message ai coach-thinking'; thinking.innerHTML = copy().loading + ' <i></i><i></i><i></i>'; box.append(thinking); keepComposerVisible();
    try {
      const data = await api('/api/ai', { task: 'coach', language: language(), question: q, data: coachSnapshot() });
      const ai = document.createElement('div'); ai.className = 'message ai live-coach-answer'; ai.innerHTML = '<small>' + copy().data + '</small><div>' + safe(data.answer).replace(/\n/g, '<br>') + '</div>' + (data.basis?.length ? '<details><summary>' + (language() === 'sv' ? 'Se underlaget' : 'See the evidence') + '</summary><ul>' + data.basis.map((item) => '<li>' + safe(item) + '</li>').join('') + '</ul></details>' : ''); thinking.replaceWith(ai);
    } catch (error) { thinking.textContent = copy().error; }
    finally { input.disabled = false; send.disabled = false; input.focus({ preventScroll: true }); keepComposerVisible(); }
  };

  /* Translate visible interface strings and cache them per device. */
  const excluded = '.message.user,#mealList,.workout-sets,#weightList,#journalGrid,#profileName,input,textarea,script,style';
  let translating = false;
  async function translateVisibleInterface() {
    // The isolated test uses a data-safe translator with source tracking.
    // Production v56 keeps its existing behaviour until the test is published.
    if (window.EvolvTestVersion === 57) return;
    const target = language(); document.documentElement.lang = target;
    if (target === 'en' || translating) return;
    const nodes = [...document.body.querySelectorAll('*')].filter((element) => !element.matches(excluded) && !element.closest(excluded));
    const strings = [...new Set(nodes.flatMap((element) => [...element.childNodes].filter((node) => node.nodeType === 3).map((node) => node.nodeValue.trim())).filter((text) => text && text.length < 180 && /[A-Za-zÅÄÖåäö]/.test(text) && !/^[-+]?\d/.test(text)))].slice(0, 220);
    const cacheKey = 'evolvTranslations-' + target, cache = JSON.parse(localStorage.getItem(cacheKey) || '{}'), missing = strings.filter((text) => !cache[text]);
    translating = true;
    try {
      if (missing.length) { const data = await api('/api/translate', { language: target, strings: missing }); Object.assign(cache, data.translations || {}); localStorage.setItem(cacheKey, JSON.stringify(cache)); }
      nodes.forEach((element) => [...element.childNodes].filter((node) => node.nodeType === 3).forEach((node) => { const key = node.nodeValue.trim(); if (cache[key]) node.nodeValue = node.nodeValue.replace(key, cache[key]); }));
      document.querySelectorAll('[placeholder],[aria-label],[title]').forEach((element) => ['placeholder', 'aria-label', 'title'].forEach((attribute) => { const value = element.getAttribute(attribute); if (value && cache[value]) element.setAttribute(attribute, cache[value]); }));
    } catch (error) { /* Existing deterministic translations remain available offline. */ }
    finally { translating = false; }
  }
  const oldSetLanguage = window.setAppLanguage;
  window.setAppLanguage = function (next) { oldSetLanguage(next); setTimeout(translateVisibleInterface, 80); };
  window.EvolvNavigation?.onAfter(() => setTimeout(translateVisibleInterface, 120));

  const css = document.createElement('style');
  css.textContent = '.live-recipe{margin-top:10px}.live-recipe-head{display:flex;justify-content:space-between;gap:10px}.live-recipe h2{margin:5px 0 6px}.live-macros{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0}.live-macros>*{background:var(--raised);padding:6px 8px;border-radius:8px;font-size:11px}.live-recipe details{border-top:1px solid var(--line);padding-top:9px}.live-recipe summary{cursor:pointer;color:var(--glow);font-weight:800}.live-recipe li{margin:6px 0;line-height:1.4}.recipe-source{display:block;color:var(--glow);font-size:12px;margin-top:9px}.live-coach-answer small{display:block;color:var(--glow);font-weight:800;margin-bottom:8px}.live-coach-answer details{margin-top:10px;border-top:1px solid var(--line);padding-top:8px}.live-coach-answer summary{cursor:pointer;color:var(--glow)}';
  document.head.append(css);
  setTimeout(() => { prepareRecipeModal(); translateVisibleInterface(); }, 250);
})();
