# PRD

## Background

This project is a low-code AI chat MVP for industrial and automation scenarios. Users describe requirements in natural language, the system performs multi-turn requirement analysis, generates a structured blueprint, and then generates project files that match the platform schema under `inputs/schema`.

The current stage is PoC/MVP, not production.

## Goals

- Provide a runnable web UI for multi-turn requirement collection.
- Support real LLM providers through OpenAI-compatible endpoints.
- Support stage-based model routing:
  - analysis model
  - blueprint model
  - generation model
- Generate blueprint and project outputs into `generated/`.
- Align generated projects with the repo-local schema in `inputs/schema`.
- Enforce flow node legality against `inputs/schema/nodes` before writing project files.
- Retry project generation automatically when validation fails, using the validation error as repair context.

## Non-goals

- Full production-grade validation of all project entity schemas.
- Full execution/runtime simulation of generated projects.
- Full visual editor parity with the target low-code platform.
- Hardware-in-the-loop validation for PLC, Modbus, TTL, or other real devices.

## Users Or Stakeholders

- Internal developer building the low-code AI generation pipeline.
- Platform maintainer who owns the real schema and runtime.
- Demo users validating whether AI can turn requirements into project structures.

## Functional Requirements

- Users can configure and switch LLM providers.
- Users can configure different models for:
  - analysis
  - blueprint generation
  - project generation
- Users can test whether the active AI provider is reachable.
- Users can create, rename, switch, and delete chat sessions.
- Chat responses must support requirement collection and pre-blueprint summary output.
- Users can generate a blueprint from the current session.
- Users can generate a project folder from the current session.
- Generated projects must follow the directory layout under `generated/projects/<project>/`.
- Generated page files currently remain under `frontends/`.
- Flow node `nodeId` must be validated against `inputs/schema/nodes/**`.
- Flow node required fields and config fields must be validated against the node implementation schema before write.
- On project generation failure caused by validation, the system must automatically retry generation with the validation error fed back into the generator prompt.

## Acceptance Criteria

- `npm start` launches the service and the main page loads at `http://127.0.0.1:3000`.
- The UI can call `POST /api/providers/test` and show success/failure clearly.
- The UI can call `POST /api/chat` and show running/success/failure states.
- Provider settings can persist `model`, `analysisModel`, `blueprintModel`, and `generationModel`.
- `POST /api/generate` writes a project only when flow nodes are schema-valid.
- A flow node missing `nodeId` causes generation to fail with a concrete error.
- A flow node with invalid config, such as `modbus_tcp_read` without `config.deviceId` or `config.variableName`, causes generation to fail with a concrete error.
- Project generation retries automatically before returning a final failure.

## Risks And Boundaries

- Current schema coverage is partial; only flow nodes have strict implementation-schema validation.
- Node config validation is implemented programmatically and currently covers the schema patterns present in `inputs/schema/nodes`, not arbitrary JSON Schema features.
- Console encoding on Windows PowerShell may display Chinese incorrectly even when file contents are valid UTF-8.
- Generated frontend and flow content still depends on model quality and prompt alignment.
- Automatic repair retries improve resilience, but repeated invalid generation can still fail if the prompt/model combination is not constrained enough.

## Next-Stage Recommendations

- Add full entity-level validation for project, device, frontend, variable, and flow files.
- Add program-side auto-fix rules for common schema mistakes, not only retry-through-LLM.
- Move prompt contracts closer to the real runtime schema so less compatibility mapping is needed.
- Add field-level UI validation for project generation errors.
- Add regression fixtures for representative valid and invalid project outputs.
