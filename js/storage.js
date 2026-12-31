/* LocalStorage persistence, migration, import/export and record keeping. */
(function (root) {
  'use strict';

  const KEY = 'echotype.v2';
  const OLD_KEY = 'echotype.v1';
  const PREFS = 'echotype.v1.prefs';
  const LIMIT = 300;
  const MIN_KEYSTROKES = 10;
  const MODE = /^(t15|t30|t60|t120|w25|w50|w100|quote|accuracy|sprint|endurance|adaptive|daily|custom|drill-(weak|common|code|numbers|capitals|punctuation))$/;
  const DAY = /^\d{4}-\d{2}-\d{2}$/;
  const BLOCKED = ['__proto__', 'prototype', 'constructor'];

  const isRanked = (mode) => mode !== 'custom' && !mode.startsWith('drill-');

  const empty = () => ({
    version: 2,
    sessions: [],
    records: {},
    totals: { tests: 0, chars: 0, scored: 0, wpmSum: 0, bestWpm: 0, bestAccuracy: 0, seconds: 0, xp: 0 },
    days: {}, keys: {}, pairs: {}, words: {}, daily: {}, achievements: {},
    level: 2
  });

  const DEFAULTS = {
    mode: 't30', source: 'words', custom: '', fontSize: 'm', font: 'serif', caret: 'line',
    motion: 'system', keyboard: true, layout: 'qwerty', heat: false, difficulty: 2
  };
  const CHOICES = {
    source: ['words', 'passages'], fontSize: ['s', 'm', 'l', 'xl'], font: ['serif', 'sans', 'mono'],
    caret: ['line', 'block', 'underline'], motion: ['system', 'reduce'], layout: ['qwerty', 'dvorak', 'colemak'],
    difficulty: [1, 2, 3]
  };

  const num = (v, max = 1e12) => (Number.isFinite(v) && v >= 0 ? Math.min(v, max) : 0);
  const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
  const entries = (v, limit) => Object.keys(obj(v)).filter((k) => !BLOCKED.includes(k)).slice(0, limit).map((k) => [k, v[k]]);
  const own = (map, key) => (Object.prototype.hasOwnProperty.call(map, key) ? map[key] : undefined);

  function session(r) {
    if (!r || typeof r !== 'object' || !MODE.test(r.mode) || !Number.isFinite(r.wpm) || !Number.isFinite(r.accuracy) || !Number.isFinite(r.date)) return null;
    return {
      mode: r.mode,
      date: num(r.date, 8e15),
      wpm: num(r.wpm, 100000),
      raw: num(Number.isFinite(r.raw) ? r.raw : r.wpm, 100000),
      accuracy: num(r.accuracy, 100),
      consistency: Number.isFinite(r.consistency) ? num(r.consistency, 100) : null,
      seconds: num(r.seconds, 86400),
      chars: num(r.chars),
      correct: num(r.correct),
      incorrect: num(r.incorrect),
      xp: num(r.xp, 100000)
    };
  }

  /* Rebuilds every field so hand-edited or imported data cannot break the app. */
  function sanitize(data) {
    const clean = empty();
    const d = obj(data);
    if (Array.isArray(d.sessions)) clean.sessions = d.sessions.map(session).filter(Boolean).slice(0, LIMIT);
    entries(d.records, 40).forEach(([k, v]) => { const s = session(v); if (s && MODE.test(k)) clean.records[k] = s; });
    Object.keys(clean.totals).forEach((k) => { clean.totals[k] = num(obj(d.totals)[k]); });
    entries(d.days, 800).forEach(([k, v]) => {
      if (DAY.test(k)) clean.days[k] = { tests: num(obj(v).tests), seconds: num(obj(v).seconds), chars: num(obj(v).chars) };
    });
    ['keys', 'pairs'].forEach((name) => entries(d[name], 600).forEach(([k, v]) => {
      if (k.length <= 2) {
        const n = num(obj(v).n);
        const timed = num(obj(v).timed, n);
        clean[name][k] = { n, miss: num(obj(v).miss, n), ms: num(obj(v).ms), timed };
      }
    }));
    entries(d.words, 200).forEach(([k, v]) => { if (k.length <= 40) clean.words[k] = num(v); });
    entries(d.daily, 800).forEach(([k, v]) => {
      if (DAY.test(k)) {
        const e = obj(v);
        clean.daily[k] = { wpm: num(e.wpm, 100000), accuracy: num(e.accuracy, 100), goal: num(e.goal, 100), completed: e.completed === true, attempts: num(e.attempts) };
      }
    });
    entries(d.achievements, 60).forEach(([k, v]) => { if (/^[a-z0-9-]{1,30}$/.test(k)) clean.achievements[k] = num(v, 8e15); });
    clean.level = Math.min(5, Math.max(1, Math.round(num(d.level) || 2)));
    return clean;
  }

  function cleanPrefs(value) {
    const p = obj(value);
    const out = Object.assign({}, DEFAULTS);
    Object.keys(DEFAULTS).forEach((k) => {
      const v = own(p, k);
      if (v === undefined) return;
      if (CHOICES[k]) { if (CHOICES[k].includes(v)) out[k] = v; }
      else if (k === 'mode') { if (MODE.test(v)) out[k] = v; }
      else if (k === 'custom') { if (typeof v === 'string') out[k] = v.slice(0, 5000); }
      else if (typeof v === 'boolean') out[k] = v;
    });
    return out;
  }

  /* Carries version 1 history, records and totals into the new format. */
  function migrate(old) {
    const data = empty();
    if (!old || typeof old !== 'object') return data;
    data.sessions = (Array.isArray(old.history) ? old.history : []).map(session).filter(Boolean);
    entries(old.records, 40).forEach(([k, v]) => { const s = session(v); if (s) data.records[k] = s; });
    ['tests', 'chars', 'scored', 'wpmSum', 'bestAccuracy'].forEach((k) => { data.totals[k] = num(obj(old.totals)[k]); });
    data.totals.bestWpm = Math.max(0, ...Object.values(data.records).map((r) => r.wpm));
    data.sessions.forEach((s) => {
      const key = dayKey(s.date);
      const day = data.days[key] || (data.days[key] = { tests: 0, seconds: 0, chars: 0 });
      day.tests++;
      day.seconds += s.seconds;
      data.totals.seconds += s.seconds;
    });
    return data;
  }

  function dayKey(ms) {
    const d = new Date(ms);
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }

  function mergeStats(target, source, limit) {
    Object.keys(source).forEach((k) => {
      if (BLOCKED.includes(k)) return;
      const s = source[k];
      const t = own(target, k) || (target[k] = { n: 0, miss: 0, ms: 0, timed: 0 });
      t.n += s.n; t.miss += s.miss; t.ms += s.ms; t.timed += s.timed;
      // Halving old evidence lets recent practice show through.
      if (t.n > 400) { t.n /= 2; t.miss /= 2; t.ms /= 2; t.timed /= 2; }
    });
    const keys = Object.keys(target);
    if (keys.length > limit) keys.sort((a, b) => target[b].n - target[a].n).slice(limit).forEach((k) => delete target[k]);
  }

  /* Pure: adds one finished test. Returns the new data and what it achieved. */
  function apply(data, mode, result, date) {
    const next = sanitize(data);
    if (result.keystrokes < MIN_KEYSTROKES) return { data: next, saved: false, best: false, previous: null, last: null, entry: null };

    const entry = session({
      mode, date, wpm: result.wpm, raw: result.raw, accuracy: result.accuracy, consistency: result.consistency,
      seconds: result.seconds, chars: result.keystrokes, correct: result.correct, incorrect: result.incorrect, xp: 0
    });
    const last = next.sessions.find((s) => s.mode === mode) || null;
    const old = next.records[mode];
    next.sessions = [entry, ...next.sessions].slice(0, LIMIT);

    const t = next.totals;
    t.tests++;
    t.chars += result.keystrokes;
    t.seconds += result.seconds;
    const key = dayKey(date);
    const day = next.days[key] || (next.days[key] = { tests: 0, seconds: 0, chars: 0 });
    day.tests++;
    day.seconds += result.seconds;
    day.chars += result.keystrokes;

    let best = false;
    if (mode !== 'custom') {
      best = entry.wpm > 0 && (!old || entry.wpm > old.wpm);
      if (best) next.records[mode] = entry;
    }
    if (isRanked(mode)) {
      t.scored++;
      t.wpmSum += entry.wpm;
      t.bestWpm = Math.max(t.bestWpm, entry.wpm);
      t.bestAccuracy = Math.max(t.bestAccuracy, entry.accuracy);
    }

    mergeStats(next.keys, result.keys || {}, 120);
    mergeStats(next.pairs, result.pairs || {}, 400);
    Object.keys(result.words || {}).forEach((w) => {
      if (!BLOCKED.includes(w) && w.length <= 40) next.words[w] = (own(next.words, w) || 0) + result.words[w];
    });
    const words = Object.keys(next.words);
    if (words.length > 200) words.sort((a, b) => next.words[b] - next.words[a]).slice(200).forEach((w) => delete next.words[w]);

    return { data: next, saved: true, best, previous: old ? old.wpm : null, last, entry };
  }

  let memory = {};
  let available = true;

  function read(name) {
    try {
      const raw = root.localStorage.getItem(name);
      return raw === null ? memory[name] : JSON.parse(raw);
    } catch (e) {
      return memory[name];
    }
  }

  function write(name, value) {
    memory[name] = value;
    try {
      root.localStorage.setItem(name, JSON.stringify(value));
    } catch (e) {
      available = false;
    }
  }

  function exportText(data, prefs, now = new Date()) {
    return JSON.stringify({ app: 'ECHOTYPE', version: 2, exported: now.toISOString(), data, settings: prefs }, null, 2);
  }

  /* Throws a readable message when the file is not a usable backup. */
  function parseImport(text) {
    let file;
    try { file = JSON.parse(text); } catch (e) { throw new Error('This file is not valid JSON.'); }
    if (!file || file.app !== 'ECHOTYPE' || file.version !== 2 || !file.data || !Array.isArray(file.data.sessions)) {
      throw new Error('This is not an ECHOTYPE statistics export.');
    }
    return { data: sanitize(file.data), prefs: cleanPrefs(file.settings) };
  }

  const Store = {
    MIN_KEYSTROKES, MODE, isRanked, empty, sanitize, cleanPrefs, migrate, apply, exportText, parseImport, dayKey,
    load() {
      const saved = read(KEY);
      return saved ? sanitize(saved) : migrate(read(OLD_KEY));
    },
    save: (data) => write(KEY, data),
    clear() {
      write(KEY, empty());
      memory[OLD_KEY] = undefined;
      try { root.localStorage.removeItem(OLD_KEY); } catch (e) { available = false; }
    },
    prefs: () => cleanPrefs(read(PREFS)),
    savePrefs(patch) { write(PREFS, Object.assign({}, this.prefs(), patch)); },
    get available() { return available; }
  };

  if (typeof module !== 'undefined') module.exports = Store;
  else {
    root.Store = Store;
    write('echotype.probe', 1);
  }
})(this);
