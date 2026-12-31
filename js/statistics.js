/* Analytics view, built only from saved sessions. */
(function (root) {
  'use strict';

  const $ = (id) => document.getElementById(id);
  let labels = {};
  let heatboard = null;

  function cells(body, values) {
    const tr = document.createElement('tr');
    values.forEach((value, i) => {
      const cell = document.createElement(i === 0 ? 'th' : 'td');
      if (i === 0) cell.scope = 'row';
      cell.textContent = value;
      tr.append(cell);
    });
    body.append(tr);
  }

  function emptyRow(body, columns, message) {
    const tr = document.createElement('tr');
    const td = document.createElement('td');
    td.colSpan = columns;
    td.textContent = message;
    tr.append(td);
    body.append(tr);
  }

  function list(node, items, empty) {
    node.textContent = '';
    (items.length ? items : [empty]).forEach((text) => {
      const li = document.createElement('li');
      li.textContent = text;
      node.append(li);
    });
  }

  const day = (ms) => new Date(ms).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
  const when = (ms) => new Date(ms).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
  const whole = (v) => (v === null ? '—' : Math.round(v));
  const percent = (v) => (v === null ? '—' : `${Math.floor(v)}%`);

  function graphs(data) {
    const filter = $('chartMode').value;
    const picked = data.sessions
      .filter((s) => (filter === 'ranked' ? Store.isRanked(s.mode) : s.mode === filter))
      .slice(0, 50)
      .reverse();
    const points = (field) => picked.map((s, i) => ({ x: i, y: s[field] }));
    const range = picked.length ? { from: day(picked[0].date), to: day(picked[picked.length - 1].date) } : { from: '', to: '' };
    Charts.line($('wpmChart'), Object.assign({ title: 'WPM history', unit: ' WPM', series: [{ values: points('wpm') }] }, range));
    Charts.line($('accChart'), Object.assign({ title: 'Accuracy history', unit: '%', max: 100, series: [{ values: points('accuracy') }] }, range));
    Charts.line($('consChart'), Object.assign({ title: 'Consistency history', unit: '%', max: 100, empty: 'Needs a test of 3 seconds or more', series: [{ values: points('consistency') }] }, range));

    // Improvement: first five against latest five in the selection.
    const all = data.sessions.filter((s) => (filter === 'ranked' ? Store.isRanked(s.mode) : s.mode === filter));
    if (all.length < 10) $('improvement').textContent = `Speed improvement appears after 10 tests in this selection (${all.length} so far).`;
    else {
      const latest = mean(all.slice(0, 5).map((s) => s.wpm));
      const first = mean(all.slice(-5).map((s) => s.wpm));
      $('improvement').textContent = `Latest five average ${Math.round(latest)} WPM, earliest five stored average ${Math.round(first)} WPM: ${latest >= first ? '+' : '−'}${Math.abs(latest - first).toFixed(1)} WPM.`;
    }
  }

  function render(data, modeLabels, layout) {
    labels = modeLabels;
    const t = data.totals;
    $('sBest').textContent = t.scored ? Math.round(t.bestWpm) : '—';
    $('sAcc').textContent = t.scored ? `${Math.floor(t.bestAccuracy)}%` : '—';
    $('sAvg').textContent = t.scored ? Math.round(t.wpmSum / t.scored) : '—';
    $('sTests').textContent = t.tests.toLocaleString();
    $('sChars').textContent = t.chars.toLocaleString();

    const select = $('chartMode');
    const current = select.value || 'ranked';
    select.textContent = '';
    select.append(new Option('All ranked tests', 'ranked'));
    Object.keys(labels).filter((m) => data.sessions.some((s) => s.mode === m)).forEach((m) => select.append(new Option(labels[m], m)));
    select.value = [...select.options].some((o) => o.value === current) ? current : 'ranked';
    select.onchange = () => graphs(data);
    graphs(data);

    Charts.activity($('activity'), data.days, Store.dayKey);

    const rec = $('records');
    rec.textContent = '';
    Object.keys(labels).filter((m) => data.records[m]).forEach((m) => {
      const r = data.records[m];
      cells(rec, [labels[m], Math.round(r.wpm), percent(r.accuracy), day(r.date)]);
    });
    if (!rec.children.length) emptyRow(rec, 4, 'Finish a test to set your first record.');

    const compare = $('modeCompare');
    compare.textContent = '';
    const bars = [];
    Object.keys(labels).forEach((m) => {
      const runs = data.sessions.filter((s) => s.mode === m);
      if (!runs.length) return;
      const steady = runs.map((s) => s.consistency).filter((v) => v !== null);
      const avg = mean(runs.map((s) => s.wpm));
      cells(compare, [labels[m], runs.length, Math.round(avg), percent(mean(runs.map((s) => s.accuracy))), steady.length ? percent(mean(steady)) : '—']);
      bars.push({ label: labels[m], value: avg, count: runs.length });
    });
    if (!bars.length) emptyRow(compare, 5, 'No sessions to compare yet.');
    const short = (l) => l.replace(' seconds', 's').replace(' words', 'w').replace('Drill: ', '').slice(0, 6);
    Charts.bars($('compareChart'), { title: 'Average WPM by mode', unit: ' WPM', items: bars.sort((a, b) => b.count - a.count).slice(0, 7).map((b) => ({ label: b.label, short: short(b.label), value: b.value })) });

    const hist = $('history');
    hist.textContent = '';
    data.sessions.slice(0, 20).forEach((r) => {
      cells(hist, [when(r.date), labels[r.mode] || r.mode, Math.round(r.wpm), whole(r.raw), percent(r.accuracy), percent(r.consistency), `${r.seconds.toFixed(1)}s`]);
    });
    if (!data.sessions.length) emptyRow(hist, 7, 'No tests yet.');

    const report = Analysis.analyze(data);
    list($('insights'), report.insights, 'No insights yet.');
    const share = (w) => `${w.key}  ${Math.round(w.rate * 100)}% of ${Math.round(w.n)}`;
    list($('weakKeys'), report.keys.map(share), 'No weak keys found yet');
    list($('weakPairs'), report.pairs.map(share), 'No weak pairs found yet');
    list($('slowPairs'), report.slowKeys.concat(report.slowPairs).slice(0, 8).map((s) => `${s.key}  ${Math.round(s.ms)} ms`), 'Nothing unusually slow');
    list($('badWords'), report.words.map(([w, n]) => `${w} × ${n}`), 'No repeated mistakes');

    heatboard = Keyboard.create($('heatKeyboard'), layout);
    heatboard.heat(data.keys);

    $('clearBtn').disabled = !t.tests;
  }

  root.Statistics = { render };
})(this);
