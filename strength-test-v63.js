(function () {
  'use strict';
  const timer = setInterval(() => {
    if (!window.Evolv?.store) return;
    clearInterval(timer); start();
  }, 100);
  function start() {
    const store = window.Evolv.store;
    const sv = () => String(state.appLanguage === 'auto' ? navigator.language : state.appLanguage || 'en').startsWith('sv');
    const t = (a, b) => sv() ? a : b;
    const groups = [
      ['chest', 'Bröst', 'Chest', /bench|chest|fly|pec|bänk|bröst|push.?up|armhäv/i],
      ['back', 'Rygg', 'Back', /row|pulldown|pull.?up|chin.?up|rodd|lats|rygg/i],
      ['shoulders', 'Axlar', 'Shoulders', /shoulder|overhead|lateral|rear.?delt|face.?pull|military|axel|axlar/i],
      ['biceps', 'Biceps', 'Biceps', /curl|biceps/i],
      ['triceps', 'Triceps', 'Triceps', /triceps|pushdown|dip|skull|close.?grip/i],
      ['quads', 'Framsida lår', 'Quads', /squat|leg.?press|leg.?extension|lunge|split.?squat|knäböj|benpress/i],
      ['hamstrings', 'Baksida lår', 'Hamstrings', /deadlift|rdl|leg.?curl|hamstring|marklyft/i],
      ['glutes', 'Säte', 'Glutes', /hip.?thrust|glute|kickback|bridge|höft/i],
      ['calves', 'Vader', 'Calves', /calf|calves|vad/i],
      ['core', 'Bål', 'Core', /crunch|plank|ab.?wheel|sit.?up|core|bål|mage/i]
    ];
    const secondaryMuscles = [
      [/bench|chest.?press|bänk|push.?up|armhäv/i, ['chest', 'triceps', 'shoulders']],
      [/fly|pec.?deck|cable.?cross/i, ['chest', 'shoulders']],
      [/overhead|military|shoulder.?press|arnold.?press|axelpress/i, ['shoulders', 'triceps']],
      [/lateral.?raise|front.?raise|rear.?delt|face.?pull/i, ['shoulders']],
      [/dip|close.?grip|skull|pushdown|triceps/i, ['triceps', 'chest', 'shoulders']],
      [/row|rodd|pulldown|pull.?up|chin.?up|lats/i, ['back', 'biceps', 'shoulders']],
      [/deadlift|marklyft/i, ['back', 'hamstrings', 'glutes', 'core']],
      [/rdl|romanian/i, ['hamstrings', 'glutes', 'back', 'core']],
      [/squat|knäböj|leg.?press|benpress|hack.?squat/i, ['quads', 'glutes', 'hamstrings', 'core']],
      [/lunge|utfall|split.?squat|step.?up/i, ['quads', 'glutes', 'hamstrings']],
      [/hip.?thrust|glute.?bridge|kickback/i, ['glutes', 'hamstrings']],
      [/leg.?curl/i, ['hamstrings']],
      [/leg.?extension/i, ['quads']],
      [/curl|biceps/i, ['biceps']],
      [/farmer|carry|loaded.?carry/i, ['back', 'shoulders', 'biceps', 'core']],
      [/clean|snatch/i, ['quads', 'glutes', 'hamstrings', 'back', 'shoulders', 'core']],
      [/crunch|plank|ab.?wheel|sit.?up|hanging.?leg.?raise|pallof|woodchop/i, ['core']],
      [/calf|vad/i, ['calves']]
    ];
    function exerciseMuscles(name) {
      const ids = new Set();
      for (const [pattern, matches] of secondaryMuscles) if (pattern.test(name)) for (const id of matches) ids.add(id);
      for (const g of groups) if (g[3].test(name)) ids.add(g[0]);
      const libraryEntry = window.EvolvExerciseLibrary?.entries?.find(entry => [entry.name, ...(entry.aliases || [])].some(candidate => String(candidate).localeCompare(name, undefined, { sensitivity: 'accent' }) === 0));
      const categoryFallback = { Chest: ['chest', 'triceps', 'shoulders'], Back: ['back', 'biceps', 'shoulders'], Legs: ['quads', 'hamstrings', 'glutes'], Shoulders: ['shoulders'], Biceps: ['biceps'], Triceps: ['triceps'], Core: ['core'] };
      for (const id of categoryFallback[libraryEntry?.group] || []) ids.add(id);
      return [...ids];
    }
    const node = (tag, text, cls) => { const n = document.createElement(tag); if (text != null) n.textContent = text; if (cls) n.className = cls; return n; };
    const button = (label, action, cls = 's63-button') => { const b = node('button', label, cls); b.type = 'button'; b.onclick = action; return b; };
    const fmt = n => new Intl.NumberFormat(sv() ? 'sv-SE' : 'en', { maximumFractionDigits: 1 }).format(n);
    const label = g => g[sv() ? 1 : 2];
    const tier = score => score >= 130 ? 4 : score >= 120 ? 3 : score >= 110 ? 2 : score >= 105 ? 1 : 0;
    const ranks = () => [t('Startnivå', 'Baseline'), t('Framsteg', 'Progress'), t('Stabil utveckling', 'Building'), t('Stark utveckling', 'Growing'), t('Ny milstolpe', 'Milestone')];
    const thresholds = [100, 105, 110, 120, 130];
    function trophy(level, locked = false) {
      const n = node('span', null, 's64-trophy');
      n.dataset.level = level; n.dataset.locked = String(locked);
      n.setAttribute('role', 'img'); n.setAttribute('aria-label', ranks()[level] + (locked ? t(' · låst', ' · locked') : ''));
      return n;
    }
    function progressState(score) {
      const level = score == null ? 0 : tier(score), next = thresholds[level + 1];
      return { level, next, percent: score == null ? 0 : next == null ? 100 : Math.max(0, Math.min(100, Math.floor((score - thresholds[level]) / (next - thresholds[level]) * 100))) };
    }
    function trophyCard(score, action, compact = false) {
      const p = progressState(score), card = button('', action, compact ? 's64-dock' : 's64-award-card');
      if (compact) {
        card.append(trophy(p.level, score == null));
        const copy = node('span', null, 's64-dock-copy');
        copy.append(node('b', score == null ? t('Din första trofé väntar', 'Your first trophy awaits') : ranks()[p.level]), node('span', score == null ? t('Logga samma övning två dagar', 'Log the same lift on two days') : p.next ? p.percent + t(' % till nästa trofé', '% to the next trophy') : t('Alla nivåer upplåsta', 'All levels unlocked')));
        const bar = node('progress'); bar.max = 100; bar.value = p.percent; bar.setAttribute('aria-label', t('Framsteg till nästa trofé', 'Progress to the next trophy')); copy.append(bar); card.append(copy);
      } else {
        const current = node('span', null, 's64-current'); current.append(trophy(p.level, score == null), node('b', score == null ? t('Inte upplåst ännu', 'Not unlocked yet') : ranks()[p.level]));
        const next = node('span', null, 's64-next'); next.append(trophy(p.next == null ? p.level : p.level + 1, p.next != null), node('span', p.next == null ? t('Högsta nivån', 'Top level') : t('Nästa trofé', 'Next trophy')));
        const pair = node('span', null, 's64-pair'); pair.append(current, next); card.append(pair);
        const bar = node('progress'); bar.max = 100; bar.value = p.percent; bar.setAttribute('aria-label', t('Framsteg till nästa trofé', 'Progress to the next trophy'));
        card.append(bar, node('span', score == null ? t('Två träningsdagar med samma övning behövs.', 'Two training days with the same lift are needed.') : p.next ? p.percent + t(' % till nästa nivå', '% to the next level') : t('Alla nivåer upplåsta', 'All levels unlocked'), 's64-progress-label'));
      }
      return card;
    }
    function overall(data) {
      const lifts = [...data.lifts.values()].filter(l => l.comparable);
      // A newly tracked lift or a lighter session must not dilute earned progress.
      return lifts.length ? Math.max(...lifts.map(l => l.score)) : null;
    }
    function snapshot() {
      const today = store.utils.today(), cutoff = Date.parse(today + 'T12:00:00Z');
      const logs = (store.get().workoutLogs || []).filter(w => /^\d{4}-\d{2}-\d{2}$/.test(w.date) && Number.isFinite(Date.parse(w.date)) && new Date(w.date).toISOString().slice(0, 10) === w.date && w.date <= today).sort((a, b) => a.date.localeCompare(b.date));
      const lifts = new Map(), muscles = Object.fromEntries(groups.map(g => [g[0], { sets: 0, last: null, lifts: [] }]));
      for (const w of logs) for (const ex of w.exercises || []) {
        const completedSets = (ex.sets || []).filter(s => Boolean(s.completed ?? s.done) && (Number(s.reps) > 0 || Number(s.duration) > 0 || Number(s.seconds) > 0));
        if (!completedSets.length) continue;
        const name = String(ex.name || '').trim(); if (!name) continue;
        const key = name.toLocaleLowerCase();
        const strengthSets = completedSets.filter(s => Number.isFinite(Number(s.kg)) && Number(s.kg) > 0 && Number(s.reps) >= 1 && Number(s.reps) <= 12 && Number.isInteger(Number(s.reps)));
        if (strengthSets.length) {
          const best = Math.max(...strengthSets.map(s => Number(s.kg) * (Number(s.reps) === 1 ? 1 : 1 + Number(s.reps) / 30)));
          if (!lifts.has(key)) lifts.set(key, { name, history: [] });
          const lift = lifts.get(key), previous = lift.history.at(-1);
          if (previous?.date === w.date) previous.value = Math.max(previous.value, best); else lift.history.push({ date: w.date, value: best });
        }
        for (const id of exerciseMuscles(name)) {
          const m = muscles[id]; m.last = w.date;
          if (cutoff - Date.parse(w.date + 'T12:00:00Z') < 7 * 86400000) m.sets += completedSets.length;
          if (lifts.has(key) && !m.lifts.includes(key)) m.lifts.push(key);
        }
      }
      for (const lift of lifts.values()) {
        lift.first = lift.history[0]; lift.latest = lift.history.at(-1);
        lift.best = lift.history.reduce((best, entry) => entry.value > best.value ? entry : best, lift.first);
        lift.score = 100 * lift.best.value / lift.first.value;
        lift.comparable = lift.history.length >= 2;
      }
      return { today, lifts, muscles, logs };
    }
    let modal = null, returnFocus = null, draft = null;
    function close() { modal?.remove(); modal = null; if (draft?.url) URL.revokeObjectURL(draft.url); draft = null; returnFocus?.focus?.(); }
    function dialog(title) {
      close(); returnFocus = document.activeElement;
      modal = node('div', null, 's63-overlay');
      const body = node('section', null, 's63-dialog'); body.setAttribute('role', 'dialog'); body.setAttribute('aria-modal', 'true');
      const h = node('h2', title); h.id = 's63Title'; body.setAttribute('aria-labelledby', h.id);
      const head = node('header'); const x = button(t('Stäng', 'Close'), close); head.append(h, x); body.append(head); modal.append(body); document.body.append(modal); x.focus();
      modal.addEventListener('keydown', e => {
        if (e.key === 'Escape') { e.stopPropagation(); close(); }
        if (e.key === 'Tab') {
          const items = [...body.querySelectorAll('button,a,input,textarea,select,[tabindex="0"]')].filter(n => !n.disabled && n.getClientRects().length);
          if (e.shiftKey && document.activeElement === items[0]) { e.preventDefault(); items.at(-1).focus(); }
          else if (!e.shiftKey && document.activeElement === items.at(-1)) { e.preventDefault(); items[0].focus(); }
        }
      });
      return body;
    }
    function method(body) {
      const d = node('details'), s = node('summary', t('Så beräknas det', 'How it works'));
      d.append(s, node('p', t('Styrkepoängen bygger på ditt bästa uppskattade max jämfört med första loggade dagen, där start = 100. Max uppskattas från kg och 1–12 reps. Översikten visar övningen med störst PR-förbättring. Lättare pass sänker inte poängen. Redigerad eller borttagen historik räknas om.', 'The strength score compares your best estimated max with your first logged day, where the baseline is 100. The estimate uses weight and 1–12 reps. The overview shows the lift with the largest PR improvement. Lighter sessions do not lower the score. Editing or deleting history recalculates it.'))); body.append(d);
    }
    function liftView(lift) {
      const body = dialog(lift.name);
      body.append(node('p', lift.comparable ? fmt(lift.score) : '—', 's63-big'), node('p', t('Personlig styrkepoäng', 'Personal strength score'), 's63-muted'));
      body.append(node('p', t('Uppskattat PR: ', 'Estimated PR: ') + fmt(lift.best.value) + ' kg · ' + lift.best.date));
      if (!lift.comparable) body.append(node('p', t('Startvärdet är sparat i din befintliga logg. Logga samma övning en annan dag för att se utveckling.', 'Your baseline comes from your existing log. Log the same exercise on another day to see progress.')));
      method(body);
      const list = node('div', null, 's63-history'); for (const h of lift.history) list.append(node('p', h.date + ' · ' + fmt(h.value) + ' kg')); body.append(list);
    }
    function muscleView(g, data) {
      const body = dialog(label(g)), m = data.muscles[g[0]];
      body.append(node('p',m.last?t('Senaste belastning: ','Last trained: ')+m.last:t('Ingen registrerad träning ännu.','No training recorded yet.')));
      body.append(node('p', m.sets + ' ' + t('registrerade set senaste 7 dagarna', 'recorded sets in the last 7 days')));
      if (!m.lifts.length) body.append(node('p', t('Inget tillräckligt underlag ännu. Logga ett avslutat set.', 'Not enough data yet. Log a completed set.')));
      for (const key of m.lifts) { const lift = data.lifts.get(key); body.append(button(lift.name + ' · ' + (lift.comparable ? fmt(lift.score) : t('Startvärde', 'Baseline')), () => liftView(lift), 's63-row')); }
      body.append(node('p', t('Muskelkopplingen bygger på övningsnamn och är en förenklad uppskattning. Kombinationsövningar kan sakna vissa sekundära muskler.', 'Muscle matching uses exercise names and is a simplified estimate. Compound lifts may omit some secondary muscles.'), 's63-muted'));
    }
    const recoveryStops = ['#e76169', '#f1c45b', '#55c995'];
    function recoveryRatio(m, data) {
      if (!m?.last) return null;
      const days = Math.max(0, (Date.parse(data.today) - Date.parse(m.last)) / 86400000);
      let ratio = Math.min(1, days / 3);
      const checkin = (store.get().checkinHistory || []).filter(c => c.date === data.today).at(-1);
      if (checkin?.readiness === 'tired') ratio = Math.min(ratio, .3);
      else if (checkin?.readiness === 'okay') ratio = Math.min(ratio, .68);
      return ratio;
    }
    function recoveryColor(ratio) {
      if (ratio == null) return '#34465d';
      const segment = ratio < .5 ? 0 : 1, blend = (ratio - segment * .5) * 2;
      const a = recoveryStops[segment].slice(1).match(/../g).map(x => parseInt(x, 16));
      const b = recoveryStops[segment + 1].slice(1).match(/../g).map(x => parseInt(x, 16));
      return '#' + a.map((x, i) => Math.round(x + (b[i] - x) * blend).toString(16).padStart(2, '0')).join('');
    }
    function recoveryLabel(ratio) {
      return ratio == null ? t('Inget underlag', 'No data') : ratio < .34 ? t('Uppskattat inte redo', 'Estimated not ready') : ratio < .72 ? t('På väg', 'Getting there') : t('Uppskattat redo', 'Estimated ready');
    }
    function bodyMap(data, mode) {
      const panel = node('section', null, 's67-body-panel'), pair = node('div', null, 's67-bodies');
      const selectedSex = String((store.get().sex || state.sex || 'male')).toLowerCase();
      const bodySex = selectedSex === 'female' ? 'female' : 'male';
      panel.append(node('h3', mode === 'load' ? t('Din kropp · uppskattad återhämtning', 'Your body · estimated recovery') : t('Din kropp · PR-utveckling', 'Your body · PR progress')));
      const mapping = {CHEST:'chest',CORE:'core',OBLIQUES:'core',BICEPS:'biceps',FOREARMS:'biceps',TRICEPS:'triceps',SHOULDERS_FRONT:'shoulders',SHOULDERS_SIDE:'shoulders',SHOULDERS_REAR:'shoulders',TRAPEZIUS:'back',RHOMBOIDS:'back',LATS:'back',BACK_LOWER:'back',QUADS:'quads',ADDUCTORS:'quads',ABDUCTORS:'glutes',GLUTES:'glutes',HAMSTRINGS:'hamstrings',CALVES:'calves'};
      const colors = ['#46b7f0','#47dba4','#ffc65c','#aa8df8','#f693c3'];
      if (mode === 'load') {
        pair.classList.add('s72-recovery-bodies');
        const switcher = node('div', null, 's72-body-switch');
        for (const view of ['front', 'back']) {
          const control = button(view === 'front' ? t('Framsida', 'Front') : t('Baksida', 'Back'), () => {
            for (const figure of pair.querySelectorAll('figure')) figure.hidden = figure.dataset.view !== view;
            for (const item of switcher.querySelectorAll('button')) item.setAttribute('aria-pressed', String(item.dataset.view === view));
          });
          control.dataset.view = view; control.setAttribute('aria-pressed', String(view === 'front')); switcher.append(control);
        }
        panel.append(switcher);
      }
      for (const view of ['front','back']) {
        const diagram = window.EvolvAnatomyDetailed[bodySex][view], mirror = 'matrix(-1 0 0 1 ' + (2 * diagram.centerX) + ' 0)';
        const column = node('figure'), svg = document.createElementNS('http://www.w3.org/2000/svg','svg'); svg.setAttribute('viewBox',diagram.viewBox); svg.setAttribute('aria-label',view==='front'?t('Detaljerad kropp framifrån','Detailed body front'):t('Detaljerad kropp bakifrån','Detailed body back'));
        column.dataset.view = view; if (mode === 'load' && view === 'back') column.hidden = true;
        const defs = document.createElementNS(svg.namespaceURI, 'defs');
        const clip = document.createElementNS(svg.namespaceURI,'clipPath'); clip.id='s74-clip-'+mode+'-'+view;
        for(const part of diagram.outline){const path=document.createElementNS(svg.namespaceURI,'path');path.setAttribute('d',part.d);clip.append(path);if(part.side==='LEFT'){const copy=path.cloneNode();copy.setAttribute('transform',mirror);clip.append(copy)}} defs.append(clip); svg.append(defs);
        const photoFilter=document.createElementNS(svg.namespaceURI,'filter');photoFilter.id='s74-photo-'+mode+'-'+view;const desaturate=document.createElementNS(svg.namespaceURI,'feColorMatrix');desaturate.setAttribute('type','saturate');desaturate.setAttribute('values','0');photoFilter.append(desaturate);defs.append(photoFilter);
        const silhouette=document.createElementNS(svg.namespaceURI,'g');
        for(const part of diagram.outline){const path=document.createElementNS(svg.namespaceURI,'path');path.setAttribute('d',part.d);silhouette.append(path);if(part.side==='LEFT'){const copy=path.cloneNode();copy.setAttribute('transform',mirror);silhouette.append(copy)}} svg.append(silhouette); silhouette.classList.add('s74-silhouette');
        const photo=document.createElementNS(svg.namespaceURI,'image'), vb=diagram.viewBox.split(/\s+/).map(Number); photo.setAttribute('href','musclemap-'+bodySex+'-'+view+'.webp');photo.setAttribute('x',vb[0]);photo.setAttribute('y',vb[1]);photo.setAttribute('width',vb[2]);photo.setAttribute('height',vb[3]);photo.setAttribute('preserveAspectRatio','none');photo.setAttribute('clip-path','url(#'+clip.id+')');photo.setAttribute('filter','url(#'+photoFilter.id+')');photo.setAttribute('aria-hidden','true');photo.classList.add('s74-body-photo');svg.append(photo);
        const anatomyLayer = document.createElementNS(svg.namespaceURI,'g'); anatomyLayer.classList.add('s73-anatomy-layer','s74-anatomy-layer'); svg.append(anatomyLayer);
        for (const [index, part] of diagram.muscles.entries()) {
          const id=mapping[part.group], g=groups.find(g=>g[0]===id), m=id?data.muscles[id]:null;
          const scores=m?m.lifts.map(k=>data.lifts.get(k)).filter(l=>l.comparable):[], score=scores.length?scores.reduce((n,l)=>n+l.score,0)/scores.length:null;
          const ratio = mode === 'load' ? recoveryRatio(m, data) : null;
          const fill=mode==='load'?recoveryColor(ratio):(score==null?'#354459':colors[tier(score)]);
          const gradientId = 's74-' + mode + '-' + view + '-' + index;
          if (mode === 'load' && ratio != null) {
            const gradient = document.createElementNS(svg.namespaceURI, 'linearGradient'); gradient.id = gradientId; gradient.setAttribute('x1','0'); gradient.setAttribute('y1','0'); gradient.setAttribute('x2','0'); gradient.setAttribute('y2','1');
            for (const [offset, color, opacity] of [['0%', '#ffffff', '.18'], ['38%', fill, '.94'], ['100%', '#071421', '.24']]) {
              const stop = document.createElementNS(svg.namespaceURI, 'stop'); stop.setAttribute('offset',offset); stop.setAttribute('stop-color',color); stop.setAttribute('stop-opacity',opacity); gradient.append(stop);
            } defs.append(gradient);
          }
          const group=document.createElementNS(svg.namespaceURI,'g');
          if(g){group.dataset.group=id;group.setAttribute('role','button');group.setAttribute('tabindex','0');group.setAttribute('aria-label',label(g) + (mode === 'load' ? ' · ' + recoveryLabel(ratio) : ''));group.onclick=()=>muscleView(g,data);group.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();muscleView(g,data)}};}
          const addPath=transform=>{const path=document.createElementNS(svg.namespaceURI,'path');path.setAttribute('d',part.d);path.setAttribute('fill',mode==='load'?(ratio==null?'rgba(40,55,72,.18)':'url(#'+gradientId+')'):fill);path.setAttribute('vector-effect','non-scaling-stroke');if(transform)path.setAttribute('transform',transform);if(mode==='load')path.dataset.status=ratio==null?'unknown':ratio<.34?'red':ratio<.72?'yellow':'green';group.append(path)};
          addPath(); if(part.side==='LEFT')addPath(mirror); anatomyLayer.append(group);
        }
        column.append(svg,node('figcaption',view==='front'?t('Framsida','Front'):t('Baksida','Back')));pair.append(column);
      }
      panel.append(pair,node('p',t('Tryck på en muskel för detaljer.','Tap a muscle for details.'),'s67-hint'));
      const legend=node('div',null,'s67-legend');
      const items=mode==='load'?[[t('Inte redo*','Not ready*'),recoveryStops[0]],[t('På väg*','Getting there*'),recoveryStops[1]],[t('Redo*','Ready*'),recoveryStops[2]],[t('Inget underlag','No data'),'#34465d']]:ranks().map((r,i)=>[r,colors[i]]).concat([[t('Inget underlag','No data'),'#354459']]);
      for(const [text,color] of items){const chip=node('span',text);chip.style.borderColor=color;legend.append(chip);}panel.append(legend);
      return panel;
    }
    function strength() {
      const data = snapshot(), body = dialog(t('Din styrkeutveckling', 'Your strength progress'));
      const eligible = [...data.lifts.values()].filter(l => l.comparable), average = overall(data);
      const hero = node('div', null, 's63-hero'); hero.append(node('span', t('Bästa PR-förbättring', 'Best PR improvement')), node('b', average == null ? '—' : fmt(average)), node('p', average == null ? t('Två träningsdagar med samma övning behövs.', 'Two training days with the same lift are needed.') : t('Start = 100 · bästa PR-utvecklingen bland ', 'Baseline = 100 · best PR progress across ') + eligible.length + t(' övningar', ' lifts'))); body.append(hero);
      body.append(bodyMap(data,'strength'));
      const map = node('div', null, 's63-map'); map.setAttribute('aria-label', t('Muskelpoäng', 'Muscle scores'));
      for (const [heading, ids] of [[t('Framsida', 'Front'), ['shoulders', 'chest', 'biceps', 'core', 'quads']], [t('Baksida', 'Back'), ['back', 'triceps', 'glutes', 'hamstrings', 'calves']]]) {
        const column = node('section'); column.append(node('h3', heading));
        for (const id of ids) {
          const g = groups.find(g => g[0] === id), m = data.muscles[id], scores = m.lifts.map(k => data.lifts.get(k)).filter(l => l.comparable);
          const score = scores.length ? scores.reduce((n, l) => n + l.score, 0) / scores.length : null;
          const tile = button(label(g), () => muscleView(g, data), 's63-muscle'); tile.dataset.tier = score == null ? 'none' : tier(score); tile.append(node('b', score == null ? '—' : fmt(score))); column.append(tile);
        } map.append(column);
      } body.append(map, node('p', t('Schematisk karta · färger visar egen utveckling, inte medicinsk muskelstatus.', 'Schematic map · colours show personal progress, not medical muscle status.'), 's63-muted'));
      for (const lift of data.lifts.values()) body.append(button(lift.name + ' · ' + (lift.comparable ? fmt(lift.score) : t('Startvärde', 'Baseline')), () => liftView(lift), 's63-row'));
      if (!data.lifts.size) body.append(button(t('Till träningsloggen', 'Open workout log'), () => { close(); go('training'); }));
      method(body);
    }
    function renderRecovery() {
      const body = document.getElementById('recoveryContent'); if (!body) return;
      body.replaceChildren();
      const data = snapshot(), heading = document.querySelector('#recovery .nav-title h1'), subtitle = document.querySelector('#recovery .nav-title p');
      if (heading) heading.textContent = t('Återhämtningszon', 'Recovery Zone');
      if (subtitle) subtitle.textContent = t('Träningsbelastning per muskelgrupp', 'Training load by muscle group');
      const navTab = document.querySelector('.tab[data-tab="recovery"]'), language = state.appLanguage === 'auto' ? (navigator.language || 'en').slice(0, 2) : state.appLanguage;
      if (navTab?.lastChild?.nodeType === Node.TEXT_NODE) navTab.lastChild.nodeValue = ({ sv: 'Återhämtning', en: 'Recovery', es: 'Recuperación', de: 'Erholung' })[language] || 'Recovery';
      body.append(node('p', t('Färgerna är en uppskattning från din träningslogg och dagens dagsform – inte en mätning av faktisk återhämtning.', 'Colours are an estimate from your workout log and today’s check-in — not a measurement of actual recovery.'), 's63-muted'));
      body.append(bodyMap(data,'load'));
      const summary = node('div', null, 's66-zone-summary');
      for (const [title, count] of [[t('Nyligen tränade', 'Recently trained'), groups.filter(g => data.muscles[g[0]].last && Date.parse(data.today) - Date.parse(data.muscles[g[0]].last) < 2 * 86400000).length], [t('Med träningshistorik', 'With training history'), groups.filter(g => data.muscles[g[0]].last).length]]) {
        const card = node('section'); card.append(node('b', String(count)), node('span', title)); summary.append(card);
      } body.append(summary);
      const current = store.get(), checkin = (current.checkinHistory || []).filter(c => c.date === data.today).at(-1);
      body.append(node('p', checkin ? t('Dagens egen bedömning: ', 'Today’s self-report: ') + ({ great: t('Pigg', 'Great'), okay: t('Okej', 'Okay'), tired: t('Trött', 'Tired') }[checkin.readiness] || t('Ej angiven', 'Not entered')) : t('Ingen dagsform registrerad idag.', 'No readiness check-in today.')));
      body.append(button(t('Registrera dagsform', 'Log readiness'), () => window.openTool('checkin')));
      const list = node('details', null, 's72-muscle-list'), listSummary = node('summary');
      listSummary.append(node('span', t('Alla muskelgrupper', 'All muscle groups')), node('small', t('Visa status per muskel', 'View each muscle’s status')), node('span', '⌄', 's72-chevron'));
      list.append(listSummary);
      for (const g of groups) {
        const m = data.muscles[g[0]], ratio = recoveryRatio(m, data);
        const row = button('', () => muscleView(g, data), 's63-row s72-muscle-row'); row.dataset.load = ratio == null ? 'unknown' : ratio < .34 ? 'red' : ratio < .72 ? 'yellow' : 'green';
        row.append(node('b', label(g)), node('span', recoveryLabel(ratio)), node('small', m.last ? t('Senast tränad ', 'Last trained ') + m.last + ' · ' + m.sets + ' ' + t('set / 7 dagar', 'sets / 7 days') : t('Ingen logg', 'No log')));
        const line = node('span', null, 's66-zone-line'); if (ratio != null) line.style.background = recoveryColor(ratio); row.append(line); list.append(row);
      }
      body.append(list);
      body.append(node('p', t('* Färgen går gradvis från rött till grönt under tre dagar efter loggad träning. En trött dagsform håller kvar en försiktigare färg. Det är en visuell tumregel, inte ett test av muskelåterhämtning eller en skadeprognos. Känn efter själv innan du tränar.', '* Colour shifts gradually from red to green over three days after logged training. A tired check-in keeps a more cautious colour. This is a visual rule of thumb, not a muscle recovery test or injury prediction. Judge how you feel before training.'), 's63-muted'));
    }
    function recovery() { window.go('recovery'); }
    function friends() {
      const body = dialog(t('Vänner & träningsbilder', 'Friends & workout photos'));
      body.append(node('p', t('Dela ett avslutat pass med en bild, eller öppna dina vänverktyg.', 'Share a completed workout with a photo, or open your friend tools.')));
      body.append(button(t('Ta eller dela träningsbild', 'Take or share workout photo'), pictures));
      body.append(button(t('Vänner & leaderboard · lokal testvy', 'Friends & leaderboard · local preview'), () => { close(); (window.openFriendsV24 || window.openFriends)?.(); }));
      body.append(node('h3',t('Dina senaste pass','Your recent workouts')));
      const data=snapshot();
      if(!data.logs.length)body.append(node('p',t('Dina passkort visas här efter första avslutade passet.','Your workout cards appear after your first completed workout.')));
      for(const w of data.logs.slice(-5).reverse()){
        const card=node('article',null,'s67-feed-card'), sets=(w.exercises||[]).flatMap(e=>e.sets||[]).filter(s=>Boolean(s.completed??s.done)&&Number(s.reps)>0);
        card.append(node('span',(store.get().name||t('Du','You'))+' · '+w.date,'s63-muted'),node('h3',w.name||t('Träningspass','Workout')),node('p',fmt(sets.reduce((n,s)=>n+(Number(s.kg)||0)*Number(s.reps),0))+' kg · '+sets.reduce((n,s)=>n+Number(s.reps),0)+' reps · '+sets.length+' set'),button(t('Skapa bildkort','Create photo card'),()=>pictures(data.logs.indexOf(w))));body.append(card);
      }
      body.append(node('p', t('Vänprofiler och leaderboard är lokala testfunktioner. Bilder publiceras inte automatiskt till andra användare.', 'Friend profiles and the leaderboard are local test features. Photos are not automatically posted to other users.'), 's63-muted'));
    }
    function pictures(selectedIndex) {
      const body = dialog(t('Träningsbild till vänner', 'Workout photo for friends')), data = snapshot();
      body.append(node('p', t('Lokal förhandsvisning. Ingen bild publiceras till andra profiler. Bilden försvinner när du stänger denna vy; spara den via delning eller nedladdning.', 'Local preview. Nothing is posted to other profiles. The photo disappears when you close this view; save it by sharing or downloading.'), 's63-muted'));
      const select = node('select'); select.setAttribute('aria-label', t('Välj genomfört pass', 'Choose a completed workout'));
      for (const [i, w] of data.logs.entries()) { const o = node('option', w.date + ' · ' + (w.name || t('Träningspass', 'Workout'))); o.value = i; select.append(o); }
      if (!data.logs.length) { body.append(node('p', t('Genomför ett pass först för att koppla en bild till det.', 'Complete a workout first to attach a photo.'))); return; }
      select.value = Number.isInteger(selectedIndex)?selectedIndex:data.logs.length - 1; body.append(select);
      const card = node('article', null, 's63-photo-card'), title = node('h3'), stats = node('p'), image = node('img'); image.hidden = true; image.alt = t('Din träningsbild', 'Your workout photo'); card.append(title, stats, image); body.append(card);
      function update() { const w = data.logs[Number(select.value)]; title.textContent = w.name || t('Träningspass', 'Workout'); const sets = (w.exercises || []).flatMap(e => e.sets || []).filter(s => s.completed !== false && s.done !== false && Number(s.reps) > 0); stats.textContent = w.date + ' · ' + sets.length + ' set · ' + fmt(sets.reduce((n, s) => n + (Number(s.kg) || 0) * Number(s.reps), 0)) + ' kg ' + t('volym', 'volume'); }
      select.onchange = update; update();
      const status = node('p'); status.setAttribute('role', 'status');
      const gallery = node('input'), camera = node('input'); for (const i of [gallery, camera]) { i.type = 'file'; i.accept = 'image/*'; i.hidden = true; i.onchange = () => {
        const file = i.files[0]; if (!file) return; if (!file.type.startsWith('image/') || file.size > 15000000) { status.textContent = t('Välj en bild under 15 MB.', 'Choose an image under 15 MB.'); return; }
        if (draft?.url) URL.revokeObjectURL(draft.url); draft = { file, url: URL.createObjectURL(file) }; image.src = draft.url; image.hidden = false; status.textContent = t('Privat bild — välj själv om du vill dela.', 'Private photo — choose whether to share.'); i.value = '';
      }; } camera.setAttribute('capture', 'environment');
      body.append(button(t('Ta bild', 'Take photo'), () => camera.click()), button(t('Ladda upp bild', 'Upload photo'), () => gallery.click()), gallery, camera);
      body.append(button(t('Dela bild och pass', 'Share photo and workout'), async () => {
        if (!draft) { status.textContent = t('Välj en bild först.', 'Choose a photo first.'); return; }
        const payload = { files: [draft.file], title: title.textContent, text: title.textContent + '\n' + stats.textContent };
        try { if (navigator.canShare?.({ files: payload.files })) await navigator.share(payload); else { const a = node('a'); a.href = draft.url; a.download = draft.file.name; a.click(); status.textContent = t('Bilden laddas ner. Passinformationen visas ovan och kan kopieras.', 'The photo is downloaded. Workout details above can be copied.'); } } catch (e) { status.textContent = e.name === 'AbortError' ? t('Delningen avbröts.', 'Sharing cancelled.') : t('Kunde inte dela bilden. Försök igen.', 'Could not share the photo. Retry.'); }
      }), status);
    }
    function adapt() {
      document.querySelectorAll('.s63-launch').forEach(n => n.remove());
      const isPerformance = (state.experienceMode || state.experience || 'performance') === 'performance';
      const recoveryTab = document.querySelector('.tab[data-tab="recovery"]');
      if (recoveryTab) recoveryTab.style.display = isPerformance ? '' : 'none';
      if (!isPerformance) return;
      for (const id of ['training', 'progress']) {
        const screen = document.getElementById(id); if (!screen?.classList.contains('active')) continue;
        const panel = node('section', null, 's63-launch');
        const score = overall(snapshot());
        const scoreCard = button('', strength, 's66-score'); scoreCard.append(node('span', t('Styrkepoäng · egen PR-utveckling', 'Strength score · personal PR progress')), node('b', score == null ? '—' : fmt(score)), node('small', score == null ? t('Logga samma övning på två dagar', 'Log the same lift on two days') : t('Start 100 · inte en jämförelse med andra', 'Baseline 100 · not a comparison with others'))); panel.append(scoreCard);
        const controls = node('div', null, 's63-launch-grid'); controls.append(button(t('Styrka & muskler', 'Strength & muscles'), strength), button(t('Träningsbilder', 'Workout photos'), pictures), button(t('Vänner', 'Friends'), friends)); panel.append(controls);
        (screen.querySelector('.nav-title') || screen.firstElementChild)?.after(panel);
      }
    }
  window.EvolvNavigation?.onBefore(id=>{close();return id==='recovery'&&(state.experienceMode||state.experience||'performance')!=='performance'?'dashboard':id});
  window.EvolvNavigation?.onAfter(id=>{if(id==='recovery')renderRecovery();adapt()});
    queueMicrotask(()=>window.EvolvV138?.installWrappers?.());
    store.subscribe((_next, reason) => { if (document.getElementById('recovery')?.classList.contains('active') && /checkin|training|workout/i.test(String(reason || ''))) renderRecovery(); });
    const styles = node('style'); styles.textContent = `
      .s67-body-panel{background:radial-gradient(ellipse at 50% 30%,#182b43,#0b1220 75%);border:1px solid #33445f;border-radius:22px;padding:18px;margin:18px 0;color:#f1f6ff}.s67-body-panel h3{color:#f1f6ff!important;margin:0 0 12px}.s67-bodies{display:grid;grid-template-columns:1fr 1fr;gap:18px}.s67-bodies figure{margin:0;text-align:center}.s67-bodies svg{display:block;width:100%;height:auto;max-height:370px;filter:drop-shadow(0 8px 18px #0007)}.s67-bodies polygon{stroke:#c3d9e7;stroke-width:5;stroke-linejoin:round;transition:fill .2s}.s67-bodies g[role=button]{cursor:pointer}.s67-bodies g[role=button]:hover polygon,.s67-bodies g[role=button]:focus-visible polygon{stroke:#fff;stroke-width:13;filter:brightness(1.25)}.s67-bodies figcaption,.s67-hint{font-size:14px;color:#b7c9df}.s67-legend{display:flex;flex-wrap:wrap;gap:7px}.s67-legend span{font-size:14px;border:1px solid;border-radius:99px;padding:6px 9px}.s67-feed-card{padding:18px;border:1px solid var(--line);border-radius:18px;margin:14px 0;background:var(--raised)}.s67-feed-card h3{margin:8px 0}.s63-photo-card img{max-height:470px}
      .s63-launch{padding:16px;margin:14px 0;border:1px solid var(--line);border-radius:18px;background:var(--surface)}
      .s63-launch-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:10px 0}
      .s72-body-switch{display:grid;grid-template-columns:1fr 1fr;gap:6px;padding:5px;margin:0 0 12px;background:#111d30;border:1px solid #344962;border-radius:14px}.s72-body-switch button{min-height:44px;border:0;border-radius:10px;background:transparent;color:#b9cbe2;font:inherit;font-size:14px;font-weight:700;cursor:pointer}.s72-body-switch button[aria-pressed=true]{background:#31506f;color:#fff;box-shadow:0 3px 10px #0004}
      .s72-recovery-bodies{display:block}.s72-recovery-bodies figure{margin:auto;width:100%;max-width:345px}.s72-recovery-bodies figure[hidden]{display:none!important}.s72-recovery-bodies svg{width:100%;max-height:590px;filter:drop-shadow(0 10px 26px #0009)}.s72-recovery-bodies polygon{stroke:#a9c2d1;stroke-opacity:.56;stroke-width:3;transition:fill .7s ease,filter .3s ease}.s72-recovery-bodies g[role=button]:hover polygon,.s72-recovery-bodies g[role=button]:focus-visible polygon{stroke:#fff;stroke-width:8;filter:brightness(1.24)}
      .s72-muscle-list{margin:20px 0;border:1px solid var(--line);border-radius:18px;background:var(--surface);padding:0 14px}.s72-muscle-list summary{list-style:none;display:grid;grid-template-columns:1fr 28px;align-items:center;gap:2px;min-height:70px;cursor:pointer;font-size:16px;font-weight:800}.s72-muscle-list summary::-webkit-details-marker{display:none}.s72-muscle-list summary small{grid-column:1;color:var(--muted);font-size:13px;font-weight:500}.s72-chevron{grid-column:2;grid-row:1 / span 2;font-size:25px;text-align:center;transition:transform .2s ease}.s72-muscle-list[open] .s72-chevron{transform:rotate(180deg)}.s72-muscle-list[open]{padding-bottom:12px}.s72-muscle-row{background:var(--raised);border-left:4px solid #34465d}.s72-muscle-row[data-load=red]{border-left-color:#e76169}.s72-muscle-row[data-load=yellow]{border-left-color:#f1c45b}.s72-muscle-row[data-load=green]{border-left-color:#55c995}.s72-muscle-list :focus-visible,.s72-body-switch :focus-visible{outline:3px solid var(--blue);outline-offset:2px}
      .s74-silhouette path{fill:#172230;stroke:#8ca1b5;stroke-width:2;stroke-opacity:.28}.s74-body-photo{opacity:.54}.s74-anatomy-layer>g path{stroke:#07101b;stroke-width:1.35;stroke-opacity:.76;stroke-linejoin:round;transition:fill .45s ease,stroke .2s ease,filter .2s ease}.s74-anatomy-layer>g:hover path,.s74-anatomy-layer>g:focus path{stroke:#fff;stroke-width:2.4;stroke-opacity:.9;filter:brightness(1.16) drop-shadow(0 0 5px rgba(255,255,255,.28))}.s74-anatomy-layer>g:focus{outline:none}.s72-recovery-bodies figure{background:radial-gradient(circle at 50% 42%,rgba(72,113,147,.17),transparent 56%);border-radius:20px;padding:10px 6px}.s72-recovery-bodies svg{shape-rendering:geometricPrecision}
      .tabs .tab{min-width:0;flex:1;padding-inline:2px}.tabs .tab span{font-size:21px}body[data-experience=balanced] .tabs .tab[data-tab=recovery],body[data-experience=simple] .tabs .tab[data-tab=recovery]{display:none!important}
      #recovery{padding-bottom:110px}#recoveryContent{padding:0 0 24px}#recoveryContent>.s63-button{width:100%;margin-top:12px}#recoveryContent>.s63-row{background:var(--surface)}#recoveryContent .s67-body-panel{margin-top:16px}
      .s66-score{display:block;width:100%;font:inherit;text-align:left;color:var(--text);background:var(--surface);border:1px solid var(--line);border-radius:16px;padding:16px;margin-top:12px;cursor:pointer}.s66-score span,.s66-score small{display:block;font-size:14px}.s66-score b{display:block;font-size:32px;margin:6px 0}.s66-score small{color:var(--muted)}.s66-score:focus-visible{outline:3px solid var(--blue)}
      .s66-zone-summary{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:18px 0}.s66-zone-summary section{padding:16px;border:1px solid var(--line);border-radius:16px;background:var(--raised)}.s66-zone-summary b{display:block;font-size:32px}.s66-zone-summary span{font-size:14px;color:var(--muted)}.s66-zone-line{width:100%;height:6px;border-radius:99px;background:var(--line)}[data-load='recent'] .s66-zone-line{background:#eeb947}[data-load='older'] .s66-zone-line{background:#55b5e8}
      .s63-button,.s63-row,.s63-muscle{font:inherit;min-height:44px;border:1px solid var(--line);border-radius:12px;background:var(--raised);color:var(--text);padding:12px;cursor:pointer;touch-action:manipulation}
      .s63-launch a{font-size:14px;color:var(--blue)}.s63-muted{color:var(--muted);font-size:14px!important;line-height:1.6}
      .s63-overlay{position:fixed;inset:0;z-index:250;display:grid;place-items:center;padding:12px;background:#000a;backdrop-filter:blur(9px)}
      .s63-dialog{background:var(--bg);color:var(--text);border:1px solid var(--line);border-radius:24px;padding:20px;width:min(520px,100%);max-height:90dvh;overflow:auto;font-size:16px}
      .s63-dialog header{display:flex;align-items:center;justify-content:space-between;gap:12px}.s63-dialog h2{font-size:22px!important;line-height:1.3}.s63-dialog h3{font-size:16px!important}.s63-dialog p{line-height:1.6;margin:12px 0}
      .s63-hero{padding:24px;border-radius:20px;background:linear-gradient(135deg,var(--raised),var(--surface));border:1px solid var(--line);margin:18px 0}.s63-hero> b{display:block;font-size:48px;letter-spacing:-.05em;color:var(--text)}
      .s63-map{display:grid;grid-template-columns:1fr 1fr;gap:14px}.s63-muscle{width:100%;display:flex;justify-content:space-between;gap:6px;margin-bottom:8px;font-size:14px;border-left:4px solid #778195}
      .s63-muscle[data-tier='0']{border-left-color:#55b5e8}.s63-muscle[data-tier='1']{border-left-color:#4dcc9b}.s63-muscle[data-tier='2']{border-left-color:#eeb947}.s63-muscle[data-tier='3']{border-left-color:#ab8af1}.s63-muscle[data-tier='4']{border-left-color:#ee8fb4}
      .s63-row{width:100%;display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px;margin:8px 0;text-align:left}.s63-row small{width:100%;font-size:14px;color:var(--muted)}.s63-row[data-load='recent']{border-left:4px solid #eeb947}.s63-row[data-load='older']{border-left:4px solid #55b5e8}
      .s63-emblem{margin:20px auto 12px;width:80px;height:80px;display:grid;place-items:center;border:2px solid var(--blue);border-radius:24px;color:var(--text);background:var(--raised);font-size:36px;font-weight:800;transform:rotate(-5deg)}.s63-rank,.s63-big{text-align:center}.s63-big{font-size:42px!important;font-weight:800}.s63-rank{font-weight:700;color:var(--text)}
      .s63-level{display:flex;justify-content:space-between;gap:10px;padding:16px 0;border-bottom:1px solid var(--line);color:var(--muted)}.s63-level[data-unlocked='true']{color:var(--text)}.s63-dialog progress{width:100%;height:10px;accent-color:var(--blue)}
      .s63-dialog details{padding:14px 0;font-size:14px}.s63-dialog summary{cursor:pointer;min-height:44px;display:flex;align-items:center}.s63-dialog select{width:100%;min-height:44px;background:var(--raised);color:var(--text);font-size:16px;border:1px solid var(--line);padding:10px;border-radius:10px;margin:10px 0}
      .s63-photo-card{padding:16px;border:1px solid var(--line);border-radius:18px;margin:12px 0}.s63-photo-card img{width:100%;max-height:400px;object-fit:cover;border-radius:12px}.s63-dialog>button{margin:6px 6px 6px 0}.s63-dialog [hidden]{display:none!important}.s63-dialog :focus-visible,.s63-launch :focus-visible{outline:3px solid var(--blue);outline-offset:3px}
      .s64-trophy{display:block;width:120px;height:120px;flex-shrink:0;border-radius:14px;background-image:url('evolv-trophies-v64.png');background-size:300% 200%;background-repeat:no-repeat}
      .s64-trophy[data-level='0']{background-position:0 0}.s64-trophy[data-level='1']{background-position:50% 0}.s64-trophy[data-level='2']{background-position:100% 0}.s64-trophy[data-level='3']{background-position:0 100%}.s64-trophy[data-level='4']{background-position:50% 100%}
      .s64-trophy[data-locked='true']{filter:grayscale(1);opacity:.35}.s64-award-card{display:block;width:100%;padding:16px;border:1px solid var(--line);border-radius:20px;background:var(--raised);color:var(--text);font:inherit;text-align:left;cursor:pointer}
      .s64-pair{display:flex;align-items:center;justify-content:space-around;gap:12px}.s64-current,.s64-next{display:flex;flex-direction:column;align-items:center;text-align:center;gap:6px}.s64-current b{font-size:16px}.s64-next .s64-trophy{width:85px;height:85px}.s64-next>span:last-child{font-size:14px;color:var(--muted)}
      .s64-award-card progress,.s64-dock progress{display:block;width:100%;height:9px;accent-color:var(--blue);border-radius:99px;margin-top:14px}.s64-progress-label{display:block;font-size:14px;color:var(--muted);margin-top:8px}
      .s64-award-card progress,.s64-dock progress{appearance:none;-webkit-appearance:none;border:0;background:var(--line);overflow:hidden}.s64-award-card progress::-webkit-progress-bar,.s64-dock progress::-webkit-progress-bar{background:var(--line);border-radius:99px}.s64-award-card progress::-webkit-progress-value,.s64-dock progress::-webkit-progress-value{background:linear-gradient(90deg,var(--blue),#8dc9ff);border-radius:99px}.s64-award-card progress::-moz-progress-bar,.s64-dock progress::-moz-progress-bar{background:var(--blue);border-radius:99px}
      .s64-dock{position:fixed;z-index:80;bottom:calc(82px + env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);width:min(480px,calc(100% - 24px));display:flex;align-items:center;gap:12px;padding:8px 14px;border:1px solid var(--line);border-radius:18px;background:var(--surface);color:var(--text);box-shadow:0 8px 30px #0005;font:inherit;text-align:left;cursor:pointer}.s64-dock .s64-trophy{width:64px;height:64px}.s64-dock-copy{flex:1;min-width:0}.s64-dock-copy b,.s64-dock-copy>span{display:block;font-size:14px}.s64-dock-copy>span{color:var(--muted);margin-top:4px}.s64-dock progress{margin-top:6px}
      body.s64-progress-visible #training,body.s64-progress-visible #progress{padding-bottom:230px!important}.s63-level .s64-trophy{width:54px;height:54px}.s63-level{align-items:center}.s63-level>span:not(.s64-trophy){flex:1}.s63-level>b{font-size:14px}.s64-detail-award{position:sticky;top:-20px;z-index:2;box-shadow:0 6px 15px #0003}.s64-award-card:focus-visible,.s64-dock:focus-visible{outline:3px solid var(--blue);outline-offset:3px}
      @media(max-width:400px){.s63-dialog{padding:16px}.s63-muscle{display:block;text-align:left}.s63-muscle b{display:block;margin-top:4px}}
    `; document.head.append(styles);
    window.EvolvStrengthTest = { snapshot, strength, recovery, pictures, friends, close, adapt, progressState };
    adapt();
  }
})();
