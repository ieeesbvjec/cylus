# Backend ownership

The entire `functions/` tree is read-only during a frontend assignment. This includes this file, package manifests and locks, scripts, tests, shared modules and all of `src/` beneath this directory. Do not run bootstrap, admin provisioning, deployment, provider calls or backend tests against any project. Do not open local secrets or environment files.

For contract questions, first consult [the API handover](../documentation/BACKEND_API_HANDOVER.md) and [payment lifecycle](../documentation/PAYMENT_LIFECYCLE.md). Inspect `functions/src/app.js` and `functions/src/routes/admin.js` only as needed. The frontend already consumes the following backend-owned modules.

- `functions/shared/completion.js` defines supplementary form choices and validation.
- `functions/shared/csv-fields.js` defines registration export fields.
- `functions/shared/report-filters.js` defines shared filter behavior.

Preserve those imports and semantics. Do not copy validation into a competing implementation, import server services into browser code, or change a shared module to fit a layout. Send missing capabilities to the backend owner using [the request format](../docs/FRONTEND_DEVELOPER_HANDOVER.md#report-a-missing-capability). Backend changes belong in a separately authorized task.
