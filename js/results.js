/* Results screen. */
(function (root) {
  'use strict';

  const $ = (id) => document.getElementById(id);
  let frame = 0;
  let settle = 0;

  const reduced = () => document.documentElement.classList.contains('reduce-motion') || matchMedia('(prefers-reduced-motion: reduce)').matches;

  function countUp(items) {
    const final = () => items.forEach(([id, value, suffix]) => { $(id).textContent = value + suffix; });
    cancelAnimationFrame(frame);
    clearTimeout(settle);
    if (reduced()) return final();
    let start = null;
    const step = (now) => {
      if (start === null) start = now;
      const p = Math.min(1, (now - start) / 700);
      items.forEach(([id, value, suffix]) => { $(id).textContent = Math.round(value * (1 - (1 - p) ** 3)) + suffix; });
      if (p < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    // Guarantees the final figures even if frames are throttled.
    settle = setTimeout(() => { cancelAnimationFrame(frame); final(); }, 800);
  }

  function chips(list, items) {
    list.textContent = '';
    items.forEach((text) => {
      const li = document.createElement('li');
      li.textContent = text;
      list.append(li);
    });
  }

  const signed = (v, unit) => `${v >= 0 ? '+' : '−'}${Math.abs(v).toFixed(1)}${unit}`;

  function show({ label, result, outcome, rewards, mode, minimum, data, next }) {
    const wpm = Math.round(result.wpm);
    const acc = Math.floor(result.accuracy);
    const practice = mode === 'custom' || mode.startsWith('drill-');
    $('resultMode').textContent = label;

    const badge = $('pbBadge');
    badge.classList.toggle('best', outcome.best);
    badge.textContent = !outcome.saved ? `Not saved: fewer than ${minimum} characters typed`
      : mode === 'custom' ? 'Practice run: custom text does not set records'
      : outcome.best ? (outcome.previous === null ? '★ First personal best for this mode' : `★ New personal best, up from ${Math.round(outcome.previous)} WPM`)
      : outcome.previous !== null ? `Your best for this mode is ${Math.round(outcome.previous)} WPM`
      : practice ? 'Practice run' : 'No record set yet';

    const daily = $('dailyNote');
    daily.hidden = !(rewards && rewards.daily);
    if (!daily.hidden) {
      daily.textContent = rewards.daily.met
        ? `Daily challenge complete${rewards.daily.firstCompletion ? ' · +100 XP bonus' : ''}`
        : `Daily goal is ${rewards.daily.goal}% accuracy. Retry to complete it.`;
    }

    countUp([['rWpm', wpm, ''], ['rAcc', acc, '%'], ['rRaw', Math.round(result.raw), '']]);
    $('rCons').textContent = result.consistency === null ? '—' : `${Math.round(result.consistency)}%`;
    $('rTotal').textContent = result.total;
    $('rCorrect').textContent = result.correct;
    $('rWrong').textContent = result.incorrect;
    $('rTime').textContent = `${result.seconds.toFixed(1)}s`;

    const good = result.keystrokes - result.errors;
    $('bGood').textContent = good;
    $('bBad').textContent = result.errors;
    $('bFixed').textContent = result.fixed;
    $('bLeft').textContent = result.incorrect;
    const [a, b] = $('split').children;
    a.style.flex = good;
    b.style.flex = result.errors;
    chips($('missed'), result.missed.length ? result.missed.map(([ch, n]) => `${ch === ' ' ? 'space' : ch} × ${n}`) : ['Nothing missed']);

    // Comparison with earlier sessions of the same mode.
    const rows = [];
    if (outcome.saved && outcome.last) {
      rows.push(['vs previous run', `${signed(result.wpm - outcome.last.wpm, ' WPM')}, ${signed(result.accuracy - outcome.last.accuracy, '% accuracy')}`]);
      const earlier = data.sessions.filter((s) => s.mode === mode).slice(1);
      const average = earlier.reduce((t, s) => t + s.wpm, 0) / earlier.length;
      rows.push([`vs average of ${earlier.length}`, signed(result.wpm - average, ' WPM')]);
      if (outcome.previous !== null) rows.push(['vs previous best', signed(result.wpm - outcome.previous, ' WPM')]);
    } else rows.push(['Comparison', 'Finish this mode again to compare']);
    const compare = $('compare');
    compare.textContent = '';
    rows.forEach(([term, value]) => {
      const row = document.createElement('div');
      const dt = document.createElement('dt');
      const dd = document.createElement('dd');
      dt.textContent = term;
      dd.textContent = value;
      row.append(dt, dd);
      compare.append(row);
    });

    $('xpEarned').textContent = rewards ? `+${rewards.xp} XP` : '+0 XP';
    const level = Progression.level(data.totals.xp);
    $('xpLevel').textContent = `Level ${level.level} · ${level.title}${rewards && rewards.levelUp ? ' · level up!' : ''}`;
    $('xpBar').style.transform = `scaleX(${level.progress})`;
    chips($('unlocks'), rewards && rewards.unlocked.length ? rewards.unlocked.map((u) => `★ ${u.name}`) : ['No new achievements this run']);

    const end = result.samples[result.samples.length - 1].t;
    Charts.line($('chart'), {
      title: 'Performance timeline',
      series: [
        { values: result.samples.map((s) => ({ x: s.t, y: s.wpm })) },
        { values: result.samples.map((s) => ({ x: s.t, y: s.raw })), cls: 'faint' }
      ],
      from: `${Math.round(result.samples[0].t * 10) / 10}s`,
      to: `${Math.round(end * 10) / 10}s`,
      unit: ' WPM'
    });

    $('nextTitle').textContent = next.title;
    $('nextWhy').textContent = next.why;

    const unlocked = rewards && rewards.unlocked.length ? ` Unlocked: ${rewards.unlocked.map((u) => u.name).join(', ')}.` : '';
    return `Test complete. ${wpm} words per minute, ${acc} percent accuracy. ${badge.textContent.replace('★ ', '')}.${unlocked}`;
  }

  root.Results = { show, reduced };
})(this);
