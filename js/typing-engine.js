/* Pure typing logic: no DOM, so it can be tested on its own. */
(function (root) {
  'use strict';

  const clock = () => performance.now();
  /* Gaps longer than this are treated as a break, not as typing speed. */
  const MAX_GAP = 2000;

  /* Standard convention: one word = five characters. */
  function wpm(chars, ms) {
    return ms > 0 ? (chars / 5) / (ms / 60000) : 0;
  }

  function accuracy(keystrokes, errors) {
    return keystrokes ? ((keystrokes - errors) / keystrokes) * 100 : 100;
  }

  /* 100 minus the coefficient of variation of keystrokes per whole second. */
  function consistency(buckets, seconds) {
    const whole = Math.floor(seconds);
    if (whole < 3) return null;
    const values = Array.from({ length: whole }, (_, i) => buckets[i] || 0);
    const mean = values.reduce((a, b) => a + b, 0) / whole;
    if (!mean) return 0;
    const variance = values.reduce((a, v) => a + (v - mean) ** 2, 0) / whole;
    return Math.max(0, Math.min(100, 100 * (1 - Math.sqrt(variance) / mean)));
  }

  function tally(map, key, miss, gap) {
    const s = map[key] || (map[key] = { n: 0, miss: 0, ms: 0, timed: 0 });
    s.n++;
    if (miss) s.miss++;
    if (gap !== null) { s.ms += gap; s.timed++; }
  }

  class TypingEngine {
    /* strict: a wrong key is counted but the cursor does not move. */
    constructor({ text, duration = null, more = null, strict = false, now = clock }) {
      this.text = text;
      this.duration = duration ? duration * 1000 : null;
      this.more = more;
      this.strict = strict;
      this.now = now;
      this.typed = '';
      this.state = 'ready';
      this.correct = 0;
      this.keystrokes = 0;
      this.errors = 0;
      this.missed = Object.create(null);
      this.keys = Object.create(null);
      this.pairs = Object.create(null);
      this.words = Object.create(null);
      this.buckets = [];
      this.errorBuckets = [];
      this.samples = [];
      this.banked = 0;
      this.since = 0;
      this.nextSample = 1000;
      this.lastAt = null;
      this.lastIndex = -2;
      this.lastWrong = null;
      this.extend();
    }

    get incorrect() { return this.typed.length - this.correct; }

    elapsed() {
      const ms = this.banked + (this.state === 'running' ? this.now() - this.since : 0);
      return this.duration ? Math.min(ms, this.duration) : ms;
    }

    start() {
      if (this.state !== 'ready') return;
      this.state = 'running';
      this.since = this.now();
    }

    pause() {
      if (this.state !== 'running' || this.tick()) return;
      this.banked = this.elapsed();
      this.state = 'paused';
      this.lastAt = null;
    }

    resume() {
      if (this.state !== 'paused') return;
      this.state = 'running';
      this.since = this.now();
    }

    /* Records graph samples and ends timed tests. Returns true once finished. */
    tick() {
      if (this.state !== 'running') return this.state === 'finished';
      const ms = this.elapsed();
      while (ms >= this.nextSample && (!this.duration || this.nextSample < this.duration)) {
        this.samples.push({ t: this.nextSample / 1000, wpm: wpm(this.correct, this.nextSample) });
        this.nextSample += 1000;
      }
      if (this.duration && ms >= this.duration) this.finish();
      return this.state === 'finished';
    }

    finish() {
      if (this.state === 'finished') return;
      const ms = Math.max(this.elapsed(), 1);
      this.banked = ms;
      this.state = 'finished';
      const t = ms / 1000;
      const prev = this.samples[this.samples.length - 1];
      if (prev && t - prev.t < 0.25) this.samples.pop();
      this.samples.push({ t, wpm: wpm(this.correct, ms) });
    }

    extend() {
      let grew = false;
      while (this.more && this.text.length - this.typed.length < 250) {
        this.text += ' ' + this.more();
        grew = true;
      }
      return grew;
    }

    wordAt(index) {
      const start = this.text.lastIndexOf(' ', index - 1) + 1;
      const space = this.text.indexOf(' ', index);
      return this.text.slice(start, space < 0 ? this.text.length : space);
    }

    /* One keystroke at position i. timing is false for multi-character insertions. */
    press(ch, i, timing) {
      const expected = this.text[i];
      const ok = ch === expected;
      const at = this.elapsed();
      const gap = timing && this.lastAt !== null && at - this.lastAt <= MAX_GAP ? at - this.lastAt : null;
      this.keystrokes++;
      const second = Math.floor(at / 1000);
      this.buckets[second] = (this.buckets[second] || 0) + 1;

      tally(this.keys, expected, !ok, gap);
      const before = this.text[i - 1];
      if (before && before !== ' ' && expected !== ' ' && this.lastIndex === i - 1) {
        tally(this.pairs, before + expected, !ok, gap);
      }
      if (!ok) {
        this.errors++;
        this.errorBuckets[second] = (this.errorBuckets[second] || 0) + 1;
        this.missed[expected] = (this.missed[expected] || 0) + 1;
        const word = this.wordAt(expected === ' ' ? i - 1 : i);
        if (word) this.words[word] = (this.words[word] || 0) + 1;
      }
      this.lastAt = at;
      this.lastIndex = i;
      return ok;
    }

    /* Accepts the whole value of the input field and applies the difference. */
    setValue(value) {
      const change = { from: this.typed.length, to: this.typed.length, extended: false, pressed: null };
      this.lastWrong = null;
      if (this.state === 'finished') return change;

      let same = 0;
      while (same < this.typed.length && same < value.length && this.typed[same] === value[same]) same++;
      if (same === this.typed.length && same === value.length) return change;

      if (this.state === 'ready') this.start();
      if (this.state === 'paused') this.resume();
      if (this.tick()) return change;

      // A space after a wrong final character submits a word-count test.
      if (!this.more && this.typed.length === this.text.length && value.length > this.text.length) {
        if (value[this.text.length] === ' ') this.finish();
        return change;
      }

      change.from = same;
      change.to = this.typed.length;

      for (let i = this.typed.length - 1; i >= same; i--) {
        if (this.typed[i] === this.text[i]) this.correct--;
      }
      this.typed = this.typed.slice(0, same);

      const timing = value.length - same === 1;
      for (let i = same; i < value.length && this.typed.length < this.text.length; i++) {
        const at = this.typed.length;
        const ch = value[i];
        const ok = this.press(ch, at, timing);
        change.pressed = { ch, expected: this.text[at], ok };
        if (ok) this.correct++;
        else if (this.strict) { this.lastWrong = at; break; }
        this.typed += ch;
      }
      change.to = Math.max(change.to, this.typed.length);
      change.extended = this.extend();

      const end = this.text.length;
      if (!this.more && this.typed.length === end && this.typed[end - 1] === this.text[end - 1]) this.finish();
      return change;
    }

    metrics() {
      const ms = this.elapsed();
      const settled = this.state === 'finished' || ms >= 1000;
      return {
        wpm: settled ? wpm(this.correct, ms) : 0,
        raw: settled ? wpm(this.keystrokes, ms) : 0,
        accuracy: accuracy(this.keystrokes, this.errors),
        consistency: consistency(this.buckets, ms / 1000),
        correct: this.correct,
        incorrect: this.incorrect,
        ms
      };
    }

    result() {
      const seconds = this.banked / 1000;
      const uncorrected = this.incorrect;
      return {
        wpm: wpm(this.correct, this.banked),
        raw: wpm(this.keystrokes, this.banked),
        accuracy: accuracy(this.keystrokes, this.errors),
        consistency: consistency(this.buckets, seconds),
        total: this.typed.length,
        correct: this.correct,
        incorrect: uncorrected,
        keystrokes: this.keystrokes,
        errors: this.errors,
        fixed: this.strict ? 0 : Math.max(0, this.errors - uncorrected),
        seconds,
        missed: Object.entries(this.missed).sort((a, b) => b[1] - a[1]).slice(0, 5),
        keys: this.keys,
        pairs: this.pairs,
        words: this.words,
        samples: this.samples.map((s) => {
          const i = Math.max(0, Math.ceil(s.t) - 1);
          const span = s.t - i;
          return { t: s.t, wpm: s.wpm, raw: span >= 0.5 ? wpm(this.buckets[i] || 0, span * 1000) : null, errors: this.errorBuckets[i] || 0 };
        })
      };
    }
  }

  const api = { TypingEngine, wpm, accuracy, consistency };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Engine = api;
})(this);
