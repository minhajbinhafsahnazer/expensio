# Architecture Decision Records (ADRs)

A chronological log of significant technical decisions made during Wazn's development. Each ADR captures the context, the decision, and its consequences.

---

## Index

| ADR | Title | Status | Date |
|-----|-------|--------|------|
| [ADR-001](./ADR-001-use-fastify.md) | Use Fastify as HTTP framework | ✅ Accepted | 2026-07-17 |
| [ADR-002](./ADR-002-use-drizzle.md) | Use Drizzle ORM | ✅ Accepted | — |
| [ADR-003](./ADR-003-use-ulid.md) | Use ULIDs as primary keys | ✅ Accepted | — |
| [ADR-004](./ADR-004-offline-first.md) | Offline-first architecture | ✅ Accepted | — |
| [ADR-005](./ADR-005-monorepo.md) | Monorepo project structure | ✅ Accepted | — |

---

## How to add a new ADR

1. Create a file named `ADR-NNN-short-title.md` (next number in sequence)
2. Use this template:

```markdown
# ADR NNN: Title
**Date**: YYYY-MM-DD
**Status**: Proposed | Accepted | Deprecated | Superseded

## Context
Why is this decision needed?

## Decision
What was decided?

## Consequences
What are the trade-offs and impacts?
```

← [Back to docs root](../README.md)
