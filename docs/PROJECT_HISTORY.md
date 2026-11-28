# Project history and document versions

This repository collects the Human Powered Flight course project developed by **Team Sky Theta**. It preserves a working application, selected research scripts/data, course deliverables, and design-review history. The GitHub publication is an organized source snapshot, not a claim that all historical documents have been rewritten to match the newest interface.

## Development themes

| Stage | Main work |
|---|---|
| Initial concept | Human-powered aircraft references, preliminary geometry, materials, dimensions, reports, and presentation assets |
| Interactive studio | Parametric Python model, Three.js assembly view, powertrain animation, aircraft/part inspection, and bilingual interface |
| Layout comparison | Pusher and tractor propeller alternatives, shaft/support layout, component mass/CG, and preliminary cost comparison |
| Flight and structure studies | Power requirements, elevator controls, launch/ground-wheel calculations, low-order flow, and wing-structure screens |
| Refined candidate | Larger 32 m / 28 m² wing, coupled mass and structural assumptions, and explicit comparison with the original baseline |
| Independent research | JSBSim motion study, airfoil/propeller calculations, conditional endurance investigations, and sensitivities |
| Presentation platform | Reports, professor guides, a business study, team management, guest access, feedback, and account activity |
| Control/energy review | Removal of aileron assumptions from the current design; explicit rudder-only limits and improved airport energy behavior |
| Repository preparation | Current bilingual README, technical documentation, reproducible local checks, and exclusion of production credentials/data |

## How to choose a reference

- Start with the root [README](../README.md) for the current repository entry point.
- Inspect `hpa3d/` and its numerical inputs for the current application.
- Treat `hpa3d/reviews/`, the older component CSVs, and revision-named snapshots as historical design evidence.
- Treat Revision M reports as Revision M documents. Later larger-wing, control, interface, and business changes are not automatically reflected in them.
- Each dated `simulation/` study has its own README, assumptions, output files, and limitations. Check these before comparing a number against the browser model.
- Experimental X-Plane files preserve earlier integration work. They are not a completed or flight-validated simulator package.

## Reproduction and provenance

Several historical report/presentation generators refer to the original author's fonts, temporary libraries, or tool paths. Selected generators are retained to explain how the deliverables were produced, but the entire authoring environment is not bundled. Some older Persian report builders require a separately sourced font with appropriate usage rights.

Third-party research papers are referenced rather than redistributed as a general paper library. Scientific solver binaries and their platform runtimes may need separate installation. Existing hashes and dated verification records describe the state of the original calculation; moving or preparing the source snapshot does not make an old hash report a fresh test result.

The team-management timeline is illustrative planning content. Business images depict possible future operations. Neither is evidence of completed manufacturing, actual flight, or a running commercial service.
