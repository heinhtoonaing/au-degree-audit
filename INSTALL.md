# Install & Run — AU Degree Audit

Three ways to run this app, from "no install at all" to "full dev setup".
Pick the one that matches what you want to do.

---

## Option A — Just use it (no installation, ~30 seconds)

The single-file build has everything (CSS, JavaScript, data) inlined.

1. Unzip this folder anywhere.
2. Double-click **`dist/au-degree-audit-standalone.html`** — it opens in your browser and works fully offline.

- Your data is saved in that browser's `localStorage` — nothing is uploaded anywhere.
- To move data between computers or browsers: **Data tab → Export JSON**, then import the backup on the other side. You can also import CSV, `.xlsx`, or `.xls` transcripts with **Course Code** and **Grade** columns; Excel files use the first worksheet with matching headers. Download the CSV template from the Data tab for the supported format.

> Use this option if you only want to *use* the app or show it to someone.

---

## Option B — Run the modular app locally (small local server)

The modular version (`index.html` + `src/`) is the one you'd deploy or develop on.
It uses JavaScript ES modules, and browsers refuse to load modules from a
`file://` URL — so it needs to be served over `http://localhost`. One of these
gets you there; **you do not need `npm install` for this option**:

**With Python** (preinstalled on macOS and most Linux; on Windows install from python.org):

```bash
cd au-degree-audit
python3 -m http.server 4173
```

Then open <http://localhost:4173> in your browser. The hosted app can be installed from a supported browser and will keep its app shell available offline after the first successful load. Your course data remains in this browser only.

**With Node.js** (no project install needed):

```bash
cd au-degree-audit
npx serve -l 4173 .
```

**With VS Code**: install the "Live Server" extension → right-click `index.html` → *Open with Live Server*.

> Opening `index.html` by double-clicking shows raw unstyled HTML — that is the
> module loader, not a bug. Either serve it (above) or use Option A's standalone file.

---

## Option C — Full development setup (run the tests, rebuild, deploy)

For developing, running the unit-test suite, or regenerating the standalone build.

1. **Install Node.js 22.12 or newer** — download the LTS from <https://nodejs.org> and install (bundled `npm`).
2. In the project folder:

```bash
npm install             # installs dev dependencies (vitest + esbuild) into node_modules/
npm test                # 65 unit tests across 6 suites
npm run dev             # serve the modular app on http://localhost:4173
npm run build:standalone   # regenerate dist/au-degree-audit-standalone.html from src/
```

3. Edit `src/` freely — engines are pure functions (`src/engine/`) with unit tests
   in `tests/`; components render (`src/components/`); `src/main.js` owns state.
   After editing, re-run the test suite and rebuild the standalone.

---

## Deploying (optional)

The app is fully static — any static host works. The README has step-by-step
instructions for **Vercel** (import repo, preset "Other", deploy) and GitHub
Pages. Don't commit `node_modules/` (gitignored already).

---

## Troubleshooting

| Symptom | Cause & fix |
| --- | --- |
| Raw unstyled HTML, all sections stacked | You opened `index.html` from disk. Serve it (Option B) or open `dist/au-degree-audit-standalone.html` (Option A). |
| Port already in use | Use another number: `python3 -m http.server 5000` → http://localhost:5000 |
| `npm test` fails after your edits | Run `npm install` first; the engines are pure functions — check the failing test's expected numbers. |
| Data disappeared | Data lives per-browser in localStorage. Restore from a JSON backup via **Data → Import file** or merge grades from a CSV with **Data → Choose CSV file**. Clearing site data wipes it — export backups regularly. |
| "Replace your current data with the demo student?" | That's the demo loader (Data tab) — it's fictional sample data; Cancel keeps yours. |

## What's inside

```
index.html                  modular app shell (serve with Option B/C)
dist/au-degree-audit-standalone.html   single-file build (Option A; regenerate with npm run build:standalone)
src/                        application code (data, engine, components, services)
tests/                      vitest unit tests
styles/                     CSS
README.md                   full documentation: features, grading rules, deploy
```

— AU Degree Audit v1.3.2 · built by Hein Htoo Naing · data never leaves your browser.



