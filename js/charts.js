/* Small native SVG charts. */
(function (root) {
  'use strict';

  const NS = 'http://www.w3.org/2000/svg';
  const W = 600, H = 240, L = 64, R = 584, T = 16, B = 204;
  let ids = 0;

  function el(name, attrs, text) {
    const node = document.createElementNS(NS, name);
    Object.entries(attrs || {}).forEach(([k, v]) => node.setAttribute(k, v));
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function frame(svg, title, desc) {
    svg.textContent = '';
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.setAttribute('role', 'img');
    const id = `chart-${++ids}`;
    svg.setAttribute('aria-labelledby', `${id}t ${id}d`);
    svg.append(el('title', { id: `${id}t` }, title), el('desc', { id: `${id}d` }, desc));
  }

  function axis(svg, top) {
    for (let i = 0; i <= 4; i++) {
      const v = (top / 4) * i;
      const y = B - (v / top) * (B - T);
      svg.append(el('line', { class: 'grid', x1: L, x2: R, y1: y, y2: y }));
      svg.append(el('text', { x: L - 10, y: y + 4, 'text-anchor': 'end' }, Math.round(v)));
    }
  }

  function nothing(svg, title, message) {
    frame(svg, title, message);
    svg.append(el('text', { x: W / 2, y: H / 2, 'text-anchor': 'middle' }, message));
  }

  /* series: [{ values: [{x, y}], cls }] */
  function line(svg, { title, series, from, to, max, unit = '', empty = 'No data yet' }) {
    const all = series.flatMap((s) => s.values.filter((p) => p.y !== null));
    if (!all.length) return nothing(svg, title, empty);
    const ys = all.map((p) => p.y);
    const top = max || Math.max(20, Math.ceil(Math.max(...ys) / 20) * 20);
    const x0 = Math.min(...all.map((p) => p.x));
    const x1 = Math.max(...all.map((p) => p.x));
    const x = (v) => (x1 === x0 ? (L + R) / 2 : L + ((v - x0) / (x1 - x0)) * (R - L));
    const y = (v) => B - (Math.min(v, top) / top) * (B - T);
    const main = series[0].values.filter((p) => p.y !== null);
    frame(svg, title, `${main.length} points. Latest ${Math.round(main[main.length - 1].y)}${unit}, highest ${Math.round(Math.max(...main.map((p) => p.y)))}${unit}.`);
    axis(svg, top);
    series.forEach((s, i) => {
      const pts = s.values.filter((p) => p.y !== null).map((p) => `${x(p.x).toFixed(1)},${y(p.y).toFixed(1)}`);
      if (!pts.length) return;
      if (i === 0 && pts.length > 1) svg.append(el('path', { class: 'area', d: `M${pts[0].split(',')[0]},${B} L${pts.join(' L')} L${pts[pts.length - 1].split(',')[0]},${B} Z` }));
      if (pts.length > 1) svg.append(el('path', { class: `line ${s.cls || ''}`, pathLength: 1, d: `M${pts.join(' L')}` }));
      const [cx, cy] = pts[pts.length - 1].split(',');
      svg.append(el('circle', { cx, cy, r: i ? 3 : 5 }));
    });
    svg.append(el('text', { x: L, y: 234 }, from), el('text', { x: R, y: 234, 'text-anchor': 'end' }, to));
  }

  function bars(svg, { title, items, unit = '', empty = 'No data yet' }) {
    if (!items.length) return nothing(svg, title, empty);
    const top = Math.max(20, Math.ceil(Math.max(...items.map((i) => i.value)) / 20) * 20);
    frame(svg, title, items.map((i) => `${i.label}: ${Math.round(i.value)}${unit}`).join(', '));
    axis(svg, top);
    const slot = (R - L) / items.length;
    items.forEach((item, i) => {
      const h = (item.value / top) * (B - T);
      const width = Math.min(56, slot * 0.6);
      const cx = L + slot * i + slot / 2;
      svg.append(el('rect', { class: 'bar', x: cx - width / 2, y: B - h, width, height: h, rx: 4 }));
      svg.append(el('text', { x: cx, y: 234, 'text-anchor': 'middle' }, item.short || item.label));
    });
  }

  /* Calendar of the last 16 weeks, one column per week starting Sunday. */
  function activity(svg, days, keyFor, now = new Date()) {
    const weeks = 16, size = 20, gap = 4;
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12);
    start.setDate(start.getDate() - start.getDay() - (weeks - 1) * 7);
    const cells = [];
    for (const d = new Date(start); keyFor(d.getTime()) <= keyFor(now.getTime()); d.setDate(d.getDate() + 1)) {
      const key = keyFor(d.getTime());
      cells.push({ key, tests: days[key] ? days[key].tests : 0 });
    }
    const active = cells.filter((c) => c.tests).length;
    const total = cells.reduce((a, c) => a + c.tests, 0);
    frame(svg, 'Daily activity', `${total} tests across ${active} days in the last ${weeks} weeks.`);
    svg.setAttribute('viewBox', `0 0 ${weeks * (size + gap)} ${7 * (size + gap)}`);
    cells.forEach((c, i) => {
      const heat = c.tests === 0 ? 0 : c.tests < 3 ? 1 : c.tests < 6 ? 2 : c.tests < 10 ? 3 : 4;
      const rect = el('rect', { class: `day d${heat}`, x: Math.floor(i / 7) * (size + gap), y: (i % 7) * (size + gap), width: size, height: size, rx: 4 });
      rect.append(el('title', {}, `${c.key}: ${c.tests} test${c.tests === 1 ? '' : 's'}`));
      svg.append(rect);
    });
  }

  root.Charts = { line, bars, activity };
})(this);
