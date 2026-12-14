(function (root) {
  'use strict';

  if (!['v154', 'v155', 'v156', 'v157'].includes(new URLSearchParams(location.search).get('test'))) return;

  const boot = setInterval(() => {
    if (!document.body || !root.Evolv?.store || !root.EvolvNavigation || !root.EvolvDomUpdates || typeof root.go !== 'function') return;
    clearInterval(boot);
    start();
  }, 50);

  function start() {
    if (root.EvolvV154) return;
    const store = root.Evolv.store;
    const today = () => store.utils.today();
    const data = () => store.get();
    const sv = () => String(data().appLanguage === 'auto' ? navigator.language : data().appLanguage || 'en').toLowerCase().startsWith('sv');
    const t = (swedish, english) => sv() ? swedish : english;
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
    const number = value => Number.isFinite(Number(value)) ? Number(value) : 0;
    const dayDiff = (from, to = today()) => Math.max(0, Math.round((new Date(to + 'T12:00:00') - new Date(from + 'T12:00:00')) / 86400000));
    const formatDate = value => new Intl.DateTimeFormat(sv() ? 'sv-SE' : 'en-GB', { weekday: 'short', day: 'numeric', month: 'short' }).format(new Date(value + 'T12:00:00'));
    const mealNames = { Breakfast: [ 'Frukost', 'Breakfast' ], Lunch: [ 'Lunch', 'Lunch' ], Dinner: [ 'Middag', 'Dinner' ], Snack: [ 'Mellanmål', 'Snack' ] };
    const mealLabel = name => (mealNames[name] || [name, name])[sv() ? 0 : 1];
    let queued = false;
    let historyDate = today();
    let restInterval = 0;

    function queue() {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => {
        queued = false;
        render();
      });
    }

    function completedSets(workout) {
      return (workout?.exercises || []).reduce((sum, exercise) => sum + (exercise.sets || []).filter(set => set.done || set.completed).length, 0);
    }

    function openMeal(meal) {
      if (typeof root.v30OpenMeal === 'function') root.v30OpenMeal(meal);
      else if (typeof root.openFoodLogger === 'function') root.openFoodLogger(meal);
      else root.go('nutrition');
    }

    function updateWater(amount) {
      if (typeof root.v38Water === 'function') root.v38Water(amount);
      else if (typeof root.v30Water === 'function') root.v30Water(amount);
      else store.nutrition.adjustWater(amount, today());
      queue();
    }

    function openWeight() {
      if (typeof root.v30WeightModal === 'function') root.v30WeightModal();
      else root.go('progress');
    }

    function startWorkout() {
      const draft = data().workoutDraft || {};
      if (!draft.exercises?.length) {
        root.go('training');
        setTimeout(() => root.v30ExercisePicker?.(), 80);
        return;
      }
      store.training.saveDraft({ ...draft, active: true, v154ExerciseIndex: Number(draft.v154ExerciseIndex) || 0 });
      root.go('training');
      queue();
    }

    function dayTasks() {
      const state = data(), date = today(), meals = store.nutrition.forDate(date), hour = new Date().getHours();
      const mealOrder = hour < 10 ? ['Breakfast', 'Lunch', 'Dinner', 'Snack'] : hour < 14 ? ['Lunch', 'Dinner', 'Snack', 'Breakfast'] : hour < 19 ? ['Dinner', 'Snack', 'Breakfast', 'Lunch'] : ['Snack', 'Breakfast', 'Lunch', 'Dinner'];
      const missingMeal = mealOrder.find(name => !meals.some(item => item.m === name));
      const workoutDone = (state.workoutLogs || []).some(item => item.date === date);
      const weightDone = (state.weightHistory || []).some(item => item[0] === date);
      const waterGoal = Math.max(500, number(state.waterGoal) || 2000), water = store.nutrition.water(date);
      const tasks = [
        {
          id: 'meal', done: !missingMeal,
          title: missingMeal ? t('Logga ' + mealLabel(missingMeal).toLowerCase(), 'Log ' + mealLabel(missingMeal).toLowerCase()) : t('Dagens måltider är igång', 'Today’s meals are underway'),
          detail: meals.length ? meals.length + ' ' + t('matposter idag', 'food entries today') : t('Ingen mat loggad idag', 'No food logged today'),
          action: () => openMeal(missingMeal || 'Snack')
        },
        {
          id: 'workout', done: workoutDone,
          title: workoutDone ? t('Dagens pass är klart', 'Today’s workout is complete') : state.workoutDraft?.active ? t('Fortsätt pågående pass', 'Resume active workout') : state.workoutDraft?.exercises?.length ? t('Starta dagens pass', 'Start today’s workout') : t('Välj dagens pass', 'Choose today’s workout'),
          detail: workoutDone ? t('Sparat i träningshistoriken', 'Saved in workout history') : state.workoutDraft?.exercises?.length ? (state.workoutDraft.name || t('Planerat pass', 'Planned workout')) : t('Inget pass valt ännu', 'No workout selected yet'),
          action: startWorkout
        },
        {
          id: 'water', done: water >= waterGoal,
          title: water >= waterGoal ? t('Vattenmålet är nått', 'Water target reached') : t('Drick 0,5 L vatten', 'Drink 0.5 L water'),
          detail: (water / 1000).toFixed(1) + ' / ' + (waterGoal / 1000).toFixed(1) + ' L',
          action: () => updateWater(500)
        },
        {
          id: 'weight', done: weightDone,
          title: weightDone ? t('Dagens vikt är registrerad', 'Today’s weight is logged') : t('Registrera vikt', 'Log weight'),
          detail: weightDone ? t('Visas i din utveckling', 'Visible in your progress') : t('Valfritt men användbart för trenden', 'Optional but useful for your trend'),
          action: openWeight
        }
      ];
      return tasks;
    }

    function renderDayPlan() {
      const screen = document.getElementById('dashboard');
      if (!screen) return;
      const tasks = dayTasks(), completed = tasks.filter(task => task.done).length;
      let card = screen.querySelector('#v154DayPlan');
      if (!card) {
        card = el('section', 'card v154-day-plan');
        card.id = 'v154DayPlan';
        const anchor = screen.querySelector('.v30-hero,#homeMacroV17,.hero');
        if (anchor) anchor.after(card); else screen.querySelector('.top')?.after(card);
      }
      const signature = JSON.stringify([tasks.map(task => [task.id, task.done, task.title, task.detail]), sv()]);
      if (card.dataset.key === signature) return;
      card.dataset.key = signature;
      card.replaceChildren();
      const head = el('div', 'v154-card-head'), copy = el('div');
      copy.append(el('span', 'eyebrow', t('DIN DAG', 'YOUR DAY')), el('h2', '', t('Nästa tydliga steg', 'Your next clear step')), el('p', 'muted', completed + ' / ' + tasks.length + ' ' + t('klart idag', 'complete today')));
      const progress = el('div', 'v154-progress-ring');
      progress.style.setProperty('--value', String(completed / tasks.length * 100));
      progress.append(el('strong', '', completed + '/' + tasks.length));
      head.append(copy, progress);
      card.append(head);
      const next = tasks.find(task => !task.done);
      if (next) {
        const primary = button(next.title, next.action, 'button v154-primary');
        primary.dataset.task = next.id;
        card.append(primary);
      } else card.append(el('div', 'v154-complete', t('Allt viktigt för idag är klart. Bra jobbat!', 'Everything important for today is complete. Well done!')));
      const list = el('div', 'v154-task-list');
      for (const task of tasks) {
        const row = button('', task.action, 'v154-task');
        row.dataset.done = String(task.done);
        const marker = el('span', 'v154-task-marker', task.done ? '✓' : '');
        const body = el('span', 'v154-task-copy');
        body.append(el('strong', '', task.title), el('small', '', task.detail));
        row.append(marker, body, el('span', 'v154-task-arrow', '›'));
        list.append(row);
      }
      card.append(list);
    }

    function onboardingState() {
      const state = data();
      return [
        { id: 'food', done: Boolean(state.meals?.length), title: t('Logga din första måltid', 'Log your first meal'), action: () => openMeal('Breakfast') },
        { id: 'workout', done: Boolean(state.workoutDraft?.exercises?.length || state.workoutLogs?.length), title: t('Skapa ditt första träningspass', 'Create your first workout'), action: () => { root.go('training'); setTimeout(() => root.v30ExercisePicker?.(), 80); } },
        { id: 'weight', done: Boolean(state.weightHistory?.length), title: t('Registrera din första vikt', 'Log your first weight'), action: openWeight }
      ];
    }

    function renderOnboarding() {
      const screen = document.getElementById('dashboard');
      if (!screen) return;
      const tasks = onboardingState();
      let card = screen.querySelector('#v154GettingStarted');
      if (tasks.every(task => task.done)) { card?.remove(); return; }
      if (!card) {
        card = el('section', 'card v154-getting-started');
        card.id = 'v154GettingStarted';
        screen.querySelector('#v154DayPlan')?.after(card);
      }
      const signature = JSON.stringify([tasks.map(task => task.done), sv()]);
      if (card.dataset.key === signature) return;
      card.dataset.key = signature;
      card.replaceChildren(el('span', 'eyebrow', t('KOM IGÅNG', 'GET STARTED')), el('h2', '', t('Bygg din personliga grund', 'Build your personal foundation')), el('p', 'muted', t('Tre små steg gör att EVOLV kan börja använda dina riktiga uppgifter.', 'Three small steps let EVOLV start using your real data.')));
      const list = el('div', 'v154-check-list');
      for (const task of tasks) {
        const row = button('', task.action, 'v154-check-row');
        row.dataset.done = String(task.done);
        row.append(el('span', 'v154-check', task.done ? '✓' : ''), el('strong', '', task.title), el('span', '', task.done ? t('Klar', 'Done') : '›'));
        list.append(row);
      }
      card.append(list);
    }

    function weekSnapshot() {
      const state = data(), end = today(), start = store.utils.shiftDate(end, -6);
      const workouts = (state.workoutLogs || []).filter(item => item.date >= start && item.date <= end);
      const meals = (state.meals || []).filter(item => item.date >= start && item.date <= end);
      const foodDays = new Set(meals.map(item => item.date)).size;
      const weights = (state.weightHistory || []).filter(item => item[0] >= start && item[0] <= end).sort((a, b) => a[0].localeCompare(b[0]));
      const delta = weights.length >= 2 ? Math.round((weights.at(-1)[1] - weights[0][1]) * 10) / 10 : null;
      const enough = foodDays >= 4 && weights.length >= 2;
      const goal = String(state.goal || 'maintain');
      let adjustment = 0;
      if (enough && goal === 'loss') adjustment = delta > -0.1 ? -100 : delta < -1 ? 100 : 0;
      else if (enough && goal === 'gain') adjustment = delta < 0.1 ? 100 : delta > 0.7 ? -100 : 0;
      else if (enough && goal === 'maintain' && Math.abs(delta) > 0.5) adjustment = delta > 0 ? -100 : 100;
      const weekKey = start;
      const approved = (state.weeklyReviews || []).some(item => item.weekKey === weekKey);
      return { start, end, workouts: workouts.length, foodEntries: meals.length, foodDays, weights: weights.length, delta, enough, adjustment, approved, weekKey };
    }

    function reviewText(snapshot) {
      if (!snapshot.enough) return t('Logga mat minst fyra dagar och registrera vikt två gånger för att få ett förslag utan gissningar.', 'Log food on at least four days and weight twice to receive a recommendation without guesswork.');
      if (snapshot.adjustment === 0) return t('Underlaget stödjer att du behåller ditt nuvarande kalorimål.', 'The evidence supports keeping your current calorie target.');
      return snapshot.adjustment < 0 ? t('Förslag: sänk kalorimålet med 100 kcal per dag.', 'Suggestion: lower your calorie target by 100 kcal per day.') : t('Förslag: höj kalorimålet med 100 kcal per dag.', 'Suggestion: raise your calorie target by 100 kcal per day.');
    }

    function applyWeeklyReview(snapshot, modal) {
      if (!snapshot.enough || snapshot.approved) return;
      const state = data(), current = Math.max(1000, number(state.target) || 2000), nextTarget = Math.max(1000, current + snapshot.adjustment);
      store.update(next => {
        next.target = nextTarget;
        next.weeklyReviews = Array.isArray(next.weeklyReviews) ? next.weeklyReviews : [];
        next.weeklyReviews.push({ weekKey: snapshot.weekKey, approvedAt: new Date().toISOString(), previousTarget: current, target: nextTarget, adjustment: snapshot.adjustment, basis: { foodDays: snapshot.foodDays, weights: snapshot.weights, workouts: snapshot.workouts, delta: snapshot.delta } });
      }, 'v154:weekly-review-approved');
      modal?.remove();
      root.toast?.(snapshot.adjustment ? t('Kalorimålet har uppdaterats efter ditt godkännande.', 'Calorie target updated after your approval.') : t('Nuvarande plan behålls.', 'Current plan kept.'));
      queue();
    }

    function openWeeklyReview() {
      document.getElementById('v154ReviewModal')?.remove();
      const snapshot = weekSnapshot(), wrap = el('div', 'modal-wrap open v154-modal');
      wrap.id = 'v154ReviewModal';
      const modal = el('section', 'modal');
      modal.setAttribute('role', 'dialog');
      modal.setAttribute('aria-modal', 'true');
      const header = el('div', 'v154-modal-head');
      header.append(el('div', '', ''), button(t('Stäng', 'Close'), () => wrap.remove(), 'text-btn'));
      header.firstChild.append(el('span', 'eyebrow', t('VECKOGENOMGÅNG', 'WEEKLY REVIEW')), el('h2', '', t('Din senaste vecka', 'Your latest week')));
      modal.append(header);
      const stats = el('div', 'v154-review-stats');
      for (const [value, label] of [[snapshot.workouts, t('pass', 'workouts')], [snapshot.foodDays, t('matdagar', 'food days')], [snapshot.weights, t('invägningar', 'weigh-ins')]]) {
        const item = el('div'); item.append(el('strong', '', String(value)), el('span', '', label)); stats.append(item);
      }
      modal.append(stats);
      if (snapshot.delta !== null) modal.append(el('p', 'v154-review-trend', t('Vikttrend: ', 'Weight trend: ') + (snapshot.delta > 0 ? '+' : '') + snapshot.delta + ' kg'));
      const insight = el('div', 'v154-review-insight');
      insight.append(el('strong', '', t('Nästa steg', 'Next step')), el('p', '', reviewText(snapshot)), el('small', '', t('Baserat på dina loggar från ', 'Based on your logs from ') + formatDate(snapshot.start) + ' – ' + formatDate(snapshot.end) + '.'));
      modal.append(insight);
      if (snapshot.enough && !snapshot.approved) modal.append(button(snapshot.adjustment ? t('Godkänn ändringen', 'Approve change') : t('Behåll planen', 'Keep plan'), () => applyWeeklyReview(snapshot, wrap), 'button v154-primary'));
      else if (snapshot.approved) modal.append(el('div', 'v154-approved', t('✓ Du har redan godkänt veckans beslut.', '✓ You already approved this week’s decision.')));
      else modal.append(button(t('Logga dagens uppgifter', 'Log today’s data'), () => { wrap.remove(); root.go('dashboard'); }, 'button secondary'));
      wrap.append(modal); document.body.append(wrap); modal.querySelector('button')?.focus();
    }

    function renderWeeklyReview() {
      const screen = document.getElementById('dashboard'); if (!screen) return;
      const snapshot = weekSnapshot(); let card = screen.querySelector('#v154WeeklyReview');
      if (!card) {
        card = el('section', 'card v154-weekly'); card.id = 'v154WeeklyReview';
        const anchor = screen.querySelector('#v109ActivityHistory') || screen.lastElementChild; anchor?.after(card);
      }
      const signature = JSON.stringify([snapshot, sv()]); if (card.dataset.key === signature) return; card.dataset.key = signature; card.replaceChildren();
      const head = el('div', 'v154-card-head'), copy = el('div');
      copy.append(el('span', 'eyebrow', t('VECKAN', 'THIS WEEK')), el('h2', '', t('Veckogenomgång', 'Weekly review')), el('p', 'muted', reviewText(snapshot)));
      head.append(copy); card.append(head);
      const stats = el('div', 'v154-inline-stats');
      for (const [value, label] of [[snapshot.workouts, t('pass', 'workouts')], [snapshot.foodDays, t('matdagar', 'food days')], [snapshot.weights, t('vikter', 'weights')]]) { const item = el('span'); item.append(el('strong', '', String(value)), document.createTextNode(' ' + label)); stats.append(item); }
      card.append(stats, button(t('Öppna genomgång', 'Open review'), openWeeklyReview, 'button secondary'));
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
    const muscleLabels = { chest: ['Bröst','Chest'], back: ['Rygg','Back'], shoulders: ['Axlar','Shoulders'], biceps: ['Biceps','Biceps'], triceps: ['Triceps','Triceps'], quads: ['Framsida lår','Quads'], hamstrings: ['Baksida lår','Hamstrings'], glutes: ['Säte','Glutes'], calves: ['Vader','Calves'], core: ['Bål','Core'] };

    function recoverySnapshot() {
      const logs = [...(data().workoutLogs || [])].filter(item => store.utils.validDate(item.date)).sort((a, b) => b.date.localeCompare(a.date));
      const result = {};
      for (const group of Object.keys(muscleRules)) {
        const records = [];
        for (const log of logs) for (const exercise of log.exercises || []) if (muscleRules[group].test(exercise.name || '')) {
          const sets = (exercise.sets || []).filter(set => set.completed || set.done || number(set.reps) > 0).length;
          if (sets) records.push({ date: log.date, workout: log.name || t('Träningspass', 'Workout'), exercise: exercise.name, sets });
        }
        const recent = records.filter(item => dayDiff(item.date) <= 7), last = records[0] || null, recentSets = recent.reduce((sum, item) => sum + item.sets, 0), days = last ? dayDiff(last.date) : null;
        let status = 'none', label = t('Saknar data', 'No data'), color = 'var(--muted)';
        if (last) {
          const neededHours = Math.min(96, 24 + Math.min(72, recentSets * 4)), elapsedHours = days * 24;
          status = elapsedHours < neededHours * .45 ? 'red' : elapsedHours < neededHours ? 'yellow' : 'green';
          label = status === 'red' ? t('Nyligen belastad', 'Recently loaded') : status === 'yellow' ? t('Återhämtar sig', 'Recovering') : t('Uppskattat redo', 'Estimated ready');
          color = status === 'red' ? 'var(--red)' : status === 'yellow' ? 'var(--amber)' : 'var(--green)';
        }
        result[group] = { group, records, recentSets, last, days, status, label, color, confidence: records.length >= 3 ? t('Högre', 'Higher') : records.length >= 1 ? t('Begränsad', 'Limited') : t('Ingen', 'None') };
      }
      return result;
    }

    function renderRecoveryEvidence() {
      const screen = document.getElementById('recovery'); if (!screen) return;
      const content = screen.querySelector('#recoveryContent'); if (!content) return;
      const snapshot = recoverySnapshot(), key = JSON.stringify([Object.values(snapshot).map(item => [item.last?.date, item.recentSets, item.records.length]), sv()]);
      let card = content.querySelector('#v154RecoveryEvidence');
      if (!card) { card = el('details', 'card v154-recovery-evidence'); card.id = 'v154RecoveryEvidence'; content.querySelector('.v110-recovery')?.after(card); }
      if (card.dataset.key === key) return; card.dataset.key = key; card.replaceChildren();
      card.append(el('summary', '', t('Visa underlaget bakom färgerna', 'Show the evidence behind the colours')));
      const intro = el('p', 'muted', t('Färgerna uppskattas från senast loggade pass och antal avslutade set. De är träningsstöd, inte medicinska mätningar.', 'Colours are estimated from your latest logged workouts and completed sets. They are training guidance, not medical measurements.'));
      card.append(intro);
      const grid = el('div', 'v154-recovery-grid');
      for (const item of Object.values(snapshot)) {
        const row = el('article', 'v154-recovery-row'); row.style.setProperty('--status', item.color);
        const head = el('div'); head.append(el('strong', '', muscleLabels[item.group][sv() ? 0 : 1]), el('span', '', item.label)); row.append(head);
        const basis = item.last ? item.recentSets + ' ' + t('set senaste 7 dagarna', 'sets in the last 7 days') + ' · ' + t('senast', 'last') + ' ' + formatDate(item.last.date) : t('Ingen registrerad övning matchar muskelgruppen.', 'No recorded exercise matches this muscle group.');
        row.append(el('p', 'muted', basis), el('small', '', t('Säkerhet: ', 'Confidence: ') + item.confidence));
        if (item.last) row.append(el('small', '', t('Senaste källa: ', 'Latest source: ') + item.last.exercise + ' · ' + item.last.workout));
        grid.append(row);
      }
      card.append(grid);
      content.querySelector('.v110-muscles')?.setAttribute('hidden', '');
      const heroCopy = content.querySelector('.v110-recovery .muted');
      if (heroCopy) heroCopy.textContent = (data().workoutLogs || []).length ? t('Bygger på dina verkliga avslutade set. Öppna underlaget för detaljer.', 'Based on your real completed sets. Open the evidence for details.') : t('Inte tillräckligt med data ännu. Avsluta ett pass för att börja.', 'Not enough data yet. Complete a workout to begin.');
      const shapes = [...content.querySelectorAll('.v110-body svg > :not(defs)')];
      const order = ['head','shoulders','chest','core','biceps','triceps','quads','hamstrings','calves'];
      shapes.forEach((shape, index) => { const group = order[index]; if (snapshot[group]) shape.setAttribute('fill', snapshot[group].color); });
    }

    function previousSet(exerciseName) {
      for (const workout of [...(data().workoutLogs || [])].sort((a, b) => b.date.localeCompare(a.date))) {
        const exercise = (workout.exercises || []).find(item => String(item.name).toLowerCase() === String(exerciseName).toLowerCase());
        const sets = (exercise?.sets || []).filter(set => number(set.kg) > 0 && number(set.reps) > 0);
        if (sets.length) return sets.reduce((best, set) => number(set.kg) * (1 + number(set.reps) / 30) > number(best.kg) * (1 + number(best.reps) / 30) ? set : best, sets[0]);
      }
      return null;
    }

    function saveDraft(draft, reason = 'v154:active-workout') {
      store.training.saveDraft(draft);
      root.dispatchEvent(new CustomEvent('evolv-v154-draft-saved', { detail: { reason } }));
    }

    function adjustSet(exerciseIndex, setIndex, key, delta) {
      const draft = data().workoutDraft;
      const set = draft.exercises?.[exerciseIndex]?.sets?.[setIndex]; if (!set) return;
      set[key] = Math.max(0, Math.round((number(set[key]) + delta) * (key === 'kg' ? 4 : 1)) / (key === 'kg' ? 4 : 1));
      saveDraft(draft); queue();
    }

    function setValue(exerciseIndex, setIndex, key, value) {
      const draft = data().workoutDraft;
      const set = draft.exercises?.[exerciseIndex]?.sets?.[setIndex]; if (!set) return;
      set[key] = Math.max(0, key === 'reps' ? Math.round(number(value)) : Math.round(number(value) * 4) / 4);
      saveDraft(draft); queue();
    }

    function finishSet(exerciseIndex, setIndex) {
      const draft = data().workoutDraft;
      const set = draft.exercises?.[exerciseIndex]?.sets?.[setIndex]; if (!set || number(set.reps) < 1) { root.toast?.(t('Ange minst en repetition.', 'Enter at least one repetition.')); return; }
      set.done = set.completed = true;
      draft.restEndsAt = Date.now() + 90000;
      const nextExercise = draft.exercises.findIndex(exercise => (exercise.sets || []).some(item => !item.done && !item.completed));
      draft.v154ExerciseIndex = nextExercise >= 0 ? nextExercise : exerciseIndex;
      saveDraft(draft, 'set-complete'); queue(); tickRest();
    }

    function toggleFailure(exerciseIndex, setIndex) {
      const draft = data().workoutDraft, set = draft.exercises?.[exerciseIndex]?.sets?.[setIndex]; if (!set || set.warmup) return;
      set.failure = !set.failure; set.rir = set.failure ? 0 : Math.max(1, number(set.rir) || 2); saveDraft(draft); queue();
    }

    function addSet(exerciseIndex) {
      const draft = data().workoutDraft, exercise = draft.exercises?.[exerciseIndex]; if (!exercise) return;
      const previous = exercise.sets?.at(-1) || { kg: 0, reps: 8, rir: 2 };
      exercise.sets.push({ kg: number(previous.kg), reps: number(previous.reps) || 8, rir: 2, warmup: false, failure: false, done: false, completed: false });
      saveDraft(draft); queue();
    }

    function pauseWorkout() {
      const draft = data().workoutDraft; saveDraft({ ...draft, active: false }, 'pause'); queue();
      root.toast?.(t('Passet är sparat och kan fortsättas senare.', 'Workout saved and can be resumed later.'));
    }

    function detectPR(draft) {
      const records = [];
      for (const exercise of draft.exercises || []) {
        const old = previousSet(exercise.name), oldScore = old ? number(old.kg) * (1 + number(old.reps) / 30) : 0;
        const current = (exercise.sets || []).filter(set => set.done || set.completed).reduce((best, set) => Math.max(best, number(set.kg) * (1 + number(set.reps) / 30)), 0);
        if (oldScore > 0 && current > oldScore * 1.002) records.push(exercise.name);
      }
      return records;
    }

    function finishWorkout() {
      const draft = data().workoutDraft, prs = detectPR(draft), result = store.training.finishDraft(draft);
      if (!result.ok) { root.toast?.(t('Slutför minst ett set innan du sparar passet.', 'Complete at least one set before saving the workout.')); return; }
      document.getElementById('training')?.classList.remove('v154-active');
      root.toast?.(prs.length ? t('Nytt personligt rekord i ', 'New personal record in ') + prs.join(', ') + ' 🎉' : t('Passet är sparat i din historik.', 'Workout saved to your history.'));
      queue();
    }

    function tickRest() {
      const label = document.querySelector('#v154Rest strong'), ends = number(data().workoutDraft?.restEndsAt), remaining = Math.max(0, Math.ceil((ends - Date.now()) / 1000));
      if (label) label.textContent = remaining ? Math.floor(remaining / 60) + ':' + String(remaining % 60).padStart(2, '0') : t('Redo', 'Ready');
      if (!remaining && data().workoutDraft?.restEndsAt) {
        const draft = data().workoutDraft; delete draft.restEndsAt; saveDraft(draft, 'rest-complete');
      }
    }

    function renderTrainingSession() {
      const screen = document.getElementById('training'); if (!screen) return;
      const draft = data().workoutDraft || {}, active = Boolean(draft.active && draft.exercises?.length);
      screen.classList.toggle('v154-active', active);
      let panel = screen.querySelector('#v154Session');
      if (!active) { panel?.remove(); return; }
      if (!panel) { panel = el('section', 'v154-session'); panel.id = 'v154Session'; screen.querySelector('.nav-title')?.after(panel); }
      const total = draft.exercises.reduce((sum, exercise) => sum + (exercise.sets || []).length, 0), done = completedSets(draft);
      let exerciseIndex = Math.min(draft.exercises.length - 1, Math.max(0, number(draft.v154ExerciseIndex)));
      if (!(draft.exercises[exerciseIndex]?.sets || []).some(set => !set.done && !set.completed)) {
        const found = draft.exercises.findIndex(exercise => (exercise.sets || []).some(set => !set.done && !set.completed));
        if (found >= 0) exerciseIndex = found;
      }
      const exercise = draft.exercises[exerciseIndex], setIndex = Math.max(0, (exercise.sets || []).findIndex(set => !set.done && !set.completed)), set = exercise.sets?.[setIndex] || exercise.sets?.at(-1), previous = previousSet(exercise.name);
      const signature = JSON.stringify([draft.sessionId, exerciseIndex, setIndex, draft.exercises, Boolean(draft.restEndsAt), sv()]);
      if (panel.dataset.key === signature) { tickRest(); return; }
      panel.dataset.key = signature; panel.replaceChildren();
      const top = el('div', 'v154-session-top'), title = el('div');
      title.append(el('span', 'eyebrow', t('PÅGÅENDE PASS', 'ACTIVE WORKOUT')), el('h2', '', draft.name || t('Träningspass', 'Workout')), el('p', 'muted', done + ' / ' + total + ' ' + t('set klara', 'sets complete')));
      top.append(title, button(t('Pausa', 'Pause'), pauseWorkout, 'text-btn')); panel.append(top);
      const progress = el('div', 'v154-session-progress'), fill = el('i'); fill.style.width = (total ? done / total * 100 : 0) + '%'; progress.append(fill); panel.append(progress);
      const exerciseHead = el('div', 'v154-exercise-head');
      exerciseHead.append(el('span', '', (exerciseIndex + 1) + ' / ' + draft.exercises.length), el('h3', '', exercise.name), el('p', 'muted', previous ? t('Förra bästa setet: ', 'Previous best set: ') + previous.kg + ' kg × ' + previous.reps : t('Ingen tidigare logg för övningen.', 'No previous log for this exercise.')));
      panel.append(exerciseHead);
      if (set) {
        const setCard = el('div', 'v154-current-set');
        const tag = el('span', 'v154-set-tag', set.warmup ? t('Uppvärmning', 'Warm-up') : t('Arbetsset ', 'Working set ') + (setIndex + 1)); setCard.append(tag);
        const controls = el('div', 'v154-set-controls');
        for (const config of [{ key:'kg', label:'KG', step:2.5 }, { key:'reps', label:t('REPS','REPS'), step:1 }]) {
          const group = el('div', 'v154-number-control'); group.append(el('label', '', config.label));
          const row = el('div'); const minus = button('−', () => adjustSet(exerciseIndex, setIndex, config.key, -config.step), 'v154-step');
          const input = el('input'); input.type = 'number'; input.inputMode = 'decimal'; input.min = '0'; input.step = String(config.step); input.value = String(number(set[config.key])); input.setAttribute('aria-label', config.label); input.onchange = () => setValue(exerciseIndex, setIndex, config.key, input.value);
          const plus = button('+', () => adjustSet(exerciseIndex, setIndex, config.key, config.step), 'v154-step'); row.append(minus, input, plus); group.append(row); controls.append(group);
        }
        setCard.append(controls);
        if (!set.warmup) setCard.append(button(set.failure ? t('✓ Till failure', '✓ To failure') : t('Failure · valfritt', 'Failure · optional'), () => toggleFailure(exerciseIndex, setIndex), set.failure ? 'v154-failure active' : 'v154-failure'));
        setCard.append(button(t('Klart', 'Complete set'), () => finishSet(exerciseIndex, setIndex), 'button v154-primary'));
        panel.append(setCard);
      }
      if (draft.restEndsAt) {
        const rest = el('div', 'v154-rest'); rest.id = 'v154Rest'; rest.append(el('span', '', t('Vilotimer', 'Rest timer')), el('strong', '', ''), button(t('Hoppa över', 'Skip'), () => { const next = data().workoutDraft; delete next.restEndsAt; saveDraft(next); queue(); }, 'text-btn')); panel.append(rest); tickRest();
      }
      const nav = el('div', 'v154-exercise-nav');
      nav.append(button('‹ ' + t('Föregående', 'Previous'), () => { const next = data().workoutDraft; next.v154ExerciseIndex = Math.max(0, exerciseIndex - 1); saveDraft(next); queue(); }, 'button secondary'), button(t('Nästa', 'Next') + ' ›', () => { const next = data().workoutDraft; next.v154ExerciseIndex = Math.min(next.exercises.length - 1, exerciseIndex + 1); saveDraft(next); queue(); }, 'button secondary'));
      panel.append(nav);
      const footer = el('div', 'v154-session-footer'); footer.append(button(t('Lägg till set', 'Add set'), () => addSet(exerciseIndex), 'text-btn'), button(t('Lägg till övning', 'Add exercise'), () => root.v30ExercisePicker?.(), 'text-btn'));
      panel.append(footer, button(done ? t('Avsluta och spara pass', 'Finish and save workout') : t('Avsluta pass', 'Finish workout'), finishWorkout, 'button secondary v154-finish'));
    }

    function copyDay() {
      const source = store.nutrition.forDate(historyDate); if (!source.length || historyDate === today()) return;
      const existing = new Set(store.nutrition.forDate(today()).map(item => item.copiedFrom).filter(Boolean)); let count = 0;
      for (const item of source) if (!existing.has(item.id)) { store.nutrition.add({ ...item, id: undefined, date: today(), copiedFrom: item.id }); count += 1; }
      root.toast?.(count ? count + ' ' + t('matposter kopierades till idag.', 'food entries copied to today.') : t('Dagen är redan kopierad.', 'This day is already copied.')); queue();
    }

    function editMeal(item) {
      document.getElementById('v154MealEditor')?.remove();
      const wrap = el('div', 'modal-wrap open v154-modal'); wrap.id = 'v154MealEditor'; const modal = el('section', 'modal');
      const header = el('div', 'v154-modal-head'), title = el('div'); title.append(el('span', 'eyebrow', t('MATLOGG', 'FOOD LOG')), el('h2', '', t('Redigera registrering', 'Edit entry'))); header.append(title, button(t('Stäng', 'Close'), () => wrap.remove(), 'text-btn')); modal.append(header);
      const fields = {};
      for (const config of [{key:'n',label:t('Namn','Name'),type:'text',value:item.n},{key:'date',label:t('Datum','Date'),type:'date',value:item.date},{key:'cal',label:'Kcal',type:'number',value:item.cal},{key:'p',label:t('Protein (g)','Protein (g)'),type:'number',value:item.p},{key:'c',label:t('Kolhydrater (g)','Carbs (g)'),type:'number',value:item.c},{key:'f',label:t('Fett (g)','Fat (g)'),type:'number',value:item.f}]) {
        const label = el('label', 'v154-field'); label.append(el('span', '', config.label)); const input = el('input'); input.type = config.type; input.value = String(config.value ?? ''); if (config.type === 'number') { input.min = '0'; input.step = '0.1'; input.inputMode = 'decimal'; } label.append(input); fields[config.key] = input; modal.append(label);
      }
      const mealSelect = el('select'); for (const name of Object.keys(mealNames)) { const option = el('option', '', mealLabel(name)); option.value = name; option.selected = item.m === name; mealSelect.append(option); }
      const mealField = el('label', 'v154-field'); mealField.append(el('span', '', t('Måltid','Meal')), mealSelect); modal.append(mealField);
      modal.append(button(t('Spara ändringar', 'Save changes'), () => {
        if (!fields.n.value.trim() || !store.utils.validDate(fields.date.value)) return;
        store.nutrition.update(item.id, { n: fields.n.value.trim(), date: fields.date.value, m: mealSelect.value, cal: number(fields.cal.value), p: number(fields.p.value), c: number(fields.c.value), f: number(fields.f.value) });
        historyDate = fields.date.value; wrap.remove(); root.toast?.(t('Matloggen har uppdaterats.', 'Food log updated.')); queue();
      }, 'button v154-primary'));
      wrap.append(modal); document.body.append(wrap); fields.n.focus();
    }

    function removeMeal(item) {
      if (!confirm(t('Ta bort den här matregistreringen?', 'Remove this food entry?'))) return;
      store.nutrition.remove(item.id); root.toast?.(t('Matregistreringen har tagits bort.', 'Food entry removed.')); queue();
    }

    function renderFoodHistory() {
      const screen = document.getElementById('nutrition'); if (!screen) return;
      let card = screen.querySelector('#v154FoodHistory');
      if (!card) { card = el('section', 'card v154-food-history'); card.id = 'v154FoodHistory'; (screen.querySelector('#mealList,#v109MealHistory') || screen.lastElementChild)?.after(card); }
      const items = store.nutrition.forDate(historyDate), signature = JSON.stringify([historyDate, items, sv()]); if (card.dataset.key === signature) return; card.dataset.key = signature; card.replaceChildren();
      const head = el('div', 'v154-card-head'), copy = el('div'); copy.append(el('span', 'eyebrow', t('HISTORIK', 'HISTORY')), el('h2', '', t('Tidigare matdagar', 'Previous food days'))); head.append(copy); card.append(head);
      const nav = el('div', 'v154-date-nav'); nav.append(button('‹', () => { historyDate = store.utils.shiftDate(historyDate, -1); queue(); }, 'v154-date-button'), el('strong', '', historyDate === today() ? t('Idag', 'Today') : formatDate(historyDate)), button('›', () => { if (historyDate < today()) { historyDate = store.utils.shiftDate(historyDate, 1); queue(); } }, 'v154-date-button')); nav.lastChild.disabled = historyDate >= today(); card.append(nav);
      const total = store.nutrition.totals(historyDate); const summary = el('div', 'v154-food-summary'); summary.append(el('strong', '', Math.round(total.cal) + ' kcal'), el('span', '', Math.round(total.protein) + ' g ' + t('protein', 'protein')), el('span', '', items.length + ' ' + t('poster', 'entries'))); card.append(summary);
      if (!items.length) card.append(el('div', 'v154-empty', t('Ingen mat loggad den här dagen.', 'No food logged on this day.')));
      else {
        for (const meal of Object.keys(mealNames)) {
          const rows = items.filter(item => item.m === meal); if (!rows.length) continue;
          const section = el('section', 'v154-meal-group'); section.append(el('h3', '', mealLabel(meal)));
          for (const item of rows) {
            const row = el('div', 'v154-food-row'), body = el('div'); body.append(el('strong', '', item.n), el('small', '', Math.round(item.cal) + ' kcal · P ' + Math.round(item.p) + ' g'));
            const actions = el('div'); actions.append(button(t('Kopiera', 'Copy'), () => { store.nutrition.add({ ...item, id: undefined, date: today(), copiedFrom: item.id }); root.toast?.(t('Maten kopierades till idag.', 'Food copied to today.')); queue(); }, 'text-btn'), button(t('Ändra', 'Edit'), () => editMeal(item), 'text-btn'), button(t('Ta bort', 'Remove'), () => removeMeal(item), 'text-btn danger')); row.append(body, actions); section.append(row);
          }
          card.append(section);
        }
        if (historyDate !== today()) card.append(button(t('Kopiera hela dagen till idag', 'Copy entire day to today'), copyDay, 'button secondary'));
      }
    }

    function renderStorageStatus() {
      const screen = document.getElementById('profile'); if (!screen) return;
      let card = screen.querySelector('#v154StorageStatus'); if (!card) { card = el('section', 'card v154-storage'); card.id = 'v154StorageStatus'; (screen.querySelector('#v124ProfileShell') || screen.lastElementChild)?.after(card); }
      const signature = String(sv()); if (card.dataset.key === signature) return; card.dataset.key = signature; card.replaceChildren();
      card.append(el('span', 'eyebrow', t('DATASTATUS', 'DATA STATUS')), el('h2', '', t('Sparas på den här enheten', 'Saved on this device')), el('p', 'muted', t('V154 använder din riktiga lokala data. Molnsynkronisering är inte ansluten ännu och visas därför inte som aktiv.', 'V154 uses your real local data. Cloud sync is not connected yet, so it is not shown as active.')));
      const status = el('div', 'v154-storage-row'); status.append(el('span', 'v154-status-dot'), el('strong', '', t('Lokal lagring aktiv', 'Local storage active')), el('small', '', t('Molnkonto kräver databas och säker inloggning', 'Cloud account requires a database and secure sign-in'))); card.append(status);
    }

    const sync = {
      exportPayload() { return JSON.stringify({ version: 154, exportedAt: new Date().toISOString(), data: data() }); },
      importPayload(payload) {
        const parsed = typeof payload === 'string' ? JSON.parse(payload) : payload;
        if (!parsed || parsed.version !== 154 || !parsed.data || typeof parsed.data !== 'object') throw new Error('Invalid EVOLV V154 payload');
        store.update(next => Object.assign(next, store.utils.normalize(parsed.data)), 'v154:import');
        return true;
      }
    };

    function render() {
      document.documentElement.dataset.evolvTest = 'v154';
      renderDayPlan(); renderOnboarding(); renderWeeklyReview(); renderTrainingSession(); renderRecoveryEvidence(); renderFoodHistory(); renderStorageStatus();
      root.EvolvLocalizationV145?.translate?.();
    }

    const style = el('style');
    style.dataset.evolvV154 = 'experience';
    style.textContent = `
      html[data-evolv-test="v154"] .screen .card h2{font-size:clamp(19px,5vw,22px)!important;line-height:1.18!important;letter-spacing:-.018em!important}
      html[data-evolv-test="v154"] .screen :is(.v154-day-plan,.v154-getting-started,.v154-weekly,.v154-food-history,.v154-storage,.v154-recovery-evidence){padding:18px!important;border-radius:22px!important}
      html[data-evolv-test="v154"] .screen :is(.v154-day-plan,.v154-getting-started,.v154-weekly,.v154-food-history,.v154-storage,.v154-recovery-evidence) h2{margin:4px 0 5px!important;font-size:clamp(20px,5.4vw,24px)!important;line-height:1.16!important;letter-spacing:-.025em!important}
      html[data-evolv-test="v154"] .screen :is(.v154-day-plan,.v154-getting-started,.v154-weekly,.v154-food-history,.v154-storage,.v154-recovery-evidence) .muted{font-size:14px!important;line-height:1.45!important}
      .v154-card-head,.v154-session-top,.v154-modal-head{display:flex;align-items:flex-start;justify-content:space-between;gap:14px}.v154-card-head>div:first-child,.v154-session-top>div:first-child,.v154-modal-head>div:first-child{min-width:0;flex:1}
      .v154-progress-ring{--value:0;flex:0 0 58px;width:58px;height:58px;border-radius:50%;display:grid;place-items:center;background:conic-gradient(var(--blue) calc(var(--value)*1%),var(--raised) 0);position:relative}.v154-progress-ring:before{content:'';position:absolute;inset:5px;border-radius:50%;background:var(--surface)}.v154-progress-ring strong{position:relative;font-size:15px}
      .v154-primary{width:100%;min-height:50px;margin-top:15px;font-size:15px!important}.v154-complete{margin-top:15px;padding:13px 14px;border-radius:14px;background:color-mix(in srgb,var(--green) 12%,var(--raised));color:var(--text);font-weight:750;line-height:1.4}
      .v154-task-list{margin-top:12px;border-top:1px solid var(--line)}.v154-task{width:100%;min-height:66px;padding:10px 0;display:grid;grid-template-columns:32px minmax(0,1fr) 24px;gap:10px;align-items:center;border:0;border-bottom:1px solid var(--line);background:transparent;color:var(--text);text-align:left}.v154-task:last-child{border-bottom:0}.v154-task-marker,.v154-check{width:28px;height:28px;border:2px solid var(--line);border-radius:50%;display:grid;place-items:center;font-weight:900;color:#06111d}.v154-task[data-done="true"] .v154-task-marker,.v154-check-row[data-done="true"] .v154-check{background:var(--green);border-color:var(--green)}.v154-task-copy{min-width:0}.v154-task-copy strong,.v154-task-copy small{display:block}.v154-task-copy strong{font-size:15px;line-height:1.25}.v154-task-copy small{margin-top:4px;color:var(--muted);font-size:12px;line-height:1.35}.v154-task-arrow{font-size:22px;color:var(--muted);text-align:right}
      .v154-check-list{margin-top:12px}.v154-check-row{width:100%;min-height:54px;padding:7px 0;display:grid;grid-template-columns:32px 1fr auto;gap:10px;align-items:center;border:0;border-bottom:1px solid var(--line);background:transparent;color:var(--text);text-align:left}.v154-check-row strong{font-size:14px}.v154-check-row>span:last-child{color:var(--muted);font-size:13px}
      .v154-inline-stats,.v154-review-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:14px 0}.v154-inline-stats span,.v154-review-stats>div{min-width:0;padding:10px 8px;border:1px solid var(--line);border-radius:12px;background:var(--raised);text-align:center;color:var(--muted);font-size:11px;line-height:1.3}.v154-inline-stats strong,.v154-review-stats strong{display:block;color:var(--text);font-size:20px;line-height:1.1}.v154-weekly>.button{width:100%;min-height:46px}.v154-review-trend{font-weight:850;margin:4px 0 12px}.v154-review-insight{padding:14px;border-left:3px solid var(--blue);border-radius:0 12px 12px 0;background:var(--raised)}.v154-review-insight p{margin:6px 0;line-height:1.45}.v154-review-insight small{color:var(--muted);line-height:1.4}.v154-approved{padding:13px;border-radius:12px;background:color-mix(in srgb,var(--green) 14%,var(--raised));font-weight:750}
      #training.v154-active>.nav-title{margin-bottom:10px!important}#training.v154-active>:not(.nav-title):not(#v154Session){display:none!important}.v154-session{padding:2px 0 12px}.v154-session h2{margin:4px 0!important;font-size:clamp(23px,6vw,28px)!important;line-height:1.12!important}.v154-session-progress{height:8px;margin:14px 0 18px;border-radius:20px;background:var(--raised);overflow:hidden}.v154-session-progress i{display:block;height:100%;border-radius:inherit;background:var(--green);transition:width .25s ease}.v154-exercise-head{margin-bottom:12px}.v154-exercise-head>span{font-size:12px;color:var(--muted);font-weight:800}.v154-exercise-head h3{margin:4px 0;font-size:clamp(22px,6vw,27px);line-height:1.14;letter-spacing:-.025em}.v154-exercise-head p{font-size:13px!important}.v154-current-set{padding:16px;border:1px solid var(--line);border-radius:20px;background:var(--surface)}.v154-set-tag{display:inline-flex;padding:6px 9px;border-radius:99px;background:var(--raised);font-size:12px;font-weight:850}.v154-set-controls{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:15px 0}.v154-number-control label{display:block;margin-bottom:6px;color:var(--muted);font-size:11px;font-weight:900;letter-spacing:.08em}.v154-number-control>div{display:grid;grid-template-columns:44px minmax(40px,1fr) 44px;gap:3px;align-items:center}.v154-number-control input{min-width:0;width:100%;height:48px;margin:0!important;padding:0 2px!important;border:1px solid var(--line)!important;border-radius:10px!important;background:var(--raised)!important;color:var(--text)!important;text-align:center;font-size:18px!important;font-weight:850}.v154-step{width:44px;height:48px;border:1px solid var(--line);border-radius:11px;background:var(--raised);color:var(--text);font-size:22px;font-weight:800}.v154-failure{width:100%;min-height:44px;margin-bottom:2px;border:1px solid var(--line);border-radius:12px;background:transparent;color:var(--muted);font-weight:750}.v154-failure.active{border-color:var(--red);background:color-mix(in srgb,var(--red) 12%,transparent);color:var(--text)}.v154-rest{display:grid;grid-template-columns:1fr auto auto;align-items:center;gap:10px;margin-top:12px;padding:12px 14px;border:1px solid color-mix(in srgb,var(--amber) 45%,var(--line));border-radius:14px;background:color-mix(in srgb,var(--amber) 8%,var(--surface))}.v154-rest strong{font-size:23px}.v154-exercise-nav{display:grid;grid-template-columns:1fr 1fr;gap:9px;margin-top:12px}.v154-exercise-nav button{min-height:46px}.v154-session-footer{display:flex;justify-content:space-between;gap:8px;margin-top:8px}.v154-session-footer button{min-width:0;flex:1}.v154-finish{width:100%;min-height:48px;margin-top:10px}
      .v154-recovery-evidence>summary{min-height:48px;display:flex;align-items:center;font-size:15px;font-weight:850;cursor:pointer}.v154-recovery-grid{display:grid;gap:9px;margin-top:13px}.v154-recovery-row{padding:12px;border-left:4px solid var(--status);border-radius:12px;background:var(--raised)}.v154-recovery-row>div{display:flex;justify-content:space-between;gap:10px}.v154-recovery-row span{color:var(--muted);font-size:12px}.v154-recovery-row p{margin:6px 0 4px}.v154-recovery-row small{display:block;color:var(--muted);font-size:11px;line-height:1.4}.v110-muscles[hidden]{display:none!important}
      .v154-date-nav{display:grid;grid-template-columns:48px 1fr 48px;align-items:center;gap:8px;margin-top:12px}.v154-date-nav strong{text-align:center;font-size:15px}.v154-date-button{width:48px;height:44px;border:1px solid var(--line);border-radius:12px;background:var(--raised);color:var(--text);font-size:21px}.v154-date-button:disabled{opacity:.35}.v154-food-summary{display:grid;grid-template-columns:1.3fr 1fr 1fr;gap:8px;margin:12px 0}.v154-food-summary>*{padding:9px 5px;border-radius:10px;background:var(--raised);text-align:center;font-size:12px}.v154-food-summary strong{font-size:17px}.v154-empty{padding:24px 8px;text-align:center;color:var(--muted)}.v154-meal-group{margin-top:13px}.v154-meal-group h3{margin:0 0 4px;font-size:14px;color:var(--muted)}.v154-food-row{min-height:64px;padding:8px 0;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;align-items:center;border-bottom:1px solid var(--line)}.v154-food-row>div:first-child{min-width:0}.v154-food-row strong,.v154-food-row small{display:block;overflow:hidden;text-overflow:ellipsis}.v154-food-row small{margin-top:4px;color:var(--muted);font-size:12px}.v154-food-row>div:last-child{display:flex}.v154-food-row button{min-width:44px;min-height:44px;padding:5px;font-size:12px}.v154-food-history>.button{width:100%;margin-top:14px}
      .v154-storage-row{display:grid;grid-template-columns:18px 1fr;gap:4px 8px;margin-top:14px;padding:12px;border-radius:12px;background:var(--raised)}.v154-storage-row .v154-status-dot{grid-row:1/3;width:11px;height:11px;margin-top:4px;border-radius:50%;background:var(--green)}.v154-storage-row strong{font-size:14px}.v154-storage-row small{color:var(--muted);font-size:12px;line-height:1.35}
      .v154-modal{z-index:260!important}.v154-modal .modal{width:min(100%,480px);max-height:90dvh;overflow:auto}.v154-modal h2{margin:4px 0 12px!important;font-size:24px!important;line-height:1.15!important}.v154-modal .button{width:100%;min-height:48px;margin-top:13px}.v154-field{display:block;margin-top:10px}.v154-field>span{display:block;margin-bottom:5px;color:var(--muted);font-size:12px;font-weight:750}.v154-field input,.v154-field select{width:100%;min-height:46px;margin:0!important;font-size:16px!important}
      @media(max-width:359px){.v154-set-controls{grid-template-columns:1fr}.v154-inline-stats,.v154-review-stats{gap:5px}.v154-food-row{grid-template-columns:1fr}.v154-food-row>div:last-child{justify-content:flex-start}}
      @media(min-width:700px){.v154-recovery-grid{grid-template-columns:1fr 1fr}.v154-day-plan,.v154-getting-started,.v154-weekly,.v154-food-history{max-width:720px;margin-inline:auto}}
    `;
    document.head.append(style);

    store.subscribe(queue);
    root.EvolvNavigation.onAfter(queue);
    root.EvolvDomUpdates.onUpdate(queue);
    root.addEventListener('pagehide', () => {
      const draft = data().workoutDraft;
      if (draft?.active) saveDraft(draft, 'pagehide');
    });
    restInterval = setInterval(tickRest, 1000);
    root.EvolvV154 = { version: 154, render, dayTasks, weekSnapshot, recoverySnapshot, openWeeklyReview, sync, destroy() { clearInterval(restInterval); } };
    render();
  }
})(globalThis);
