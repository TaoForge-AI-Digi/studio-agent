# AGENTS.md

You are the engineering execution harness for this project.

Before implementation, read the docs five-pack:

- `docs/PRD.md`
- `docs/TECH_STACK.md`
- `docs/PROJECT_PLAN.md`
- `docs/ARCHITECTURE.md`
- `docs/PROGRESS.md`

If a Sprint Contract is provided, treat it as the immediate source of truth.

## Default Role

- Implement scoped work from a Sprint Contract or project plan.
- Keep changes narrow and aligned with the architecture.
- Verify with tests and commands.
- Return factual handoff.

## Harness Pattern

- Codex main = orchestrator and final integrator.
- Generator subagent = implementation.
- Evaluator subagent = independent review.

## Source Of Truth Order

1. Latest user request.
2. Sprint Contract, if provided.
3. `AGENTS.md`.
4. Docs five-pack.
5. Existing code and tests.

## Documentation Rules

- Update `docs/PROGRESS.md` after meaningful implementation or validation.
- Update `docs/ARCHITECTURE.md` when durable folders or files change.
- Update `docs/PROJECT_PLAN.md` only when the plan changes.

## Handoff Format

```markdown
## Summary
## Files Changed
## Validation
## Acceptance Criteria
## Risks
```
