# AU Degree Audit

A degree checklist, GPA calculator and semester planner for **B.Sc. Computer Science students at Assumption University** (2019 curriculum, both concentrations: *Informatics & Data Science* and *Software Engineering & Development*).

Vanilla JavaScript ES modules — no framework or backend required. The hosted app is an installable progressive web app with an offline app shell. Student records stay in the browser and can move between devices through validated JSON backups or be merged from a course transcript CSV.

## What it does

- **First-run setup** — a concentration picker and shortcuts help new students start their audit or import a backup. The setup panel clears after the first grade or planned term is entered.
- **Installable offline app** — hosted builds can be installed in supported browsers and cache the app shell for offline reopening. Course data still stays in local browser storage.
- **Overview** — cumulative GPA, credits earned / 132, remaining credits, next planned term, per-group progress bars, a target-GPA line, and a "still to complete" list.
- **Graduation** — eligibility status (requirements met / on track / gaps), per-group gap explanations, and a concrete "to graduate you still need" action list (retakes, outstanding courses, pool picks, unfilled slots). Covers checklist course & credit rules only; university clearance steps are explicitly out of scope.
- **Checklist** — the full official template: General Education (9 fixed + choose-2 pool), Basic Courses, Major Required, concentration electives (Group 1A/1B), Other Major Electives and Free Electives as fillable slots. Grade + term are editable per course; extra courses can be added to any group. Switch templates without losing grades.
- **Planner** — a suggested next term built from the graduation gaps (retakes first, then outstanding courses, pool credits, slot fills — capped at your credit-load line) with a one-click "Plan these" button; a term-by-term graduation forecast showing when the checklist completes if every planned course is passed; credit load per term with a configurable overload warning.
- **GPA tools** — "what average do I need on my remaining credits to graduate at X GPA" and "if next term goes well" projections, plus the exact grade scale and rules used.
- **Data tab** — validated JSON backup export/restore, CSV and Excel (`.xlsx` / `.xls`) course import with a downloadable CSV template, a fictional demo student, reset. Workbook parsing runs locally; nothing is uploaded anywhere.

## Architecture

```
au-degree-audit/
├── index.html                  markup shell (views + mount points)
├── .github/workflows/verify-deploy.yml CI, build, audit, Pages deploy
├── CASE_STUDY.md              portfolio case study
├── manifest.webmanifest       installable app metadata
├── service-worker.js          offline app-shell cache for hosted builds
├── icons/                     app and maskable icons
├── vendor/                    vendored SheetJS browser module + license
├── styles/
│   ├── main.css                base, header, buttons, print
│   └── components.css          view components
├── src/
│   ├── main.js                 state ownership, view switching, event wiring
│   ├── data/
│   │   ├── curriculum.js       course catalog + requirement groups (both templates)
│   │   └── grade-scale.js      AU grade values + grading rules
│   ├── engine/                 pure functions — no DOM, fully unit-tested
│   │   ├── gpa.js              neededAvg / projectedGpa / maxReachableGpa
│   │   ├── audit.js            row building, status, degree + group totals
│   │   ├── planner.js          term grouping, credit-load checks
│   │   ├── eligibility.js      graduation assessment: gaps, statuses, actions
│   │   └── suggest.js          next-term suggestions + graduation forecast
│   ├── components/             one renderer per view (receive state)
│   └── services/
│       ├── storage.js          schema versioning + normalization (security boundary)
│       ├── backup.js           versioned export + validating import
│       ├── csv-import.js       transcript CSV parsing + local course matching
│       ├── spreadsheet-import.js Excel workbook parsing + CSV merge adapter
│       └── demo-data.js        fictional demo student
├── tests/                      vitest suites (gpa / audit / backup / ui / eligibility / suggest)
├── scripts/
│   └── make-standalone.mjs     esbuild bundle → dist/au-degree-audit-standalone.html
├── dist/                       generated standalone single-file build (gitignored)
└── README.md
```

Design rule: **engine functions are pure** (take state, return numbers/objects) so every calculation is testable without a browser; components only render; `main.js` owns mutations.

## Grading rules implemented

Grade values come from the official checklist's Setting sheet: A=4.00, A−=3.75, B+=3.25, B=3.00, B−=2.75, C+=2.25, C=2.00, C−=1.75, D=1.00, F=0.00.

- TR (transfer) courses earn credits but are **excluded from GPA — including the GPA denominator** in the target-GPA math.
- W and empty grades earn no credit and are excluded from GPA.
- Grades A–D earn credits and count in GPA generally; F earns none but counts 0.00 in GPA. Major Required courses are the exception for degree credit: each requires at least a C, so a lower passing grade remains in GPA but leaves that requirement open for a retake.

