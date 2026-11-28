# Venture plan / 2026-10-17

English-only standalone `business.html` linked from the studio layout bar. No changes to aircraft geometry, mass ledgers or flight dynamics.

## Evidence and limitations
20 linked public primary/official/product references in `static/business-data.json`. Five countries: UK, Netherlands, Denmark, Germany, USA. Published company and aircraft registration line items are separated from unquoted advisory budgets. No claim of commercial flight permission or insurability. Aircraft, ground-assist and worn-equipment targets remain unvalidated.

## Financial assumptions
Pure calculation in `static/business-model.mjs`; no hidden revenue or guaranteed profit. Three-station capacity, courses and events share hours. Flight revenue is off by default and, if enabled, starts Year 3; ground-only always excludes it. All values net-VAT EUR hypotheses except local-currency statutory fees and the explicitly unverified VAT basis of helmet listing. Pre-tax cash proxy and 10-year NPV at 12%; no financing, additional working-capital growth, inflation or residual value. Factory model is separate and includes retained payroll at low output.

Base full programme: initial EUR650k; mature revenue 536k; EBITDA141k; cash after replacements121k; peak funding751,050; operating-year payback8.704; NPV-302,574. Ground-only initial160k and payback4.655. Conditional flights payback6.096. Downside fails payback in ten years.

## Checks
- `node hpa3d/test_business.mjs`: arithmetic, capacity, zero demand, weather, ramp, conditional-flight timing and factory staffing.
- Auth and activity unit tests pass, including business page allowlist.
- Browser scenarios tested: downside, full conditional-flight, ground-only exclusion and reset. Reset button originally shadowed the form reset method; fixed and retested.
- Desktop browser inspected; 390px iframe layout visually inspected (layout test, not a physical-device test).
- 20-page English PDF rendered to PNGs, all pages inspected via contact sheets; key revised pages viewed at larger size. Shared content data generates page and catalogue.
- Production deployment: https://dae05832.humanpowerflight.pages.dev ; primary https://humanpowerflight.pages.dev/business
- Live verification uses admin only; does not create professor/TA activity.

## Rebuild
1. `python3 scripts/build_hpa_business_data.py`
2. Generate scenarios with `evaluateBusiness` into `reviews/business-plan/scenarios.json` if numerical assumptions change.
3. Bundled Python: `scripts/build_hpa_business_pdf.py`
4. `python3 -B hpa3d/export_web.py --output output/hpa_free_site/dist`
5. `python3 hpa3d/web-auth/build.py`
6. Test then deploy private dist with existing authorised Wrangler Pages workflow.

Final catalogue: `output/pdf/HPA_Venture_Catalogue_EN.pdf`, deployed protected under `/guides/`.
