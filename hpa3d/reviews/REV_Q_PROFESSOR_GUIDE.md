# Revision Q — professor guide and disclosed activity reporting

The authenticated studio includes a first-visit introduction with Persian and
English PDF downloads. The introduction follows the panel language, is remembered
per account/language in the browser and can be reopened from the header. The
two eight-page PDFs explain each workspace, controls, result interpretation,
mobile navigation and the limits of the engineering models. They contain no
credentials and remain behind the existing authentication gate.

Account `dr-banazadeh` uses the existing `professor` role. Its salted PBKDF2 hash
is seeded into the existing D1 user table without replacing other accounts.
The credential handoff is retained only in the existing mode-0600 local file.
The deployment archive is checked for plaintext passwords.

## Activity scope

Only the named professor account is tracked. Login and guide-request events are
recorded by the server. Browser visits distinguish main-studio assembly,
powertrain, flight, cockpit, design study, mass/CG and guide dialogs, plus the
separate analysis/workshop/endurance pages. Context contains only allowlisted
layout, design revision, language and endurance case identifiers. Arbitrary
URLs, form contents, key values, recordings and screenshots are not collected.

Active time is approximate foreground time: visible and focused, with a
60-second inactivity cutoff. Updates are sent about every 15 seconds and on
section exit, blur, hide and page exit. Long timer gaps are not counted. Updates
are cumulative, monotonic and idempotent; the server caps them by elapsed server
wall time, authenticates identity, validates context and requires same-origin
CSRF. This is product analytics, not tamper-proof evidence of reading. Network
loss, abrupt shutdown, disabled JS and concurrent devices affect interpretation.

The login and introduction disclose collection. A persistent indicator remains
in the professor header. The reporting window is 90 days; old records are purged
on a later professor login or admin report request. No background deletion cron
is configured. The report offers 7/30/90-day views, page/section totals, paginated
visit chronology and the latest 30 sign-in/guide events. All timestamps use
Asia/Tehran. Only admin can open `/admin/activity`; other roles receive 403.

## Validation

- Existing authentication regression: all five users, permissions, CSRF,
  logout/revocation, rate limits, expiration and fail-closed behavior.
- Activity tests: correct identity/role, only the named user can submit,
  admin-only report, invalid payload/origin/CSRF rejection, duplicate and stale
  event handling, closed-visit behavior, wall-time cap and retention purge.
- Timing tests: idle cutoff, hidden/unfocused exclusion, suspended-timer gaps.
- Local browser with isolated SQLite: login, introduction, language-specific
  PDF links, drive/mass-dialog/endurance transitions, case switching, actual
  persistence and return navigation. Admin HTML was visually checked using
  generated test-record fixtures, separately from production access checks.
- Persian/English guide and English admin report checked at 390 × 844 with no
  document overflow; wide tables scroll inside the report. Viewport reset.
- Both PDFs rendered to PNG and inspected, including mixed Persian/Latin glyphs.

Live verification logins performed during release verification are installation
tests, not evidence that the professor has personally reviewed the project.
No sample visit-duration records are inserted into the production database.
