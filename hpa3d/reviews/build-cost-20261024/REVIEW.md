# Aircraft build-cost comparison — 24 October 2026

## Scope
A new Persian/English section at `/business?lang=fa#build-cost`, comparing manufacturing budgets for an equipped single-seat pusher HPA. This extends the existing manufacturing financial scenario. It does not alter flight geometry, mass, simulations, academy cash flows, user credentials or activity logs.

## Cost basis
All manufacturing allowances are project estimates in EUR, excluding VAT, for repeat production in a European workshop. They are not supplier quotations, quantity take-offs, prototype costs or confirmation of equivalent aircraft performance.

| Route | Structure | Other external costs/reserves | Direct hours/unit | Staff at 8/year | Total recurring/unit |
|---|---:|---:|---:|---:|---:|
| Carbon/light-core/film reference | 18,000 | 27,000 | 600 | 4 | 103,500 |
| More carbon sandwich | 26,000 | 29,000 | 750 | 5 | 122,500 |
| Aluminium/light covering | 12,000 | 26,000 | 650 | 4 | 96,500 |
| Wood/local glass-epoxy | 10,000 | 26,000 | 850 | 5 | 103,500 |

The reference preserves the existing EUR 45k non-payroll allowance, EUR 36k payroll allocation, EUR 81k workshop subtotal and EUR 44k annual surplus. Its full recurring unit cost adds EUR 180k / 8 = EUR 22.5k factory overhead. At EUR 109k target selling price, EUR 5.5k/unit remains before capital recovery, development amortisation, tax and financing.

The three alternative structure budgets, hours and rework amounts are explicit unquoted scenario allowances. They require independent engineering and supplier quotes, not equal-volume substitution. No invented weight result is supplied.

Staff = max(4, ceil(deliveries × direct hours / 1,400)). Each person is paid for 1,600 hours/year; default loaded hourly rate EUR 45. Higher staffing is rounded up. Annual overhead remains a user input, not an assertion that premises/equipment automatically scale. The EUR 250k factory investment is separate and not depreciated into the unit price. Initial development, prototype learning, approval/flight trials, tax, VAT, financing, export delivery and duties are excluded and disclosed.

The −25%/+25% sensitivity changes external costs only around the selected case. It is not a statistical confidence interval or extra reserve. Production payroll includes internal assembly, inspection and rework time. External inspection/rework lines are purchased services/materials, not duplicated internal labour.

## Source checks
Catalogue values checked 24 October 2026. These references support procurement research, not the aircraft totals. Original currencies, quantity tiers and tax bases are retained.

- Easy Composites CF-UD-200: EUR 29.80 per square metre, 1m width, 1–4m tier, excluding VAT; vendor states export restrictions. https://www.easycomposites.eu/200g-unidirectional-carbon-fibre-cloth
- Easy Composites EL2 500g resin/hardener fast kit: EUR 15.35 excluding VAT. https://www.easycomposites.eu/el2-epoxy-laminating-resin
- Aircraft Spruce 03-31230, 6061-T6 4ft × 6ft × .050in sheet: USD 176.75; tax/freight not added. https://www.aircraftspruce.com/catalog/mepages/alumsheet_6061t6.php
- Aircraft Spruce 02-20400, 1.5mm birch plywood 48in square: USD 52.75; tax/freight not added. https://www.aircraftspruce.com/catalog/wppages/finnishbirch.php
- WEST SYSTEM 741B, 200g/m² glass, 1m² pack: EUR 15.03; table does not state tax basis. https://eu.westsystem.com/price-list/

## Validation
- `test_build_cost.mjs`: reference reconciliation, all material routes, retained-team low-volume loss, whole-person capacity, independent cost controls, procurement-only sensitivity, invalid inputs, export scope, translations and legacy-table consistency.
- `test_build_cost_dom.mjs`: 25 integration assertions using jsdom and the actual `business-ui.js` entry point: Persian/English rendering, input persistence, selection/focus, negative results, isolation from academy cash flows, validity and both JSON downloads. No browser or layout engine is used.
- Existing `test_business.mjs`: unchanged academy economics and factory baseline.
- Browser visual QA unavailable: local browser use is disabled in Work settings. Do not interpret source/DOM checks as a visual rendering pass.
- Release/auth verification recorded separately after deployment. Professor and TA sign-ins are not used for verification.

## Published release

Published to https://humanpowerflight.pages.dev/business?lang=fa#build-cost

Deployment: https://036387ce.humanpowerflight.pages.dev — asset build `57c2eba89bf7`. Sixteen live HTTP/auth checks passed: updated files match the local release, anonymous access remains protected, English route contains the section, and the temporary admin verification session was closed. No professor or TA sign-in or log reset was performed.
