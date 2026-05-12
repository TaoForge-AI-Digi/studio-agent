# PROGRESS

## Status Legend

- `Not Started`
- `In Progress`
- `Blocked`
- `Done`
- `Skipped`

## Current Summary

The repository has a runnable MVP service and frontend. Bootstrap documentation is initialized. Flow node legality checks are enforced in program code before project write. Stage-based model routing is implemented. Project generation now retries automatically on validation failure. The repo-local schema tree under `inputs/schema` has been synchronized with `C:\Users\dmql\Desktop\schema` and validated against the current loader path. Full entity-level validation is still incomplete.

## Phase / Step Status

| Phase | Step | Status | Notes |
|---|---|---|---|
| Phase 1 | Step 1.1 Documentation bootstrap | Done | `AGENTS.md` and docs five-pack created |
| Phase 2 | Step 2.1 Chat chain stability | In Progress | Main chain works, UI/UX still being refined |
| Phase 2 | Step 2.2 Stage-based model routing | Done | `analysisModel` / `blueprintModel` / `generationModel` added |
| Phase 2 | Step 2.3 Schema alignment | In Progress | Writer and prompts partially aligned; more work remains |
| Phase 3 | Step 3.1 Flow node validation | Done | `nodeId` and node-schema validation added in code |
| Phase 3 | Step 3.2 Auto-repair retry | Done | Generation retries on validation failure |
| Phase 3 | Step 3.3 Other entity validation | Not Started | Device/frontend/variable/project validation not complete |
| Phase 4 | Step 4.1 UI error readability | Not Started | Errors still mostly plain text |
| Phase 4 | Step 4.2 Demo test script | Not Started | No fixed regression fixture set yet |

## Blockers

- Real runtime compatibility is still driven by the evolving schema and target platform behavior.
- Windows terminal encoding can make Chinese content appear broken in terminal output, even when files are valid UTF-8.
- Full project validation depends on how strict the target runtime is for non-flow entities.
- Automatic retry improves robustness, but some frequent errors would be better handled by deterministic program-side repair rules.

## Next Actions

- Add device/frontend/variable/project validation.
- Surface schema validation errors in the frontend with file and field paths.
- Add deterministic repair rules for common invalid outputs such as wrong node config keys.
- Continue reducing compatibility mapping in `project-writer.js`.
- Add fixture-based generated project regression tests.

## Latest Validation

- 2026-05-08: Revised `Scale1_Main` so each PLC read node reads one register only, removed `4X` prefixes from node register config, confirmed no `4X` remains in the flow file, and revalidated against current flow node schemas.
- 2026-05-08: Generated `Scale1_Main` flow under `generated/projects/project_auto/flows/Scale1_Main.json` and validated it against current flow node schemas with the project writer.
- 2026-05-07: Confirmed current code loads schema assets from `inputs/schema`.
- 2026-05-07: `loadRegistries()` and `loadSchemaHints()` completed successfully against the recovered schema tree.
- 2026-05-07: Service smoke test passed on `http://127.0.0.1:3101` with HTTP `200`.
- 2026-05-07: Synchronized `inputs/schema` from `C:\Users\dmql\Desktop\schema`; file lists and SHA256 hashes match.
- 2026-05-07: Confirmed schema loader now sees 42 schema hints and includes the new `end` flow node.
- 2026-05-07: Project writer smoke test passed with a `start -> end` flow using the synchronized schema.
- 2026-05-07: Service smoke test passed on `http://127.0.0.1:3102` with HTTP `200`.

## Update Rules

- Update this file after each meaningful implementation or validation pass.
- Do not mark a step `Done` without command evidence or observable behavior.
- Use `Blocked` when work depends on external runtime, hardware, or unavailable credentials.
