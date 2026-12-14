(function (root) {
  'use strict';

  if (!['v155', 'v156', 'v157'].includes(new URLSearchParams(location.search).get('test'))) return;

  const boot = setInterval(() => {
    if (!document.body || !root.Evolv?.store || !root.EvolvV154 || !root.EvolvNavigation || typeof root.go !== 'function') return;
    clearInterval(boot);
    start();
  }, 50);

  function start() {
    if (root.EvolvV155) return;
    const store = root.Evolv.store;
    const data = () => store.get();
    const sv = () => String(data().appLanguage === 'auto' ? navigator.language : data().appLanguage || 'en').toLowerCase().startsWith('sv');
    const t = (swedish, english) => sv() ? swedish : english;
    const number = value => Number.isFinite(Number(value)) ? Number(value) : 0;
    const el = (tag, className, text) => {
      const node = document.createElement(tag);
      if (className) node.className = className;
      if (text !== undefined) node.textContent = text;
      return node;
    };
    const button = (label, action, className = 'button secondary') => {
      const node = el('button', className, label);
      node.type = 'button';
      node.onclick = action;
      return node;
    };
    let queued = false;
    let lastExerciseIndex = -1;

    document.documentElement.dataset.evolvTest = 'v155';

    function queue() {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => {
        queued = false;
        decorateTraining();
        renderRecovery();
        renderCoach();
      });
    }

    function quietConfirmations() {
      if (root.toast?.v155Wrapped) return;
      const previous = root.toast;
      if (typeof previous !== 'function') return;
      const quiet = /(?:daily target updated|calorie target updated|kalorimålet har uppdaterats|dagens mål har uppdaterats|övningen har bytts|exercise (?:was )?replaced)/i;
      const wrapped = function (message) {
        if (quiet.test(String(message || ''))) return;
        return previous.apply(this, arguments);
      };
      wrapped.v155Wrapped = true;
      root.toast = wrapped;
    }

    function saveDraft(draft, reason) {
      store.training.saveDraft(draft);
      root.dispatchEvent(new CustomEvent('evolv-v154-draft-saved', { detail: { reason: reason || 'v155:training' } }));
    }

    function chooseExercise(index) {
      const draft = data().workoutDraft;
      if (!draft?.exercises?.[index]) return;
      draft.v154ExerciseIndex = index;
      saveDraft(draft, 'v155:choose-exercise');
      queue();
    }

    function replaceExercise(index) {
      if (typeof root.v30ReplaceExercise === 'function') root.v30ReplaceExercise(index);
      else root.v30ExercisePicker?.();
    }

    function removeExercise(index) {
      const draft = data().workoutDraft;
      if (!draft?.exercises?.[index]) return;
      if (draft.exercises.length === 1) {
        root.toast?.(t('Lägg till en annan övning innan du tar bort den sista.', 'Add another exercise before removing the last one.'));
        return;
      }
      if (!confirm(t('Ta bort övningen från det här passet?', 'Remove this exercise from this workout?'))) return;
      draft.exercises.splice(index, 1);
      draft.v154ExerciseIndex = Math.min(index, draft.exercises.length - 1);
      saveDraft(draft, 'v155:remove-exercise');
      queue();
    }

    function scrollSessionTop() {
      const panel = document.getElementById('v154Session');
      if (!panel) return;
      const phone = document.querySelector('.phone');
      const top = Math.max(0, panel.offsetTop - 12);
      if (phone && phone.scrollHeight > phone.clientHeight) phone.scrollTo({ top, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      else root.scrollTo({ top: Math.max(0, panel.getBoundingClientRect().top + scrollY - 12), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }

    function decorateTraining() {
      quietConfirmations();
      const panel = document.getElementById('v154Session');
      const draft = data().workoutDraft || {};
      if (!panel || !draft.active || !draft.exercises?.length) return;
      const index = Math.min(draft.exercises.length - 1, Math.max(0, number(draft.v154ExerciseIndex)));
      if (index !== lastExerciseIndex) {
        lastExerciseIndex = index;
        setTimeout(scrollSessionTop, 30);
      }
      const head = panel.querySelector('.v154-exercise-head');
      if (!head) return;
      let jump = panel.querySelector('#v155ExerciseJump');
      if (!jump) {
        jump = el('div', 'v155-exercise-jump');
        jump.id = 'v155ExerciseJump';
        head.before(jump);
      }
      const jumpKey = JSON.stringify([index, draft.exercises.map(item => item.name), sv()]);
      if (jump.dataset.key !== jumpKey) {
        jump.dataset.key = jumpKey;
        jump.replaceChildren();
        const label = el('label', '', t('Hoppa till övning', 'Jump to exercise'));
        const select = el('select');
        select.setAttribute('aria-label', label.textContent);
        draft.exercises.forEach((exercise, exerciseIndex) => {
          const option = el('option', '', (exerciseIndex + 1) + '. ' + exercise.name);
          option.value = String(exerciseIndex);
          option.selected = exerciseIndex === index;
          select.append(option);
        });
        select.onchange = () => chooseExercise(Number(select.value));
        label.append(select);
        jump.append(label);
      }
      let actions = head.querySelector('.v155-exercise-actions');
      if (!actions) {
        actions = el('div', 'v155-exercise-actions');
        actions.append(
          button('↺ ' + t('Byt', 'Replace'), () => replaceExercise(index), 'v155-mini-action'),
          button('× ' + t('Ta bort', 'Remove'), () => removeExercise(index), 'v155-mini-action danger')
        );
        head.append(actions);
      }
    }

    const muscleRules = {
      chest: /bench|chest|fly|pec|push[- ]?up|bänk|bröst/i,
      back: /row|pulldown|pull[- ]?up|chin[- ]?up|deadlift|rodd|rygg|lats/i,
      shoulders: /shoulder|overhead|lateral|front raise|rear delt|face pull|axel/i,
      biceps: /curl|biceps|chin[- ]?up/i,
      triceps: /pushdown|triceps|skull|dip|close grip|bench/i,
      quads: /squat|leg press|extension|lunge|split squat|knäböj|benpress/i,
      hamstrings: /romanian|rdl|leg curl|deadlift|good morning|hamstring/i,
      glutes: /squat|hip thrust|glute|lunge|split squat|bridge/i,
      calves: /calf|vad/i,
      core: /crunch|plank|ab |sit[- ]?up|leg raise|core|bål|mage/i
    };
    const recoveryHours = { biceps: 24, triceps: 24, calves: 26, shoulders: 30, core: 30, chest: 40, back: 42, glutes: 42, quads: 44, hamstrings: 44 };
    const labels = { chest:['Bröst','Chest'], back:['Rygg','Back'], shoulders:['Axlar','Shoulders'], biceps:['Biceps','Biceps'], triceps:['Triceps','Triceps'], quads:['Framsida lår','Quads'], hamstrings:['Baksida lår','Hamstrings'], glutes:['Säte','Glutes'], calves:['Vader','Calves'], core:['Bål','Core'] };

    function logTime(log) {
      const stamp = Date.parse(log.createdAt || log.completedAt || '');
      if (Number.isFinite(stamp)) return stamp;
      const date = /^\d{4}-\d{2}-\d{2}$/.test(log.date || '') ? Date.parse(log.date + 'T12:00:00') : NaN;
      return Number.isFinite(date) ? date : 0;
    }

    function recoverySnapshot() {
      const now = Date.now();
      const logs = [...(data().workoutLogs || [])].filter(log => logTime(log)).sort((a, b) => logTime(b) - logTime(a));
      const result = {};
      for (const group of Object.keys(muscleRules)) {
        const records = [];
        for (const log of logs) {
          const fullBody = /full\s*body|fullbody|helkropp/i.test(String(log.name || log.split || ''));
          let sets = 0, source = '';
          for (const exercise of log.exercises || []) {
            if (!muscleRules[group].test(exercise.name || '')) continue;
            const count = (exercise.sets || []).filter(set => set.completed || set.done || number(set.reps) > 0).length;
            if (count) { sets += count; source ||= exercise.name; }
          }
          if (!sets && fullBody) {
            sets = Math.max(1, Math.round((log.exercises || []).reduce((sum, exercise) => sum + (exercise.sets || []).filter(set => set.completed || set.done || number(set.reps) > 0).length, 0) / 6));
            source = t('Helkroppspass', 'Full-body workout');
          }
          if (sets) records.push({ log, sets, source, time: logTime(log), fullBody });
        }
        const last = records[0] || null;
        const recentSets = records.filter(record => now - record.time <= 7 * 86400000).reduce((sum, record) => sum + record.sets, 0);
        const elapsed = last ? Math.max(0, (now - last.time) / 3600000) : null;
        let needed = recoveryHours[group] + Math.min(12, Math.max(0, recentSets - 4) * 1.5);
        if (last?.fullBody) needed = Math.min(44, needed);
        let status = 'none';
        if (last) status = elapsed >= needed ? 'green' : elapsed >= needed * .55 ? 'yellow' : 'red';
        result[group] = { group, last, recentSets, elapsed, needed, status };
      }
      return result;
    }

    function recoveryColour(status) {
      return status === 'red' ? 'var(--red)' : status === 'yellow' ? 'var(--amber)' : status === 'green' ? 'var(--green)' : 'color-mix(in srgb,var(--muted) 32%,var(--surface))';
    }

    function renderRecovery() {
      if (root.EvolvRecoveryV160 || root.EvolvV156) return;
      const screen = document.getElementById('recovery');
      const content = screen?.querySelector('#recoveryContent');
      if (!content) return;
      const snapshot = recoverySnapshot();
      const old = content.querySelector('#v154RecoveryEvidence');
      if (old) {
        const key = JSON.stringify(Object.values(snapshot).map(item => [item.last?.time, item.recentSets, item.status, Math.round(item.elapsed || 0), Math.round(item.needed)]));
        if (old.dataset.v155Key !== key) {
          old.dataset.v155Key = key;
          old.replaceChildren();
          old.append(el('summary', '', t('Visa musklernas uppskattade återhämtning', 'Show estimated muscle recovery')));
          old.append(el('p', 'muted', t('Grönt betyder uppskattat redo, gult återhämtning pågår och rött nyligen belastat. Små muskelgrupper får kortare uppskattad tid. Detta är träningsstöd, inte en medicinsk mätning.', 'Green means estimated ready, yellow recovering and red recently trained. Smaller muscle groups use a shorter estimated time. This is training guidance, not a medical measurement.')));
          const grid = el('div', 'v154-recovery-grid');
          Object.values(snapshot).forEach(item => {
            const row = el('article', 'v154-recovery-row');
            row.style.setProperty('--status', recoveryColour(item.status));
            const head = el('div');
            const statusText = item.status === 'green' ? t('Uppskattat redo','Estimated ready') : item.status === 'yellow' ? t('Återhämtar sig','Recovering') : item.status === 'red' ? t('Nyligen belastad','Recently trained') : t('Saknar data','No data');
            head.append(el('strong', '', labels[item.group][sv() ? 0 : 1]), el('span', '', statusText));
            row.append(head);
            if (item.last) row.append(el('p', 'muted', Math.floor(item.elapsed) + ' h / cirka ' + Math.round(item.needed) + ' h · ' + item.last.source));
            else row.append(el('p', 'muted', t('Ingen matchande övning har loggats.', 'No matching exercise has been logged.')));
            grid.append(row);
          });
          old.append(grid);
        }
      }
      const shapes = [...content.querySelectorAll('.v110-body svg > :not(defs)')];
      const order = ['head','shoulders','chest','core','biceps','triceps','quads','hamstrings','calves'];
      shapes.forEach((shape, index) => {
        const group = order[index];
        if (snapshot[group]) {
          shape.style.fill = recoveryColour(snapshot[group].status);
          shape.dataset.recovery = snapshot[group].status;
        }
      });
    }

    function cleanCoachText(value) {
      return String(value || '').replace(/\n\n(?:Underlag|Evidence):\n[\s\S]*$/i, '').trim();
    }

    function coachCounts() {
      const state = data();
      return { workouts: (state.workoutLogs || []).length, meals: (state.meals || []).length, weights: (state.weightHistory || []).length, sleep: (state.checkinHistory || []).filter(item => number(item.sleep) > 0).length };
    }

    function newChat() {
      if (!confirm(t('Starta en ny chatt? Dina tränings- och matloggar påverkas inte.', 'Start a new chat? Your workout and food logs will not be changed.'))) return;
      store.update(next => { next.coachConversation = []; }, 'v155:coach-new-chat');
      const messages = document.querySelector('#coach #messages');
      messages?.replaceChildren();
      if (messages) delete messages.dataset.memoryRestored;
      renderCoach();
    }

    function renderCoach() {
      const screen = document.getElementById('coach');
      const messages = screen?.querySelector('#messages');
      if (!screen || !messages) return;
      screen.querySelectorAll('.v30-evidence,#coachEvidence,.v146-coach-empty,.live-coach-answer details').forEach(node => { node.hidden = true; node.setAttribute('aria-hidden', 'true'); });
      [...screen.querySelectorAll('button')].filter(node => /radera samtalsminnet|clear conversation memory/i.test(node.textContent)).forEach(node => node.remove());
      const cleanConversation = (data().coachConversation || []).filter(item => item && ['user','assistant'].includes(item.role)).map(item => ({ role:item.role, content:cleanCoachText(item.content) })).filter(item => item.content);
      const signature = JSON.stringify(cleanConversation);
      if (messages.dataset.v155Conversation !== signature) {
        messages.dataset.v155Conversation = signature;
        messages.replaceChildren();
        cleanConversation.forEach(item => {
          const message = el('div', 'message ' + (item.role === 'user' ? 'user' : 'ai'), item.content);
          message.style.whiteSpace = 'pre-wrap';
          messages.append(message);
        });
      }
      let toolbar = screen.querySelector('#v155CoachToolbar');
      if (!toolbar) {
        toolbar = el('div', 'v155-coach-toolbar');
        toolbar.id = 'v155CoachToolbar';
        toolbar.append(button(t('Ny chatt', 'New chat'), newChat, 'v155-new-chat'));
        messages.before(toolbar);
      }
      const counts = coachCounts();
      let context = screen.querySelector('#v155CoachContext');
      if (!context) { context = el('div', 'v155-coach-context'); context.id = 'v155CoachContext'; toolbar.after(context); }
      const sources = [counts.workouts && counts.workouts + ' ' + t('pass','workouts'), counts.meals && counts.meals + ' ' + t('matposter','food entries'), counts.weights && counts.weights + ' ' + t('vikter','weigh-ins'), counts.sleep && counts.sleep + ' ' + t('sömnloggar','sleep logs')].filter(Boolean);
      const contextText = sources.length ? t('Coachen kan använda: ', 'Coach can use: ') + sources.join(' · ') : t('Inte tillräckligt med data ännu. Logga mat, träning, vikt eller sömn för mer personliga svar.', 'Not enough data yet. Log food, training, weight or sleep for more personal answers.');
      if (context.textContent !== contextText) context.textContent = contextText;
    }

    function installReset() {
      root.resetWholeProfile = function () {
        if (!confirm(t('Börja om? All lokal data för den här profilen raderas.', 'Start over? All local data for this profile will be deleted.'))) return;
        try {
          const current = data();
          const profiles = JSON.parse(localStorage.getItem('evolvProfiles') || '{}');
          if (current.profileId) delete profiles[current.profileId];
          localStorage.setItem('evolvProfiles', JSON.stringify(profiles));
        } catch (error) {}
        ['evolvActiveProfile','evolvCanonicalV109','evolvDemo','evolvNutritionV3','evolvWorkoutDraft'].forEach(key => localStorage.removeItem(key));
        localStorage.setItem('evolvResetToLogin', '1');
        location.reload();
      };
    }

    const style = el('style');
    style.textContent = `
      html[data-evolv-test="v155"] .toast{max-width:min(360px,calc(100vw - 32px));text-align:center}
      .v155-exercise-jump{margin:0 0 12px}.v155-exercise-jump label{display:block;color:var(--muted);font-size:11px;font-weight:850;letter-spacing:.05em}.v155-exercise-jump select{display:block;width:100%;min-height:46px;margin-top:6px;padding:0 38px 0 12px;border:1px solid var(--line);border-radius:12px;background:var(--raised);color:var(--text);font:inherit;font-size:15px;font-weight:800}
      .v155-exercise-actions{display:flex;gap:8px;margin-top:10px}.v155-mini-action{display:inline-flex;align-items:center;justify-content:center;min-width:92px;min-height:44px;padding:8px 12px;border:1px solid var(--line);border-radius:11px;background:var(--raised);color:var(--text);font:inherit;font-size:13px;font-weight:800}.v155-mini-action.danger{color:var(--red);border-color:color-mix(in srgb,var(--red) 42%,var(--line));background:color-mix(in srgb,var(--red) 7%,var(--raised))}
      #recovery #recoveryContent>.v110-recovery,#recovery .v154-recovery-evidence{background:color-mix(in srgb,var(--surface) 92%,transparent)!important;color:var(--text)!important;border-color:var(--line)!important;box-shadow:none!important;transition:background-color .35s ease,color .35s ease}
      #recovery .v110-body{background:radial-gradient(circle at 50% 42%,color-mix(in srgb,var(--primary) 10%,transparent),transparent 62%),linear-gradient(180deg,color-mix(in srgb,var(--raised) 72%,transparent),color-mix(in srgb,var(--surface) 92%,transparent))!important;border:1px solid var(--line);border-radius:22px;transition:background .4s ease}
      #recovery .v110-body svg>:not(defs){stroke:color-mix(in srgb,var(--text) 34%,transparent)!important;stroke-width:1.1px;transition:fill .55s ease,stroke .35s ease,opacity .35s ease;filter:none!important}
      body[data-mode="light"] #recovery .v110-body{background:radial-gradient(circle at 50% 40%,color-mix(in srgb,var(--primary) 13%,white),transparent 58%),linear-gradient(180deg,#f8fbfd,#e8eff4)!important}
      body[data-mode="light"] #recovery .v110-body svg>:not(defs){stroke:color-mix(in srgb,var(--text) 48%,transparent)!important}
      #recovery .v154-recovery-row{background:var(--raised)!important;color:var(--text)!important}.v154-recovery-row>div span{color:var(--text)!important}.v154-recovery-row p,.v154-recovery-row small{color:var(--muted)!important}
      .v155-coach-toolbar{display:flex;justify-content:flex-end;margin:4px 0 8px}.v155-new-chat{min-height:44px;padding:8px 13px;border:1px solid var(--line);border-radius:12px;background:var(--raised);color:var(--text);font:inherit;font-size:13px;font-weight:800}.v155-coach-context{margin:0 0 12px;padding:10px 12px;border:1px solid var(--line);border-radius:12px;background:color-mix(in srgb,var(--surface) 90%,transparent);color:var(--muted);font-size:12px;line-height:1.45}.message{overflow-wrap:anywhere}
      #coach .chat-input{position:relative!important;left:auto!important;right:auto!important;bottom:auto!important;display:grid!important;grid-template-columns:minmax(0,1fr) 52px!important;align-items:stretch;gap:8px;width:100%!important;max-width:none!important;margin:16px 0 0!important;padding:8px 0!important;background:var(--bg)!important;z-index:3}#coach .chat-input #chatText,#coach .chat-input input,#coach .chat-input textarea{position:static!important;grid-column:1!important;width:100%!important;min-width:0!important;min-height:52px!important;margin:0!important;color:var(--text)!important;background:var(--raised)!important;border:1px solid var(--line)!important;border-radius:13px!important;transform:none!important}#coach .chat-input .send{position:static!important;inset:auto!important;grid-column:2!important;width:52px!important;min-width:52px!important;min-height:52px!important;border-radius:13px!important;transform:none!important}
      #coach #messages{padding-bottom:0!important}
      body[data-mode="light"] :is(#training,#recovery,#coach) :is(h1,h2,h3,strong,label,.message,.v155-mini-action,.v155-new-chat){color:#14202b!important;-webkit-text-fill-color:#14202b!important}body[data-mode="light"] :is(#training,#recovery,#coach) :is(.muted,small,.v155-coach-context){color:#526678!important;-webkit-text-fill-color:#526678!important}
      @media(max-width:380px){.v154-current-set{padding:13px}.v154-set-controls{gap:8px}.v154-number-control>div{grid-template-columns:44px minmax(36px,1fr) 44px}.v155-exercise-actions{display:grid;grid-template-columns:1fr 1fr}.v155-mini-action{min-width:0}}
      @media(prefers-reduced-motion:reduce){#recovery .v110-body svg>:not(defs),#recovery .v110-body{transition:none!important}}
    `;
    document.head.append(style);

    installReset();
    quietConfirmations();
    store.subscribe(queue);
    root.EvolvNavigation.onAfter(queue);
    root.addEventListener('evolv-v154-draft-saved', queue);
    new MutationObserver(queue).observe(document.body, { childList:true, subtree:true });
    queue();
    root.EvolvV155 = { version:155, queue, recoverySnapshot, newChat, decorateTraining, renderRecovery, renderCoach };
  }
})(typeof window === 'object' ? window : globalThis);
