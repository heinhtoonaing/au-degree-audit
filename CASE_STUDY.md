# AU Degree Audit — Portfolio Case Study

**Status:** v1.3.2 live portfolio release. Public hosting is live; advisor curriculum review remains pending.

## The problem

A BSCS student needs a clear way to track completed courses, GPA, outstanding requirements, and a plausible semester plan. A large checklist is difficult to turn into an actionable view of what remains.

## The solution

AU Degree Audit turns a selected 2019 BSCS concentration into a personal progress dashboard. Students can enter grades and terms, see group-by-group credit progress, assess checklist gaps, plan a term, forecast completion, and estimate GPA outcomes. A guided first-run panel helps students choose IDS or SED and move into the checklist or backup import.

## Product decisions

- **Local-first records:** course data is stored in browser `localStorage`; no student record is sent to a server. Validated JSON backups support device transfer, and CSV transcript import merges recognized course records locally.
- **Practical data entry:** students can download a CSV template or import CSV/Excel workbooks with course codes, grades, and terms, and add a requirement group for electives outside the built-in catalog.
- **Practical data entry:** students can download a CSV template, import course codes, grades, and terms, and add a requirement group for electives outside the built-in catalog.
- **No account required:** the app is a static site and can be installed as a PWA. The service worker caches the app shell for offline reopening after an initial online visit.
- **Testable calculations:** GPA, eligibility, planner, and suggestion logic are pure modules; renderers display state, and the entry point owns mutations.
- **Explicit scope:** this version supports IDS and SED for the author's 2019 checklist, not every AU cohort. It does not model prerequisites, repeated attempts, university clearance, or institutional approval.

## Technical structure

Vanilla JavaScript ES modules, CSS, static HTML, `localStorage`, a service worker, and a manifest. Esbuild generates a single-file offline build. SheetJS reads Excel workbooks locally; Vitest covers calculation rules, JSON backup validation, eligibility, planning, and UI rendering.

## Evidence

- 67 automated tests passed with Vitest 5.1.2, including minimum-C retake behavior.
- The standalone build completed on Windows after switching the build script to `fileURLToPath` for esbuild entry paths.
- `npm audit --audit-level=low` reported zero vulnerabilities in the installed dependency tree.
- The public AU 2019 curriculum page supports the 132-credit structure and requirement totals used here: <https://vmes.au.edu/2019-bscs-for-62x-63x/>. The public page itself carries inconsistent cohort labels, and the author-referenced checklist workbook is not included in this source package. An AU advisor has not reviewed this release.

## Run it

```bash
npm install
npm test
npm run build:standalone
python -m http.server 4173
```

Then open `http://localhost:4173`. For a direct offline demo, open `dist/au-degree-audit-standalone.html`.

## Before public student use

Get an advisor to confirm the exact intake year, grade/transfer/retake policy, elective eligibility, and graduation rules. This tool is a planning aid; the university remains the authority on graduation clearance.
