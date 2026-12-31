/* Run with: node --test tests/unit.test.js   (Node 18+, no packages needed) */
const test = require('node:test');
const assert = require('node:assert');
const { TypingEngine, wpm, accuracy, consistency } = require('../js/typing-engine.js');
const Store = require('../js/storage.js');
const Content = require('../js/content.js');
const Analysis = require('../js/analysis.js');
const Progression = require('../js/progression.js');

let t = 0;
const make = (options) => { t = 0; return new TypingEngine(Object.assign({ now: () => t }, options)); };
const result = (extra) => Object.assign({ wpm: 50, raw: 55, accuracy: 98, consistency: 80, seconds: 30, keystrokes: 130, correct: 125, incorrect: 0, keys: {}, pairs: {}, words: {} }, extra);

test('WPM and accuracy formulas', () => {
  assert.equal(wpm(250, 60000), 50);
  assert.equal(wpm(10, 0), 0);
  assert.equal(accuracy(0, 0), 100);
  assert.equal(accuracy(20, 1), 95);
});

test('consistency: even pace is 100, short tests have none', () => {
  assert.equal(consistency([5, 5, 5, 5], 4), 100);
  assert.equal(consistency([10, 0, 10, 0], 4), 0);
  assert.equal(consistency([5, 5], 2), null);
});

test('errors, backspace, pause and completion', () => {
  const e = make({ text: 'ab, cd' });
  e.setValue('a'); t = 1000; e.setValue('ax');
  assert.equal(e.errors, 1);
  e.setValue('a'); e.setValue('ab, c');
  assert.equal(e.correct, 5); assert.equal(e.incorrect, 0);
  e.pause(); t = 60000; assert.equal(e.elapsed(), 1000);
  e.resume(); t = 61000; e.setValue('ab, cd');
  assert.equal(e.state, 'finished');
  const r = e.result();
  assert.equal(r.seconds, 2); assert.equal(r.wpm, 36); assert.equal(r.fixed, 1);
  assert.equal(r.raw, 42); // 7 keystrokes in 2 seconds
});

test('timed test ends exactly on time and ignores late input', () => {
  const e = make({ text: 'hello world', duration: 15 });
  e.setValue('hello'); t = 99999; e.setValue('hello w');
  assert.equal(e.state, 'finished'); assert.equal(e.typed, 'hello');
  assert.equal(e.result().seconds, 15); assert.equal(e.samples.length, 15);
});

test('strict mode holds the cursor on a wrong key', () => {
  const e = make({ text: 'cat', strict: true });
  e.setValue('c'); e.setValue('cx');
  assert.equal(e.typed, 'c'); assert.equal(e.errors, 1); assert.equal(e.lastWrong, 1);
  e.setValue('ca'); e.setValue('cat');
  assert.equal(e.state, 'finished'); assert.equal(e.result().accuracy, 75);
});

test('key, pair, word and latency statistics', () => {
  const e = make({ text: 'the cat' });
  e.setValue('t'); t = 100; e.setValue('tg'); t = 5000; e.setValue('tge');
  assert.deepEqual(e.keys.h, { n: 1, miss: 1, ms: 100, timed: 1 });
  assert.equal(e.keys.e.timed, 0, 'a long break is not counted as slowness');
  assert.equal(e.pairs.th.miss, 1);
  assert.equal(e.words.the, 1);
});

test('daily challenge is deterministic', () => {
  assert.deepEqual(Content.daily('2026-12-31'), Content.daily('2026-12-31'));
  const texts = new Set(Array.from({ length: 20 }, (_, i) => Content.daily(`2027-01-${String(i + 1).padStart(2, '0')}`).text));
  assert.ok(texts.size >= 18);
  assert.equal(Content.dateKey(new Date(2027, 0, 5)), '2027-01-05');
});

test('every mode and drill builds usable text', () => {
  const options = { source: 'words', custom: 'my own passage', difficulty: 3, date: '2026-12-31', level: 5, weak: ['q'], profile: { keys: ['q', '7', 'Z'], pairs: ['th'] } };
  const modes = ['quote', 'adaptive', 'daily', 'custom', 'drill-weak', 'drill-common', 'drill-code', 'drill-numbers', 'drill-capitals', 'drill-punctuation'];
  for (let run = 0; run < 100; run++) {
    for (const mode of modes) {
      const { text } = Content.build(mode, {}, options);
      assert.ok(text.length > 5 && !/undefined|null|\s\s|\n/.test(text), `${mode}: ${text}`);
      assert.ok([...text].every((c) => c >= ' ' && c <= '~'), `${mode} is typeable`);
    }
  }
  assert.equal(Content.build('sprint', { words: 10 }, options).text.split(' ').length, 10);
});

