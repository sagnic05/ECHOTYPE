<div align="center">

# ⌨️ ECHOTYPE

### Cinematic Typing Intelligence Studio

*Every keystroke leaves a trace.*

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)

![Version](https://img.shields.io/badge/Edition-Definitive-FFB347?style=for-the-badge)
![License](https://img.shields.io/badge/License-MIT-green?style=for-the-badge)
![Architecture](https://img.shields.io/badge/Architecture-Vanilla_JS-F59E0B?style=for-the-badge)
![Offline](https://img.shields.io/badge/Offline-Ready-blue?style=for-the-badge)
![Dependencies](https://img.shields.io/badge/Dependencies-Zero-success?style=for-the-badge)

[🚀 Launch Live Demo](https://sagnic05.github.io/ECHOTYPE/) · [📂 Source Code](https://github.com/sagnic05/ECHOTYPE) · [🐛 Report an Issue](https://github.com/sagnic05/ECHOTYPE/issues)

</div>

---

## 🌐 Live Experience

**Live Website:** https://sagnic05.github.io/ECHOTYPE/

ECHOTYPE is a cinematic, browser-based typing laboratory that transforms ordinary typing practice into an interactive performance-training experience.

Beyond measuring typing speed, ECHOTYPE analyzes keystroke behavior, identifies weaknesses, generates personalized practice sessions, and tracks long-term improvement.

Built entirely with **HTML, CSS and Vanilla JavaScript**, without frameworks, external APIs, subscriptions or backend infrastructure.

---

## 📸 Screenshots

### Typing Studio

![Typing Studio](assets/screenshots/studio.png)

### Performance Results

![Performance Results](assets/screenshots/results.png)

### Intelligence & Analytics

![Performance Analytics](assets/screenshots/analytics.png)

### Practice Studio

![Practice Studio](assets/screenshots/practice.png)

### Progress & Achievements

![Progress Dashboard](assets/screenshots/progress.png)

---

## ✨ Key Features

### 🎯 Multiple Typing Modes

| Mode | Description |
|---|---|
| Timed | 15, 30, 60 and 120-second typing tests |
| Word Count | 25, 50 and 100-word challenges |
| Quote | Practice natural sentences and quotations |
| Accuracy | Advance only after typing the correct character |
| Sprint | High-speed 10-word challenge |
| Endurance | Five-minute sustained typing test |
| Adaptive | Progressive difficulty across five levels |
| Daily Challenge | Deterministic daily typing challenge |
| Custom Text | Practice your own passages |

---

### ⚡ Real-Time Typing Intelligence

Monitor your performance while typing with:

- Words per minute (WPM)
- Raw typing speed
- Accuracy percentage
- Typing consistency
- Correct and incorrect keystroke counts
- Keystroke rhythm visualization
- Animated typing caret
- Automatic text scrolling
- Live keyboard feedback

---

### 🧠 Rule-Based Performance Analysis

ECHOTYPE analyzes typing behavior to identify specific areas requiring improvement.

- Weak letter detection
- Problematic letter-pair analysis
- Slow-key identification
- Frequently mistyped words
- Accuracy-based recommendations
- Consistency evaluation
- Personalized practice recommendations

The intelligence engine operates locally using deterministic rules rather than external AI services.

---

### ⌨️ Interactive Keyboard Guide

<details>
<summary>Supported keyboard features</summary>

- QWERTY layout
- Dvorak layout
- Colemak layout
- Next-key highlighting
- Correct-key feedback
- Incorrect-key feedback
- Weak-key heatmap
- Keyboard visibility controls

</details>

---

### 🏋️ Practice Studio

Target specific weaknesses through focused training sessions.

- Weak-key drills
- Common English words
- Programming terminology
- Numbers and symbols
- Capitalization exercises
- Punctuation exercises
- Custom text practice
- Three difficulty levels

---

### 📊 Performance Analytics

Track improvement through interactive visualizations and historical statistics.

- WPM history
- Accuracy trends
- Consistency trends
- Performance comparison across modes
- Personal records
- Recent typing sessions
- Keyboard performance heatmap
- 16-week activity calendar

---

### 🏆 Gamification & Progression

Turn consistent typing practice into a rewarding experience.

- Experience points (XP)
- Level progression
- Skill rating
- Daily challenges
- Challenge history
- Activity streaks
- 15 unlockable achievements
- Performance milestones

---

### 🎨 Cinematic User Experience

- Immersive visual identity
- Animated interface transitions
- Dynamic typing caret
- Focus mode
- Responsive layout
- Keyboard-first navigation
- Customizable typography
- Reduced-motion support
- Offline-ready experience

---

### ⚙️ Customization

- Font size and typeface
- Caret styles
- Keyboard layouts
- Keyboard visibility
- Reduced-motion preferences
- JSON data export and import
- Confirmed data reset

---

## 📈 Performance Metrics

| Metric | Calculation |
|---|---|
| WPM | Correct characters ÷ 5 ÷ minutes |
| Raw WPM | Total keystrokes excluding Backspace ÷ 5 ÷ minutes |
| Accuracy | Correct keystrokes ÷ total keystrokes |
| Consistency | 100 × (1 − standard deviation ÷ mean) of per-second keystrokes |
| XP | Correct characters ÷ 5 × accuracy², with bonuses |

### XP Bonuses

- **+5 XP** for achieving at least 95% accuracy.
- **+100 XP** for the first daily challenge completion each day.

### Intelligence Rules

| Detection | Threshold |
|---|---|
| Weak Key | At least 8 presses with 5% or more missed |
| Weak Pair | At least 5 occurrences with 8% or more missed |
| Slow Key | More than 1.35× median timing, with sufficient data |
| Accuracy Advice | Below 95% accuracy |
| Consistency Advice | Below 60% consistency |

Paused time is excluded from calculations. Corrected mistakes still contribute to accuracy statistics.

---

## 🛠️ Technology Stack

<div align="center">

| Technology | Purpose |
|---|---|
| HTML5 | Semantic application structure |
| CSS3 | Cinematic styling and animations |
| JavaScript ES Modules | Application logic and interactions |
| SVG | Charts and data visualizations |
| LocalStorage | Persistent local data |
| Service Worker | Offline caching |
| GitHub Pages | Static hosting |
| Node.js | Automated unit testing |

</div>

**No React. No frameworks. No external APIs. No paid services.**

---

## 🏗️ System Architecture

ECHOTYPE separates its core typing engine, intelligence layer, persistence system and presentation modules.

```mermaid
flowchart TD
    A[User Input] --> B[Typing Engine]
    B --> C[Performance Metrics]
    C --> D[Intelligence Engine]
    D --> E[Practice Recommendations]
    C --> F[Progression Engine]
    F --> G[XP, Levels and Achievements]
    C --> H[Local Storage]
    H --> I[Analytics Dashboard]
    H --> J[Practice Studio]
    E --> J
    B --> K[Live Keyboard Guide]
```

### Core Modules

| Module | Responsibility |
|---|---|
| `typing-engine.js` | Keystroke processing and metric calculations |
| `content.js` | Typing modes and daily challenges |
| `wordbank.js` | Words and practice passages |
| `analysis.js` | Rule-based performance intelligence |
| `progression.js` | XP, levels, achievements and streaks |
| `storage.js` | Persistence, migration and backup |
| `charts.js` | SVG data visualization |
| `keyboard.js` | Interactive keyboard and heatmap |
| `results.js` | Session results |
| `statistics.js` | Performance analytics |
| `practice.js` | Practice and progression views |
| `app.js` | Application orchestration |

---

## 📁 Project Structure

```text
ECHOTYPE/
│
├── index.html
├── sw.js
├── README.md
├── TESTING.md
├── LICENSE
│
├── assets/
│   ├── screenshots/
│   │   ├── studio.png
│   │   ├── results.png
│   │   ├── analytics.png
│   │   ├── practice.png
│   │   └── progress.png
│   └── ...
│
├── css/
│   └── ...
│
├── js/
│   ├── app.js
│   ├── typing-engine.js
│   ├── content.js
│   ├── wordbank.js
│   ├── analysis.js
│   ├── progression.js
│   ├── storage.js
│   ├── charts.js
│   ├── keyboard.js
│   ├── results.js
│   ├── statistics.js
│   └── practice.js
│
└── tests/
    ├── Unit tests
    └── Browser tests
```

---

## 🚀 Getting Started

### Option 1 — Use the Live Website

No installation required.

**[Launch ECHOTYPE](https://sagnic05.github.io/ECHOTYPE/)**

### Option 2 — Run Locally

Clone the repository:

```bash
git clone https://github.com/sagnic05/ECHOTYPE.git
```

Navigate into the project:

```bash
cd ECHOTYPE
```

Start a local server:

```bash
python -m http.server 8000
```

Open your browser:

```text
http://localhost:8000
```

Alternatively, use the Live Server extension in VS Code.

---

## ⌨️ Keyboard Shortcuts

| Shortcut | Action |
|---|---|
| `Ctrl/Cmd + Enter` | Start or restart |
| `Alt + P` | Pause or resume |
| `Alt + F` | Toggle focus mode |
| `Alt + K` | Show or hide keyboard |
| `Esc` | Exit focus mode |
| `Alt + 1` | Typing Studio |
| `Alt + 2` | Practice Studio |
| `Alt + 3` | Analytics |
| `Alt + 4` | Progress |
| `Alt + 5` | Settings |
| `Tab` → `Enter` | Restart from typing field |

On macOS, use the Option key in place of Alt.

---

## 🌍 GitHub Pages Deployment

ECHOTYPE is designed for static hosting.

1. Fork or clone this repository.
2. Navigate to **Settings → Pages**.
3. Under Build and deployment, select **Deploy from a branch**.
4. Select `main` and `/ (root)`.
5. Save and wait for deployment.

Your application will be available at:

```text
https://YOUR_USERNAME.github.io/ECHOTYPE/
```

All application paths are relative for GitHub Pages compatibility.

When updating cached application files, increment the `CACHE` version in `sw.js`.

---

## 📡 Offline Support

ECHOTYPE uses a service worker to support offline access.

After the first successful visit over HTTPS or localhost, the application can be reopened without an internet connection.

- Offline typing practice
- Local performance tracking
- Persistent progress
- No external API dependency

---

## 🔒 Privacy & Data

ECHOTYPE is designed around local-first data storage.

The application stores the following information in your browser:

- Typing session history
- Personal records
- Keystroke statistics
- Mistyped words
- XP and achievements
- Challenge progress
- User preferences
- Custom practice passages

### Privacy Principles

- No account required
- No authentication server
- No external database
- No analytics tracking
- No cloud-based processing
- No personal data uploads

Data remains in the current browser's LocalStorage.

Up to 300 typing sessions are retained. Users can export their data as JSON for backup.

**Note:** Clearing browser site data will remove locally stored progress.

---

## 🧪 Testing

The core logic modules are separated from the DOM to support automated testing.

Testing covers:

- Typing engine calculations
- Performance metrics
- Intelligence rules
- Progression logic
- Storage and migration
- Browser interactions

See [TESTING.md](TESTING.md) for testing instructions.

---

## 🌐 Browser Compatibility

| Browser | Status |
|---|---|
| Chromium | Automatically tested |
| Google Chrome | Chromium-based |
| Microsoft Edge | Expected compatibility |
| Firefox | Expected compatibility |
| Safari | Expected compatibility |

Automated testing has been performed in Chromium. Other browsers and physical mobile keyboards require additional verification.

---

## 🎯 Project Objectives

ECHOTYPE was developed to demonstrate:

- Advanced Vanilla JavaScript engineering
- Real-time input processing
- Performance metric computation
- Modular application architecture
- Rule-based intelligence systems
- Interactive data visualization
- Local-first application design
- Progressive web technologies
- Cinematic UI/UX development

---

## 🗺️ Future Roadmap

- [ ] Expanded language support
- [ ] Additional typing layouts
- [ ] Advanced finger-placement visualization
- [ ] Custom challenge sharing
- [ ] Extended performance reports
- [ ] Additional accessibility improvements
- [ ] Cross-device progress synchronization
- [ ] Multiplayer typing challenges

---

## 🤝 Contributing

Contributions, suggestions and improvements are welcome.

1. Fork the repository.
2. Create a feature branch.
3. Commit your changes.
4. Push your branch.
5. Open a pull request.

---

## 📄 License

This project is licensed under the MIT License.

See [LICENSE](LICENSE) for details.

---

## 👨‍💻 Author

<div align="center">

**Sagnic Bhattacharyya**

BTech Computer Science & Engineering

Software Developer | Creative Web Developer

[![GitHub](https://img.shields.io/badge/GitHub-sagnic05-181717?style=for-the-badge&logo=github)](https://github.com/sagnic05)
[![Portfolio](https://img.shields.io/badge/Portfolio-Visit-2563EB?style=for-the-badge&logo=googlechrome&logoColor=white)](https://sagnic05.github.io/sagnic_portfolio2.0/)
[![LeetCode](https://img.shields.io/badge/LeetCode-Sagnic05-FFA116?style=for-the-badge&logo=leetcode&logoColor=black)](https://leetcode.com/u/Sagnic05/)

---

### ⭐ If you like ECHOTYPE, consider giving this repository a star.

**Built with precision. Designed for performance.**

*Every keystroke leaves a trace.*

</div>
