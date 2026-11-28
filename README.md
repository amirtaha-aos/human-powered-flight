# Human Powered Flight

**Human-Powered Aircraft Design — Academic course project by Team Sky Theta.**

**An aerospace engineering course project combining conceptual aircraft design, interactive 3D visualization, engineering calculations, and a bilingual review platform.**

[فارسی](README.fa.md) · [Live project](https://humanpowerflight.pages.dev/) · [Architecture](docs/ARCHITECTURE.md) · [Engineering scope](docs/ENGINEERING_SCOPE.md) · [Deployment](docs/DEPLOYMENT.md)

Human Powered Flight explores a pedal-driven, single-seat human-powered aircraft. The project compares **pusher** and **tractor** propeller configurations, follows component mass and center of gravity, and connects aerodynamic, structural, powertrain, pilot-power, and cost assumptions to interactive studies. The selected course-design direction is the **pusher configuration**; the tractor remains available for comparison.

The studio was developed as a way to explain and review the design with classmates, instructors, and teammates. It is a **coursework and research prototype**. Simulated flight, successful software tests, and attractive visualization do not establish real-world airworthiness or a demonstrated flight duration.

## What is included

| Workspace | What it demonstrates |
|---|---|
| **Assembly table** | Rotate the aircraft, inspect components, use exploded assembly views, and examine dimensions, proposed materials, and mass estimates. |
| **Powertrain components** | Follow pedal input through belts, shafts, bearings, couplings, the right-angle gear pair, propeller, and the modeled wheel-drive branch. |
| **Airport flight** | Explore power, fatigue, elevator and rudder inputs, nose-wheel steering, camera views, and the energy response of an educational flight model. |
| **Flight sizing** | Inspect trimmed power requirements, speed margins, mass/CG effects, launch calculations, and preliminary structural checks. |
| **3D flow analysis** | Compare low-order aerodynamic loading and flow visualization for the two propeller layouts. This is not a validated viscous CFD solver. |
| **Design refinement** | Compare the original reference with a larger-span candidate and examine coupled mass, stiffness, drag, and power tradeoffs. |
| **Optional endurance study** | Explore conditional pilot-energy and flight-duration scenarios using separate research calculations. |
| **Airframe construction guide** | Review proposed wing structure, load paths, assembly steps, and the evidence needed before building. |
| **Business plan** | Compare materials, aircraft-only manufacturing estimates, operating scenarios, training, and concept imagery. |
| **Team management** | Present team roles, a Gantt chart, and illustrative project-planning timelines. These are not measured attendance or work logs. |
| **Hosted feedback and administration** | Guest entry, comments/questions, an administrator inbox, and limited account-activity reporting. These features require the Cloudflare backend. |

The interface supports **Persian with right-to-left layout and English**, and includes local fonts, responsive layouts, downloadable guides, reports, and presentation materials.

## Run the studio locally

**Requirement:** Python **3.9 or newer**. The core local studio uses Python's standard library; no `pip install` or frontend build is required. Three.js and the core interface assets are bundled.

```sh
git clone https://github.com/amirtaha-aos/human-powered-flight.git
cd human-powered-flight
python3 -B hpa3d/app.py
```

The app opens at **http://127.0.0.1:8765**. On Windows, use `py -3 -B hpa3d/app.py`.

If the port is occupied, choose another or let the operating system allocate one:

```sh
python3 -B hpa3d/app.py --port 0
```

The terminal prints the selected address. On macOS, `Run_HPA.command` is a convenient launcher. Stop the server with **Ctrl+C**. The local server binds to the loopback interface and is intended for local preview.

### Useful pages and configurations

Use these paths after the local address; production also provides clean paths such as `/team` and `/business`.

| Path or query | Purpose |
|---|---|
| `/?layout=pusher&lang=en` | Pusher studio in English |
| `/?layout=tractor&lang=fa` | Tractor studio in Persian |
| `/?design=baseline` | Original reference geometry |
| `/flight-sizing.html` | Flight-sizing calculations |
| `/aerodynamics.html` | Low-order 3D aerodynamic comparison |
| `/refinement.html` | Design-refinement studies |
| `/endurance.html` | Optional endurance workspace |
| `/airframe-guide.html` | Airframe construction guide |
| `/business.html` | Business and cost model |
| `/team.html` | Team and project timeline |

The default is the **refined pusher**. Language and other preferences may also be retained in the browser. Local preview does not reproduce Cloudflare login, persistent comments, or administrator reports; see [deployment](docs/DEPLOYMENT.md).

## Interface previews

These screenshots document an earlier presentation revision; their displayed dimensions and numbers may differ from the current refined model.

![Exploded aircraft assembly from an earlier presentation revision](tmp/hpa_report/assets/app_exploded_en.png)

![Flight-sizing page from an earlier presentation revision](tmp/hpa_report/assets/app_sizing_en.png)

## Design reference and numerical interpretation

The refined model uses a **32 m span**, **28 m² wing area**, and **2.72 m propeller diameter**. A reference case with a **72.7 kg pilot** has an estimated total flight mass of approximately **117.6 kg**. The original reference uses a 24 m span. These are model inputs and component-budget estimates, not measurements of a completed aircraft.

The modeled drivetrain uses two belt stages and a 1:1 right-angle gear pair, giving a nominal **2.30:1 speed increase**: 100 rpm at the crank corresponds to 230 rpm at the propeller. Hardware suitability, efficiency, manufacturing tolerances, and installed propeller performance require separate validation.

The current aircraft is intentionally **without ailerons**. The airport model includes a rudder/yaw screening calculation, but does not invent a validated roll response. It therefore cannot establish that rudder-only control provides satisfactory turning performance. Elevator motion is modeled with a quasi-steady approximation.

The browser flight model, the separate JSBSim study, and the optional endurance study have different assumptions. Their numbers must not be mixed as if they described one validated flight test. Read [engineering scope and limitations](docs/ENGINEERING_SCOPE.md) before interpreting the outputs.

## Technology

- **Python:** parametric geometry, component data, mass properties, local HTTP service, static export, and scientific/report scripts.
- **JavaScript ES modules, HTML, and CSS:** application behavior, bilingual interface, calculations, charts, and responsive layouts.
- **Three.js / WebGL:** procedural 3D scenes, camera controls, materials, selection, and animated components.
- **Web Workers:** computational studies that run separately from the main browser interface.
- **Cloudflare Pages + Workers + D1:** hosted assets, session authentication, feedback storage, role checks, and activity summaries.
- **JSBSim and scientific Python:** a separate six-degree-of-freedom motion study and offline numerical investigations. External XFOIL/QPROP tools are needed to regenerate selected aerodynamic studies.

See [architecture](docs/ARCHITECTURE.md) for the data flow, animation approach, and backend boundaries.

## Repository layout

```text
hpa3d/                       Main application and engineering models
  app.py                     Local Python server
  model.py, layouts.py        Parametric aircraft geometry
  mass_properties.py         Component ledger and center of gravity
  static/                    Interface, numerical modules, images, fonts, guides
  web-auth/                  Cloudflare authentication, feedback, and activity code
  reviews/                   Numerical checks and historical design reviews
  xplane11/                  Archived experimental integration assets
simulation/                  Independent JSBSim and research studies
scripts/                     Report and business-guide generators
output/                      Selected course reports, presentations, and study inputs
  hpa_report/                Revision M reports in Persian and English
  hpa_presentation/          English presentation
  hpa_presentation_12min/    Persian presentation script and cue card
tmp/                         Selected historical report/presentation build sources
docs/                        Current repository documentation
```

`tmp/` contains retained authoring sources, not just disposable cache files. Historical builders may require additional fonts, plotting libraries, authoring tools, or path adjustments. The core studio is the supported starting point; the whole historical toolchain is not a portable one-command build.

## Checks and static export

**Development requirement:** Node.js **22.13+** and Python. Node's built-in SQLite adapter is used by backend tests; DOM checks additionally use `jsdom`.

```sh
npm ci
npm test
npm run test:dom
npm run export
```

The export is written to `output/hpa_free_site/dist`. The test runner performs local software/numerical checks; it does not send feedback to the live website or exercise real user accounts.

To prepare the hosted authentication layer:

```sh
npm run build:private
```

This creates a local private-account handoff and a deployable directory. Fresh development credentials are generated locally; production passwords and session data are not in this repository. **Only deploy the generated `dist` directory**, following [the deployment guide](docs/DEPLOYMENT.md).

Tests cover model/ledger consistency, control and energy behavior, low-order calculations, interface behavior, authentication, CSRF, role separation, and feedback persistence using isolated databases. Passing these tests verifies implementation behavior, not physical aircraft performance.

## Course deliverables

- [English report — Revision M](output/hpa_report/HPA_Report_RevM_EN.pdf)
- [Persian report — Revision M](output/hpa_report/HPA_Report_RevM_FA.pdf)
- [English presentation — 14 slides](output/hpa_presentation/HPA_Presentation_EN_Rev2_14_Slides.pptx)
- [Persian 12-minute presentation script](output/hpa_presentation_12min/Sky_Theta_12min_Presentation_FA.pdf)
- [Persian cue card](output/hpa_presentation_12min/Sky_Theta_12min_Cue_Card_FA.pdf)
- [English interface guide](hpa3d/static/guides/HPA_Professor_Guide_EN.pdf)
- [Persian interface guide](hpa3d/static/guides/HPA_Professor_Guide_FA.pdf)

Reports preserve the design state at their revision date; later code changes are not automatically reflected in earlier PDFs. [Project history](docs/PROJECT_HISTORY.md) explains the distinction.

## Team Sky Theta

| Member | Course-project role |
|---|---|
| **Amir Taha Kazem Khani** — امیر طاها کاظم خانی | Panel design and development |
| **Amir Dehghan Zadeh** — امیر دهقان‌زاده | Team lead; aerodynamics and performance |
| **Taha Tabibian** — طاها طبیبیان | Structures, materials, and mass |
| **Amir Mohammad Shahbazi** — امیر محمد شهبازی | Mechanisms and powertrain |
| **Asma Yaghoubi** — اسما یعقوبی | Documentation and cost analysis |
| **Seyed Mehdi Tabatabaei** — سید مهدی طباطبایی | Design critique and review |

Team timelines are illustrative planning data. Team portraits were edited for a consistent presentation, and business-scene imagery illustrates a proposed concept rather than documented commercial operations.

## Sources, rights, and private data

The source includes references to published human-powered flight research, airfoil coordinates, and third-party software. See [third-party notices](THIRD_PARTY_NOTICES.md) and the source lists within `simulation/`. No blanket open-source license is granted merely by hosting this coursework on GitHub; third-party licenses and image/document rights remain distinct.

Production account secrets, session tokens, live feedback contacts, live activity records, Cloudflare credentials, and database exports are excluded. Publishing this source does not copy or migrate the live Cloudflare database.
