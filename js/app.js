/* Interface wiring: test lifecycle, input, views, settings and shortcuts. */
(function () {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const all = (selector) => document.querySelectorAll(selector);
  const MODES = {
    t15: { label: '15 seconds', seconds: 15 },
    t30: { label: '30 seconds', seconds: 30 },
    t60: { label: '60 seconds', seconds: 60 },
    t120: { label: '120 seconds', seconds: 120 },
    w25: { label: '25 words', words: 25 },
    w50: { label: '50 words', words: 50 },
    w100: { label: '100 words', words: 100 },
    quote: { label: 'Quote', about: 'Two original lines written for ECHOTYPE.' },
    accuracy: { label: 'Accuracy', words: 40, strict: true, about: 'The cursor waits until you press the right key.' },
    sprint: { label: 'Sprint', words: 10, about: 'Ten words, flat out.' },
    endurance: { label: 'Endurance', seconds: 300, about: 'Five minutes without stopping.' },
    adaptive: { label: 'Adaptive', about: 'Difficulty follows your results.' },
    daily: { label: 'Daily challenge' },
    custom: { label: 'Custom text', about: 'Your own passage. It does not set records.' },
    'drill-weak': { label: 'Drill: weak keys' },
    'drill-common': { label: 'Drill: common words' },
    'drill-code': { label: 'Drill: programming' },
    'drill-numbers': { label: 'Drill: numbers' },
    'drill-capitals': { label: 'Drill: capitals' },
    'drill-punctuation': { label: 'Drill: punctuation' }
  };
  const LABELS = Object.fromEntries(Object.entries(MODES).map(([k, v]) => [k, v.label]));
  const VIEWS = ['studio', 'results', 'practice', 'stats', 'progress', 'settings'];
  const TRACE_MAX = 80;

  const input = $('input'), flow = $('flow'), caret = $('caret'), stage = $('stage'), trace = $('trace');
  let prefs = Store.prefs();
  let mode = prefs.mode === 'custom' && prefs.custom.length < 10 ? 't30' : prefs.mode;

  let engine, initial, board, spans = [], lastWord = null, timer = 0, typingTimer = 0, lastKey = 0, tabArmed = 0, view = 'studio';
  let lineHeight = 50, recommendation = 'drill-common', pendingImport = null, quoteBefore = '', testDay = '';

  const announce = (text) => { $('announcer').textContent = text; };

  /* ---------- Text, caret and keyboard guide ---------- */

  function appendText(from) {
    const fragment = document.createDocumentFragment();
    for (let i = from; i < engine.text.length; i++) {
      if (!lastWord || (i > 0 && engine.text[i - 1] === ' ')) {
        lastWord = document.createElement('span');
        lastWord.className = 'word';
        fragment.append(lastWord);
      }
      const s = document.createElement('span');
      s.className = 'ch';
      s.textContent = engine.text[i];
      spans.push(s);
      lastWord.append(s);
    }
    flow.append(fragment);
    $('targetText').textContent = engine.text;
  }

  function placeCaret() {
    const i = engine.typed.length;
    board.expect(engine.state === 'finished' ? '' : engine.text[i]);
    const span = spans[Math.min(i, spans.length - 1)];
    const rect = span && span.getClientRects()[0];
    if (!rect) return;
    const base = flow.getBoundingClientRect();
    lineHeight = parseFloat(getComputedStyle(flow).lineHeight) || lineHeight;
    const line = Math.max(0, Math.floor((rect.top + rect.height / 2 - base.top) / lineHeight));
    const x = (i >= spans.length ? rect.right : rect.left) - base.left;
    caret.style.width = prefs.caret === 'line' ? '' : `${Math.max(8, rect.width)}px`;
    const offset = prefs.caret === 'underline' ? lineHeight * 0.82 : (lineHeight - caret.offsetHeight) / 2;
    caret.style.transform = `translate(${x}px, ${line * lineHeight + offset}px)`;
    flow.style.transform = `translateY(${-Math.max(0, line - 1) * lineHeight}px)`;
  }

  /* ---------- Live readout ---------- */

  function setText(id, value) {
    const node = $(id);
    const text = String(value);
    if (node.textContent !== text) node.textContent = text;
  }

  function updateReadout() {
    const m = engine.metrics();
    const limit = engine.duration;
    setText('liveWpm', Math.round(m.wpm));
    setText('liveRaw', Math.round(m.raw));
    setText('liveAcc', `${Math.floor(m.accuracy)}%`);
    setText('liveCons', m.consistency === null ? '—' : `${Math.round(m.consistency)}%`);
    setText('liveCorrect', m.correct);
    setText('liveWrong', engine.strict ? engine.errors : m.incorrect);
    setText('liveTime', limit ? Math.ceil((limit - m.ms) / 1000) : Math.floor(m.ms / 1000));
    setText('timeLabel', limit ? 'Seconds left' : 'Seconds elapsed');
    const done = limit ? m.ms / limit : engine.typed.length / engine.text.length;
    $('testProgress').firstElementChild.style.transform = `scaleX(${done})`;
    const pct = String(Math.round(done * 100));
    if ($('testProgress').getAttribute('aria-valuenow') !== pct) $('testProgress').setAttribute('aria-valuenow', pct);
  }

  function updateControls() {
    const s = engine.state;
    $('pauseBtn').disabled = s === 'ready' || s === 'finished';
    $('pauseBtn').textContent = s === 'paused' ? 'Resume' : 'Pause';
    $('resumeOverlay').hidden = s !== 'paused';
  }

  /* The clock only runs while a test is running. */
  function runClock() {
    clearInterval(timer);
    timer = setInterval(() => {
      if (engine.tick()) return complete();
      updateReadout();
    }, 100);
  }

  /* ---------- Test lifecycle ---------- */

  function options() {
    const data = Store.load();
    const report = Analysis.analyze(data);
    const weak = report.keys.length || report.pairs.length ? report : { keys: report.slowKeys, pairs: report.slowPairs };
    testDay = Content.dateKey();
    return {
      source: prefs.source, custom: prefs.custom, difficulty: prefs.difficulty, date: testDay,
      level: data.level, weak: weak.keys.map((k) => k.key), previous: quoteBefore,
      profile: { keys: weak.keys.map((k) => k.key), pairs: weak.pairs.map((k) => k.key) }
    };
  }

  function describe() {
    const spec = MODES[mode];
    let text = spec.about || '';
    if (mode === 'daily') {
      const challenge = Content.daily(testDay);
      text = `${challenge.name}: finish with ${challenge.goal}% accuracy or better.`;
    } else if (mode === 'adaptive') text = `Adaptive level ${Store.load().level} of 5. Clean runs raise it; under 90% accuracy lowers it.`;
    else if (mode.startsWith('drill-')) text = `${spec.label} · ${['', 'easy', 'medium', 'hard'][prefs.difficulty]}`;
    $('modeNote').textContent = text;
  }

  function load(sameText) {
    clearInterval(timer);
    const spec = MODES[mode];
    if (!sameText || !initial) {
      initial = Object.assign({ queue: [], day: null }, Content.build(mode, spec, options()));
      initial.day = testDay;
      if (mode === 'quote') quoteBefore = initial.text;
    } else testDay = initial.day;
    // Retry replays the same words, including any added during a timed test.
    let used = 0;
    const test = initial;
    const more = test.more && (() => {
      if (used === test.queue.length) test.queue.push(test.more());
      return test.queue[used++];
    });
    engine = new Engine.TypingEngine({ text: test.text, more, duration: spec.seconds, strict: Boolean(spec.strict) });
    input.value = '';
    spans = [];
    lastWord = null;
    flow.querySelectorAll('.word').forEach((n) => n.remove());
    flow.style.transform = '';
    appendText(0);
    $('textWindow').classList.toggle('swap');
    trace.textContent = '';
    lastKey = 0;
    describe();
    markModes();
    updateReadout();
    updateControls();
    placeCaret();
  }

  function restart(sameText) {
    show('studio');
    load(sameText);
    input.focus({ preventScroll: true });
  }

  function start() {
    engine.start();
    runClock();
    updateControls();
    input.focus();
  }

  function pause() {
    if (engine.state !== 'running') return;
    engine.pause();
    if (engine.state === 'finished') return complete();
    clearInterval(timer);
    updateReadout();
    updateControls();
    announce('Test paused.');
  }

  function resume() {
    if (engine.state !== 'paused') return;
    engine.resume();
    runClock();
    updateControls();
    input.focus();
    announce('Test resumed.');
  }

  function complete() {
    clearInterval(timer);
    updateReadout();
    updateControls();
    input.blur();
    const result = engine.result();
    const now = Date.now();
    const outcome = Store.apply(Store.load(), mode, result, now);
    const data = outcome.data;
    let rewards = null;
    if (outcome.saved) {
      const challenge = mode === 'daily' ? Content.daily(testDay) : null;
      rewards = Progression.reward(data, outcome.entry, {
        dailyKey: challenge && testDay, goal: challenge ? challenge.goal : 0, today: Content.dateKey()
      });
      if (mode === 'adaptive') data.level = Analysis.nextLevel(data.level, result);
      Store.save(data);
    }
    $('storageWarning').hidden = Store.available;
    const next = Analysis.analyze(data).recommendations[0];
    recommendation = next.mode;
    show('results');
    const source = /^[tw]\d/.test(mode) ? ` · ${prefs.source === 'words' ? 'Word bank' : 'Passages'}` : '';
    announce(Results.show({ label: LABELS[mode] + source, result, outcome, rewards, mode, data, next, minimum: Store.MIN_KEYSTROKES }));
    $('resultsTitle').focus();
  }

  /* ---------- Views and modes ---------- */

  function show(name) {
    if (name !== 'studio') pause();
    view = name;
    VIEWS.forEach((id) => { $(id).hidden = id !== name; });
    const tab = name === 'results' ? 'studio' : name;
    all('.tab').forEach((t) => {
      if (t.dataset.view === tab) t.setAttribute('aria-current', 'page');
      else t.removeAttribute('aria-current');
    });
    window.scrollTo(0, 0);
  }

  function navigate(name) {
    if (name === 'studio') {
      if (engine.state === 'finished') restart(false);
      else { show('studio'); placeCaret(); }
      return;
    }
    if (document.body.classList.contains('focus-mode')) setFocusMode(false);
    show(name);
    if (name === 'stats') Statistics.render(Store.load(), LABELS, prefs.layout);
    if (name === 'practice') Practice.renderPractice(Store.load(), prefs.difficulty);
    if (name === 'progress') Practice.renderProgress(Store.load());
    if (name === 'settings') fillSettings();
    const heading = $(name).querySelector('h2');
    heading.focus();
  }

  function markModes() {
    all('[data-mode]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)));
    const usesSource = /^[tw]\d/.test(mode) || mode === 'sprint' || mode === 'endurance' || mode === 'accuracy';
    all('[data-source]').forEach((b) => {
      b.setAttribute('aria-pressed', String(b.dataset.source === prefs.source && usesSource));
      b.disabled = !usesSource;
    });
  }

  function savePrefs(patch) {
    Store.savePrefs(patch);
    prefs = Object.assign(prefs, patch);
  }

  function choose(nextMode) {
    if (nextMode === 'custom' && prefs.custom.length < 10) return openCustom();
    mode = nextMode;
    // Drills are started from the practice studio and are not remembered as the default.
    if (!mode.startsWith('drill-')) savePrefs({ mode });
    restart(false);
  }

  function setFocusMode(on) {
    document.body.classList.toggle('focus-mode', on);
    $('exitFocus').hidden = !on;
    $('focusBtn').setAttribute('aria-pressed', String(on));
    if (on && view !== 'studio') show('studio');
    if (view === 'studio') input.focus();
    placeCaret();
    announce(on ? 'Focus mode on. Press Escape to exit.' : 'Focus mode off.');
  }

  function openCustom() {
    pause();
    $('customText').value = prefs.custom;
    $('customError').textContent = '';
    $('customDialog').returnValue = '';
    $('customDialog').showModal();
  }

  /* ---------- Settings ---------- */

  function applySettings() {
    const html = document.documentElement;
    html.dataset.size = prefs.fontSize;
    html.dataset.font = prefs.font;
    html.dataset.caret = prefs.caret;
    html.classList.toggle('reduce-motion', prefs.motion === 'reduce');
    $('keyboardWrap').hidden = !prefs.keyboard;
    $('keyboardBtn').setAttribute('aria-pressed', String(prefs.keyboard));
    $('heatBtn').setAttribute('aria-pressed', String(prefs.heat));
    board = Keyboard.create($('keyboard'), prefs.layout);
    board.heat(prefs.heat ? Store.load().keys : null);
  }

  function fillSettings() {
    all('[data-setting]').forEach((field) => {
      const value = prefs[field.dataset.setting];
      if (field.type === 'checkbox') field.checked = value;
      else field.value = value;
    });
    $('dataNote').textContent = '';
  }

  function changeSettings(patch) {
    savePrefs(patch);
    applySettings();
    placeCaret();
  }

  function exportData() {
    const blob = new Blob([Store.exportText(Store.load(), prefs)], { type: 'application/json' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `echotype-statistics-${Content.dateKey()}.json`;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    $('dataNote').textContent = 'Export downloaded.';
  }

  async function importData(file) {
    try {
      if (!file) return;
      if (file.size > 3e6) throw new Error('That file is too large to be an ECHOTYPE export.');
      pendingImport = Store.parseImport(await file.text());
      $('importText').textContent = `This file holds ${pendingImport.data.totals.tests} completed tests and ${pendingImport.data.totals.xp} XP. Importing replaces your current statistics and settings.`;
      $('importDialog').returnValue = '';
      $('importDialog').showModal();
    } catch (error) {
      $('dataNote').textContent = error.message;
    } finally {
      $('importFile').value = '';
    }
  }

  /* Reloads in-memory state after statistics are replaced or cleared. */
  function refresh() {
    prefs = Store.prefs();
    mode = prefs.mode === 'custom' && prefs.custom.length < 10 ? 't30' : prefs.mode;
    applySettings();
    initial = null;
    load(false);
    fillSettings();
  }

  /* ---------- Typing input ---------- */

  function pushTrace(bad) {
    const now = performance.now();
    const gap = lastKey ? Math.min(now - lastKey, 600) : 200;
    lastKey = now;
    const bar = document.createElement('i');
    bar.style.height = `${Math.round(30 - (gap / 600) * 24)}px`;
    if (bad) bar.className = 'bad';
    trace.append(bar);
    if (trace.children.length > TRACE_MAX) trace.firstChild.remove();
  }

  function onInput() {
    if (view !== 'studio' || engine.state === 'finished') return;
    const value = input.value.replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D]/g, '"').replace(/\u00A0/g, ' ');
    // Blocks bulk insertion that slips past the paste handlers.
    if (value.length - engine.typed.length > 30) {
      input.value = engine.typed;
      return;
    }
    const wasRunning = engine.state === 'running';
    const before = engine.keystrokes;
    const oldLength = engine.text.length;
    const change = engine.setValue(value);
    if (change.extended) appendText(oldLength);
    for (let i = change.from; i < change.to; i++) {
      const typed = engine.typed[i];
      spans[i].className = typed === undefined ? 'ch' : typed === engine.text[i] ? 'ch ok' : 'ch bad';
    }
    if (engine.lastWrong !== null) spans[engine.lastWrong].className = 'ch bad';
    if (input.value !== engine.typed) input.value = engine.typed;
    if (engine.keystrokes > before && change.pressed) {
      pushTrace(!change.pressed.ok);
      board.flash(change.pressed.ch, change.pressed.ok);
    }
    if (engine.state === 'finished') return complete();
    if (!wasRunning && engine.state === 'running') {
      runClock();
      updateControls();
    }
    updateReadout();
    placeCaret();
    stage.classList.add('typing');
    document.body.classList.add('is-typing');
    clearTimeout(typingTimer);
    typingTimer = setTimeout(() => {
      stage.classList.remove('typing');
      document.body.classList.remove('is-typing');
    }, 600);
  }

  const toEnd = () => input.setSelectionRange(input.value.length, input.value.length);

  input.addEventListener('input', onInput);
  input.addEventListener('beforeinput', (e) => {
    if (/^insertFrom/.test(e.inputType)) e.preventDefault();
  });
  ['paste', 'drop'].forEach((type) => input.addEventListener(type, (e) => {
    e.preventDefault();
    announce('Pasting is disabled during a test.');
  }));
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || /^(Arrow|Home|End|Page)/.test(e.key)) e.preventDefault();
    else toEnd();
  });
  input.addEventListener('click', toEnd);
  input.addEventListener('focus', toEnd);
  input.addEventListener('blur', pause);
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  window.addEventListener('blur', pause);

  /* ---------- Shortcuts ---------- */

  const ALT_VIEWS = { Digit1: 'studio', Digit2: 'practice', Digit3: 'stats', Digit4: 'progress', Digit5: 'settings' };

  document.addEventListener('keydown', (e) => {
    if (e.isComposing) return;
    const dialog = document.querySelector('dialog[open]');
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      if (e.repeat) return;
      if (dialog) {
        if (dialog.id === 'customDialog') $('useCustom').click();
      } else if (view === 'studio' && engine.state === 'ready') start();
      else restart(false);
      return;
    }
    if (dialog) return;
    // Alt shortcuts use physical key codes. Ctrl is excluded so AltGr typing still works.
    if (e.altKey && !e.ctrlKey && !e.metaKey) {
      let action = null;
      if (ALT_VIEWS[e.code]) action = () => navigate(ALT_VIEWS[e.code]);
      else if (e.code === 'KeyK') action = () => changeSettings({ keyboard: !prefs.keyboard });
      else if (e.code === 'KeyF') action = () => setFocusMode(!document.body.classList.contains('focus-mode'));
      else if (e.code === 'KeyP' && view === 'studio') action = () => (engine.state === 'paused' ? resume() : pause());
      if (action) {
        e.preventDefault();
        if (!e.repeat) action();
        return;
      }
    }
    if (e.key === 'Escape' && document.body.classList.contains('focus-mode')) {
      e.preventDefault();
      setFocusMode(false);
      return;
    }
    // Tab, then Enter. Armed only when Tab leaves the typing field.
    if (e.key === 'Tab') {
      tabArmed = e.target === input && !e.shiftKey ? performance.now() : 0;
      return;
    }
    if (e.key === 'Enter' && tabArmed && performance.now() - tabArmed < 1500) {
      e.preventDefault();
      tabArmed = 0;
      restart(false);
      return;
    }
    tabArmed = 0;
    // Typing with nothing focused goes straight into the test.
    if (view === 'studio' && document.activeElement === document.body && e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      input.focus();
    }
  });

  /* ---------- Buttons and fields ---------- */

  // Keeps focus (and the mobile keyboard) on the field when controls are clicked.
  ['pauseBtn', 'focusBtn', 'keyboardBtn', 'heatBtn'].forEach((id) => $(id).addEventListener('mousedown', (e) => e.preventDefault()));

  all('[data-mode]').forEach((b) => b.addEventListener('click', () => {
    if (b.dataset.mode === 'custom') openCustom();
    else choose(b.dataset.mode);
  }));
  all('[data-source]').forEach((b) => b.addEventListener('click', () => {
    savePrefs({ source: b.dataset.source });
    restart(false);
  }));
  all('.tab').forEach((t) => t.addEventListener('click', () => navigate(t.dataset.view)));
  all('[data-difficulty]').forEach((b) => b.addEventListener('click', () => {
    savePrefs({ difficulty: Number(b.dataset.difficulty) });
    Practice.renderPractice(Store.load(), prefs.difficulty);
  }));
  // Practice cards are re-rendered, so their clicks are delegated.
  $('practice').addEventListener('click', (e) => {
    const button = e.target.closest('[data-start]');
    if (!button) return;
    if (button.dataset.start === 'custom') openCustom();
    else choose(button.dataset.start);
  });

  $('restartBtn').addEventListener('click', () => restart(false));
  $('pauseBtn').addEventListener('click', () => (engine.state === 'paused' ? resume() : pause()));
  $('resumeOverlay').addEventListener('click', resume);
  $('focusBtn').addEventListener('click', () => setFocusMode(!document.body.classList.contains('focus-mode')));
  $('exitFocus').addEventListener('click', () => setFocusMode(false));
  $('keyboardBtn').addEventListener('click', () => changeSettings({ keyboard: !prefs.keyboard }));
  $('heatBtn').addEventListener('click', () => changeSettings({ heat: !prefs.heat }));
  $('retryBtn').addEventListener('click', () => restart(true));
  $('newBtn').addEventListener('click', () => restart(false));
  $('nextBtn').addEventListener('click', () => choose(recommendation));
  $('dailyBtn').addEventListener('click', () => choose('daily'));

  all('[data-setting]').forEach((field) => field.addEventListener('change', () => {
    changeSettings({ [field.dataset.setting]: field.type === 'checkbox' ? field.checked : field.value });
  }));
  $('exportBtn').addEventListener('click', exportData);
  $('importBtn').addEventListener('click', () => $('importFile').click());
  $('importFile').addEventListener('change', () => importData($('importFile').files[0]));
  $('importDialog').addEventListener('close', () => {
    if ($('importDialog').returnValue !== 'import' || !pendingImport) return;
    Store.save(pendingImport.data);
    Store.savePrefs(pendingImport.prefs);
    pendingImport = null;
    refresh();
    $('dataNote').textContent = 'Statistics imported.';
  });

  $('clearBtn').addEventListener('click', () => {
    $('confirmDialog').returnValue = '';
    $('confirmDialog').showModal();
  });
  $('resetBtn').addEventListener('click', () => $('clearBtn').click());
  $('confirmDialog').addEventListener('close', () => {
    if ($('confirmDialog').returnValue !== 'clear') return;
    Store.clear();
    initial = null;
    load(false);
    board.heat(prefs.heat ? {} : null);
    if (view === 'stats') Statistics.render(Store.load(), LABELS, prefs.layout);
    else $('dataNote').textContent = 'All statistics cleared.';
    announce('History cleared.');
  });

  $('useCustom').addEventListener('click', (e) => {
    const text = WordBank.normalize($('customText').value);
    if (text.length < 10) {
      e.preventDefault();
      $('customError').textContent = 'Enter at least 10 characters.';
      $('customText').focus();
    }
  });
  $('customDialog').addEventListener('close', () => {
    if ($('customDialog').returnValue !== 'use') return;
    savePrefs({ custom: WordBank.normalize($('customText').value) });
    // Wait a turn so the dialog's own focus restore does not win.
    setTimeout(() => choose('custom'), 0);
  });

  new ResizeObserver(() => { if (view === 'studio') placeCaret(); }).observe(stage);

  applySettings();
  load(false);
  $('storageWarning').hidden = Store.available;

  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    navigator.serviceWorker.register('sw.js').catch(() => { /* The app still works while the page stays open. */ });
  }
})();
