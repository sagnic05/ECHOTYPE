# Testing

## How to run

```bash
# Syntax
for f in js/*.js sw.js; do node --check "$f"; done

# Logic (Node 18+, no packages)
node --test tests/unit.test.js

# Browser
pip install playwright
playwright install chromium
python3 tests/e2e.py
```

Playwright is needed only for testing; the app has no dependencies. The browser suite starts its own local server and prints the folder where it saves screenshots.

## Last run: 31 December 2026

- JavaScript syntax check: passed
- Unit tests: 13 of 13 passed
- Browser checks (headless Chromium): 127 passed, 0 failed, no console errors or warnings

## Coverage

| Area | What is checked |
| --- | --- |
| Calculations | WPM, raw, accuracy, consistency; 50 characters in 15 s = 40 WPM |
| Modes | every duration and word count, both text sources; Quote, Sprint, Adaptive, Daily, Custom and a drill run to results; all drills start on easy and hard |
| Controls | pause, resume, restart, retry, focus loss, paste blocking |
| Shortcuts | Tab+Enter, Ctrl+Enter, Esc, Alt+P/F/K/1–5 |
| Progress | XP, achievement unlocks, adaptive level, deterministic daily text, completion, streaks |
| Data | persistence after reload, version 1 migration, export, reset confirmation, import, rejection of bad files |
| Settings | persistence, app and system reduced motion, Dvorak guide, extra-large monospace scrolling |
| Layout | no sideways scrolling at 320, 390, 768 and 1440 px on every view; phone navigation on one row |
| Offline | reload with the network disabled |

## Not covered by automation

Check these by hand before relying on them:

- Firefox, Safari and Edge
- Real phones and tablets, especially autocorrect and predictive keyboards
- Screen readers
- A full 5-minute Endurance run (its duration setup is checked, and it shares the timed-test code)
- A streak across real calendar days (tested with supplied dates)
- The live GitHub Pages deployment
