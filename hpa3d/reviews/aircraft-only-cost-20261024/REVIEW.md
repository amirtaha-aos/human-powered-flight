# Aircraft-only manufacturing cost — 24 October 2026

Added a Persian/English subsection at `/business?lang=fa#aircraft-only-cost` with two distinct views: materials/parts only and direct repeat-build cost. Values are arithmetic decompositions of existing project allowances, not new quotations or first-prototype prices.

| Route | Materials/parts | Active labour | External inspection/preparation/rework | Direct build total |
|---|---:|---:|---:|---:|
| Carbon/light-core/film | 30,000 | 27,000 | 11,000 | 68,000 |
| More carbon sandwich | 38,000 | 33,750 | 13,000 | 84,750 |
| Aluminium/light covering | 24,000 | 29,250 | 10,000 | 63,250 |
| Wood/local glass-epoxy | 22,000 | 38,250 | 10,000 | 70,250 |

All values EUR excluding VAT at the unchanged baseline hourly cost of EUR 45. Materials/parts = structure + propulsion + equipment. Active labour = direct hours × loaded hourly cost. Preparation = existing external acceptance and rework allowances. No in-house labour is duplicated in external services.

Direct build total excludes warranty reserve, retained-team paid time beyond active build hours, factory overhead, initial capital, development and other previously disclosed exclusions. Reconciliation for the reference: EUR 68,000 + 4,000 warranty + 9,000 other paid production time + 22,500 overhead = EUR 103,500 full recurring factory cost. This preserves the former financial results.

The direct build estimate is independent of annual delivery quantity and factory overhead. It changes with material route, procurement stress and active labour rate. It is not a first-of-kind quotation or an assumption that infrastructure is free. The export records these distinctions under `aircraftOnlyScope` and per-option `aircraftOnly`.

Validation: 13 numerical/model tests, 35 real-entry-point DOM integration assertions and the existing business financial regression pass. DOM tests verify both languages, selection, recalculation, separate staffing allocation and JSON exports. Browser rendering remains unverified because browser control is disabled in Work settings; DOM checks are not a visual-layout test.

Release verification is recorded in live-release.json after deployment. No professor/TA accounts are used or reset.

Published release: https://d67b4c43.humanpowerflight.pages.dev — asset build `252f1eb874d2`. All 16 live HTTP/auth checks passed, including exact-byte comparison of updated assets on the production domain and closing the verification admin session.
