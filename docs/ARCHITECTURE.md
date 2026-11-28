# Software architecture

Human Powered Flight is an academic engineering application developed by Team Sky Theta. Its core is a Python-generated aircraft model displayed and analyzed in a browser. The local studio and the hosted account features have separate responsibilities.

## Data and execution flow

```mermaid
flowchart TD
    A[Python geometry and component ledger] --> B[Local model endpoints]
    A --> C[Static JSON export]
    B --> D[Browser application]
    C --> D
    D --> E[Three.js scene and component animation]
    D --> F[JavaScript engineering modules]
    F --> G[Web Workers for selected studies]
    D --> H[Optional Cloudflare Worker]
    H --> I[D1 accounts, sessions, feedback and visits]
    J[Offline research scripts and JSBSim] --> K[Saved study results]
    K --> F
```

## Python model and local server

`hpa3d/model.py`, `layouts.py`, and the revision modules construct the component geometry and metadata. `drivetrain.py` and `elevator_controls.py` describe mechanisms. `mass_properties.py` assembles mass estimates, component locations, and center-of-gravity calculations. `refinement.py` couples the larger-wing candidate to the reference model.

`hpa3d/app.py` uses `ThreadingHTTPServer` and `SimpleHTTPRequestHandler` from the Python standard library. It serves the `static/` directory and provides model/geometry responses. Model variants are generated at process startup. Changes to the Python geometry normally require restarting this server.

`export_web.py` serializes the same variants and geometry into a static website. It adjusts model-loading paths and assigns a content-based build identifier to local modules, workers, and stylesheet references. That output can be hosted without running a Python process on the web server.

## Interface and 3D rendering

The main interface uses HTML/CSS and JavaScript ES modules; it is not a React or Next.js application. Three.js supplies the WebGL renderer, geometry/material objects, cameras, and scene graph. `OrbitControls` handles interactive camera movement.

Most aircraft elements are created procedurally from geometry descriptions and design parameters. Airfoil coordinates are supplied as data files. The airport is assembled by code in `airport.js`. Photographic/concept imagery and team portraits are separate image assets; the primary interactive aircraft is not a photograph converted into a complete engineering model.

Animation is implemented by changing scene-object transforms over time: propeller and crank rotation, shaft movement, pilot limb pose, control-surface deflection, wheel/nose-steering movement, and exploded-component positions. The rendering loop displays the state. Numerical flight integration and the visual camera are distinct: a camera movement does not imply a physical aircraft maneuver.

Language data and translated component labels provide Persian and English presentation. CSS supports right-to-left text and responsive layouts. Selected studies run in Web Workers so long calculations do not execute in the main interface thread.

## Engineering modules

| Module group | Responsibility |
|---|---|
| `flight-scenario.mjs`, `flight-sizing.mjs`, `flight-loads.mjs` | Shared mass/CG configuration, trim, power, and force calculations |
| `flight-physics.mjs`, `flight-readout.mjs` | Airport simulation integration, event/limit handling, and status reporting |
| `pilot-physiology.mjs` | Reference pilot profiles and a finite CP/W′ energy model |
| `rudder-dynamics.mjs` | Small-angle yaw/sideslip screening without validated roll coupling |
| `aero-solver.mjs`, `body-flow.mjs`, `flow-tracing.mjs` | Low-order loading, body-flow corrections, and streamline visualization |
| `wing-structure.mjs`, `refinement-study.mjs` | Preliminary structural and coupled-design screening |
| `endurance.mjs` and endurance data | Conditional duration scenarios from the independent study |
| `business-model.mjs`, `build-cost-model.mjs` | Business assumptions and aircraft/material cost estimates |

See [engineering scope](ENGINEERING_SCOPE.md) for what these methods do and do not establish.

## Cloudflare deployment

The production architecture combines **Pages static assets**, a **Pages advanced-mode Worker**, and a **D1 database**. Python runs during local development/export; it is not the live Cloudflare server runtime.

`hpa3d/web-auth/build.py` adds `_worker.js`, routing metadata, and authentication/feedback/activity interface files to the static export. Server code is maintained in `worker.mjs` and its included activity/feedback modules.

The Worker validates sessions and roles before returning protected resources or administrative content. Accounts use salted password hashes. Browser sessions use opaque tokens with server-side session records, secure cookies, and CSRF checks for authenticated mutations. The source includes rate limits and fail-closed handling when the database binding is unavailable.

Guest entry creates a session for project viewing and feedback; it does not grant administration access. Feedback is stored in D1 and shown in the administrator inbox. A Telegram or Bale handle is a user-supplied contact field; the application does not automatically send messages through either service.

The named instructor account and TA account have limited activity reporting. Browser visibility, focus, and interaction inform an estimate of active time. It is not a recording of the screen or proof that a person read a section. Guest browsing is not added to this activity report. The code discloses collection in the hosted user flow; deployments should preserve that disclosure.

## Development and research boundaries

- Core local preview: Python standard library and bundled browser assets.
- Automated software checks: Python plus Node.js; optional DOM checks use `jsdom`.
- Offline studies: scientific Python, JSBSim, and separately installed XFOIL/QPROP where applicable.
- Historical reports: additional document-generation libraries, fonts, and authoring tools may be needed.
- X-Plane assets: archived experimental integration source; not a validated, completed X-Plane aircraft package.

Production credentials, live D1 contents, and Cloudflare account access are intentionally outside Git history. Source publication and website deployment are separate operations.