test('records are separate per mode; practice does not inflate overall figures', () => {
  let out = Store.apply(Store.empty(), 't15', result(), 1);
  assert.ok(out.best);
  out = Store.apply(out.data, 't15', result({ wpm: 40 }), 2);
  assert.ok(!out.best); assert.equal(out.previous, 50);
  out = Store.apply(out.data, 'custom', result({ wpm: 999 }), 3);
  out = Store.apply(out.data, 'drill-code', result({ wpm: 300 }), 4);
  assert.equal(out.data.totals.tests, 4);
  assert.equal(out.data.totals.scored, 2);
  assert.equal(out.data.totals.bestWpm, 50);
  assert.equal(out.data.records['drill-code'].wpm, 300);
  assert.equal(out.data.records.custom, undefined);
  assert.equal(Store.apply(out.data, 't15', result({ keystrokes: 3 }), 5).saved, false);
});

test('version 1 data is carried over', () => {
  const old = { history: [{ mode: 't30', wpm: 44, accuracy: 97, seconds: 30, date: 1000 }], records: { t30: { mode: 't30', wpm: 44, accuracy: 97, seconds: 30, date: 1000 } }, totals: { tests: 1, chars: 110, scored: 1, wpmSum: 44, bestAccuracy: 97 } };
  const data = Store.migrate(old);
  assert.equal(data.sessions.length, 1);
  assert.equal(data.records.t30.wpm, 44);
  assert.equal(data.totals.bestWpm, 44);
  assert.equal(data.totals.chars, 110);
});

test('export then import round-trips; bad files are rejected', () => {
  const data = Store.apply(Store.empty(), 't30', result({ words: { constructor: 2 }, keys: { a: { n: 9, miss: 2, ms: 900, timed: 9 } } }), 7).data;
  const back = Store.parseImport(Store.exportText(data, Store.cleanPrefs({ font: 'mono' })));
  assert.deepEqual(back.data, data);
  assert.equal(back.prefs.font, 'mono');
  assert.throws(() => Store.parseImport('nope'), /valid JSON/);
  assert.throws(() => Store.parseImport('{"a":1}'), /not an ECHOTYPE/);
  const hostile = Store.parseImport(JSON.stringify({ app: 'ECHOTYPE', version: 2, data: { sessions: [{ mode: '<img>', wpm: 1 }], totals: { xp: -5 }, level: 99 }, settings: { font: '<x>', mode: 'zzz' } }));
  assert.equal(hostile.data.sessions.length, 0);
  assert.equal(hostile.data.totals.xp, 0);
  assert.equal(hostile.data.level, 5);
  assert.equal(hostile.prefs.font, 'serif');
  assert.equal(hostile.prefs.mode, 't30');
});

test('analysis reports weaknesses only when the evidence exists', () => {
  assert.equal(Analysis.analyze(Store.empty()).keys.length, 0);
  const data = Store.empty();
  data.keys = { q: { n: 20, miss: 5, ms: 6000, timed: 20 }, a: { n: 50, miss: 0, ms: 5000, timed: 50 }, b: { n: 50, miss: 0, ms: 5000, timed: 50 }, c: { n: 50, miss: 0, ms: 5000, timed: 50 }, d: { n: 3, miss: 3, ms: 0, timed: 0 }, e: { n: 50, miss: 0, ms: 5000, timed: 50 }, f: { n: 9, miss: 0, ms: 900, timed: 9 } };
  const report = Analysis.analyze(data);
  assert.deepEqual(report.keys.map((k) => k.key), ['q']);
  assert.deepEqual(report.slowKeys.map((k) => k.key), ['q']);
  assert.equal(report.recommendations[0].mode, 'drill-weak');
  assert.equal(Analysis.nextLevel(2, { accuracy: 99, consistency: 70 }), 3);
  assert.equal(Analysis.nextLevel(2, { accuracy: 80, consistency: 70 }), 1);
});

test('XP, levels, achievements, daily completion and streaks', () => {
  assert.equal(Progression.level(0).level, 1);
  assert.equal(Progression.level(99).level, 1);
  assert.equal(Progression.level(100).level, 2);
  assert.equal(Progression.level(300).level, 3);
  const out = Store.apply(Store.empty(), 'daily', result({ wpm: 65, accuracy: 100 }), 10);
  const first = Progression.reward(out.data, out.entry, { dailyKey: '2026-12-31', goal: 95, today: '2026-12-31' });
  assert.equal(first.xp, 25 + 5 + 100);
  const ids = first.unlocked.map((a) => a.id);
  ['first', 'wpm40', 'wpm60', 'flawless', 'daily'].forEach((id) => assert.ok(ids.includes(id), id));
  const again = Store.apply(out.data, 'daily', result({ wpm: 70, accuracy: 100 }), 11);
  again.data.achievements = out.data.achievements;
  const second = Progression.reward(again.data, again.entry, { dailyKey: '2026-12-31', goal: 95, today: '2026-12-31' });
  assert.equal(second.xp, 30, 'completion bonus is awarded once');
  assert.ok(!second.unlocked.some((a) => a.id === 'first'));
  const done = { completed: true };
  assert.equal(Progression.streak({ '2026-12-30': done, '2026-12-31': done, '2027-01-01': done }, '2027-01-01'), 3);
  assert.equal(Progression.streak({ '2026-12-30': done }, '2027-01-01'), 0);
});
