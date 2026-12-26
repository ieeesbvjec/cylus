# React presentation boundaries

Read [the exact path register](../docs/PROTECTED_FILES.md) before editing. This scope includes every file below `src/`.

- Design freely in the listed public section styles and display components. Add pure, prop-driven JSX and CSS under `src/visual/`. Match existing imports and preserve navigation anchors, accessibility and approved event facts.
- Prefer CSS for shared screens. In mixed JSX, change visual wrappers, classes, decorative imagery and presentation only. Keep component identity, keys, form boundaries, control types, names, labels, refs, handlers, conditional branches, effects and disabled states intact. Do not remount a form or checkout to change a layout.
- Keep existing `src/*.js`, tests, `src/main.jsx`, staff components, scanner and ticket utilities read-only. Do not introduce API clients, network requests, Firebase access, storage, analytics, external scripts or stateful workarounds in new visual files.
- Keep the closed registration UI closed. Preserve the distinction between the public section, the closed route and the dormant payment form. Do not wire the completion credential, change session keys, expose token values, reconstruct QR codes, recalculate amounts or infer payment success.
- Review mixed-file diffs line by line. Escalate any behavior change to the backend owner. See [the frontend handover](../docs/FRONTEND_DEVELOPER_HANDOVER.md) for API gaps, local checks and Git review.
