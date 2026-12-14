(function (root) {
  'use strict';

  if (new URLSearchParams(location.search).get('test') !== 'v157') return;

  const boot = setInterval(() => {
    if (!document.body || typeof root.showStep !== 'function' || typeof root.nextOnboarding !== 'function' || !document.getElementById('languageV24')) return;
    clearInterval(boot);
    start();
  }, 30);

  function start() {
    if (root.EvolvV157) return;
    const supported = ['en','sv','es','de'];
    const countryCodes = 'AF AL DZ AD AO AG AR AM AU AT AZ BS BH BD BB BY BE BZ BJ BT BO BA BW BR BN BG BF BI CV KH CM CA CF TD CL CN CO KM CG CD CR CI HR CU CY CZ DK DJ DM DO EC EG SV GQ ER EE SZ ET FJ FI FR GA GM GE DE GH GR GD GT GN GW GY HT HN HU IS IN ID IR IQ IE IL IT JM JP JO KZ KE KI KP KR KW KG LA LV LB LS LR LY LI LT LU MG MW MY MV ML MT MH MR MU MX FM MD MC MN ME MA MZ MM NA NR NP NL NZ NI NE NG MK NO OM PK PW PA PG PY PE PH PL PT QA RO RU RW KN LC VC WS SM ST SA SN RS SC SL SG SK SI SB SO ZA SS ES LK SD SR SE CH SY TW TJ TZ TH TL TG TO TT TN TR TM TV UG UA AE GB US UY UZ VU VA VE VN YE ZM ZW'.split(' ');
    const appState = () => {
      try { if (typeof state === 'object' && state) return state; } catch {}
      return root.state || (root.state = {});
    };
    const copy = {
      en:{
        login1:'Train smarter.',login2:'Progress further.',tagline:'Your AI fitness coach for nutrition, training and recovery.',getStarted:'Get started',firstName:'First name',email:'Email address',country:'Country',chooseCountry:'Choose country',language:'App language',continueEmail:'Continue with email',continueGoogle:'Continue with Google',terms:'By continuing, you agree to the terms and privacy policy.',
        expStep:'Personalise EVOLV · 2 of 3',expTitle:'How do you want to use the app?',expIntro:'You can change this later in Profile. Your saved data will not be affected.',performance:'Full gym and strength experience with detailed progress.',balanced:'More nutrition and everyday-health support with calmer training.',simple:'A simpler food and training log with only the essentials.',continue:'Continue',back:'Back',
        planStep:'Your starting plan · 3 of 3',ask:'Ask your AI assistant.',describe:'Describe your body and training naturally. EVOLV extracts the details, then lets you check them before calculating.',tell:'Tell EVOLV about you',profileExample:'Example: I train three times per week and want help estimating my calorie target.',analyse:'Analyse my message',missing:'The assistant will ask for anything essential that is missing, such as age.',check:'Check extracted details',age:'Age (required)',male:'Male',female:'Female',other:'Prefer not to say',height:'Height (cm)',weight:'Current weight (kg)',loss:'Fat loss',gain:'Muscle gain',maintain:'Maintain my weight',days:'Training days each week',calculate:'Calculate starting maintenance',method:'Method: Mifflin–St Jeor estimates resting energy, then applies a standard activity factor to estimate TDEE. It is a starting estimate—your logged calorie intake and weight trend will refine it.',
        result:'Your starting plan',perDay:'kcal/day',complete:'Complete your profile to calculate an estimate.',daily:'Daily target',protein:'Protein',dailyGoal:'daily goal',revisit:'AI will revisit this after at least 14 days of consistent weight and food logs. You always approve changes.',reference:'Calculation reference: Mifflin–St Jeor equation and activity-factor TDEE method.',enter:'Enter EVOLV',edit:'Edit answers',needFields:'I need age, height, weight and training days before I can calculate a useful maintenance estimate.',nameError:'Enter your name to continue.',emailError:'Enter a valid email address.',countryError:'Choose the country you live in.',methodResult:(bmr,factor,days)=>`Mifflin–St Jeor BMR ${bmr} kcal × ${factor} activity factor (${days} training days/week). This estimates your maintenance; your trend data will improve it.`
      },
      sv:{
        login1:'Träna smartare.',login2:'Utvecklas längre.',tagline:'Din AI-coach för kost, träning och återhämtning.',getStarted:'Kom igång',firstName:'Förnamn',email:'E-postadress',country:'Land',chooseCountry:'Välj land',language:'Appspråk',continueEmail:'Fortsätt med e-post',continueGoogle:'Fortsätt med Google',terms:'Genom att fortsätta godkänner du villkoren och integritetspolicyn.',
        expStep:'Anpassa EVOLV · 2 av 3',expTitle:'Hur vill du använda appen?',expIntro:'Du kan ändra detta senare i Profil. Dina sparade uppgifter påverkas inte.',performance:'Fullständig gym- och styrkevy med detaljerad utveckling.',balanced:'Mer stöd för kost och vardagshälsa med lugnare träning.',simple:'En enklare mat- och träningslogg med bara det viktigaste.',continue:'Fortsätt',back:'Tillbaka',
        planStep:'Din startplan · 3 av 3',ask:'Fråga din AI-assistent.',describe:'Beskriv din kropp och träning med egna ord. EVOLV hämtar uppgifterna och låter dig kontrollera dem före beräkningen.',tell:'Berätta om dig för EVOLV',profileExample:'Exempel: Jag tränar tre gånger i veckan och vill ha hjälp att uppskatta mitt kalorimål.',analyse:'Analysera mitt meddelande',missing:'Assistenten frågar efter viktiga uppgifter som saknas, till exempel ålder.',check:'Kontrollera uppgifterna',age:'Ålder (obligatoriskt)',male:'Man',female:'Kvinna',other:'Vill inte ange',height:'Längd (cm)',weight:'Nuvarande vikt (kg)',loss:'Viktnedgång',gain:'Muskelökning',maintain:'Behåll min vikt',days:'Träningsdagar per vecka',calculate:'Beräkna startnivå',method:'Metod: Mifflin–St Jeor uppskattar viloförbrukningen och använder sedan en standardiserad aktivitetsfaktor för TDEE. Det är en startpunkt som förbättras av din mat- och viktlogg.',
        result:'Din startplan',perDay:'kcal/dag',complete:'Fyll i din profil för att beräkna en uppskattning.',daily:'Dagens mål',protein:'Protein',dailyGoal:'dagligt mål',revisit:'AI:n utvärderar detta igen efter minst 14 dagar med regelbunden mat- och viktloggning. Du godkänner alltid ändringar.',reference:'Beräkningskälla: Mifflin–St Jeor och aktivitetsfaktor för TDEE.',enter:'Gå in i EVOLV',edit:'Ändra svar',needFields:'Jag behöver ålder, längd, vikt och antal träningsdagar för att beräkna ett användbart underhåll.',nameError:'Skriv ditt namn för att fortsätta.',emailError:'Skriv en giltig e-postadress.',countryError:'Välj vilket land du bor i.',methodResult:(bmr,factor,days)=>`Mifflin–St Jeor BMR ${bmr} kcal × aktivitetsfaktor ${factor} (${days} träningsdagar/vecka). Detta uppskattar ditt underhåll; din vikttrend förbättrar beräkningen.`
      },
      es:{
        login1:'Entrena de forma más inteligente.',login2:'Progresa más.',tagline:'Tu coach de IA para nutrición, entrenamiento y recuperación.',getStarted:'Empezar',firstName:'Nombre',email:'Correo electrónico',country:'País',chooseCountry:'Elige un país',language:'Idioma de la app',continueEmail:'Continuar con correo',continueGoogle:'Continuar con Google',terms:'Al continuar, aceptas los términos y la política de privacidad.',
        expStep:'Personaliza EVOLV · 2 de 3',expTitle:'¿Cómo quieres utilizar la aplicación?',expIntro:'Puedes cambiarlo después en Perfil. Tus datos guardados no se verán afectados.',performance:'Experiencia completa de gimnasio y fuerza con progreso detallado.',balanced:'Más apoyo para nutrición y salud diaria con entrenamiento más tranquilo.',simple:'Un registro más sencillo de comida y entrenamiento con lo esencial.',continue:'Continuar',back:'Atrás',
        planStep:'Tu plan inicial · 3 de 3',ask:'Pregunta a tu asistente de IA.',describe:'Describe tu cuerpo y entrenamiento con tus palabras. EVOLV extrae los datos y te permite revisarlos antes del cálculo.',tell:'Cuéntale a EVOLV sobre ti',profileExample:'Ejemplo: Entreno tres veces por semana y quiero estimar mi objetivo de calorías.',analyse:'Analizar mi mensaje',missing:'El asistente pedirá los datos importantes que falten, como la edad.',check:'Revisar los datos',age:'Edad (obligatoria)',male:'Hombre',female:'Mujer',other:'Prefiero no decirlo',height:'Altura (cm)',weight:'Peso actual (kg)',loss:'Pérdida de grasa',gain:'Ganar músculo',maintain:'Mantener mi peso',days:'Días de entrenamiento por semana',calculate:'Calcular mantenimiento inicial',method:'Método: Mifflin–St Jeor estima la energía en reposo y aplica un factor de actividad estándar para calcular el TDEE. Es un punto de partida que mejorará con tus registros.',
        result:'Tu plan inicial',perDay:'kcal/día',complete:'Completa tu perfil para calcular una estimación.',daily:'Objetivo diario',protein:'Proteína',dailyGoal:'objetivo diario',revisit:'La IA lo revisará tras al menos 14 días de registros constantes. Siempre aprobarás los cambios.',reference:'Referencia: ecuación Mifflin–St Jeor y método TDEE con factor de actividad.',enter:'Entrar en EVOLV',edit:'Editar respuestas',needFields:'Necesito edad, altura, peso y días de entrenamiento para calcular una estimación útil.',nameError:'Introduce tu nombre para continuar.',emailError:'Introduce un correo electrónico válido.',countryError:'Elige el país donde vives.',methodResult:(bmr,factor,days)=>`BMR Mifflin–St Jeor ${bmr} kcal × factor de actividad ${factor} (${days} días de entrenamiento/semana). Es una estimación que mejorará con tu tendencia.`
      },
      de:{
        login1:'Trainiere intelligenter.',login2:'Komme weiter.',tagline:'Dein KI-Coach für Ernährung, Training und Erholung.',getStarted:'Loslegen',firstName:'Vorname',email:'E-Mail-Adresse',country:'Land',chooseCountry:'Land auswählen',language:'App-Sprache',continueEmail:'Mit E-Mail fortfahren',continueGoogle:'Mit Google fortfahren',terms:'Wenn du fortfährst, akzeptierst du die Bedingungen und Datenschutzrichtlinie.',
        expStep:'EVOLV anpassen · 2 von 3',expTitle:'Wie möchtest du die App verwenden?',expIntro:'Du kannst dies später im Profil ändern. Deine gespeicherten Daten bleiben erhalten.',performance:'Vollständige Fitnessstudio- und Kraftansicht mit detailliertem Fortschritt.',balanced:'Mehr Unterstützung für Ernährung und Alltag mit ruhigerem Training.',simple:'Ein einfacheres Ernährungs- und Trainingsprotokoll mit dem Wesentlichen.',continue:'Weiter',back:'Zurück',
        planStep:'Dein Startplan · 3 von 3',ask:'Frag deinen KI-Assistenten.',describe:'Beschreibe deinen Körper und dein Training frei. EVOLV erkennt die Angaben und lässt dich sie vor der Berechnung prüfen.',tell:'Erzähl EVOLV von dir',profileExample:'Beispiel: Ich trainiere dreimal pro Woche und möchte mein Kalorienziel schätzen.',analyse:'Meine Nachricht analysieren',missing:'Der Assistent fragt nach wichtigen fehlenden Angaben, etwa dem Alter.',check:'Angaben prüfen',age:'Alter (erforderlich)',male:'Männlich',female:'Weiblich',other:'Keine Angabe',height:'Größe (cm)',weight:'Aktuelles Gewicht (kg)',loss:'Fettabbau',gain:'Muskelaufbau',maintain:'Gewicht halten',days:'Trainingstage pro Woche',calculate:'Erhaltungsbedarf berechnen',method:'Methode: Mifflin–St Jeor schätzt den Ruheenergiebedarf und wendet einen Aktivitätsfaktor für den TDEE an. Deine Protokolle verbessern diese Startschätzung.',
        result:'Dein Startplan',perDay:'kcal/Tag',complete:'Vervollständige dein Profil, um eine Schätzung zu berechnen.',daily:'Tagesziel',protein:'Protein',dailyGoal:'Tagesziel',revisit:'Die KI prüft dies nach mindestens 14 Tagen regelmäßiger Protokolle erneut. Änderungen bestätigst immer du.',reference:'Berechnungsgrundlage: Mifflin–St Jeor und TDEE-Aktivitätsfaktor.',enter:'EVOLV öffnen',edit:'Antworten bearbeiten',needFields:'Ich benötige Alter, Größe, Gewicht und Trainingstage für eine sinnvolle Schätzung.',nameError:'Gib deinen Namen ein, um fortzufahren.',emailError:'Gib eine gültige E-Mail-Adresse ein.',countryError:'Wähle dein Wohnsitzland.',methodResult:(bmr,factor,days)=>`Mifflin–St Jeor BMR ${bmr} kcal × Aktivitätsfaktor ${factor} (${days} Trainingstage/Woche). Die Schätzung verbessert sich mit deinem Verlauf.`
      }
    };

    const language = () => {
      const selected = String(document.getElementById('languageV24')?.value || appState().appLanguage || 'en').toLowerCase();
      return supported.includes(selected) ? selected : 'en';
    };
    const text = (selector, value) => { const node = document.querySelector(selector); if (node && value != null && node.textContent !== value) node.textContent = value; };
    const setNode = (node, value) => { if (node && value != null && node.textContent !== value) node.textContent = value; };
    const placeholder = (selector, value) => { const node = document.querySelector(selector); if (node && node.getAttribute('placeholder') !== value) node.setAttribute('placeholder', value); };
    const option = (selector, value) => { const node = document.querySelector(selector); if (node && node.textContent !== value) node.textContent = value; };
    const activateStep = id => document.querySelectorAll('#auth .step').forEach(node => node.classList.toggle('active', node.id === id));

    function localizeCountries(lang, label) {
      const select = document.getElementById('countryV24');
      if (!select || select.dataset.countryLanguage === lang) return;
      const selected = select.value;
      const localNames = new Intl.DisplayNames([lang], {type:'region'});
      const canonicalNames = new Intl.DisplayNames(['en'], {type:'region'});
      const countries = countryCodes.map(code => ({code, label:localNames.of(code), value:canonicalNames.of(code)})).sort((a,b) => a.label.localeCompare(b.label, lang));
      const blank = new Option(label, '', true, !selected); blank.disabled = true;
      select.replaceChildren(blank, ...countries.map(country => { const node = new Option(country.label, country.value); node.dataset.code = country.code; return node; }));
      if (selected && [...select.options].some(node => node.value === selected)) select.value = selected;
      select.dataset.countryLanguage = lang;
      select.setAttribute('aria-label', label);
    }

    function applyOnboardingLocale() {
      const lang = language();
      const c = copy[lang];
      document.documentElement.lang = lang;
      const title = document.querySelector('#loginStep h1');
      if (title && title.textContent !== c.login1 + c.login2) title.replaceChildren(document.createTextNode(c.login1), document.createElement('br'), document.createTextNode(c.login2));
      text('#loginStep>p.muted', c.tagline); text('#loginStep .card .eyebrow', c.getStarted);
      placeholder('#userName', c.firstName); placeholder('#userEmail', c.email);
      const countryLabel = document.getElementById('countryV24')?.closest('label')?.querySelector('span'); setNode(countryLabel, c.country);
      const languageLabel = document.getElementById('languageV24')?.closest('label')?.querySelector('span'); setNode(languageLabel, c.language);
      localizeCountries(lang, c.chooseCountry);
      const loginButtons = document.querySelectorAll('#loginStep .card button');
      setNode(loginButtons[0], c.continueEmail); setNode(loginButtons[1], c.continueGoogle);
      const loginNotes = document.querySelectorAll('#loginStep>p.muted'); if (loginNotes.length > 1) setNode(loginNotes[loginNotes.length - 1], c.terms);

      const step = document.getElementById('experienceStep');
      if (step) {
        text('#experienceStep>.eyebrow', c.expStep); text('#experienceStep>h1', c.expTitle); text('#experienceStep>p.muted', c.expIntro);
        const descriptions = step.querySelectorAll('.experience-card small');
        [c.performance,c.balanced,c.simple].forEach((value,index) => setNode(descriptions[index], value));
        text('#experienceContinue', c.continue);
        const back = [...step.querySelectorAll('button')].find(node => node !== document.getElementById('experienceContinue') && node.classList.contains('text-btn')); setNode(back, c.back);
      }

      text('#maintenanceStep>.eyebrow', c.planStep); text('#maintenanceStep>h1', c.ask); text('#maintenanceStep>p.muted', c.describe);
      const maintenanceCards = document.querySelectorAll('#maintenanceStep>.card');
      if (maintenanceCards[0]) {
        const eyebrow = maintenanceCards[0].querySelector('.eyebrow'); setNode(eyebrow, c.tell);
        placeholder('#aiProfile', c.profileExample);
        const analyse = maintenanceCards[0].querySelector('button'); setNode(analyse, '✦ ' + c.analyse);
        const status = document.getElementById('analysisStatus');
        if (status && (!status.dataset.userAnalysis || status.dataset.userAnalysis === '0')) setNode(status, c.missing);
      }
      if (maintenanceCards[1]) { const eyebrow = maintenanceCards[1].querySelector('.eyebrow'); setNode(eyebrow, c.check); }
      placeholder('#age', c.age); option('#sex option[value="male"]', c.male); option('#sex option[value="female"]', c.female); option('#sex option[value="other"]', c.other);
      placeholder('#height', c.height); placeholder('#weight', c.weight); option('#goal option[value="loss"]', c.loss); option('#goal option[value="gain"]', c.gain); option('#goal option[value="maintain"]', c.maintain); placeholder('#activity', c.days);
      const calculate = document.querySelector('#maintenanceStep button[onclick="calculateMaintenance()"]'); setNode(calculate, c.calculate);
      const notice = document.querySelector('#maintenanceStep>p.notice'); setNode(notice, c.method);

      text('#resultStep>.eyebrow', c.result);
      const perDay = document.querySelector('#resultStep>h1'); if (perDay) { const value = document.getElementById('maintenanceResult')?.textContent || '—'; if (perDay.textContent !== value + ' ' + c.perDay) perDay.replaceChildren(Object.assign(document.createElement('span'), {id:'maintenanceResult',textContent:value}), document.createTextNode(' ' + c.perDay)); }
      const methodResult = document.getElementById('methodResult'); if (methodResult && !methodResult.dataset.calculated) setNode(methodResult, c.complete);
      const scoreLabels = document.querySelectorAll('#resultStep .score .muted'); setNode(scoreLabels[0], c.daily); setNode(scoreLabels[2], c.protein); setNode(scoreLabels[3], c.dailyGoal);
      text('#resultStep .insight', c.revisit); const reference = document.querySelector('#resultStep>p.notice'); setNode(reference, c.reference);
      const resultButtons = document.querySelectorAll('#resultStep>button'); setNode(resultButtons[0], c.enter); setNode(resultButtons[1], c.edit);
      document.documentElement.dataset.onboardingLanguage = lang;
    }

    const previousShowStep = root.showStep;
    root.showStep = function showStepV157(id) {
      previousShowStep(id);
      applyOnboardingLocale();
      requestAnimationFrame(() => { applyOnboardingLocale(); if (document.getElementById(id)?.closest('#auth')) root.scrollTo(0, 0); });
    };

    root.nextOnboarding = function nextOnboardingV157() {
      const lang = language(), c = copy[lang];
      appState().appLanguage = lang;
      try { const saved = JSON.parse(localStorage.getItem('evolvDemo') || '{}'); saved.appLanguage = lang; localStorage.setItem('evolvDemo', JSON.stringify(saved)); } catch {}
      const name = document.getElementById('userName')?.value.trim();
      const email = document.getElementById('userEmail')?.value.trim();
      const country = document.getElementById('countryV24')?.value;
      if (!name) return root.toast?.(c.nameError);
      if (!email || !email.includes('@')) return root.toast?.(c.emailError);
      if (!country) return root.toast?.(c.countryError);
      appState().name = name;
      appState().email = email;
      appState().country = country;
      try {
        const saved = JSON.parse(localStorage.getItem('evolvDemo') || '{}');
        Object.assign(saved, { name, email, country, appLanguage:lang });
        localStorage.setItem('evolvDemo', JSON.stringify(saved));
      } catch {}
      activateStep('experienceStep');
      root.scrollTo(0, 0);
      applyOnboardingLocale();
    };

    root.calculateMaintenance = function calculateMaintenanceV157() {
      const c = copy[language()];
      const age = Number(document.getElementById('age')?.value), weight = Number(document.getElementById('weight')?.value), height = Number(document.getElementById('height')?.value), days = Number(document.getElementById('activity')?.value), sex = document.getElementById('sex')?.value, goal = document.getElementById('goal')?.value;
      if (!age || !weight || !height || !days) { text('#analysisStatus', c.needFields); return; }
      const bmr = (10 * weight) + (6.25 * height) - (5 * age) + (sex === 'male' ? 5 : sex === 'female' ? -161 : -78);
      const factor = days <= 1 ? 1.2 : days <= 3 ? 1.375 : days <= 5 ? 1.55 : 1.725;
      const current = appState();
      current.sex = sex; current.maintenance = Math.round((bmr * factor) / 25) * 25; current.target = current.maintenance + (goal === 'loss' ? -350 : goal === 'gain' ? 250 : 0); current.proteinTarget = Math.round(weight * 2.2);
      text('#maintenanceResult', current.maintenance.toLocaleString(language() === 'en' ? 'en-GB' : language())); text('#targetResult', current.target.toLocaleString(language() === 'en' ? 'en-GB' : language())); text('#proteinResult', current.proteinTarget + ' g');
      const method = document.getElementById('methodResult'); if (method) { method.textContent = c.methodResult(Math.round(bmr).toLocaleString(language() === 'en' ? 'en-GB' : language()), factor, days); method.dataset.calculated = '1'; }
      root.showStep('resultStep');
    };

    const picker = document.getElementById('languageV24');
    picker.addEventListener('change', () => {
      appState().appLanguage = picker.value;
      try { const saved = JSON.parse(localStorage.getItem('evolvDemo') || '{}'); saved.appLanguage = picker.value; localStorage.setItem('evolvDemo', JSON.stringify(saved)); } catch {}
      applyOnboardingLocale();
      root.EvolvLocalizationV145?.translate?.();
    });

    const legacyContinueButton = document.querySelector('#loginStep .card button');
    if (legacyContinueButton) {
      const continueButton = legacyContinueButton.cloneNode(true);
      continueButton.removeAttribute('onclick');
      legacyContinueButton.replaceWith(continueButton);
      continueButton.addEventListener('click', event => {
        event.preventDefault();
        event.stopImmediatePropagation();
        root.nextOnboarding();
      });
    }

    const observer = new MutationObserver(() => applyOnboardingLocale());
    observer.observe(document.getElementById('auth'), { childList:true, subtree:true });
    applyOnboardingLocale();
    root.EvolvV157 = { version:157, applyOnboardingLocale, language };
  }
})(typeof window === 'object' ? window : globalThis);
