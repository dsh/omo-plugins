---
name: risk-classification
description: Use when classifying task risk level before plan review. Determines which review pipeline to run based on task scope and signals.
---

# Risk Classification

Use this skill to classify the risk level of a task before deciding which review pipeline to run.

## Risk Signal Table

| Signal | Risk Level |
|--------|-----------|
| Typo, comment, formatting only | Trivial |
| Single file, known pattern, config change | Low |
| 2-5 files, known codebase area, no new deps | Medium |
| 6+ files, new dependency, unfamiliar module | High |
| DB migration, auth/security, data pipeline, breaking API | Critical |

## Escalation Rules

- Any Critical signal → Critical overall (regardless of other signals)
- Multiple High signals → escalate to Critical
- User can always override risk level up or down
- When in doubt, escalate up (safer to over-review than under-review)
- Prometheus refines classification after plan generation when full scope is visible

## Pipeline Selection

| Risk | Pipeline | Agents | Action |
|------|----------|--------|--------|
| Trivial | none | — | Execute directly — no Prometheus, no review |
| Low | lite | Prometheus self-check | Prometheus reviews own plan, no external reviewers |
| Medium | standard | Momus only | Sequential Momus review, cap applies |
| High | full | Momus → Eris | Sequential Momus then Eris, cap applies |
| Critical | full | Momus → Eris | Sequential Momus then Eris, cap applies, extra scrutiny |

## Examples

- "Fix typo in README" → Trivial → execute directly
- "Update nginx config" → Low → lite review
- "Add new REST endpoint (3 files)" → Medium → standard (Momus only)
- "Add auth middleware (new dep, 6 files)" → High → full (Momus → Eris)
- "DB migration + API breaking change" → Critical → full (Momus → Eris)

## User Override

The user can always say "treat this as [risk level]" to override the classification. Accept the override without argument.
