/* EVOLV V146 - strict Premium cancellation and data-aware Coach empty state. */
(() => {
  const root = globalThis;
  const byId = id => document.getElementById(id);
  const profile = () => root.Evolv?.store?.get?.() || (typeof state !== 'undefined' ? state : {});
  const isSwedish = () => String(profile().appLanguage || 'en').toLowerCase().startsWith('sv');
  const copy = (sv, en) => isSwedish() ? sv : en;
  const hasPremium = () => {
    const current = profile();
    return current.premium === true && Number(current.premiumAccessVersion) >= 139;
  };

  function realCoachEvidence() {
    const current = profile();
    const arrays = {
      meals: Array.isArray(current.meals) ? current.meals.filter(item => item && item.date) : [],
      workouts: Array.isArray(current.workoutLogs) ? current.workoutLogs.filter(item => item && item.date) : [],
      weights: Array.isArray(current.weightHistory) ? current.weightHistory.filter(item => Array.isArray(item) ? item[0] && Number.isFinite(Number(item[1])) : item?.date && Number.isFinite(Number(item.value))) : [],
      measurements: Array.isArray(current.progressMetrics) ? current.progressMetrics.filter(item => item?.date && Number.isFinite(Number(item.value))) : [],
      checkins: Array.isArray(current.checkinHistory) ? current.checkinHistory.filter(item => item?.date) : []
    };
    const counts = Object.fromEntries(Object.entries(arrays).map(([key, value]) => [key, value.length]));
    const categories = Object.values(counts).filter(Boolean).length;
    const total = Object.values(counts).reduce((sum, value) => sum + value, 0);
    return { counts, categories, total, enough: categories >= 2 && total >= 3 };
  }

  function missingDataText(evidence = realCoachEvidence()) {
    const logged = evidence.total
      ? copy(`Just nu finns ${evidence.total} registreringar i ${evidence.categories} datakategorier.`, `There are currently ${evidence.total} entries across ${evidence.categories} data categories.`)
      : copy('Jag hittar ännu inga mat-, tränings-, vikt- eller återhämtningsloggar.', 'I cannot find any nutrition, training, weight or recovery logs yet.');
    return copy(
      `Jag har inte tillräckligt med data ännu för att ge ett personligt svar. ${logged} Logga minst några aktiviteter i två olika områden, till exempel mat och träning, så kan jag förklara vad dina egna resultat visar.`,
      `I do not have enough data yet to give a personal answer. ${logged} Log a few activities in at least two areas, such as nutrition and training, so I can explain what your own results show.`
    );
  }

  function coachConversation() {
    const value = profile().coachConversation;
    return Array.isArray(value) ? value.filter(item => item && ['user', 'assistant'].includes(item.role) && typeof item.content === 'string' && item.content.trim()) : [];
  }

  function renderCoachEmptyState() {
    const coach = byId('coach');
    const messages = byId('messages');
    if (!coach?.classList.contains('active') || !messages || !hasPremium()) return;
    coach.inert = false;
    messages.querySelectorAll('[data-v146-coach-state]').forEach(node => node.remove());
    if (coachConversation().length) return;
    const evidence = realCoachEvidence();
    if (evidence.enough) return;
    messages.replaceChildren();
    const notice = document.createElement('div');
    notice.className = 'message ai v146-coach-empty';
    notice.dataset.v146CoachState = 'insufficient';
    notice.textContent = missingDataText(evidence);
    messages.append(notice);
  }

  function leaveLockedCoach() {
    const coach = byId('coach');
    if (coach) coach.inert = false;
    if (!hasPremium() && coach?.classList.contains('active') && typeof root.go === 'function') root.go('dashboard');
  }

  function securePremiumGate(feature) {
    const modal = byId('premiumGateV138');
    if (!modal) return;
    modal.dataset.feature = feature;
    const coach = byId('coach');
    if (feature === 'coach' && coach) coach.inert = true;
    const buttons = [...modal.querySelectorAll('button')];
    const later = buttons.find(button => /^(inte nu|not now)$/i.test(button.textContent.trim()));
    if (later) later.onclick = () => { modal.remove(); leaveLockedCoach(); };
    modal.addEventListener('close', leaveLockedCoach, { once: true });
  }

  function securePremiumOffer(returnFromCoach) {
    const modal = byId('premiumModal');
    if (!modal) return;
    const buttons = [...modal.querySelectorAll('button')];
    const later = buttons.find(button => /^(inte nu|not now)$/i.test(button.textContent.trim()));
    if (later) later.onclick = () => {
      modal.classList.remove('open');
      if (returnFromCoach && !hasPremium()) leaveLockedCoach();
    };
  }

  function install() {
    if (!root.EvolvV138 || !root.EvolvNavigation || !root.Evolv?.store) return false;
    if (root.showPremiumGateV138 && !root.showPremiumGateV138.evolvV146) {
      const baseGate = root.showPremiumGateV138;
      const wrappedGate = function(feature = 'coach') {
        if (hasPremium()) return;
        const result = baseGate.apply(this, arguments);
        securePremiumGate(feature);
        return result;
      };
      wrappedGate.evolvV146 = true;
      root.showPremiumGateV138 = wrappedGate;
    }
    if (root.openPremium && !root.openPremium.evolvV146) {
      const baseOpenPremium = root.openPremium;
      const wrappedOpenPremium = function() {
        const returnFromCoach = Boolean(byId('coach')?.classList.contains('active')) && !hasPremium();
        const result = baseOpenPremium.apply(this, arguments);
        securePremiumOffer(returnFromCoach);
        return result;
      };
      wrappedOpenPremium.evolvV146 = true;
      root.openPremium = wrappedOpenPremium;
    }
    if (root.startPremium && !root.startPremium.evolvV146) {
      const baseStartPremium = root.startPremium;
      const wrappedStartPremium = function() {
        const result = baseStartPremium.apply(this, arguments);
        if (hasPremium()) { const coach = byId('coach'); if (coach) coach.inert = false; }
        return result;
      };
      wrappedStartPremium.evolvV146 = true;
      root.startPremium = wrappedStartPremium;
    }
    if (root.ask && !root.ask.evolvV146) {
      const baseAsk = root.ask;
      const wrappedAsk = function(raw) {
        if (!hasPremium()) { root.showPremiumGateV138?.('coach'); return; }
        const question = String(raw || '').trim();
        const evidence = realCoachEvidence();
        if (!question || evidence.enough) return baseAsk.apply(this, arguments);
        const messages = byId('messages'), input = byId('chatText');
        if (!messages) return;
        messages.querySelectorAll('[data-v146-coach-state]').forEach(node => node.remove());
        const user = document.createElement('div'); user.className = 'message user'; user.textContent = question;
        const answer = document.createElement('div'); answer.className = 'message ai'; answer.textContent = missingDataText(evidence);
        messages.append(user, answer); if (input) input.value = '';
      };
      wrappedAsk.evolvV146 = true;
      root.ask = wrappedAsk;
    }
    if (!root.EvolvNavigation.evolvV146) {
      root.EvolvNavigation.evolvV146 = true;
      root.EvolvNavigation.onAfter(id => {
        if (id !== 'coach') return;
        if (!hasPremium()) {
          requestAnimationFrame(() => root.showPremiumGateV138?.('coach'));
          return;
        }
        requestAnimationFrame(renderCoachEmptyState);
      });
    }
    renderCoachEmptyState();
    return true;
  }

  const css = document.createElement('style');
  css.textContent = '.v146-coach-empty{border:1px solid color-mix(in srgb,var(--blue) 34%,var(--line));background:color-mix(in srgb,var(--blue) 8%,var(--surface));line-height:1.55}#coach[inert]{pointer-events:none;user-select:none}';
  document.head.append(css);
  let attempts = 0;
  const timer = setInterval(() => { if (install() || attempts++ > 150) clearInterval(timer); }, 40);
  root.addEventListener('load', () => setTimeout(install, 0), { once: true });
  root.EvolvV146 = { version: 146, hasPremium, realCoachEvidence, renderCoachEmptyState, install };
})();
