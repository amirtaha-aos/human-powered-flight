# Engineering scope and interpretation

Human Powered Flight is a **conceptual aircraft-design course project**. It brings geometry, component budgets, engineering approximations, visualization, and independent research studies together. The repository does not document a completed aircraft flight-test campaign.

## Reference configurations

The default browser geometry is the refined pusher candidate. A tractor layout and the original baseline remain available for comparative studies.

| Item | Refined reference |
|---|---|
| Wing span | 32 m |
| Wing area | 28 m² |
| Propeller diameter | 2.72 m |
| Example pilot mass | 72.7 kg |
| Example total flight mass | Approximately 117.6 kg, estimated from the ledger |
| Nominal crank-to-propeller speed ratio | 2.30 |
| Roll-control decision | No ailerons; rudder-only concept under investigation |

These values identify a computational case. They are not manufacturing tolerances, measured empty mass, an approved operating envelope, or proof that the proposed materials and joints meet their loads. The original reference has a 24 m wing span, so older reports and snapshots can legitimately contain different dimensions.

## Different models answer different questions

### Browser flight and sizing

The airport simulation integrates a bounded, educational point-mass model with shared load and trim calculations. It includes propulsive power, drag, gravity, the modeled ground-wheel branch, energy accounting, and explicit termination conditions. The elevator response is quasi-steady; pitch inertia and fully identified stability derivatives are not solved there.

The rudder module estimates small-angle yaw and sideslip. It lacks measured lateral derivatives and validated yaw-to-roll coupling. Bank is not fabricated from a joystick input. Consequently, this implementation cannot demonstrate satisfactory coordinated turns for an aircraft without ailerons.

The selected speed margin, drag coefficients, maximum lift, propeller efficiency, ground friction, and control effectiveness are study assumptions unless specifically tied to measurements. A target such as 1.2 times the assumed stall speed is a computational choice, not an automatically applicable certification rule for this aircraft.

### Three-dimensional flow visualization

The aerodynamic viewer combines low-order lifting-line/loading methods, prescribed propeller-wake behavior, body potential-flow corrections, and numerical streamline tracing. It supports comparative reasoning and numerical residual checks.

It does not resolve a complete viscous, separated, turbulent flow around a flexible aircraft. Smooth streamlines or a converged low-order solution are not experimental validation of the drag, stall behavior, interference, or propeller installation.

### Independent JSBSim study

The `simulation/hpa-jsbsim/` work uses JSBSim for motion, gravity, and ground contact. Its runner supplies aerodynamic forces using project assumptions. The independent motion solver therefore does not independently validate those aerodynamic inputs.

The included scenarios compare current and hypothetical lower-drag/lower-mass cases, assisted and unassisted launch, and sensitivity to propeller efficiency. A simulated separation from the ground does not establish adequate controllability, climb reserve, fatigue life, or a safe landing.

### Independent aerodynamic and endurance studies

The dated research folders contain numerical airfoil/propeller studies, structural screens, mission assumptions, and conditional duration results. Reproduction of selected results requires external XFOIL/QPROP tools and scientific Python dependencies. Saved outputs remain historical evidence of those calculations.

The CP/W′ pilot profiles come from research reference data, not measurements of the team's pilot. Additional fatigue curves are explicit sensitivity assumptions where stated. A simulation reaching a chosen time horizon means that scenario was run to that horizon; it does not prove that the real aircraft can fly for that duration.

## Launch assistance and sustained flight

Ground assistance may supply part of the initial acceleration energy. It changes the launch problem and can preserve some of the pilot's finite high-power reserve. It does not remove the need for adequate pilot power after assistance is released.

An assisted-launch case must state the applied force, duration/release conditions, ground-contact assumptions, and whether attachment forces and moments were modeled. The existing simplified assist scenarios do not constitute a detailed launcher design.

Likewise, a period of reduced pilot power can be accompanied by a short transient exchange of speed and height. Sustained level flight requires the complete power balance to close; an appealing climb animation is insufficient evidence.

## Evidence still needed for a flight-ready design

1. Measured mass, center of gravity, and credible inertia estimates for the assembled aircraft and pilot.
2. Pilot-specific sustainable and short-duration power measurements with a suitable fatigue model.
3. Section and whole-aircraft aerodynamic data at the operating Reynolds numbers, including stall and control behavior.
4. Installed propeller thrust/torque maps and measured powertrain losses.
5. Detailed laminate/material selection, joints, buckling, torsion, deflection, fatigue, and aeroelastic assessment.
6. Verified longitudinal and lateral control authority, stability, pilot ergonomics, and landing behavior.
7. A staged ground-test and flight-test program supported by qualified supervision and applicable operating requirements.

These are engineering dependencies, not issues that can be resolved by increasing visual fidelity alone.

## Costs, images, and team data

Business and manufacturing values are estimates under stated assumptions, not supplier quotations or verified commercial performance. Business-scene images illustrate possible future use. Team schedule data is illustrative planning data; it should not be cited as measured working hours or assessment evidence.

Software test reports establish that specified code paths, invariants, or numerical checks passed in an identified environment. They do not certify the aircraft. Historical reports retain their original assumptions; use the current source and the relevant study's inputs together when reproducing a result.
