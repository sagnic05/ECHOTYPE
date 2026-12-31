/* Rule-based performance analysis. Fixed thresholds applied to your own history; no AI. */
(function (root) {
  'use strict';

  const RULES = { keyMin: 8, keyRate: 0.05, pairMin: 5, pairRate: 0.08, slow: 1.35, accuracy: 95, consistency: 60 };

  const mean = (list) => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : null);

  function weakest(map, min, rate) {
    return Object.entries(map)
      .filter(([k, s]) => !k.includes(' ') && s.n >= min && s.miss / s.n >= rate)
      .map(([k, s]) => ({ key: k, rate: s.miss / s.n, miss: s.miss, n: s.n }))
      .sort((a, b) => b.rate - a.rate || b.miss - a.miss)
      .slice(0, 6);
  }

  function slowest(map) {
    const timed = Object.entries(map).filter(([k, s]) => !k.includes(' ') && s.timed >= 5);
    if (timed.length < 5) return [];
    const times = timed.map(([, s]) => s.ms / s.timed).sort((a, b) => a - b);
    const median = times[Math.floor(times.length / 2)];
    return timed
      .map(([k, s]) => ({ key: k, ms: s.ms / s.timed }))
      .filter((x) => x.ms > median * RULES.slow)
      .sort((a, b) => b.ms - a.ms)
      .slice(0, 6);
  }

  function analyze(data) {
    const ranked = data.sessions.filter((s) => s.mode !== 'custom' && !s.mode.startsWith('drill-'));
    const recent = ranked.slice(0, 10);
    const accuracy = mean(recent.map((s) => s.accuracy));
    const consistency = mean(recent.map((s) => s.consistency).filter((v) => v !== null));
    const newer = ranked.slice(0, 5);
    const older = ranked.slice(5, 10);
    const trend = older.length === 5 ? mean(newer.map((s) => s.wpm)) - mean(older.map((s) => s.wpm)) : null;

    const report = {
      sessions: data.sessions.length,
      keys: weakest(data.keys, RULES.keyMin, RULES.keyRate),
      pairs: weakest(data.pairs, RULES.pairMin, RULES.pairRate),
      slowKeys: slowest(data.keys),
      slowPairs: slowest(data.pairs),
      words: Object.entries(data.words).filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1]).slice(0, 6),
      accuracy, consistency, trend,
      insights: [],
      recommendations: []
    };

    const say = (text) => report.insights.push(text);
    const suggest = (title, why, mode) => report.recommendations.push({ title, why, mode });
    const pct = (x) => Math.round(x * 100);

    if (data.sessions.length < 3) {
      say(`Finish ${3 - data.sessions.length} more test(s) for a fuller reading.`);
    }
    if (report.keys.length) {
      const list = report.keys.slice(0, 3).map((k) => `${k.key} (${pct(k.rate)}%)`).join(', ');
      say(`Keys you miss most often: ${list}.`);
    }
    if (report.pairs.length) say(`Weak combinations: ${report.pairs.slice(0, 3).map((p) => p.key).join(', ')}.`);
    if (report.slowKeys.length) say(`Slower than your usual pace on: ${report.slowKeys.slice(0, 3).map((k) => k.key).join(', ')}.`);
    if (report.words.length) say(`Words that keep catching you: ${report.words.slice(0, 3).map((w) => w[0]).join(', ')}.`);
    if (accuracy !== null) {
      say(accuracy < RULES.accuracy
        ? `Recent accuracy is ${accuracy.toFixed(1)}%. Ease off until it passes ${RULES.accuracy}%.`
        : `Recent accuracy is a solid ${accuracy.toFixed(1)}%.`);
    }
    if (consistency !== null) {
      say(consistency < RULES.consistency
        ? `Your pace is uneven (consistency ${Math.round(consistency)}%). Aim for a steady rhythm.`
        : `Your rhythm is steady (consistency ${Math.round(consistency)}%).`);
    }
    if (trend !== null) {
      say(`Your last five ranked tests averaged ${Math.abs(trend).toFixed(1)} WPM ${trend >= 0 ? 'faster' : 'slower'} than the five before.`);
    }

    if (report.keys.length || report.pairs.length) suggest('Weak-key training', 'Words built around the keys and pairs you miss.', 'drill-weak');
    else if (report.slowKeys.length) suggest('Slow-key training', 'Words built around the keys that take you longest.', 'drill-weak');
    if (accuracy !== null && accuracy < RULES.accuracy) suggest('Accuracy mode', 'The cursor waits until each key is right.', 'accuracy');
    if (consistency !== null && consistency < RULES.consistency) suggest('Common words', 'Familiar words help you settle into an even rhythm.', 'drill-common');
    if (data.sessions.length >= 3) {
      const has = (prefix) => data.sessions.some((s) => s.mode.startsWith(prefix));
      if (!has('drill-punctuation')) suggest('Punctuation practice', 'You have not practised punctuation yet.', 'drill-punctuation');
      else if (!has('drill-numbers')) suggest('Numbers and symbols', 'You have not practised numbers yet.', 'drill-numbers');
    }
    if (!report.recommendations.length) {
      suggest(data.sessions.length < 3 ? 'Common words' : 'Adaptive test', data.sessions.length < 3
        ? 'A gentle way to give the analysis something to read.'
        : 'No clear weakness found, so raise the difficulty.', data.sessions.length < 3 ? 'drill-common' : 'adaptive');
    }
    return report;
  }

  /* Raise the adaptive level on clean, steady runs; lower it when accuracy slips. */
  function nextLevel(level, result) {
    if (result.accuracy >= 96 && (result.consistency === null || result.consistency >= 55)) return Math.min(5, level + 1);
    if (result.accuracy < 90) return Math.max(1, level - 1);
    return level;
  }

  const api = { RULES, analyze, nextLevel };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Analysis = api;
})(this);
