# ARCHITECTURE

## Project Purpose

This project is a local MVP that turns natural language requirements into low-code project artifacts using real LLM providers and a repo-local schema set.

## Root Directory Tree

```text
.
├─ AGENTS.md
├─ app/
│  ├─ config/
│  ├─ public/
│  └─ src/
├─ docs/
├─ generated/
├─ inputs/
│  └─ schema/
├─ package.json
└─ README.md
```

## Folder Responsibilities

- `app/config/`
  - provider configuration files
- `app/public/`
  - browser UI assets
- `app/src/`
  - server, orchestration, normalization, validation, persistence
- `docs/`
  - durable project execution documents
- `generated/`
  - runtime outputs, sessions, blueprints, generated projects
- `inputs/schema/`
  - repo-local schema source of truth, synchronized from the latest desktop schema source

## Important File Responsibilities

- [AGENTS.md](C:/Users/dmql/Desktop/chatserver/AGENTS.md:1)
  - project execution harness rules
- [app/src/server.js](C:/Users/dmql/Desktop/chatserver/app/src/server.js:1)
  - HTTP entrypoint, route wiring, staged generation retry loop
- [app/src/config.js](C:/Users/dmql/Desktop/chatserver/app/src/config.js:1)
  - runtime config loading and staged model config persistence
- [app/src/llm/client.js](C:/Users/dmql/Desktop/chatserver/app/src/llm/client.js:1)
  - OpenAI-compatible chat calls with per-call model override
- [app/src/core/orchestrator.js](C:/Users/dmql/Desktop/chatserver/app/src/core/orchestrator.js:1)
  - chat/blueprint/project orchestration using stage-specific models
- [app/src/core/registries.js](C:/Users/dmql/Desktop/chatserver/app/src/core/registries.js:1)
  - schema-derived registries and node implementation schemas
- [app/src/core/project-writer.js](C:/Users/dmql/Desktop/chatserver/app/src/core/project-writer.js:1)
  - normalization, flow node validation, and generated file write
- [app/src/core/prompts.js](C:/Users/dmql/Desktop/chatserver/app/src/core/prompts.js:1)
  - prompt text and repair-context generation prompt
- [inputs/schema](C:/Users/dmql/Desktop/chatserver/inputs/schema)
  - schema source of truth for generation compatibility
  - includes top-level entity schemas, flow node implementation schemas, and mirrored `projects/*` entity schemas

## Maintenance Rules

- Do not depend on external desktop schema paths.
- Treat `inputs/schema` as the only local schema source of truth.
- Keep `inputs/schema` synchronized with the latest accepted external schema source before changing generation contracts.
- Keep generated outputs out of source modules.
- Add validation in program code before relaxing prompts.
- Keep generated page output under `frontends/` until the schema and runtime are changed together.
- Update this file when new durable folders, modules, or generated artifact categories are introduced.
