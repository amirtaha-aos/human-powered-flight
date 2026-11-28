# Local preview, static export, and Cloudflare deployment

The repository contains two execution paths: a local Python studio and an optional Cloudflare backend. Publishing the Git repository does not automatically deploy either one or copy the live database.

## 1. Local studio

From the repository root, with Python 3.9+:

```sh
python3 -B hpa3d/app.py --port 0
```

The server prints and opens a loopback URL. It serves interface files and model JSON without requiring cloud credentials. This is the simplest way to inspect the aircraft and studies. Use `--no-browser` to prevent automatic browser opening.

This server is not a substitute for the hosted authentication/feedback service. Do not infer production access-control behavior from an unrestricted local preview.

## 2. Development checks

Use Node.js 22.13+ and Python:

```sh
npm ci
npm test
npm run test:dom
```

The normal checks use local data and isolated database adapters. Scripts named `live-*.py` under `hpa3d/web-auth/` target a deployed service and are intentionally separate from the default test workflow. Do not use a live write test as a substitute for an isolated development test.

## 3. Export the static application

```sh
npm run export
```

Equivalent Python command:

```sh
python3 -B hpa3d/export_web.py --output output/hpa_free_site/dist
```

The export includes serialized models, geometry, the browser interface, local assets, and content-based module build references. The exporter uses a `.hpa-static-export` marker to identify an output directory that it is allowed to replace. An arbitrary existing directory is deliberately rejected.

To preview this export independently:

```sh
python3 -m http.server 8766 --bind 127.0.0.1 --directory output/hpa_free_site/dist
```

A static-only host can serve the engineering interface, but cannot provide the D1-backed account, feedback, and administrative features without equivalent backend code.

## 4. Build the Cloudflare version

```sh
npm run build:private
```

The private builder adds the advanced-mode `_worker.js`, routing metadata, and account-related interface assets. Output is written under `output/hpa_private_site/`.

On a fresh development checkout, local account records are generated for the administrator, professor, named instructor, TA, and teammate roles used by the project. These are fresh development credentials, not the existing production site's passwords. The private account handoff is generated locally and excluded from Git.

**Upload only `output/hpa_private_site/dist`, or the builder's dedicated deployment ZIP.** The parent output directory also contains private local account data and is not a deployable public folder. Never copy the production handoff into the repository.

Changing seed records is not a documented production password-reset workflow. Existing D1 accounts and data require deliberate migration/administration; do not expect a build to replace an established database automatically.

## 5. Configure a Cloudflare Pages project

In your own Cloudflare account:

1. Create or select a Pages project for this application.
2. Create or select a D1 database and bind it as **`AUTH_DB`** in the appropriate Production/Preview environment.
3. Preserve the Worker route configuration covering the application. The authentication layer must execute for the resources it protects.
4. Configure quota-exceeded behavior to fail closed rather than bypassing the Worker.
5. Keep any historical preview deployments under an appropriate access policy; securing a new deployment does not retroactively secure old public URLs.
6. Deploy the generated `dist` directory using the dashboard or an authorized Wrangler installation.

For example, after authenticating Wrangler with your own account and selecting your own project:

```sh
npx wrangler pages deploy output/hpa_private_site/dist \
  --project-name YOUR_PAGES_PROJECT \
  --branch main
```

The original project is hosted at [humanpowerflight.pages.dev](https://humanpowerflight.pages.dev/). Its Cloudflare account credentials, database contents, and administrative access are not distributed with this source.

## 6. Verify the deployed behavior

Verify the deployment itself, not only the build:

- Login and explicit guest entry resolve to the expected session roles.
- Project pages and model/worker assets load correctly after entry.
- Guests cannot access administrator inboxes or activity reports.
- Feedback is persisted and visible only to the administrator.
- State-changing requests require the intended origin/CSRF checks.
- Logout revokes the session and protected responses are not publicly cached.
- Both languages and representative mobile/desktop layouts remain usable.
- `_worker.js` is executed by the platform and is not served as source text.

Use dedicated test data and accounts for write checks. Avoid polluting the instructor or TA activity history merely to test a deployment.

## Activity and feedback semantics

Feedback stores the submitted contact handle, category, message, page reference, and review status in D1. The contact handle is unverified input, and no Telegram/Bale message is sent automatically.

Only the configured instructor and TA accounts participate in the activity report. Active time is estimated from browser visibility, focus, and recent interaction; it is not proof of attention. The account flow discloses collection. Preserve that disclosure and the role restrictions when adapting the project.

## Backup boundary

A Git clone includes application source, selected static assets, and course deliverables. It does **not** contain current user sessions, feedback, activity records, or a D1 database backup. Back up and restore cloud data separately with the account owner's authorized tools.
