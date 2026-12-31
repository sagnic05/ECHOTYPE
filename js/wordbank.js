(function (root) {
  'use strict';

  const WORDS = ('the of and to in is you that it he was for on are as with his they at be this have from or one had by word ' +
    'but not what all were we when your can said there use an each which she do how their if will up other about out many ' +
    'then them these so some her would make like him into time has look two more write go see number no way could people my ' +
    'than first water been call who oil its now find long down day did get come made may part over new sound take only little ' +
    'work know place year live me back give most very after thing our just name good sentence man think say great where help ' +
    'through much before line right too mean old any same tell boy follow came want show also around form three small set put ' +
    'end does another well large must big even such because turn here why ask went men read need land different home us move ' +
    'try kind hand picture again change off play spell air away animal house point page letter mother answer found study still ' +
    'learn should world high every near add food between own below country plant last school father keep tree never start city ' +
    'earth eye light thought head under story saw left few while along might close something seem next hard open example begin ' +
    'life always those both paper together got group often run important until children side feet car night walk white sea ' +
    'began grow took river four carry state once book hear stop without second later miss idea enough eat face watch far real ' +
    'almost let above girl sometimes mountain cut young talk soon list song being leave family quiet amber copper lantern echo ' +
    'trace ember window harbor evening signal velvet margin ink').split(' ');

  const PASSAGES = [
    'The projector hummed in the dark room, and a single beam of amber light carried dust across the empty seats. Nobody spoke. The first frame arrived slowly, like a memory that had taken the long way home.',
    'Rain tapped the studio glass while she sharpened a pencil, opened her notebook, and wrote one plain sentence. It was not brilliant; it was honest. By midnight there were forty more, and three of them were very good.',
    'A lighthouse keeper does not chase ships. He trims the wick, cleans the lens, and keeps the hour. Patience, practised daily, looks a lot like courage from far away.',
    'At the edge of town, the old clockmaker listened before he touched anything. "Every machine confesses," he said, "if you give it time." Then he wound the spring exactly seven turns.',
    'Good typing is mostly rhythm: relaxed shoulders, light fingers, and eyes that travel a few words ahead. Speed is what remains after the hurry has been removed.',
    'The night train crossed the valley at 11:45, its windows glowing like a strip of film. In the third carriage, a boy counted bridges; in the fourth, his grandmother pretended to sleep.',
    'She labelled every jar in the pantry: cardamom, clove, sea salt, dried orange peel. Order was not her goal. She simply liked knowing where the warmth was kept.',
    'Letters written by hand carry small accidents, such as a blot, a crossed-out word, or a line that climbs uphill. We keep them because the mistakes prove that somebody was really there.',
    'The orchestra tuned for a long minute, then fell silent. When the conductor raised her hand, sixty people drew the same breath, and the hall seemed to lean forward.',
    'Morning came gently over the rooftops. Kettles began to sing, shutters rattled open, and the baker set out 24 loaves to cool beside the door.',
    'An echo is not a copy. It returns thinner, later, and changed by every wall it met; still, you recognise your own voice in it, and you answer.',
    'Restoring a film takes weeks of careful work. Each scratch is found, each frame compared with its neighbours, until the story moves again without stumbling.'
  ];

  function shuffle(list, random = Math.random) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  /* Returns a generator that yields the requested number of words or a passage chunk. */
  function createSource(type, random = Math.random) {
    let queue = [];
    let last = '';
    const nextPassage = () => {
      if (!queue.length) {
        queue = shuffle(PASSAGES, random);
        if (queue[0] === last && queue.length > 1) queue.push(queue.shift());
      }
      last = queue.shift();
      return last;
    };
    const nextWord = () => {
      let w;
      do { w = WORDS[Math.floor(random() * WORDS.length)]; } while (w === last);
      last = w;
      return w;
    };
    return function take(count) {
      if (type === 'words') return Array.from({ length: count }, nextWord).join(' ');
      let words = [];
      while (words.length < count) words = words.concat(nextPassage().split(' '));
      return words;
    };
  }

  /* A test of exactly `count` words, or a long opening for timed tests. */
  function buildTest(type, count, random) {
    const take = createSource(type, random);
    const exact = count > 0;
    const first = take(exact ? count : 80);
    const text = Array.isArray(first) ? (exact ? first.slice(0, count) : first).join(' ') : first;
    const more = () => {
      const chunk = take(40);
      return Array.isArray(chunk) ? chunk.join(' ') : chunk;
    };
    return { text, more: exact ? null : more };
  }

  /* Makes pasted text typeable on an ordinary keyboard. */
  function normalize(text) {
    return String(text)
      .replace(/[\u2018\u2019\u201B\u2032]/g, "'")
      .replace(/[\u201C\u201D\u201F\u2033]/g, '"')
      .replace(/[\u2013\u2014\u2212]/g, '-')
      .replace(/\u2026/g, '...')
      .replace(/[\u200B-\u200D\uFEFF]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  const api = { WORDS, PASSAGES, shuffle, buildTest, normalize };
  if (typeof module !== 'undefined') module.exports = api;
  else root.WordBank = api;
})(this);
