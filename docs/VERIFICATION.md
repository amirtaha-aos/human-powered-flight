# Repository preparation checks — 2026-11-28

- `npm test`: passed all 22 local test/build steps, including 30 Python unit tests, numerical/browser-model suites, and isolated authentication/activity/feedback backend suites.
- Guest/feedback backend suite: 101 HTTP checks passed using an in-memory SQLite adapter; no live service contacted.
- `npm run test:dom`: passed all three DOM suites (cost interface, feedback dialog, authenticated/guest header). These verify DOM behavior; they are not browser screenshots or physical-device tests.
- A historical Revision J ground-steering test was updated to drive rudder rather than the retired bank command. It checks left/right heading and displacement, symmetry, valid ground state, and rejection of legacy bank steering. Production physics was not changed for this publication.
- Fresh-clone account generation now includes the named instructor fixture required by activity tests. It generates new local secrets; existing production accounts were not copied or changed.
- Production credential values and private-key/token patterns were checked against the publication files. No matches were found. Generated credentials, account hashes in built Workers, session databases and live cloud data are excluded by `.gitignore`.
- The unlicensed local B Nazanin font binary is excluded; bundled Vazirmatn and Three.js retain their license notices.

Local environment: Python 3.13.7 and Node.js 24.11.1. GitHub Actions independently runs the checks on Python 3.12 / Node.js 22. The workflow result on GitHub is the authority for its run status.

These checks support software reproducibility. They do not validate aerodynamic coefficients, pilot endurance, structural margins or aircraft airworthiness. The existing deployed website and live D1 database were not modified.
