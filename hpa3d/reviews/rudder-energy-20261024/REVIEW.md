# Rudder-only and energy display review — 2026-10-24

User decision: retain no ailerons; investigate rudder steering. This change does not establish flightworthiness or coordinated-turn capability.

## Changes

- Removed the separate aileron meshes and filled each outer wing panel to the full fixed trailing edge. The former 0.3 kg per side and its first moments remain in the outer-panel ledger. No unsupported mass saving, no area/span change.
- Removed the bank slider, bank command response and automatic bank-to-rudder coupling. Left/right keys now command rudder.
- Added bounded small-angle yaw/sideslip screening. Tail area 0.949 m², span 1.3 m; assumed effectiveness 0.45 and induced efficiency 0.8. Tail arm comes from the active CG. Yaw inertia is an explicit preliminary distribution estimate. Neither measured stability derivatives nor roll dynamics are available: bank stays zero. Stop outside |beta| 12° or |CYtail| 0.8. These are model bounds, not approved aircraft limits.
- Side force creates a yaw moment and a separate flight-track response; initial tail side force opposes commanded nose yaw. Added tail lateral induced drag. This reduced model omits complete body side force, yaw–roll coupling and full rigid-body rotational energy, and is not a six-DOF validation.
- The old longitudinal solver already lost altitude on sustained power deficit. The misleading visual cues were nose-up glide, very small sink rates and unclear paused/terminated states. Retained force/energy integration; added an independent translational-energy ledger, VS, simulation time, useful power surplus/deficit and explicit run state. Temporary kinetic-to-potential energy exchange remains allowed.
- Distinguish requested and delivered pedal power. Initial request is 90% of the selected research CP, not a claim of measured sustainable pilot output. Added 450 W short-effort and 0 W presets; time scales 1/5/10 preserve 120 Hz integration and animate mechanisms consistently.
- W′ depletion caps output at CP, not zero. No invented whole-body fatigue curve. 15-minute horizon remains explicit.
- Fixed visible rudder rotation/cable sign relative to the viewer axes. Extended flat ground beyond the finite runway so the 15-minute study cannot fly off the rendered terrain. Shifted desktop camera framing to keep more of the aircraft above controls.
- Updated remaining wing-workshop/design-study labels referencing ailerons.

## Validation

- Python: 26 geometry, ledger, layout, drivetrain, elevator and refinement tests pass; static-export test passes.
- Existing longitudinal review: 25 groups / 20 layout-pilot-power cases pass, including finite power split, trim parity, energy work, contact and envelope stops.
- Added 25 checks across all four exported model variants: fixed wing with unchanged mass allowance, abrupt power cut, CP depletion with eventual descent, signed rudder symmetry without artificial bank, 30/120 Hz convergence, zoom climb while total energy falls, and explicit frozen/terminated UI states.
- Authentication and activity unit suites pass against the generated worker.
- Browser: FA/EN display inspected; no bank slider, all 6 fixed wing panels; 0 W causes altitude loss and ground-contact termination; 450 W request falls to 301 W after W′ depletion. Refined pusher observed at SIM 489.3 s, AGL 1.96 m, VS −0.016 m/s, useful power deficit −18.6 W. Both 332 px and 1366 px layouts inspected.
- Browser control was disabled externally after these checks. The last camera/terrain/animation-sign refinements were syntax checked and deployed but not re-inspected visually. Screenshot saving and viewport-reset attempt were blocked by that disabled browser setting.
- Production: 21 HTTP checks pass, including gate, existing admin sign-in/logout and byte equality for 14 changed resources/models. No professor or TA login was used. Details: live-release.json.

## Representative predictions, not physical measurements

All rows start airborne at 5 m; this bypasses takeoff and supplies initial energy. Trained research mean mass 72.7 kg, CP 301 W, W′ 12.7 kJ. Reference level power: baseline pusher 353.65 W; refined pusher 323.92 W. For refined pusher, 450 W requested until W′ depletion then 301 W leads to ~−0.0161 m/s at 150 s. A 450 W effort for 10 s followed by zero power leads to ~−0.2227 m/s at 20 s and contact at ~36.65 s. Such contact times are scenario outputs, not promised real endurance.

## Release

Build: 742f4812eac0
Production: https://humanpowerflight.pages.dev/
Deployment: https://5a51dc09.humanpowerflight.pages.dev
Existing authentication and D1 bindings preserved.

Sources: FAA Airplane Flying Handbook, chapter 4 (energy management); ICAO AUPRTA (lateral/directional principles); Chorley et al., DOI 10.1007/s00421-020-04459-6 (CP/W′ sample means). These references do not validate this aircraft's assumed coefficients.
