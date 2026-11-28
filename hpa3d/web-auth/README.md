# HPA private access

Private Cloudflare Pages build for `humanpowerflight.pages.dev`. The local
desktop app is unchanged. All five accounts can use the studio; only `admin`
can view active-session counts and revoke another account's sessions.

## Build and verification

Run `build.py`, then `node test.mjs`, from this directory (absolute paths also
work). The builder copies the existing, verified static release and adds a
Pages advanced-mode `_worker.js` and `_routes.json` with all paths included.
The font and robots.txt are intentionally public. Every project asset requires
an authenticated request. The worker never calls `passThroughOnException`.

`output/hpa_private_site/accounts-private.json` is the local credential handoff,
mode 0600. It is **not included** in the deployment archive. Do not upload this
file or the entire output directory. Upload only `HumanPowerFlight_Private.zip`.
The server bundle seeds salted PBKDF2-SHA256 password hashes, not plaintext
passwords. Cloudflare Web Crypto's 100,000-iteration limit is respected.

Sessions are opaque 256-bit random tokens; only their SHA-256 hashes are stored
in D1. Cookies are Secure, HttpOnly, SameSite=Lax and host-only, expire after
eight hours, and are revoked in D1 at logout. State-changing forms require
same-origin requests; authenticated actions also require a session-bound CSRF
token. Login throttles use atomic D1 writes per IP and username. No registration
endpoint is exposed.

Tests run the actual generated worker with Node Web Crypto, Request/Response,
and an in-memory SQLite adapter for the D1 API. These tests do not substitute
for Cloudflare runtime verification.

## Remaining deployment steps

1. In the user's authenticated Safari Cloudflare session, create a D1 database
   named `humanpowerflight-auth` (reuse it if already present).
2. Bind it to the existing Pages project's Production environment as `AUTH_DB`.
   Use the same database in Preview if deploying preview builds.
3. Set Pages Functions' quota-exceeded behavior to **fail closed**. Do not allow
   quota exhaustion to bypass authentication and serve static assets.
4. Create a production deployment of `HumanPowerFlight_Private.zip`. Confirm
   `_worker.js` is deployed as a Worker and not served as a downloadable asset.
5. Test anonymous requests to /, both models, JS, and calculation pages. Test
   all four users, logout, admin-only revocation, and the normal 3D/worker flows.
6. Secure historical deployment URLs with a Pages preview Access policy.
   Existing public releases are not protected merely by deploying a new worker.
   If Access setup is blocked, report this explicitly; do not silently delete
   previous releases.
7. Restrict the old ChatGPT Sites copy using its native access tool. The user
   requested limited access to this project; retain the owner's access. Exact
   Sites project ID: `appgprj_6ad078f6f59c8191902279624d952361`.
8. Record verified live results, then deliver the four credentials to the user.

Current status: **deployed and verified** at https://humanpowerflight.pages.dev/.
Cloudflare confirmed 43/43 uploaded files and successful production deployment.
D1 humanpowerflight-auth (ef441fed-67bc-4a86-b457-beee96d7f53a) is bound as
AUTH_DB; quota behavior is Fail closed. Historical deployment
https://bc5e08ae.humanpowerflight.pages.dev redirects to Cloudflare Access.

Run live-test.py with network access for the deployed HTTP checks. The final
run passed for all four users, protected assets, role permissions, CSRF,
logout revocation, bad passwords, and the historical deployment. It prints
no credentials, cookies or challenge tokens. Live browser verification also
confirmed the rendered 3D model and completed flight-sizing worker, then
signed out to leave the login screen visible.

Remaining limitation: the old ChatGPT Sites copy is unchanged. The Sites
connector twice returned NOT_FOUND for the exact project ID in hosting.json.
Do not imply that the Cloudflare login also protects that separate copy.
See output/hpa_private_site/deployment-status.json and live-test-results.json.

## Mobile production update

The verified mobile release was deployed to the existing production `main`
branch via Cloudflare Wrangler 4.151.0. Deployment:
https://9ddd5d57.humanpowerflight.pages.dev; primary URL remains
https://humanpowerflight.pages.dev/.

