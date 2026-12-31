/* Practice material and test generation for the newer modes. All text is bundled. */
(function (root) {
  'use strict';

  const Bank = typeof module !== 'undefined' ? require('./wordbank.js') : root.WordBank;

  /* Original lines written for ECHOTYPE. */
  const QUOTES = [
    'Slow is not the opposite of fast; careless is.',
    'A steady hand writes more in an hour than a hurried one.',
    'The page does not ask you to be brilliant, only to begin.',
    'Every mistake is a small map that shows where to walk next.',
    'Rhythm is what practice sounds like when it starts to work.',
    'Look at the next word, and let your hands finish this one.',
    'Craft is patience that has learned to move quickly.',
    'What you repeat with care, you will one day do without thought.',
    'Quiet rooms keep the best records of loud ideas.',
    'An honest draft is worth more than a perfect intention.',
    'Speed arrives late, like a guest who knows you will wait.',
    'Begin again as often as you like; the ink is free.'
  ];

  const LONG = ('architecture atmosphere beautiful calculation carefully cinematic circumstance collaborate comfortable ' +
    'communicate concentration consequence development discipline educational encyclopedia environment experiment ' +
    'extraordinary fascinating foundation generation government handwriting imagination independent information ' +
    'intelligence javelin journalism knowledge laboratory magnificent mechanical microphone navigation necessary ' +
    'observatory opportunity orchestra particularly perspective photograph possibility professional quarterly ' +
    'questionnaire recognition relationship remarkable responsibility rhythm significant sophisticated spectacular ' +
    'temperature throughout understanding vocabulary wavelength whimsical xylophone yesterday zeppelin').split(' ');

  const CODE = ('function const return array object string boolean integer variable constant loop while for if else switch ' +
    'case break continue class extends import export module async await promise callback closure scope event listener ' +
    'render commit branch merge rebase push pull request server client cache cookie token query index schema table ' +
    'column join select insert update delete recursion iterate pointer memory stack queue heap tree graph node vertex ' +
    'binary search sort hash map filter reduce compile runtime syntax debug breakpoint deploy build package version ' +
    'interface type generic lambda thread process buffer stream socket protocol endpoint payload').split(' ');

  const SNIPPETS = ['x += 1;', 'if (!ready) return;', 'const id = `user-${n}`;', 'items[0]?.name', 'a && b || c', '=> {}',
    'git commit -m "fix"', '#include <stdio.h>', 'def main():', 'SELECT * FROM logs;', 'i < 10; i++', 'ratio = w / h',
    'key: value,', '{ "ok": true }', 'npm run dev', '$HOME/.config', '@media (max-width: 600px)', 'mask = 1 << 4'];

  const NAMES = ('Ada Alan Amara Arjun Bengal Berlin Bombay Cairo Delhi Elena Ganges Grace Himalaya India Ishaan January ' +
    'Kolkata Lisbon Linus March Meera Monday Nairobi October Osaka Priya Ravi Saturday Sofia Tokyo Tuesday Victor Zara').split(' ');

  const pick = (list, random) => list[Math.floor(random() * list.length)];
  const many = (count, fn) => Array.from({ length: count }, fn).join(' ');
  const cap = (w) => w.charAt(0).toUpperCase() + w.slice(1);
  const common = (random) => pick(Bank.WORDS, random);

  /* Deterministic generator so a date always yields the same challenge. */
  function seeded(text) {
    let h = 2166136261;
    for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
    let a = h >>> 0;
    return function random() {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), a | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function dateKey(date = new Date()) {
    const pad = (n) => String(n).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  }

  const THEMES = [
    { name: 'Common current', goal: 95 },
    { name: 'Long exposure', goal: 93 },
    { name: 'Sentence reel', goal: 95 },
    { name: 'Proper names', goal: 94 },
    { name: 'Clean take', goal: 97 }
  ];

  function daily(key) {
    const random = seeded('echotype:' + key);
    const theme = Math.floor(random() * THEMES.length);
    let text;
    if (theme === 1) text = many(35, () => (random() < 0.45 ? pick(LONG, random) : common(random)));
    else if (theme === 2) text = Bank.shuffle(Bank.PASSAGES, random).slice(0, 2).join(' ');
    else if (theme === 3) text = many(40, () => (random() < 0.3 ? pick(NAMES, random) : common(random)));
    else text = many(40, () => common(random));
    return Object.assign({ key, text }, THEMES[theme]);
  }

  /* Adaptive levels 1 to 5. */
  function adaptive(level, weak, random = Math.random) {
    const short = Bank.WORDS.filter((w) => w.length <= 4);
    const medium = Bank.WORDS.filter((w) => w.length <= 6);
    const focus = weak.length ? Bank.WORDS.concat(LONG).filter((w) => weak.some((k) => w.includes(k))) : [];
    return many(50, () => {
      if (focus.length && random() < 0.25) return pick(focus, random);
      if (level <= 1) return pick(short, random);
      if (level === 2) return pick(medium, random);
      let word = random() < (level - 3) * 0.2 ? pick(LONG, random) : common(random);
      if (level >= 4 && random() < 0.15) word = cap(word);
      if (level >= 4 && random() < 0.15) word += pick([',', '.', '?', ';'], random);
      if (level >= 5 && random() < 0.1) word = String(Math.floor(random() * 2000));
      return word;
    });
  }

  function numberToken(level, random) {
    const n = (max) => Math.floor(random() * max);
    const easy = [() => String(n(100)), () => String(n(1000))];
    const medium = easy.concat([() => `${n(90) + 10}.${n(90) + 10}`, () => `${n(100)}%`, () => `$${n(500)}`, () => `${n(12) + 1}:${String(n(60)).padStart(2, '0')}`]);
    const hard = medium.concat([() => `(${n(900) + 100}) ${n(900) + 100}-${n(9000) + 1000}`, () => `${n(99)}*${n(99)}=${n(9999)}`, () => `#${n(999)}&${n(99)}`, () => `[${n(9)}]+{${n(99)}}`, () => `<${n(50)}|${n(50)}>`, () => `~/${n(99)}^${n(9)}!@_\\`]);
    return pick([null, easy, medium, hard][level], random)();
  }

  function weakText(count, profile, random) {
    const targets = profile.pairs.concat(profile.keys).map((t) => t.toLowerCase());
    const pool = Bank.WORDS.concat(LONG, CODE);
    const scored = pool.filter((w) => targets.some((t) => w.includes(t)));
    const symbols = profile.keys.filter((k) => !/[a-z ]/i.test(k));
    const capitals = profile.keys.filter((k) => /[A-Z]/.test(k));
    return many(count, () => {
      const r = random();
      if (symbols.length && r < 0.2) return pick(symbols, random) + common(random);
      if (capitals.length && r < 0.3) {
        const k = pick(capitals, random);
        const names = NAMES.filter((w) => w.startsWith(k));
        return names.length ? pick(names, random) : k + common(random);
      }
      return scored.length && r < 0.8 ? pick(scored, random) : common(random);
    });
  }

  /* level: 1 easy, 2 medium, 3 hard. profile: { keys: [], pairs: [] } for weak-key work. */
  function drill(type, level, profile = { keys: [], pairs: [] }, random = Math.random) {
    const count = [0, 20, 35, 50][level];
    switch (type) {
      case 'weak': return weakText(count, profile, random);
      case 'common': return many(count, () => pick(Bank.WORDS.slice(0, [0, 60, 160, 300][level]), random));
      case 'code': return many(count, () => (level > 1 && random() < (level - 1) * 0.12 ? pick(SNIPPETS, random) : pick(CODE, random)));
      case 'numbers': return many(count, () => numberToken(level, random));
      case 'capitals': return many(count, () => {
        if (level === 3 && random() < 0.2) return pick(['HTML', 'CSS', 'NASA', 'JSON', 'iPhone', 'eBay', 'McAdam', 'O\'Neill'], random);
        if (random() < 0.35) return pick(NAMES, random);
        return random() < level * 0.3 ? cap(common(random)) : common(random);
      });
      case 'punctuation': return many(count, () => {
        const w = common(random);
        const marks = [[',', '.'], [',', '.', '?', '!'], [',', '.', '?', '!', ';', ':']][level - 1];
        const r = random();
        if (level === 3 && r < 0.08) return `"${w}"`;
        if (level === 3 && r < 0.14) return `(${w})`;
        if (level > 1 && r < 0.2) return pick(["don't", "it's", "we're", 'well-made', "you'll"], random);
        return r < 0.55 ? w + pick(marks, random) : w;
      });
      default: return many(count, () => common(random));
    }
  }

  /* Builds the text for any mode. Returns { text, more }. */
  function build(mode, spec, options, random = Math.random) {
    if (mode === 'quote') {
      const quote = Bank.shuffle(QUOTES, random).filter((q) => q !== options.previous).slice(0, 2).join(' ');
      return { text: quote, more: null };
    }
    if (mode === 'daily') return { text: daily(options.date).text, more: null };
    if (mode === 'adaptive') return { text: adaptive(options.level, options.weak, random), more: null };
    if (mode === 'custom') return { text: options.custom, more: null };
    if (mode.startsWith('drill-')) return { text: drill(mode.slice(6), options.difficulty, options.profile, random), more: null };
    return Bank.buildTest(options.source, spec.words || 0, random);
  }

  const api = { QUOTES, seeded, dateKey, daily, drill, adaptive, build };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Content = api;
})(this);
