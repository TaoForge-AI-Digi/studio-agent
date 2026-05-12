# TECH_STACK

## Current Technical Stack

- Runtime: Node.js
- Server: built-in `http` module
- Frontend: static HTML/CSS/JavaScript
- LLM access: OpenAI-compatible HTTP API
- Persistence: local JSON files under `generated/`
- Schema source: local JSON schema set under `inputs/schema`

## Selection Principles

- Keep the MVP dependency-light.
- Prefer repo-local schema files over external paths.
- Favor explicit file-based outputs to match the target low-code platform.
- Keep validation on the program side, not as an AI-only constraint.
- Use model routing by stage rather than a single model for all tasks.

## Runtime Environment

- OS: Windows desktop environment
- Node.js: local installation
- Service port: `3000` by default
- Network: local machine and optional LAN access

## Core Modules

- `app/src/server.js`
  - HTTP routes and request handling
- `app/src/config.js`
  - provider config, staged model config, and runtime paths
- `app/src/llm/client.js`
  - OpenAI-compatible chat requests and provider connectivity checks
- `app/src/core/orchestrator.js`
  - chat turn orchestration, blueprint generation, project generation
- `app/src/core/project-contract.js`
  - intermediate draft and summary structures
- `app/src/core/prompts.js`
  - prompt construction, including generation repair prompt context
- `app/src/core/registries.js`
  - derive device types, UI types, flow node ids, and node implementation schemas from `inputs/schema`
- `app/src/core/project-writer.js`
  - normalize generated output, validate flow nodes, and write files
- `app/src/core/session-store.js`
  - session persistence

## Data Flow

1. User submits chat input from `app/public/index.html`.
2. Frontend calls `POST /api/chat`.
3. Orchestrator sends prompt plus current draft to the active provider using `analysisModel`.
4. Orchestrator updates session draft and pre-blueprint summary.
5. User optionally requests blueprint generation.
6. Orchestrator uses `blueprintModel` to generate blueprint JSON.
7. User requests project generation.
8. Orchestrator uses `generationModel` to generate a filesystem-ready project bundle.
9. Generated project JSON is normalized and validated.
10. If validation fails, the generator retries with validation error feedback.
11. Valid output is written under `generated/projects`.

## Configuration

- LLM config file: `app/config/llm.json`
- Schema root: `inputs/schema`
- Generated outputs: `generated/`
- Supported provider modes:
  - `deepseek`
  - `openai`
  - `glm`
  - `custom`
- Per-provider optional staged model keys:
  - `analysisModel`
  - `blueprintModel`
  - `generationModel`

## Current Limitations

- No dedicated validation library such as `ajv`; validation is custom script-based.
- Only flow nodes currently have strict implementation-schema validation.
- Some prompt and compatibility layers still reflect earlier schema stages.
- UI error rendering is still basic.
- Frontend page outputs still use `frontends/` naming even though the product language may prefer “pages”.

## Future Evolution Path

- Add full JSON Schema validator integration if the schema surface expands.
- Validate all generated entity types before write, not only flow nodes.
- Add program-side repair rules for common invalid generator outputs.
- Add fixture-based regression tests for generated projects.
- Split normalization, validation, and write stages into independent modules.
