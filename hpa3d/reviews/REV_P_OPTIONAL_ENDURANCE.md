# Revision P — optional endurance workspace

The main studio now exposes an optional research workspace at `endurance.html`,
both through navigation and the design selector. Returning to the studio keeps
the previously selected tractor/pusher layout and baseline/refined design.
The existing model exports, airport dynamics, mass budgets and bills of material
are unchanged.

## Data and scope

`export_endurance.py` snapshots the independent 2026-10-17 endurance study into
`static/endurance-data.json`, with SHA-256 identifiers for its source files.
Four saved aerodynamic/propeller cases can be compared. Geometry and weather
remain fixed to the researched operating point; the browser recalculates the
human-energy ledger, not XFOIL, nonlinear lifting-line or QPROP.

The optional target uses a 32 m span, 28 m² area, 2.72 m propeller, 113.626 kg
total mass including a 72.7 kg sample pilot, 50% reference wire drag, equivalent
G=10 GPa and 8 m/s at sea level/15°C. Its predicted pedal power is 287.665 W.
The net 4 kg mass reduction has not been allocated among components. Added
fairing/reinforcement masses must be included in that net reduction. Candidate
CG, control authority, flutter and physical flight validation remain open.

The 3D scene retains the current pusher assembly. Pilot hover information uses
the study's 72.7 kg sample; other component masses remain reference values.
Optional cyan cable fairings are illustrative 24 × 4.4 mm sections around the
retained 3.5 mm wires. They are neither validated manufacturing CAD nor evidence
of a 50% drag reduction. Calculated wing twist is shown at true scale about the
30%-chord elastic axis. Bending and flutter are not simulated.

Default energy inputs: CP=301 W, W′=12.7 kJ, assumed assisted start of 12.3 s
at 301 W, climb to 5 m at 450 W, and an assumed CP decline reaching 10% at 60
minutes of cruise. The CP decline is a sensitivity case, not a measured pilot
curve. The 20% W′ reserve endpoint occurs after 41.747 minutes airborne; the
30-minute cruise target retains 5.808 kJ. This is an energy-model prediction,
not a real flight-duration guarantee. A censored two-hour calculation displays
"Not determined", never a two-hour endurance claim. Landing is not solved.

## Verification

- `node hpa3d/static/test-endurance.mjs`: 30 comparisons against Python source
  missions; reserve and climb accounting; horizon censoring; invalid-input
  rejection; time-step convergence; root/tip/symmetry geometry; no source mutation;
  exported provenance.
- Existing flight-review, refinement, model and export tests passed.
- Existing private-access worker tests passed. Live deployment verification
  additionally checks all new assets require authentication and match the build.
- Browser: four cases, research defaults, weak-pilot rejection, zero-decline
  censoring, reset, static twist, skeleton, exploded assembly, view controls,
  design-selector navigation and return configuration. Persian and English at
  390 × 844 have no page overflow. Desktop and mobile WebGL render without
  browser warning/error logs. These are browser viewport tests, not handset tests.

The revised standalone workspace intentionally does not claim to validate the
old airport simulation or supply a newly certified flyable aircraft option.