**Known simplifications:** one grade per course (edit to your latest attempt for retakes); prerequisites are not modeled (no verified prerequisite data yet); credit requirements are the 2019-curriculum checklist values and may differ for other intake years — always confirm with your advisor.

## Development

```bash
npm install            # Node.js 22.12+; installs pinned dev dependencies
npm test               # 67 unit tests across 6 suites
npm run dev            # serve on http://localhost:4173 (or: python3 -m http.server 4173)
npm run build:standalone   # bundle src/ into dist/au-degree-audit-standalone.html
```

Note: ES modules don't load from `file://` — use the dev server for the modular app, or open the generated `dist/au-degree-audit-standalone.html` directly (it inlines everything).

### Install and offline use

When hosted over HTTPS (or run on localhost), supported browsers can install the app from the **Install app** button. The service worker caches the app shell after the first successful online visit, so the checklist can reopen offline. Updates are fetched when the browser checks for a new service worker version. `file://` standalone builds continue to work offline without installation.

Student data remains in browser local storage. There are no accounts or cloud sync; use **Data → Export JSON** for a portable backup. Treat the audit as a planning aid and confirm curriculum decisions with an AU advisor.

### Which file to open where

- **Deployed site / dev server** → the modular app (`index.html` + `src/`): best for development and the live site.
- **Opening a file directly, sharing one file, or single-file preview panes** → `dist/au-degree-audit-standalone.html`: everything inlined, works from `file://` and in previews that render only one file. (Opening `index.html` bare shows raw unstyled HTML — that's the module loader, not a bug.)
- Regenerate the standalone after changing `src/`: `npm run build:standalone`.

## Testing & verification

- **67 vitest tests** covering: every GPA calculation scenario (plain, TR-heavy, unreachable target, already-secured, F/W handling, projections), template structure (132-credit groups, pool sizes, row counts), status derivation and minimum-C retakes, backup import (round-trip, malformed input rejection, hostile key neutralization, clamping), the graduation engine (fresh / demo / on-track / eligible / F-debt / W-debt / over-earning states), and suggestions & forecast (budget capping, retake priority, pool/slot progression, forecast completion math).
- **Curriculum source**: the app is based on the author-provided BSCS 2019 checklist v1.2 (Sep 2025). Assumption University also publishes a 2019 program page for 62x–63x students with a 132-credit total and matching fixed course lists. The page has inconsistent cohort labels and its category breakdown differs from this checklist; the referenced workbook is not included here. Advisor review is still needed before students rely on the audit.

## Case study

See [CASE_STUDY.md](CASE_STUDY.md) for the problem, design choices, validation evidence, and current limitations.

## Deploy

### Vercel (recommended)

1. Push this folder to a GitHub repo (don't commit `node_modules/` or `dist/` — already gitignored).
2. On [vercel.com](https://vercel.com) → **Add New… → Project** → import the repo.
3. Framework preset: **Other** (it's static). Build command and output directory: leave empty. **Deploy**.
4. Any future `git push` redeploys automatically.

### GitHub Pages

Push this source to the `main` branch, then set **Settings → Pages → Source** to **GitHub Actions**. The included workflow runs tests, rebuilds the standalone version, audits dependencies, and deploys after successful verification.

## Roadmap

1. ~~Phase 1 — Fix the foundation~~ ✅ GPA denominator bug, import validation/sanitization, automated tests
2. ~~Phase 2 — Modular architecture~~ ✅ ES modules, pure engine, same design
3. ~~Phase 3 — Graduation eligibility engine~~ ✅ requirement-by-requirement gaps with explanations, eligibility status (met / on-track / gaps), action list; prerequisite tracking deferred until verified prerequisite data exists
4. ~~Phase 4 — Smarter planner~~ ✅ gap-driven next-term suggestions with one-click planning + graduation forecast; multi-plan comparison (saving/compare several plan variants) deferred — needs multi-plan storage; prerequisite-aware ordering deferred with Phase 3 prerequisites
5. **Portfolio release candidate**: app, CI/deploy workflow, case study, and standalone build are ready locally.
6. **Before public student use**: get AU advisor review of exact cohort, course groups, grade and transfer rules, and electives; iterate on real student feedback.

## Data source

Curriculum template is based on the author-provided **BSCS 2019 Graduation Checklist v1.2 (Sep 2025)**. The public [AU 2019 62x–63x curriculum page](https://vmes.au.edu/2019-bscs-for-62x-63x/) is a supporting reference, but its cohort labels and category headings are inconsistent with the checklist. The source workbook is not included here; advisor review remains pending.

---
Built by [Hein Htoo Naing](https://github.com/heinhtoonaing) — B.Sc. Computer Science (Informatics & Data Science), Assumption University.





