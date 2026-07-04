# 🍅 Pomodoro Timer

A modern, responsive, fully client-side Pomodoro timer — no server, no build step, no external dependencies beyond Tabler Icons.

---

## Project structure

```
pomodoro/
├── index.html
├── css/
│   └── style.css
├── js/
│   ├── i18n.js       — language loader (hybrid auto-detect + manual toggle)
│   ├── audio.js       — synthesized sounds via Web Audio API
│   ├── canvas.js       — animated decorative tomatoes (Canvas 2D)
│   └── script.js       — main logic: timer, modes, sessions, notifications
├── i18n/
│   ├── en.json
│   └── it.json
├── assets/
│   └── favicon/
│       ├── favicon.svg
│       └── favicon.ico
└── README.md
```

---

## How to run it

Because the language files are loaded with `fetch()`, the app needs to be served over `http://` rather than opened directly as a `file://` path (browsers block `fetch` for local files).

The simplest option, with Python already installed:

```bash
cd pomodoro
python3 -m http.server 8000
```

Then open `http://localhost:8000` in your browser.

If you use VS Code, the **Live Server** extension works as well — right-click `index.html` → "Open with Live Server".

---

## Features

### Timer

| Mode          | Default duration | Configurable range |
|---------------|-------------------|---------------------|
| 🍅 Pomodoro   | 25 min            | 5 – 60 min          |
| Short break   | 5 min             | 1 – 15 min          |
| Long break    | 15 min            | 5 – 60 min          |

- **Circular SVG ring** that empties as the countdown progresses
- **Automatic progression**: after each pomodoro → short break; after 4 pomodoros → long break, then the cycle restarts
- **Session dots**: track completed pomodoros in the current cycle
- **Dynamic background**: red while working, green for short breaks, blue for long breaks

### Controls

| Button   | Action |
|----------|--------|
| ▶ / ⏸   | Start / pause |
| ↺        | Restart the current phase |
| ⏭        | Skip to the next phase |
| − / +    | Adjust the duration of each mode |

### Sounds (Web Audio API)

No external audio files — all sounds are synthesized in real time using oscillators.

| Event              | Sound                            |
|---------------------|-----------------------------------|
| Timer start          | Ascending double beep            |
| Final 5 seconds      | Subtle tick                      |
| Pomodoro complete    | 4-note ascending chime           |
| Break complete       | 3-note descending chime          |

Toggle with the **Sound on/off** pill.

### System notifications

The **Notifications** pill requests browser permission on first tap. Once granted, a system notification is sent at the end of every phase — useful when the tab is in the background.

### Language (i18n)

The app uses a **hybrid language system**:

1. On first load, it reads `navigator.language` to pick English or Italian automatically.
2. The **EN / IT** toggle in the top-right corner lets you override that choice manually at any time.
3. The manual choice is saved to `localStorage` and takes priority on every subsequent visit.

Translation strings live in `i18n/en.json` and `i18n/it.json`. Adding a new language means adding a new JSON file with the same key structure and registering its code in `SUPPORTED_LANGS` inside `js/i18n.js`.

### Other features

- **Screen Wake Lock**: prevents the screen from sleeping while the timer is running (where supported)
- **Tab title**: shows the remaining time (e.g. `25:00 — Work`) even while the tab is in the background
- **Animated tomatoes**: 18 tomatoes slowly rotate in the background, drawn with pure Canvas 2D
- **Responsive layout**: optimized for mobile (< 480 px)
- **Reduced motion**: animations are disabled if the user has `prefers-reduced-motion: reduce` set

---

## Browser compatibility

| Feature               | Chrome | Firefox | Safari | Edge |
|------------------------|--------|---------|--------|------|
| Core timer              | ✅     | ✅      | ✅     | ✅   |
| Web Audio API            | ✅     | ✅      | ✅     | ✅   |
| Notifications             | ✅     | ✅      | ⚠️ *  | ✅   |
| Screen Wake Lock          | ✅     | ❌      | ❌     | ✅   |
| Canvas 2D                  | ✅     | ✅      | ✅     | ✅   |

*Safari only supports notifications on macOS 13+ and requires the site to be added to the Dock.

---

## External dependencies

Only one, loaded via CDN:

```html
<link rel="stylesheet"
  href="https://cdn.jsdelivr.net/npm/@tabler/icons-webfont@latest/tabler-icons.min.css" />
```

[Tabler Icons](https://tabler.io/icons) — open-source SVG icon library (MIT license).

---

## Quick customization

**`js/script.js`** — initial durations:
```js
const settings = { work: 25, short: 5, long: 15 };
```

**`css/style.css`** — colors per mode:
```css
:root {
  --color-work:  #C0392B;
  --color-short: #1D6A47;
  --color-long:  #1A5276;
}
```

**`js/i18n.js`** — supported languages:
```js
const SUPPORTED_LANGS = ['en', 'it'];
```

---

## License

MIT — free to use, modify, and distribute.
