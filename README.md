# ECHOTYPE — Definitive Typing Intelligence Edition

*Every keystroke leaves a trace.*

A cinematic typing laboratory built with plain HTML, CSS and JavaScript. It measures how you type, points out where you struggle using fixed rules, and builds practice from your own history. No frameworks, build step, dependencies, accounts or servers.

**Live demo:** <https://sagnic05.github.io/ECHOTYPE/>

## Screenshots

Captured from the real app, using scripted typing at a human pace.

![Typing studio with live statistics and keyboard guide](assets/screenshots/studio.png)
![Results screen with performance timeline](assets/screenshots/results.png)
![Performance analytics](assets/screenshots/analytics.png)
![Practice studio](assets/screenshots/practice.png)
![Progress, daily challenge and achievements](assets/screenshots/progress.png)

## Features

**Modes**
- Timed (15, 30, 60, 120 s) and word count (25, 50, 100)
- Quote, Accuracy (the cursor waits for the right key), Sprint (10 words), Endurance (5 minutes), Adaptive (levels 1 to 5), Daily challenge, Custom text

**Live feedback**
- WPM, raw WPM, accuracy, consistency, correct and incorrect counts
- Animated caret (line, block or underline), automatic scrolling, keystroke rhythm trace
- On-screen keyboard (QWERTY, Dvorak, Colemak) showing the next key, hits, misses and a weak-key heatmap

**Typing intelligence (rule-based, not AI)**
- Weak letters and letter pairs, slow keys, repeatedly missed words, accuracy and consistency checks
- Recommended sessions you can start directly

**Practice studio** — weak keys, common words, programming terms, numbers and symbols, capitalization, punctuation, custom text, three difficulty levels

**Analytics** — WPM, accuracy and consistency history, mode comparison, records per mode, 16-week activity calendar, heatmap, recent sessions

**Progress** — deterministic daily challenge with history and streaks, XP, levels, skill rating, 15 achievements, milestones

**Settings** — font size and face, caret style, reduced motion, keyboard options, JSON export and import, reset with confirmation

## Keyboard shortcuts

| Keys | Action |
| --- | --- |
| `Tab` then `Enter` (from the typing field) | Restart |
| `Ctrl`/`Cmd` + `Enter` | Start the clock, or restart |
| `Esc` | Exit focus mode |
| `Alt` + `P` | Pause or resume |
| `Alt` + `F` | Focus mode |
| `Alt` + `K` | Show or hide the keyboard |
| `Alt` + `1`…`5` | Studio, Practice, Analytics, Progress, Settings |

On macOS, `Alt` is the `Option` key.

## Calculations

| Measure | Definition |
| --- | --- |
| WPM | correct characters in the final text ÷ 5 ÷ minutes |
| Raw WPM | all keystrokes (not Backspace) ÷ 5 ÷ minutes |
| Accuracy | correct keystrokes ÷ all keystrokes; a fixed mistake still counts |
| Consistency | 100 × (1 − standard deviation ÷ mean) of keystrokes per whole second, floored at 0; needs 3 s |
| XP | (correct characters ÷ 5) × accuracy², +5 at 95% accuracy, +100 for the first daily completion each day |

Paused time is excluded. Gaps over 2 seconds are ignored when measuring slow keys. Runs under 10 keystrokes are not saved. Best and average figures use ranked modes only (everything except drills and custom text).

### Analysis rules

A key is *weak* after 8 presses with at least 5% missed; a pair after 5 with at least 8%. A key or pair is *slow* when it takes over 1.35× your median (with enough timed presses). Accuracy advice triggers below 95%, consistency advice below 60%.

## Architecture

The logic modules have no DOM access and are unit tested in Node. The view modules only render, and `app.js` connects them.

```
index.html            markup for all views
sw.js                 offline cache
css/                  style · animations · responsive
js/
  typing-engine.js    keystrokes, timing, metrics           (pure)
  content.js          modes, drills, daily challenge        (pure)
  wordbank.js         word bank and passages                (pure)
  analysis.js         rule-based analysis                   (pure)
  progression.js      XP, achievements, streaks             (pure)
  storage.js          persistence, migration, import/export
  charts.js           SVG charts
  keyboard.js         keyboard guide and heatmap
  results.js          results view
  statistics.js       analytics view
  practice.js         practice and progress views
  app.js              test lifecycle, input, settings, shortcuts
assets/               logo, favicon, screenshots
tests/                unit and browser tests
```

## Installation

```bash
git clone https://github.com/sagnic05/ECHOTYPE.git
cd ECHOTYPE
python3 -m http.server 8000
```

Open <http://localhost:8000>. Opening `index.html` directly also works, without the offline cache.

## Deploy to GitHub Pages

1. Create a repository named `ECHOTYPE` and push these files to `main`, with `index.html` at the root.
2. Go to **Settings → Pages → Build and deployment**.
3. Choose **Deploy from a branch**, then `main` and `/ (root)`.
4. After a short build, the site is served at <https://sagnic05.github.io/ECHOTYPE/>.

All paths are relative. When you change files, bump `CACHE` in `sw.js` so old cached copies are cleared.

## Offline use

After one visit over HTTPS or localhost, a service worker lets the app reload without a connection.

## Browser compatibility

Tested automatically in Chromium only. It uses standard features (`<dialog>`, `ResizeObserver`, service workers, SVG) that current Firefox, Safari and Edge support, but those browsers and physical mobile keyboards have not been tested.

## Privacy and data

Everything stays in your browser's LocalStorage: up to 300 sessions, totals, records, key statistics, mistyped words (which can include words from your custom text), settings and your custom passage. Nothing is sent anywhere. Clearing site data removes it, so export a backup if it matters. History from the first ECHOTYPE release is migrated automatically when served from the same address.

## Testing

See [TESTING.md](TESTING.md).

## License

MIT. See [LICENSE](LICENSE).
