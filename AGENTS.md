# Human Powered Flight

This repository is the academic Human Powered Flight project; Sky Theta is the team name. It is unrelated to the Human Atlas repository.

- Keep root README.md and README.fa.md aligned when changing setup or project scope.
- Preserve the distinction between numerical verification and physical flight validation.
- Run `npm test` and `npm run test:dom` for application changes; build exports with `npm run export`.
- Never commit production credentials, generated account-seeded Workers, database exports or session files. Keep private build output ignored.
- Do not run `hpa3d/web-auth/live-*.py` as part of routine tests: these target deployed services.
- Preserve dated study/revision context. Historical authoring tools may need external fonts/solvers.
