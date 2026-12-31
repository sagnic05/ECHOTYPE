/* Practice studio and progress (daily challenge, XP, badges) views. */
(function (root) {
  'use strict';

  const $ = (id) => document.getElementById(id);

  const DRILLS = [
    ['drill-weak', 'Weak keys', 'Words chosen around the keys and pairs you miss or type slowly.'],
    ['drill-common', 'Common words', 'Everyday words for fluency and rhythm.'],
    ['drill-code', 'Programming terms', 'Vocabulary, plus short code fragments on medium and hard.'],
    ['drill-numbers', 'Numbers and symbols', 'Figures, prices and, on hard, brackets and operators.'],
    ['drill-capitals', 'Capitalization', 'Names, places and mixed-case words.'],
    ['drill-punctuation', 'Punctuation', 'Commas, stops, quotes and apostrophes.'],
    ['custom', 'Your own text', 'Paste or write any passage.']
  ];

  function node(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }

  function card(title, body, action, mode) {
    const box = node('article', 'glass card');
    box.append(node('h3', '', title), node('p', '', body));
    if (action) {
      const button = node('button', 'btn', action);
      button.type = 'button';
      button.dataset.start = mode;
      button.setAttribute('aria-label', `${action}: ${title}`);
      box.append(button);
    }
    return box;
  }

  function renderPractice(data, difficulty) {
    const report = Analysis.analyze(data);
    const rec = $('recommendations');
    rec.textContent = '';
    report.recommendations.slice(0, 3).forEach((r) => rec.append(card(r.title, r.why, 'Start now', r.mode)));
    const drills = $('drills');
    drills.textContent = '';
    DRILLS.forEach(([mode, title, body]) => drills.append(card(title, body, mode === 'custom' ? 'Write text' : 'Practise', mode)));
    document.querySelectorAll('[data-difficulty]').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.difficulty) === difficulty)));
    const focus = report.keys.concat(report.pairs).map((k) => k.key).slice(0, 8);
    $('focusKeys').textContent = focus.length ? `Current weak-key focus: ${focus.join('  ')}` : 'No weak keys measured yet, so weak-key training starts with common words.';
  }

  function renderProgress(data) {
    const today = Content.dateKey();
    const challenge = Content.daily(today);
    const entry = data.daily[today];
    $('dailyName').textContent = challenge.name;
    $('dailyGoal').textContent = `Goal: finish with at least ${challenge.goal}% accuracy. Same text all day.`;
    $('dailyStatus').textContent = !entry ? 'Not attempted today'
      : entry.completed ? `✓ Completed · ${Math.round(entry.wpm)} WPM · ${Math.floor(entry.accuracy)}%`
      : `Attempted ${entry.attempts}× · best ${Math.floor(entry.accuracy)}% accuracy`;
    const streak = Progression.streak(data.daily, today);
    $('dailyStreak').textContent = `Current streak: ${streak} day${streak === 1 ? '' : 's'}`;

    const level = Progression.level(data.totals.xp);
    $('levelName').textContent = `Level ${level.level} · ${level.title}`;
    $('levelXp').textContent = `${data.totals.xp.toLocaleString()} XP · ${(level.to - data.totals.xp).toLocaleString()} to next level`;
    $('levelBar').style.transform = `scaleX(${level.progress})`;
    const skill = Progression.skill(data.sessions);
    $('skillName').textContent = `Skill: ${skill.name}`;
    $('skillNote').textContent = skill.note;

    const badges = $('badges');
    badges.textContent = '';
    Progression.ACHIEVEMENTS.forEach((a) => {
      const got = data.achievements[a.id];
      const li = node('li', got ? 'badge-card got' : 'badge-card');
      li.append(node('strong', '', `${got ? '★' : '☆'} ${a.name}`), node('span', '', a.hint),
        node('em', '', got ? `Unlocked ${new Date(got).toLocaleDateString()}` : 'Locked'));
      badges.append(li);
    });

    const values = { chars: data.totals.chars, tests: data.totals.tests, minutes: data.totals.seconds / 60 };
    const miles = $('milestones');
    miles.textContent = '';
    Progression.MILESTONES.forEach(([title, field, steps]) => {
      const value = values[field];
      const next = steps.find((s) => value < s);
      const li = node('li');
      const bar = node('div', 'progress');
      const fill = node('i');
      fill.style.transform = `scaleX(${next ? value / next : 1})`;
      bar.append(fill);
      li.append(node('span', '', next ? `${title}: ${Math.floor(value).toLocaleString()} of ${next.toLocaleString()}` : `${title}: all milestones reached`), bar);
      miles.append(li);
    });

    const body = $('dailyHistory');
    body.textContent = '';
    Object.keys(data.daily).sort().reverse().slice(0, 30).forEach((key) => {
      const d = data.daily[key];
      const tr = node('tr');
      const th = node('th', '', key);
      th.scope = 'row';
      tr.append(th, node('td', '', Content.daily(key).name), node('td', '', Math.round(d.wpm)), node('td', '', `${Math.floor(d.accuracy)}%`), node('td', '', d.completed ? 'Completed' : 'Missed goal'));
      body.append(tr);
    });
    if (!body.children.length) {
      const tr = node('tr');
      const td = node('td', '', 'No challenges attempted yet.');
      td.colSpan = 5;
      tr.append(td);
      body.append(tr);
    }
  }

  root.Practice = { renderPractice, renderProgress };
})(this);
