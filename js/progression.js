/* XP, levels, achievements, milestones and daily challenge results. Pure functions. */
(function (root) {
  'use strict';

  const ranked = (s) => s.mode !== 'custom' && !s.mode.startsWith('drill-');
  const clean = (s, wpm) => ranked(s) && s.accuracy >= 90 && s.seconds >= 10 && s.wpm >= wpm;

  const ACHIEVEMENTS = [
    ['first', 'First Trace', 'Finish a test', (d) => d.totals.tests >= 1],
    ['ten', 'Ten Reels', 'Finish 10 tests', (d) => d.totals.tests >= 10],
    ['fifty', 'Feature Length', 'Finish 50 tests', (d) => d.totals.tests >= 50],
    ['wpm40', 'Warm Copper', '40 WPM, 90% accuracy, 10s or longer', (d, s) => clean(s, 40)],
    ['wpm60', 'Molten Amber', '60 WPM, 90% accuracy, 10s or longer', (d, s) => clean(s, 60)],
    ['wpm80', 'White Heat', '80 WPM, 90% accuracy, 10s or longer', (d, s) => clean(s, 80)],
    ['wpm100', 'Incandescent', '100 WPM, 90% accuracy, 10s or longer', (d, s) => clean(s, 100)],
    ['flawless', 'Flawless Take', '100% accuracy over 100 characters', (d, s) => s.accuracy === 100 && s.chars >= 100],
    ['steady', 'Metronome', '80% consistency over 30 seconds', (d, s) => s.consistency >= 80 && s.seconds >= 30],
    ['endure', 'Long Exposure', 'Finish an endurance run at 90% accuracy', (d, s) => s.mode === 'endurance' && s.accuracy >= 90],
    ['daily', 'Daily Ritual', 'Complete a daily challenge', (d) => Object.values(d.daily).some((e) => e.completed)],
    ['streak3', 'Three-Day Flame', 'Complete the challenge 3 days running', (d, s, today) => streak(d.daily, today) >= 3],
    ['streak7', 'Seven-Day Lantern', 'Complete the challenge 7 days running', (d, s, today) => streak(d.daily, today) >= 7],
    ['coder', 'Compiler', 'Finish a programming drill at 95% accuracy', (d, s) => s.mode === 'drill-code' && s.accuracy >= 95],
    ['marathon', 'Ten Thousand', 'Type 10,000 characters', (d) => d.totals.chars >= 10000]
  ].map(([id, name, hint, test]) => ({ id, name, hint, test }));

  const MILESTONES = [
    ['Characters typed', 'chars', [1000, 10000, 50000, 100000]],
    ['Tests completed', 'tests', [10, 50, 100, 500]],
    ['Minutes practised', 'minutes', [10, 60, 300, 1000]]
  ];

  const TITLES = ['Novice', 'Apprentice', 'Scribe', 'Typist', 'Artisan', 'Virtuoso', 'Maestro'];

  /* Consecutive completed days ending today or yesterday. */
  function streak(daily, today) {
    const [y, m, d] = today.split('-').map(Number);
    const date = new Date(y, m - 1, d, 12);
    const key = () => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    const done = () => Object.prototype.hasOwnProperty.call(daily, key()) && daily[key()].completed;
    if (!done()) date.setDate(date.getDate() - 1);
    let count = 0;
    while (done()) { count++; date.setDate(date.getDate() - 1); }
    return count;
  }

  /* Level n begins at 50 × n × (n − 1) XP. */
  function level(xp) {
    const n = Math.floor((1 + Math.sqrt(1 + (8 * xp) / 100)) / 2);
    const from = 50 * n * (n - 1);
    const to = 50 * n * (n + 1);
    return { level: n, title: TITLES[Math.min(TITLES.length - 1, Math.floor((n - 1) / 3))], from, to, progress: (xp - from) / (to - from) };
  }

  function skill(sessions) {
    const list = sessions.filter((s) => ranked(s) && s.accuracy >= 90).slice(0, 10);
    if (list.length < 3) return { name: 'Unrated', note: 'Needs 3 ranked tests at 90% accuracy or better.' };
    const avg = list.reduce((a, s) => a + s.wpm, 0) / list.length;
    const name = avg < 25 ? 'Beginner' : avg < 40 ? 'Developing' : avg < 60 ? 'Fluent' : avg < 80 ? 'Advanced' : 'Expert';
    return { name, note: `Average of your last ${list.length} clean ranked tests: ${Math.round(avg)} WPM.` };
  }

  const xpFor = (entry) => Math.round((entry.correct / 5) * (entry.accuracy / 100) ** 2) + (entry.accuracy >= 95 ? 5 : 0);

  /* Mutates data (already a fresh copy from Store.apply) and reports the rewards. */
  function reward(data, entry, { dailyKey = null, goal = 0, today }) {
    let xp = xpFor(entry);
    let daily = null;
    if (dailyKey) {
      const old = data.daily[dailyKey] || { wpm: 0, accuracy: 0, goal, completed: false, attempts: 0 };
      const met = entry.accuracy >= goal;
      daily = { met, firstCompletion: met && !old.completed, goal };
      if (daily.firstCompletion) xp += 100;
      // Keep the best attempt: a completed run outranks an incomplete one.
      const better = met && !old.completed ? true : met === old.completed && entry.wpm > old.wpm;
      data.daily[dailyKey] = {
        wpm: better ? entry.wpm : old.wpm,
        accuracy: better ? entry.accuracy : old.accuracy,
        goal, completed: old.completed || met, attempts: old.attempts + 1
      };
    }
    entry.xp = xp;
    const before = level(data.totals.xp).level;
    data.totals.xp += xp;
    const unlocked = ACHIEVEMENTS.filter((a) => !data.achievements[a.id] && a.test(data, entry, today));
    unlocked.forEach((a) => { data.achievements[a.id] = entry.date; });
    return { xp, daily, unlocked, levelUp: level(data.totals.xp).level > before ? level(data.totals.xp) : null };
  }

  const api = { ACHIEVEMENTS, MILESTONES, level, skill, streak, xpFor, reward };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Progression = api;
})(this);