Live browser checks cover 360px English flight/cockpit, 390px Persian assembly,
and 430px flight sizing. Controls sit below the flight canvas; headings and
metrics do not overlap; the page does not overflow horizontally. Sizing renders
one chart and six tables. The viewport override was reset afterwards. These are
browser viewport tests, not a physical handset test.

For future updates, export and build the private release before deploying:

```sh
python3 -B hpa3d/export_web.py --output output/hpa_free_site/dist
python3 hpa3d/web-auth/build.py
npx wrangler pages deploy output/hpa_private_site/dist --project-name humanpowerflight --branch main --commit-dirty=true
python3 hpa3d/web-auth/live-test.py
```

Keep the `AUTH_DB` dashboard binding and fail-closed behavior. The user's existing
Wrangler authorization is limited to account/user read and Pages write; do not
request broader scopes for normal updates. Never deploy the parent output folder
because it contains the separate private credential handoff.

## Optional endurance workspace — revision P

Published at https://humanpowerflight.pages.dev/endurance on 2026-10-17.
Deployment: https://9c34ffbf.humanpowerflight.pages.dev; build c222511e7f6e.
All 68 live authentication/resource checks passed, including byte-for-byte
verification of new protected assets. Existing models and source selection remain
unchanged. See `../reviews/REV_P_OPTIONAL_ENDURANCE.md` and
`../reviews/revP/validation.json` for scope and numerical/UI checks.

## Professor guide and activity report — revision Q

Published 2026-10-17: https://c4c849c3.humanpowerflight.pages.dev
Primary URL remains https://humanpowerflight.pages.dev/. The new named account
`dr-banazadeh` has the professor role. Other account credentials are unchanged.
Persian and English eight-page PDFs are protected downloads at
`/guides/HPA_Professor_Guide_FA.pdf` and `/guides/HPA_Professor_Guide_EN.pdf`.

Admin report: `/admin/activity` (Persian) or `/admin/activity?lang=en` (English).
Only this named professor account is tracked; login and first-use UI disclose
collection. Read `../reviews/REV_Q_PROFESSOR_GUIDE.md` for timing semantics,
retention and limitations. Installation-test logins/visits appear in the report.

Additional tests: `node hpa3d/web-auth/test-activity.mjs` and, with network access,
`python3 hpa3d/web-auth/live-activity-check.py`. The latter confirms actual browser
visit persistence without printing credentials or visit rows. Development fixture
files and the isolated local SQLite database are never included in the release.

## Guest access and private feedback — 2026-10-24

Published to https://humanpowerflight.pages.dev/ with deployment
https://d1d17ed9.humanpowerflight.pages.dev. The login page now has an explicit
password-free guest button. Guests receive independent eight-hour sessions for
read access to all project pages and feedback submission. Administrative inboxes
and activity reports remain admin-only. Guest browsing intentionally makes
project content available to anyone who chooses guest entry; it does not expose
feedback contacts, other sessions, passwords or admin data.

`feedback-ui.js` offers Telegram/Bale handle, criticism/suggestion/question and
message fields. `feedback-server.inc.js` stores them in AUTH_DB / hpa_feedback.
The inbox is /admin/feedback (or ?lang=en), linked from the admin account page
and project header. Messages can be marked reviewed and returned to new. Handles
are user-supplied and are not verified messenger identities. No message is sent
to either messenger. Guests are not added to professor/TA activity tracking.

Guest entry has a separate 120/IP/15-minute budget so the existing password-login
budget does not block a classroom of guest visitors. Feedback has five attempts
per session/10 minutes and 120/IP/10 minutes. Exact retries with the same UUID
and session return the original receipt before consuming another rate-limit hit.

Verification: `node hpa3d/web-auth/test-feedback.mjs` passes 101 HTTP checks using
isolated SQLite, alongside the existing auth/activity suites. Review artifacts
are in `hpa3d/reviews/guest-feedback-20261024/`. Browser visual verification was
unavailable because local browser control is disabled in Work settings.
`live-feedback-check.py` performs a production write test only when explicitly
authorized: it leaves one clearly labelled technical-test message marked reviewed,
closes its own sessions and never signs in as professor or TA.
