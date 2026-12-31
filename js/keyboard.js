/* On-screen keyboard guide and mistake heatmap. It shows keys; it does not remap your input. */
(function (root) {
  'use strict';

  /* Each string is one row of keys: unshifted characters, then shifted ones. */
  const LAYOUTS = {
    qwerty: [['`1234567890-=', '~!@#$%^&*()_+'], ['qwertyuiop[]\\', 'QWERTYUIOP{}|'], ["asdfghjkl;'", 'ASDFGHJKL:"'], ['zxcvbnm,./', 'ZXCVBNM<>?']],
    dvorak: [['`1234567890[]', '~!@#$%^&*(){}'], ["',.pyfgcrl/=\\", '"<>PYFGCRL?+|'], ['aoeuidhtns-', 'AOEUIDHTNS_'], [';qjkxbmwvz', ':QJKXBMWVZ']],
    colemak: [['`1234567890-=', '~!@#$%^&*()_+'], ['qwfpgjluy;[]\\', 'QWFPGJLUY:{}|'], ["arstdhneio'", 'ARSTDHNEIO"'], ['zxcvbkm,./', 'ZXCVBKM<>?']]
  };

  function create(container, layoutName) {
    const layout = LAYOUTS[layoutName] || LAYOUTS.qwerty;
    const byChar = new Map();
    const shifts = [];
    let expected = [];
    container.textContent = '';

    const key = (row, cls, label) => {
      const k = document.createElement('span');
      k.className = `key ${cls}`;
      k.textContent = label;
      row.append(k);
      return k;
    };

    layout.forEach(([low, high], r) => {
      const row = document.createElement('div');
      row.className = 'row';
      if (r === 3) shifts.push(key(row, 'wide', 'shift'));
      [...low].forEach((ch, i) => {
        const node = key(row, '', ch);
        node.dataset.chars = ch + high[i];
        byChar.set(ch, { node, shift: false });
        byChar.set(high[i], { node, shift: true });
      });
      if (r === 3) shifts.push(key(row, 'wide', 'shift'));
      container.append(row);
    });
    const row = document.createElement('div');
    row.className = 'row';
    byChar.set(' ', { node: key(row, 'space', 'space'), shift: false });
    container.append(row);

    return {
      expect(ch) {
        expected.forEach((n) => n.classList.remove('next'));
        expected = [];
        const hit = byChar.get(ch);
        if (!hit) return;
        expected.push(hit.node);
        if (hit.shift) expected.push(...shifts);
        expected.forEach((n) => n.classList.add('next'));
      },
      flash(ch, ok) {
        const hit = byChar.get(ch);
        if (!hit) return;
        const cls = ok ? 'hit' : 'miss';
        hit.node.classList.remove('hit', 'miss');
        hit.node.classList.add(cls);
        clearTimeout(hit.node.timer);
        hit.node.timer = setTimeout(() => hit.node.classList.remove(cls), 220);
      },
      /* stats: { char: { n, miss } } or null to remove the heatmap. */
      heat(stats) {
        container.querySelectorAll('.key[data-chars]').forEach((node) => {
          let n = 0, miss = 0;
          if (stats) [...node.dataset.chars].forEach((ch) => {
            if (Object.prototype.hasOwnProperty.call(stats, ch)) { n += stats[ch].n; miss += stats[ch].miss; }
          });
          const rate = n >= 4 ? miss / n : 0;
          node.style.setProperty('--heat', Math.min(1, rate / 0.15).toFixed(2));
          node.classList.toggle('heated', rate > 0);
          if (stats && n) node.title = `${node.dataset.chars[0]}: ${(rate * 100).toFixed(1)}% missed of ${Math.round(n)}`;
          else node.removeAttribute('title');
        });
      }
    };
  }

  root.Keyboard = { create, LAYOUTS };
})(this);
