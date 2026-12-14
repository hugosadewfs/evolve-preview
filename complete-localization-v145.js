(function () {
  'use strict';

  const SUPPORTED = ['en', 'sv', 'es', 'de'];
  const CACHE_VERSION = 'v153';
  const nodeSources = new WeakMap();
  const attributeSources = new WeakMap();
  const pending = new Map();
  const localCache = new Map();
  let applying = false;
  let switching = false;
  let requestVersion = 0;
  let scheduled = 0;
  let retryAfter = 0;

  const UI_ATTRIBUTES = ['placeholder', 'aria-label', 'title', 'alt'];
  const EXCLUDED = [
    'script', 'style', 'template', 'noscript',
    '.message.user', '.live-coach-answer',
    '#mealList .grow b', '#mealList .meal-name',
    '#journalGrid', '#profileName',
    '.v61-user-content', '.v61-analysis-food-name',
    '[data-i18n-ignore="true"]'
  ].join(',');

  const COPY = {
    'logged data only.': {
      sv: 'endast loggade uppgifter.', es: 'solo datos registrados.', de: 'nur protokollierte Daten.'
    },
    'Why: logged data only.': {
      sv: 'Varför: endast loggade uppgifter.', es: 'Por qué: solo datos registrados.', de: 'Warum: nur protokollierte Daten.'
    },
    'Varför: logged data only.': {
      sv: 'Varför: endast loggade uppgifter.', es: 'Por qué: solo datos registrados.', de: 'Warum: nur protokollierte Daten.'
    },
    'App language': { sv: 'Appens språk', es: 'Idioma de la app', de: 'App-Sprache' },
    'Choose language': { sv: 'Välj språk', es: 'Elegir idioma', de: 'Sprache wählen' },
    'Language preference saved.': { sv: 'Språket har sparats.', es: 'Idioma guardado.', de: 'Sprache gespeichert.' },
    'Auto lets Coach reply in the language you write.': {
      sv: 'Automatiskt låter coachen svara på språket du skriver.',
      es: 'El modo automático permite que el coach responda en el idioma que escribes.',
      de: 'Automatisch antwortet der Coach in deiner Schreibsprache.'
    },
    'Clear conversation memory': { sv: 'Rensa samtalsminnet', es: 'Borrar memoria de conversación', de: 'Gesprächsspeicher löschen' },
    'Conversation memory cleared.': { sv: 'Samtalsminnet har rensats.', es: 'Memoria de conversación borrada.', de: 'Gesprächsspeicher gelöscht.' },
    'All activity & history': { sv: 'All aktivitet och historik', es: 'Toda la actividad y el historial', de: 'Alle Aktivitäten und Verlauf' },
    'All activity': { sv: 'All aktivitet', es: 'Toda la actividad', de: 'Alle Aktivitäten' },
    'History': { sv: 'Historik', es: 'Historial', de: 'Verlauf' },
    'Previous day': { sv: 'Föregående dag', es: 'Día anterior', de: 'Vorheriger Tag' },
    'Next day': { sv: 'Nästa dag', es: 'Día siguiente', de: 'Nächster Tag' },
    'No activity logged for this day.': { sv: 'Ingen aktivitet loggad den här dagen.', es: 'No hay actividad registrada este día.', de: 'Für diesen Tag wurde keine Aktivität protokolliert.' },
    'Workouts logged': { sv: 'Loggade pass', es: 'Entrenamientos registrados', de: 'Protokollierte Trainings' },
    'Food entries': { sv: 'Matposter', es: 'Registros de comida', de: 'Essenseinträge' },
    'Weigh-ins': { sv: 'Invägningar', es: 'Pesajes', de: 'Wiegeeinträge' },
    'Photos': { sv: 'Bilder', es: 'Fotos', de: 'Fotos' },
    'Based on your real EVOLV logs': { sv: 'Baserat på dina verkliga EVOLV-loggar', es: 'Basado en tus registros reales de EVOLV', de: 'Basierend auf deinen echten EVOLV-Protokollen' },
    'Not enough data yet': { sv: 'Inte tillräckligt med data ännu', es: 'Aún no hay suficientes datos', de: 'Noch nicht genügend Daten' },
    'No data yet': { sv: 'Ingen data ännu', es: 'Aún no hay datos', de: 'Noch keine Daten' },
    'No entries yet': { sv: 'Inga poster ännu', es: 'Aún no hay registros', de: 'Noch keine Einträge' },
    'No saved workouts yet.': { sv: 'Inga sparade pass ännu.', es: 'Aún no hay entrenamientos guardados.', de: 'Noch keine gespeicherten Trainings.' },
    'No completed workouts yet.': { sv: 'Inga genomförda pass ännu.', es: 'Aún no hay entrenamientos completados.', de: 'Noch keine abgeschlossenen Trainings.' },
    'Start by logging your first entry.': { sv: 'Börja genom att logga din första post.', es: 'Empieza registrando tu primera entrada.', de: 'Beginne mit deinem ersten Eintrag.' },
    'Open profile': { sv: 'Öppna profil', es: 'Abrir perfil', de: 'Profil öffnen' },
    'Close': { sv: 'Stäng', es: 'Cerrar', de: 'Schließen' },
    'Back': { sv: 'Tillbaka', es: 'Atrás', de: 'Zurück' },
    'Cancel': { sv: 'Avbryt', es: 'Cancelar', de: 'Abbrechen' },
    'Done': { sv: 'Klar', es: 'Listo', de: 'Fertig' },
    'Save': { sv: 'Spara', es: 'Guardar', de: 'Speichern' },
    'Edit': { sv: 'Ändra', es: 'Editar', de: 'Bearbeiten' },
    'Delete': { sv: 'Ta bort', es: 'Eliminar', de: 'Löschen' },
    'Remove': { sv: 'Ta bort', es: 'Eliminar', de: 'Entfernen' },
    'Search': { sv: 'Sök', es: 'Buscar', de: 'Suchen' },
    'Loading…': { sv: 'Laddar…', es: 'Cargando…', de: 'Wird geladen…' },
    'Something went wrong. Try again.': { sv: 'Något gick fel. Försök igen.', es: 'Algo salió mal. Inténtalo de nuevo.', de: 'Etwas ist schiefgelaufen. Versuche es erneut.' },
    'Premium required': { sv: 'Premium krävs', es: 'Se requiere Premium', de: 'Premium erforderlich' },
    'Unlock with Premium': { sv: 'Lås upp med Premium', es: 'Desbloquear con Premium', de: 'Mit Premium freischalten' },
    'Maybe later': { sv: 'Kanske senare', es: 'Quizá más tarde', de: 'Vielleicht später' },
    'Today': { sv: 'Idag', es: 'Hoy', de: 'Heute' },
    'Yesterday': { sv: 'Igår', es: 'Ayer', de: 'Gestern' },
    'Tomorrow': { sv: 'Imorgon', es: 'Mañana', de: 'Morgen' },
    'Warm-up': { sv: 'Uppvärmning', es: 'Calentamiento', de: 'Aufwärmen' },
    'Working set': { sv: 'Arbetsset', es: 'Serie de trabajo', de: 'Arbeitssatz' },
    'Set complete': { sv: 'Set klart', es: 'Serie completada', de: 'Satz abgeschlossen' },
    'Rest timer': { sv: 'Vilotimer', es: 'Temporizador de descanso', de: 'Pausentimer' },
    'Add set': { sv: 'Lägg till set', es: 'Añadir serie', de: 'Satz hinzufügen' },
    'Remove last set': { sv: 'Ta bort sista setet', es: 'Eliminar última serie', de: 'Letzten Satz entfernen' },
    'Replace exercise': { sv: 'Byt övning', es: 'Cambiar ejercicio', de: 'Übung ersetzen' },
    'Exercise guide': { sv: 'Övningsguide', es: 'Guía del ejercicio', de: 'Übungsanleitung' },
    'How to perform this exercise': { sv: 'Så utför du övningen', es: 'Cómo realizar este ejercicio', de: 'So führst du diese Übung aus' },
    'Saved workouts': { sv: 'Sparade pass', es: 'Entrenamientos guardados', de: 'Gespeicherte Trainings' },
    'Workout history': { sv: 'Träningshistorik', es: 'Historial de entrenamiento', de: 'Trainingsverlauf' },
    'Change calorie target': { sv: 'Ändra kalorimål', es: 'Cambiar objetivo de calorías', de: 'Kalorienziel ändern' },
    'Calorie target': { sv: 'Kalorimål', es: 'Objetivo de calorías', de: 'Kalorienziel' },
    'Enter your new daily target': { sv: 'Ange ditt nya dagliga mål', es: 'Introduce tu nuevo objetivo diario', de: 'Gib dein neues Tagesziel ein' },
    'Daily target updated.': { sv: 'Dagens mål har uppdaterats.', es: 'Objetivo diario actualizado.', de: 'Tagesziel aktualisiert.' },
    'Take a photo': { sv: 'Ta en bild', es: 'Tomar una foto', de: 'Foto aufnehmen' },
    'Upload a photo': { sv: 'Ladda upp en bild', es: 'Subir una foto', de: 'Foto hochladen' },
    'Review and log': { sv: 'Granska och logga', es: 'Revisar y registrar', de: 'Prüfen und protokollieren' },
    'Estimated macros': { sv: 'Uppskattade makron', es: 'Macros estimados', de: 'Geschätzte Makros' },
    'Product not found': { sv: 'Produkten hittades inte', es: 'Producto no encontrado', de: 'Produkt nicht gefunden' },
    'Try another barcode or add the product manually.': { sv: 'Prova en annan streckkod eller lägg till produkten manuellt.', es: 'Prueba otro código de barras o añade el producto manualmente.', de: 'Probiere einen anderen Barcode oder füge das Produkt manuell hinzu.' },
    'Scan another product': { sv: 'Skanna en annan produkt', es: 'Escanear otro producto', de: 'Anderes Produkt scannen' },
    'Serving size': { sv: 'Portionsstorlek', es: 'Tamaño de la porción', de: 'Portionsgröße' },
    'Servings': { sv: 'Portioner', es: 'Porciones', de: 'Portionen' },
    'Per 100 g': { sv: 'Per 100 g', es: 'Por 100 g', de: 'Pro 100 g' },
    'Per 100 ml': { sv: 'Per 100 ml', es: 'Por 100 ml', de: 'Pro 100 ml' },
    'Show all muscle groups': { sv: 'Visa alla muskelgrupper', es: 'Ver todos los grupos musculares', de: 'Alle Muskelgruppen anzeigen' },
    'Hide muscle groups': { sv: 'Dölj muskelgrupper', es: 'Ocultar grupos musculares', de: 'Muskelgruppen ausblenden' },
    'Ready to train': { sv: 'Redo att träna', es: 'Listo para entrenar', de: 'Trainingsbereit' },
    'Recovering': { sv: 'Återhämtar sig', es: 'En recuperación', de: 'In Erholung' },
    'Needs recovery': { sv: 'Behöver återhämtning', es: 'Necesita recuperación', de: 'Erholung nötig' }
  };

  const LANGUAGE_NAMES = {
    en: { en: 'English', sv: 'Swedish', es: 'Spanish', de: 'German' },
    sv: { en: 'Engelska', sv: 'Svenska', es: 'Spanska', de: 'Tyska' },
    es: { en: 'Inglés', sv: 'Sueco', es: 'Español', de: 'Alemán' },
    de: { en: 'Englisch', sv: 'Schwedisch', es: 'Spanisch', de: 'Deutsch' }
  };
  const CORE_ROWS = [
    ['Home', 'Hem', 'Inicio', 'Start'],
    ['Nutrition', 'Kost', 'Nutrición', 'Ernährung'],
    ['Training', 'Träning', 'Entrenamiento', 'Training'],
    ['Recovery', 'Återhämtning', 'Recuperación', 'Erholung'],
    ['Coach', 'Coach', 'Coach', 'Coach'],
    ['Progress', 'Utveckling', 'Progreso', 'Fortschritt'],
    ['Profile', 'Profil', 'Perfil', 'Profil'],
    ['Ready to progress?', 'Redo att utvecklas?', '¿Listo para progresar?', 'Bereit für Fortschritt?'],
    ['AI Coach', 'AI-coach', 'Coach de IA', 'KI-Coach'],
    ['Your data-aware performance coach', 'Din coach som använder dina loggade data', 'Tu coach basado en tus datos', 'Dein Coach auf Basis deiner Daten']
  ];
  const CORE_LOOKUP = new Map();
  CORE_ROWS.forEach((row) => row.forEach((variant) => CORE_LOOKUP.set(variant, Object.fromEntries(SUPPORTED.map((language, index) => [language, row[index]])))));

  function appState() {
    try { return typeof state !== 'undefined' ? state : (window.state || {}); }
    catch { return window.state || {}; }
  }

  function enforceCoreChrome() {
    const language = currentLanguage();
    const labels = {
      dashboard: CORE_LOOKUP.get('Home')[language], nutrition: CORE_LOOKUP.get('Nutrition')[language],
      training: CORE_LOOKUP.get('Training')[language], recovery: CORE_LOOKUP.get('Recovery')[language],
      coach: CORE_LOOKUP.get('Coach')[language], progress: CORE_LOOKUP.get('Progress')[language]
    };
    applying = true;
    for (const [key, label] of Object.entries(labels)) {
      const button = document.querySelector(`[data-tab="${key}"]`);
      if (!button) continue;
      const textNode = [...button.childNodes].reverse().find((node) => node.nodeType === Node.TEXT_NODE);
      if (textNode && normalise(textNode.nodeValue) !== label) textNode.nodeValue = ' ' + label;
    }
    const headings = [
      ['#dashboard h1', CORE_LOOKUP.get('Ready to progress?')[language]],
      ['#coach h1', CORE_LOOKUP.get('AI Coach')[language]],
      ['#progress .nav-title h1', CORE_LOOKUP.get('Progress')[language]]
    ];
    headings.forEach(([selector, label]) => {
      const element = document.querySelector(selector);
      if (element && normalise(element.textContent) !== label) element.textContent = label;
    });
    applying = false;
  }

  function currentLanguage() {
    const chosen = String(appState().appLanguage || 'en').toLowerCase();
    if (chosen === 'auto') {
      const detected = String(navigator.language || 'en').slice(0, 2).toLowerCase();
      return SUPPORTED.includes(detected) ? detected : 'en';
    }
    return SUPPORTED.includes(chosen) ? chosen : 'en';
  }

  function normalise(value) {
    return String(value ?? '').replace(/\s+/g, ' ').trim();
  }

  function translatable(value) {
    const text = normalise(value);
    return text.length > 0 && text.length <= 1000 && /[A-Za-zÀ-ÖØ-öø-ÿÅÄÖåäö]/.test(text) && !/^(https?:|data:|mailto:|tel:)/i.test(text);
  }

  function excluded(element) {
    return !element || Boolean(element.closest?.(EXCLUDED));
  }

  function staticTranslation(source, language) {
    const core = CORE_LOOKUP.get(source)?.[language];
    if (core) return core;
    if (language === 'en') return source;
    const exact = COPY[source]?.[language];
    if (exact) return exact;
    const why = source.match(/^Why:\s*(.+)$/i);
    if (why) {
      const translated = COPY[why[1]]?.[language];
      if (translated) return ({ sv: 'Varför: ', es: 'Por qué: ', de: 'Warum: ' }[language] || 'Why: ') + translated;
    }
    return null;
  }

  function cacheKey(language, source) {
    return language + '\u0000' + source;
  }

  function readCache(language) {
    if (localCache.has(language)) return localCache.get(language);
    let value = {};
    try { value = JSON.parse(localStorage.getItem('evolvTranslations-' + CACHE_VERSION + '-' + language) || '{}'); } catch { value = {}; }
    localCache.set(language, value);
    return value;
  }

  function writeCache(language, cache) {
    localCache.set(language, cache);
    try { localStorage.setItem('evolvTranslations-' + CACHE_VERSION + '-' + language, JSON.stringify(cache)); } catch { /* storage can be unavailable */ }
  }

  function resolve(source, language) {
    const fixed = staticTranslation(source, language);
    if (fixed) return fixed;
    return readCache(language)[source] || null;
  }

  function rememberNode(node) {
    const value = normalise(node.nodeValue);
    let record = nodeSources.get(node);
    if (!record) {
      record = { source: value, applied: value };
      nodeSources.set(node, record);
    } else if (!switching && value && value !== record.applied) {
      record.source = value;
      record.applied = value;
    }
    return record;
  }

  function rememberAttribute(element, attribute) {
    let records = attributeSources.get(element);
    if (!records) { records = {}; attributeSources.set(element, records); }
    const value = normalise(element.getAttribute(attribute));
    let record = records[attribute];
    if (!record) records[attribute] = record = { source: value, applied: value };
    else if (!switching && value && value !== record.applied) record.source = record.applied = value;
    return record;
  }

  function applyNode(node, translated) {
    const record = nodeSources.get(node); if (!record) return;
    if (normalise(node.nodeValue) === translated) { record.applied = translated; return; }
    const leading = node.nodeValue.match(/^\s*/)?.[0] || '';
    const trailing = node.nodeValue.match(/\s*$/)?.[0] || '';
    applying = true;
    node.nodeValue = leading + translated + trailing;
    record.applied = translated;
    applying = false;
  }

  function applyAttribute(element, attribute, translated) {
    const record = attributeSources.get(element)?.[attribute]; if (!record) return;
    if (normalise(element.getAttribute(attribute)) === translated) { record.applied = translated; return; }
    applying = true;
    element.setAttribute(attribute, translated);
    record.applied = translated;
    applying = false;
  }

  function collect(root, preserveSources) {
    const language = currentLanguage();
    const jobs = [];
    const start = root?.nodeType === Node.ELEMENT_NODE ? root : document.body;
    if (!start) return jobs;
    const elements = [start, ...start.querySelectorAll('*')];
    for (const element of elements) {
      if (excluded(element)) continue;
      const textNodes = element.matches('input,textarea,[contenteditable="true"]') ? [] : element.childNodes;
      for (const node of textNodes) {
        if (node.nodeType !== Node.TEXT_NODE || !translatable(node.nodeValue)) continue;
        let record = nodeSources.get(node);
        if (!record) record = rememberNode(node);
        else if (!preserveSources) record = rememberNode(node);
        const translated = resolve(record.source, language);
        if (translated) applyNode(node, translated);
        else jobs.push({ source: record.source, apply: (value) => applyNode(node, value) });
      }
      for (const attribute of UI_ATTRIBUTES) {
        if (!element.hasAttribute(attribute) || !translatable(element.getAttribute(attribute))) continue;
        let record = attributeSources.get(element)?.[attribute];
        if (!record) record = rememberAttribute(element, attribute);
        else if (!preserveSources) record = rememberAttribute(element, attribute);
        const translated = resolve(record.source, language);
        if (translated) applyAttribute(element, attribute, translated);
        else jobs.push({ source: record.source, apply: (value) => applyAttribute(element, attribute, value) });
      }
    }
    return jobs;
  }

  async function fetchTranslations(language, sources, version) {
    const cache = readCache(language);
    const unique = [...new Set(sources)].filter((source) => !cache[source] && !staticTranslation(source, language));
    if (unique.length && Date.now() < retryAfter) { document.documentElement.dataset.translationStatus = 'partial'; return; }
    for (let index = 0; index < unique.length; index += 25) {
      if (version !== requestVersion || language !== currentLanguage()) return;
      const batch = unique.slice(index, index + 25);
      let translated = null;
      for (let attempt = 0; attempt < 3 && !translated; attempt += 1) {
        try {
          const response = await fetch('/api/translate', {
            method: 'POST', headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ language, strings: batch })
          });
          if (!response.ok) throw new Error('translation unavailable');
          const data = await response.json();
          const candidate = data && typeof data.translations === 'object' ? data.translations : {};
          translated = Object.fromEntries(batch.filter((source) => typeof candidate[source] === 'string' && candidate[source].trim()).map((source) => [source, candidate[source].trim()]));
          if (Object.keys(translated).length !== batch.length) translated = null;
        } catch {
          translated = null;
        }
        if (!translated && attempt < 2) await new Promise((resolve) => setTimeout(resolve, 180 * (attempt + 1)));
      }
      if (!translated) { retryAfter = Date.now() + 60000; document.documentElement.dataset.translationStatus = 'partial'; return; }
      retryAfter = 0;
      Object.assign(cache, translated);
      writeCache(language, cache);
    }
  }

  async function translate(root, preserveSources) {
    const language = currentLanguage();
    document.documentElement.lang = language;
    enforceCoreChrome();
    const version = ++requestVersion;
    const jobs = collect(root || document.body, Boolean(preserveSources));
    if (!jobs.length) {
      document.documentElement.lang = currentLanguage();
      document.documentElement.dataset.translationStatus = 'complete';
      return;
    }
    document.documentElement.dataset.translationStatus = 'translating';
    await fetchTranslations(language, jobs.map((job) => job.source), version);
    if (version !== requestVersion || language !== currentLanguage()) return;
    const cache = readCache(language);
    for (const job of jobs) {
      const value = staticTranslation(job.source, language) || cache[job.source];
      if (value) job.apply(value);
    }
    document.documentElement.lang = currentLanguage();
    enforceCoreChrome();
    document.documentElement.dataset.translationStatus = jobs.every((job) => staticTranslation(job.source, language) || cache[job.source]) ? 'complete' : 'partial';
  }

  function schedule(root, preserveSources) {
    if (scheduled) return;
    scheduled = setTimeout(() => {
      scheduled = 0;
      translate(root || document.body, preserveSources);
    }, 35);
  }

  const observer = new MutationObserver((mutations) => {
    if (applying || switching) return;
    enforceCoreChrome();
    let root = null;
    for (const mutation of mutations) {
      if (mutation.type === 'childList' && mutation.addedNodes.length) {
        root = mutation.target.nodeType === Node.ELEMENT_NODE ? mutation.target : mutation.target.parentElement;
        break;
      }
      if (mutation.type === 'characterData') {
        root = mutation.target.parentElement;
        break;
      }
      if (mutation.type === 'attributes') {
        root = mutation.target;
        break;
      }
    }
    if (root) schedule(document.body, false);
  });

  const previousSetLanguage = window.setAppLanguage;
  window.setAppLanguage = function setAppLanguageV145(next) {
    document.documentElement.dataset.translationStatus = 'switching';
    switching = true;
    collect(document.body, true);
    try { previousSetLanguage?.(next); } finally {
      appState().appLanguage = next;
      try {
        const saved = JSON.parse(localStorage.getItem('evolvDemo') || '{}');
        saved.appLanguage = next;
        localStorage.setItem('evolvDemo', JSON.stringify(saved));
      } catch { /* keep the in-memory preference */ }
      switching = false;
    }
    document.documentElement.lang = currentLanguage();
    enforceCoreChrome();
    translate(document.body, true);
    setTimeout(() => { enforceCoreChrome(); translate(document.body, true); }, 140);
    setTimeout(() => { enforceCoreChrome(); translate(document.body, true); }, 420);
  };

  const previousLanguagePicker = window.openLanguagePicker;
  window.openLanguagePicker = function openLanguagePickerV145() {
    previousLanguagePicker?.();
    const language = currentLanguage();
    const modal = document.getElementById('languageModal');
    if (modal) {
      modal.querySelectorAll('button').forEach((button) => {
        const onclick = button.getAttribute('onclick') || '';
        const match = onclick.match(/setAppLanguage\(['"](en|sv|es|de)['"]\)/);
        if (match) button.textContent = LANGUAGE_NAMES[language][match[1]];
      });
    }
    translate(modal || document.body, false);
  };

  window.EvolvLocalizationV145 = {
    version: 153,
    translate: () => translate(document.body, false),
    language: currentLanguage,
    status: () => document.documentElement.dataset.translationStatus || 'idle',
    supported: () => [...SUPPORTED]
  };
  window.EvolvTestLocalization = {
    translate: () => translate(document.body, false),
    language: currentLanguage,
    excluded
  };

  observer.observe(document.body, {
    childList: true, subtree: true, characterData: true, attributes: true,
    attributeFilter: UI_ATTRIBUTES
  });
  new MutationObserver(() => {
    const expected = currentLanguage();
    if (document.documentElement.lang !== expected) document.documentElement.lang = expected;
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  translate(document.body, false);
  setTimeout(() => translate(document.body, false), 450);
})();
