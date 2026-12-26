# CYLUS frontend-only assignment

This checkout contains a React/Vite site and a Firebase payment backend. For frontend work, read [the handover](docs/FRONTEND_DEVELOPER_HANDOVER.md), [the path register](docs/PROTECTED_FILES.md) and the nearest AGENTS.md before editing. Paths are repository-relative. Nested guidance adds restrictions within its directory.

1. Inspect `git status --short --branch` and the intended UI files. Preserve existing work. Use a dedicated `frontend/<topic>` branch based on the agreed main revision.
2. Work only on visual assets, styles and public display components listed in the register. New presentational components belong in `src/visual/`. In mixed components, limit edits to presentation. Preserve behavior even when inherited labels, routes or closed states appear outdated.
3. Treat `functions/`, Firebase configuration, build tooling, dependencies, tests, frontend business modules, staff workflows and these instructions as protected. Inspect nonsecret source to understand contracts. Do not edit, move, regenerate, delete, shadow or bypass it. Unlisted paths require explicit backend-owner approval before editing.
4. Do not access credentials, private environment values, live databases, deployed APIs or real provider services. Do not deploy, push, provision users, change configuration, install dependencies or run backend scripts as part of a design task. Use synthetic local examples only.
5. If a visual request needs a new field, route, permission, price, payment state or integration change, stop that part. Report the gap using the handover template. Continue independent presentation work. A redesign request does not authorize behavior changes.
6. Run the frontend checks and protected-path review in the handover. Report changed paths, any mixed-file edits, test results and unresolved owner decisions. Never weaken tests or discard someone else's changes.

These are development instructions. Git permissions and reviewer enforcement remain the repository owner's responsibility.
