(function (root) {
  'use strict';

  if (!['v156', 'v157'].includes(new URLSearchParams(location.search).get('test'))) return;

  const boot = setInterval(() => {
    if (!document.body || !root.Evolv?.store || !root.EvolvV155 || !root.EvolvNavigation) return;
    clearInterval(boot);
    start();
  }, 50);

  function start() {
    if (root.EvolvV156) return;
    const store = root.Evolv.store;
    const data = () => store.get();
    const sv = () => String(data().appLanguage === 'auto' ? navigator.language : data().appLanguage || 'en').toLowerCase().startsWith('sv');
    const t = (swedish, english) => sv() ? swedish : english;
    const n = (value, fallback = 0) => Number.isFinite(Number(value)) ? Number(value) : fallback;
    const DAY = 86400000;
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
    const groups = ['chest','back','shoulders','biceps','triceps','quads','hamstrings','glutes','calves','core'];
    const rules = {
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
    const baseHours = { biceps:24, triceps:24, calves:26, shoulders:30, core:30, chest:40, back:42, glutes:42, quads:44, hamstrings:44 };
    const labels = { chest:['Bröst','Chest'], back:['Rygg','Back'], shoulders:['Axlar','Shoulders'], biceps:['Biceps','Biceps'], triceps:['Triceps','Triceps'], quads:['Framsida lår','Quads'], hamstrings:['Baksida lår','Hamstrings'], glutes:['Säte','Glutes'], calves:['Vader','Calves'], core:['Bål','Core'] };
    let queued = false;
    let selectedSorenessGroup = 'chest';
    let selectedSorenessLevel = 0;

    document.documentElement.dataset.evolvTest = 'v156';

    function today() {
      const d = new Date();
      return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
    }

    function dateMs(value, midday) {
      if (!value) return NaN;
      const raw = /^\d{4}-\d{2}-\d{2}$/.test(String(value)) ? String(value) + (midday ? 'T12:00:00' : 'T00:00:00') : String(value);
      return Date.parse(raw);
    }

    function logTime(log) {
      for (const value of [log.completedAt, log.createdAt, log.updatedAt]) {
        const stamp = dateMs(value);
        if (Number.isFinite(stamp)) return stamp;
      }
      const stamp = dateMs(log.date, true);
      return Number.isFinite(stamp) ? stamp : 0;
    }

    function recentDate(value, maxDays = 1) {
      const stamp = dateMs(value, true);
      if (!Number.isFinite(stamp)) return false;
      const age = Date.now() - stamp;
      return age >= -DAY && age <= maxDays * DAY + 18 * 3600000;
    }

    function completedWorkingSets(exercise) {
      return (exercise.sets || []).filter(set => !set.warmup && (set.completed || set.done || n(set.reps) > 0));
    }

    function sleepContext() {
      const state = data();
      const candidates = [];
      for (const item of state.checkinHistory || []) if (recentDate(item.date) && n(item.sleep ?? item.sleepHours) > 0) candidates.push({ hours:n(item.sleep ?? item.sleepHours), date:item.date, source:t('Manuell sömnlogg','Manual sleep log'), stamp:dateMs(item.date, true) });
      for (const item of state.progressMetrics || []) if (item.type === 'sleep' && recentDate(item.date) && n(item.value) > 0) candidates.push({ hours:n(item.value), date:item.date, source:t('Sömnlogg','Sleep log'), stamp:dateMs(item.date, true) });
      if (state.checkin && recentDate(state.checkin.date) && n(state.checkin.sleep ?? state.checkin.sleepHours) > 0) candidates.push({ hours:n(state.checkin.sleep ?? state.checkin.sleepHours), date:state.checkin.date, source:t('Daglig check-in','Daily check-in'), stamp:dateMs(state.checkin.date, true) });
      const wearable = wearableContext();
      if (wearable && n(wearable.sleepHours) > 0) candidates.push({ hours:n(wearable.sleepHours), date:wearable.date, source:wearable.source, stamp:dateMs(wearable.updatedAt || wearable.date, true), wearable:true });
      candidates.sort((a, b) => b.stamp - a.stamp);
      const latest = candidates[0] || null;
      if (!latest) return { hours:null, add:0, source:null };
      latest.add = latest.hours < 6 ? 10 : latest.hours < 7 ? 5 : 0;
      return latest;
    }

    function wearableContext() {
      const state = data();
      const buckets = [state.wearableData, state.deviceMetrics, state.wearableRecovery, state.healthData].flatMap(value => Array.isArray(value) ? value : value && typeof value === 'object' ? [value] : []);
      const verified = buckets.filter(item => item && item.connected === true && recentDate(item.date || item.updatedAt));
      verified.sort((a, b) => dateMs(b.updatedAt || b.date, true) - dateMs(a.updatedAt || a.date, true));
      const item = verified[0];
      if (!item) return null;
      const readiness = n(item.readiness ?? item.recoveryScore, NaN);
      return {
        source:String(item.source || item.device || item.provider || t('Aktivitetsarmband','Wearable')),
        date:item.date || today(),
        updatedAt:item.updatedAt || item.date,
        sleepHours:n(item.sleepHours ?? item.sleep, NaN),
        readiness,
        add:Number.isFinite(readiness) ? readiness <= 35 ? 10 : readiness <= 59 ? 5 : 0 : 0
      };
    }

    function sorenessState() {
      const current = data().recoverySoreness;
      if (!current || current.date !== today() || typeof current.values !== 'object') return { date:today(), values:{} };
      return { date:current.date, values:{...current.values} };
    }

    function recoverySnapshot() {
      const now = Date.now();
      const state = data();
      const logs = [...(state.workoutLogs || [])].filter(log => logTime(log)).sort((a, b) => logTime(b) - logTime(a));
      const soreness = sorenessState();
      const sleep = sleepContext();
      const wearable = wearableContext();
      const result = {};
      for (const group of groups) {
        const records = [];
        for (const log of logs) {
          const fullBody = /full\s*body|fullbody|helkropp/i.test(String(log.name || log.split || ''));
          let sets = 0, hardSets = 0, volume = 0, source = '';
          for (const exercise of log.exercises || []) {
            if (!rules[group].test(exercise.name || '')) continue;
            const work = completedWorkingSets(exercise);
            if (!work.length) continue;
            sets += work.length;
            hardSets += work.filter(set => set.failure === true || (Number.isFinite(Number(set.rir)) && Number(set.rir) <= 1)).length;
            volume += work.reduce((sum, set) => sum + Math.max(0, n(set.kg)) * Math.max(0, n(set.reps)), 0);
            source ||= exercise.name;
          }
          if (!sets && fullBody) {
            const all = (log.exercises || []).flatMap(completedWorkingSets);
            sets = all.length ? Math.max(1, Math.round(all.length / 6)) : 0;
            hardSets = all.length ? Math.round(all.filter(set => set.failure === true || (Number.isFinite(Number(set.rir)) && Number(set.rir) <= 1)).length / 6) : 0;
            volume = all.length ? Math.round(all.reduce((sum, set) => sum + Math.max(0, n(set.kg)) * Math.max(0, n(set.reps)), 0) / 6) : 0;
            source = t('Helkroppspass','Full-body workout');
          }
          if (sets) records.push({ log, sets, hardSets, volume, source, time:logTime(log), fullBody });
        }
        const last = records[0] || null;
        const week = records.filter(record => now - record.time <= 7 * DAY);
        const recentSets = week.reduce((sum, record) => sum + record.sets, 0);
        const recentVolume = week.reduce((sum, record) => sum + record.volume, 0);
        const hardSets = last?.hardSets || 0;
        const elapsed = last ? Math.max(0, (now - last.time) / 3600000) : null;
        const volumeAdd = Math.min(14, Math.max(0, recentSets - 4) * 1.5);
        const intensityAdd = Math.min(12, hardSets * 3);
        const sorenessLevel = Math.max(0, Math.min(3, n(soreness.values[group])));
        const sorenessAdd = [0, 4, 10, 18][sorenessLevel];
        const sleepAdd = sleep.add || 0;
        const wearableAdd = wearable?.add || 0;
        const base = last?.fullBody ? Math.min(32, baseHours[group]) : baseHours[group];
        const needed = Math.round(base + volumeAdd + intensityAdd + sorenessAdd + sleepAdd + wearableAdd);
        let status = 'none';
        if (last) status = elapsed >= needed ? 'green' : elapsed >= needed * .55 ? 'yellow' : 'red';
        if (sorenessLevel >= 3 && last) status = 'red';
        result[group] = { group, last, records, recentSets, recentVolume, hardSets, elapsed, needed, status, volumeAdd, intensityAdd, sorenessLevel, sorenessAdd, sleepAdd, wearableAdd };
      }
      return { muscles:result, sleep, wearable, soreness };
    }

    function colour(status) {
      return status === 'red' ? 'var(--red)' : status === 'yellow' ? 'var(--amber)' : status === 'green' ? 'var(--green)' : 'color-mix(in srgb,var(--muted) 32%,var(--surface))';
    }

    function statusText(status) {
      return status === 'green' ? t('Uppskattat redo','Estimated ready') : status === 'yellow' ? t('Återhämtar sig','Recovering') : status === 'red' ? t('Nyligen belastad','Recently trained') : t('Saknar träningsdata','No training data');
    }

    function summary(snapshot) {
      const weekLogs = (data().workoutLogs || []).filter(log => {
        const stamp = logTime(log);
        return stamp && Date.now() - stamp <= 7 * DAY;
      });
      const sets = weekLogs.flatMap(log => (log.exercises || []).flatMap(completedWorkingSets));
      return {
        sets:sets.length,
        hard:sets.filter(set => set.failure === true || (Number.isFinite(Number(set.rir)) && Number(set.rir) <= 1)).length,
        sore:Object.values(snapshot.soreness.values).filter(value => n(value) > 0).length
      };
    }

    function openSoreness() {
      let modal = document.getElementById('v156SorenessModal');
      if (!modal) {
        modal = el('div', 'modal-wrap v156-soreness-modal');
        modal.id = 'v156SorenessModal';
        const card = el('div', 'modal');
        const close = button('×', () => modal.classList.remove('open'), 'v156-modal-close');
        close.setAttribute('aria-label', t('Stäng','Close'));
        const title = el('h2', '', t('Logga träningsvärk','Log soreness'));
        const intro = el('p', 'muted', t('Välj muskel och hur den känns idag. Detta justerar uppskattningen, inte en medicinsk bedömning.','Choose a muscle and how it feels today. This adjusts the estimate, not a medical assessment.'));
        const select = el('select');
        select.id = 'v156SorenessGroup';
        groups.forEach(group => { const option = el('option', '', labels[group][sv() ? 0 : 1]); option.value = group; select.append(option); });
        select.onchange = () => { selectedSorenessGroup = select.value; selectedSorenessLevel = n(sorenessState().values[selectedSorenessGroup]); refreshSorenessButtons(); };
        const choices = el('div', 'v156-soreness-choices');
        choices.id = 'v156SorenessChoices';
        [['0','Ingen','None'],['1','Lätt','Mild'],['2','Måttlig','Moderate'],['3','Mycket öm','Very sore']].forEach(([value, swedish, english]) => {
          const choice = button(t(swedish, english), () => { selectedSorenessLevel = Number(value); refreshSorenessButtons(); }, 'v156-soreness-choice');
          choice.dataset.level = value;
          choices.append(choice);
        });
        const save = button(t('Spara','Save'), saveSoreness, 'button');
        save.id = 'v156SaveSoreness';
        card.append(close, title, intro, select, choices, save);
        modal.append(card);
        modal.onclick = event => { if (event.target === modal) modal.classList.remove('open'); };
        document.body.append(modal);
      }
      selectedSorenessGroup = document.getElementById('v156SorenessGroup')?.value || 'chest';
      selectedSorenessLevel = n(sorenessState().values[selectedSorenessGroup]);
      refreshSorenessButtons();
      modal.classList.add('open');
    }

    function refreshSorenessButtons() {
      document.querySelectorAll('#v156SorenessChoices button').forEach(node => {
        const active = n(node.dataset.level) === selectedSorenessLevel;
        node.classList.toggle('active', active);
        node.setAttribute('aria-pressed', String(active));
      });
    }

    function saveSoreness() {
      store.update(next => {
        const values = next.recoverySoreness?.date === today() ? {...(next.recoverySoreness.values || {})} : {};
        values[selectedSorenessGroup] = selectedSorenessLevel;
        next.recoverySoreness = { date:today(), values, updatedAt:new Date().toISOString() };
      }, 'v156:recovery-soreness');
      document.getElementById('v156SorenessModal')?.classList.remove('open');
      queue();
    }

    function renderRecovery() {
      const screen = document.getElementById('recovery');
      const content = screen?.querySelector('#recoveryContent');
      if (!content) return;
      const snapshot = recoverySnapshot();
      const totals = summary(snapshot);
      const key = JSON.stringify([sv(), data().appMode, Object.values(snapshot.muscles).map(item => [item.last?.time,item.recentSets,item.hardSets,item.status,item.needed,item.sorenessLevel]), snapshot.sleep, snapshot.wearable]);
      let card = content.querySelector('#v156RecoveryInputs');
      if (!card) {
        card = el('section', 'card v156-recovery-inputs');
        card.id = 'v156RecoveryInputs';
        const body = content.querySelector('.v110-body');
        if (body) body.after(card); else content.prepend(card);
      }
      if (card.dataset.key !== key) {
        card.dataset.key = key;
        card.replaceChildren();
        const head = el('div', 'v156-input-head');
        const titleWrap = el('div');
        titleWrap.append(el('div', 'eyebrow', t('Underlag','Inputs')), el('h3', '', t('Din återhämtningsbild','Your recovery picture')));
        head.append(titleWrap, button(t('Logga träningsvärk','Log soreness'), openSoreness, 'v156-soreness-open'));
        const chips = el('div', 'v156-input-chips');
        chips.append(
          el('span', '', t('Volym: ','Volume: ') + totals.sets + ' ' + t('set','sets')),
          el('span', '', t('Hårda set: ','Hard sets: ') + totals.hard),
          el('span', '', snapshot.sleep.hours ? t('Sömn: ','Sleep: ') + snapshot.sleep.hours + ' h' : t('Ingen sömn loggad','No sleep logged')),
          el('span', '', totals.sore ? t('Ömma grupper: ','Sore groups: ') + totals.sore : t('Ingen träningsvärk loggad','No soreness logged')),
          el('span', '', snapshot.wearable ? snapshot.wearable.source + ': ' + (Number.isFinite(snapshot.wearable.readiness) ? Math.round(snapshot.wearable.readiness) : t('data ansluten','data connected')) : t('Inget armband anslutet','No wearable connected'))
        );
        card.append(head, chips, el('p', 'muted v156-disclaimer', t('Uppskattningen använder bara dina sparade set, volym, sömn, träningsvärk och verifierad ansluten enhetsdata. Den ersätter inte hur kroppen faktiskt känns eller medicinsk rådgivning.','The estimate only uses your saved sets, volume, sleep, soreness and verified connected-device data. It does not replace how your body actually feels or medical advice.')));
        if (!snapshot.sleep.hours) card.append(button(t('Registrera sömn','Log sleep'), () => root.openTool?.('checkin'), 'v156-log-sleep'));
      }

      let details = content.querySelector('#v156RecoveryDetails');
      if (!details) {
        details = el('details', 'card v156-recovery-details');
        details.id = 'v156RecoveryDetails';
        content.querySelector('#v154RecoveryEvidence')?.setAttribute('hidden', '');
        content.append(details);
      }
      if (details.dataset.key !== key) {
        const open = details.open;
        details.dataset.key = key;
        details.replaceChildren(el('summary', '', t('Visa återhämtning per muskel','Show recovery by muscle')));
        const grid = el('div', 'v156-recovery-grid');
        Object.values(snapshot.muscles).forEach(item => {
          const row = el('article', 'v156-recovery-row');
          row.style.setProperty('--status', colour(item.status));
          const head = el('div', 'v156-muscle-head');
          head.append(el('strong', '', labels[item.group][sv() ? 0 : 1]), el('span', '', statusText(item.status)));
          row.append(head);
          if (!item.last) row.append(el('p', 'muted', t('Ingen matchande övning har loggats.','No matching exercise has been logged.')));
          else {
            row.append(el('p', '', Math.floor(item.elapsed) + ' h / ' + t('cirka ','about ') + item.needed + ' h · ' + item.last.source));
            const facts = [item.recentSets + ' ' + t('set på 7 dagar','sets in 7 days'), item.hardSets + ' ' + t('hårda set i senaste passet','hard sets in the latest workout')];
            if (item.recentVolume > 0) facts.push(Math.round(item.recentVolume).toLocaleString(sv() ? 'sv-SE' : 'en-GB') + ' kg·reps');
            if (item.sorenessLevel) facts.push(t('träningsvärk ','soreness ') + item.sorenessLevel + '/3');
            if (item.sleepAdd) facts.push(t('sömn +','sleep +') + item.sleepAdd + ' h');
            if (item.wearableAdd) facts.push(t('armbandsdata +','wearable data +') + item.wearableAdd + ' h');
            row.append(el('small', 'muted', facts.join(' · ')));
          }
          grid.append(row);
        });
        details.append(grid);
        details.open = open;
      }

      content.querySelector('#v154RecoveryEvidence')?.setAttribute('hidden', '');
      const shapes = [...content.querySelectorAll('.v110-body svg > :not(defs)')];
      const order = ['head','shoulders','chest','core','biceps','triceps','quads','hamstrings','calves'];
      shapes.forEach((shape, index) => {
        const item = snapshot.muscles[order[index]];
        if (!item) return;
        shape.style.fill = colour(item.status);
        shape.dataset.recovery = item.status;
      });
    }

    function queue() {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => { queued = false; renderRecovery(); });
    }

    const style = el('style');
    style.textContent = `
      html[data-evolv-test="v156"] #v154RecoveryEvidence{display:none!important}
      .v156-recovery-inputs{margin:14px 0!important;padding:15px!important;background:color-mix(in srgb,var(--surface) 94%,transparent)!important;border-color:var(--line)!important;box-shadow:none!important}.v156-input-head,.v156-muscle-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px}.v156-input-head h3{margin:4px 0 0;font-size:18px;line-height:1.2}.v156-soreness-open,.v156-log-sleep{min-height:44px;padding:8px 12px;border:1px solid var(--line);border-radius:12px;background:var(--raised);color:var(--text);font:inherit;font-size:13px;font-weight:850}.v156-input-chips{display:flex;flex-wrap:wrap;gap:7px;margin-top:13px}.v156-input-chips span{display:inline-flex;align-items:center;min-height:34px;padding:6px 9px;border:1px solid var(--line);border-radius:999px;background:var(--raised);color:var(--text);font-size:12px;font-weight:760}.v156-disclaimer{margin-top:11px!important;font-size:12px!important;line-height:1.45!important}.v156-log-sleep{margin-top:10px}
      .v156-recovery-details{margin:14px 0!important;padding:0!important;overflow:hidden;background:var(--surface)!important;border-color:var(--line)!important;box-shadow:none!important}.v156-recovery-details>summary{display:flex;align-items:center;min-height:52px;padding:12px 15px;cursor:pointer;color:var(--text);font-size:14px;font-weight:850;list-style:none}.v156-recovery-details>summary::-webkit-details-marker{display:none}.v156-recovery-details>summary:after{content:'⌄';margin-left:auto;color:var(--muted);font-size:18px}.v156-recovery-details[open]>summary:after{transform:rotate(180deg)}.v156-recovery-grid{display:grid;gap:8px;padding:0 12px 12px}.v156-recovery-row{position:relative;padding:11px 12px 11px 15px;border:1px solid var(--line);border-radius:13px;background:var(--raised);overflow:hidden}.v156-recovery-row:before{content:'';position:absolute;inset:0 auto 0 0;width:4px;background:var(--status)}.v156-muscle-head strong{font-size:14px}.v156-muscle-head span{color:var(--status);font-size:11px;font-weight:900}.v156-recovery-row p{margin:6px 0 3px;font-size:12px;line-height:1.4}.v156-recovery-row small{display:block;font-size:11px;line-height:1.45}
      .v156-soreness-modal .modal{position:relative;max-width:430px}.v156-modal-close{position:absolute;top:8px;right:8px;display:grid;place-items:center;width:44px;height:44px;padding:0;border:0;background:transparent;color:var(--text);font-size:26px}.v156-soreness-modal h2{padding-right:42px}.v156-soreness-modal select{width:100%;min-height:48px;margin:12px 0;padding:0 38px 0 12px;border:1px solid var(--line);border-radius:12px;background:var(--raised);color:var(--text);font:inherit;font-weight:800}.v156-soreness-choices{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:12px}.v156-soreness-choice{min-height:48px;padding:9px;border:1px solid var(--line);border-radius:12px;background:var(--raised);color:var(--text);font:inherit;font-weight:800}.v156-soreness-choice.active{border-color:var(--primary);background:color-mix(in srgb,var(--primary) 15%,var(--raised));box-shadow:inset 0 0 0 1px var(--primary)}#v156SaveSoreness{width:100%;min-height:48px}
      body[data-mode="light"] :is(.v156-recovery-inputs,.v156-recovery-details,.v156-recovery-row,.v156-soreness-modal .modal){color:#14202b!important}body[data-mode="light"] :is(.v156-input-chips span,.v156-soreness-open,.v156-log-sleep,.v156-soreness-choice,.v156-soreness-modal select){color:#14202b!important;background:#f3f7fa!important}body[data-mode="light"] :is(.v156-disclaimer,.v156-recovery-row small,.v156-recovery-row .muted){color:#526678!important}
      @media(max-width:360px){.v156-input-head{display:block}.v156-soreness-open{width:100%;margin-top:10px}.v156-input-chips{display:grid;grid-template-columns:1fr}.v156-input-chips span{border-radius:11px}.v156-soreness-choices{grid-template-columns:1fr}}
    `;
    document.head.append(style);

    store.subscribe(queue);
    root.EvolvNavigation.onAfter(queue);
    new MutationObserver(queue).observe(document.body, { childList:true, subtree:true });
    root.EvolvV156 = { version:156, queue, recoverySnapshot, renderRecovery, openSoreness, saveSoreness };
    queue();
  }
})(typeof window === 'object' ? window : globalThis);
