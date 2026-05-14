---
name: vibe-code
description: Full agent pipeline for vibe coding — Metis pre-analysis, plan generation, Momus+Eris review loop, implementation, Aristarchus code review. Manually triggered end-to-end workflow.
---

# Vibe Code Pipeline

End-to-end agent pipeline: idea → validated plan → reviewed implementation. Manually callable — load this skill when you want the full structured workflow rather than ad-hoc coding.

## Pipeline Overview

```
Metis (pre-analysis) → Plan → Momus (quality) → Eris (adversarial) → Implement → Aristarchus (code review)
```

## Configuration

| Parameter      | Default | Override                                            |
| -------------- | ------- | --------------------------------------------------- |
| `REVISION_CAP` | 2       | `PIPELINE_REVISION_CAP` env var                     |
| `FIX_CAP`      | 2       | Max Aristarchus fix cycles                          |
| Skip Metis     | no      | User says "skip metis" or task is trivially scoped  |
| Skip Eris      | no      | Only skip if Momus-only is sufficient (medium risk) |

## Phase 1: Pre-Analysis (Metis)

Metis identifies hidden intentions, ambiguities, and AI failure points BEFORE planning begins. This prevents wasted planning cycles on misunderstood requirements.

```
dispatch metis:
  task(subagent_type="metis", run_in_background=false,
       prompt="Analyze this request before planning begins:

       REQUEST: {user_request}

       Identify:
       1. Hidden intentions behind the explicit request
       2. Ambiguities that could derail planning
       3. AI failure points (where an LLM is likely to make mistakes)
       4. Scope boundaries — what's in vs out
       5. Critical constraints or dependencies

       Return a structured analysis. Flag anything that needs user clarification BEFORE planning starts.")
```

**Gate**: If Metis flags critical ambiguities → present to user, get clarification, THEN proceed. Do not plan on ambiguous requirements.

## Phase 2: Plan Generation

Write the plan incorporating Metis findings. Use `structured-planning` skill if available, or write directly to `.sisyphus/plans/`.

The plan MUST include:

- Metis findings integrated (not just appended)
- Clear task breakdown with acceptance criteria per task
- Risk classification (load `agent-pipeline:risk-classification` to classify)

## Phase 3: Review Loop (Momus + Eris)

Sequential review with revision cap. This is the existing `review-pipeline` logic, reproduced here for self-contained execution.

```
cycle = 1
while cycle <= REVISION_CAP:

  # Step 1: Momus — plan quality
  dispatch momus:
    task(subagent_type="momus", run_in_background=false,
         prompt="Review plan at {plan_path}. Check: clarity, completeness, verifiability,
                 task ordering, acceptance criteria. Return OKAY or REJECT with specific issues.")

  if momus_verdict == REJECT:
    fix momus issues in the plan
    log review_cycle (agent=momus, verdict=REJECT)
    cycle += 1
    continue

  # Step 2: Eris — adversarial challenge (only after Momus passes)
  dispatch eris:
    task(subagent_type="agent-pipeline:eris-devils-advocate", run_in_background=false,
         prompt="Challenge the plan at {plan_path}. Produce 8-dimension scoring
                 with PROCEED/REVISE/REJECT verdict.")

  log review_cycle (agent=eris, verdict=eris_verdict, score=eris_score)

  if eris_verdict == PROCEED:
    break

  if eris_verdict == REJECT:
    present fundamental issues to user
    discuss redesign — do NOT auto-loop on REJECT
    break

  # REVISE: fix eris concerns and loop
  if cycle == REVISION_CAP:
    show cap-exceeded escalation banner (see below)
    break

  fix eris concerns in the plan
  cycle += 1
```

**Cap-exceeded escalation**:

```
!! Review cap reached ({cycle}/{REVISION_CAP} cycles)
Unresolved Momus concerns: [list or "none"]
Unresolved Eris concerns: [list or "none"]
Options:
  (a) Proceed with known issues documented
  (b) Grant 1 more review cycle
  (c) Override and start implementation immediately
```

Never silently proceed. Never silently keep looping.

## Phase 4: Implementation

Execute the reviewed plan. Standard implementation workflow — use todos, mark progress, verify each step.

## Phase 5: Code Review (Aristarchus)

After implementation completes, run cross-family code review.

```
fix_cycle = 0
while fix_cycle <= FIX_CAP:

  dispatch aristarchus:
    task(subagent_type="agent-pipeline:aristarchus-code-reviewer", run_in_background=false,
         prompt="Review the implementation for: {summary_of_changes}.
                 Changed files: {file_list}.
                 Focus on: bugs, security issues, performance problems, AI slop.
                 Produce severity-classified findings with file:line citations.
                 Start with APPROVE/CONCERNS/REJECT verdict.")

  if verdict == APPROVE:
    break

  if fix_cycle == FIX_CAP:
    present remaining issues to user
    break

  # Fix CRITICAL and IMPORTANT issues only. Skip MINOR/NIT unless trivial.
  fix critical/important findings
  fix_cycle += 1
```

## Stats Logging

Log at each phase transition to `.sisyphus/stats/YYYY-MM.jsonl`:

```bash
cat << 'STATS_EOF' >> .sisyphus/stats/$(date +%Y-%m).jsonl
{"type":"vibe_pipeline","ts":"{iso_timestamp}","request":"{brief_description}","phase":"{phase}","agent":"{agent}","cycle":{cycle},"verdict":"{verdict}","details":"{summary}"}
STATS_EOF
```

## Quick Reference: When to Use Each Phase

| Situation                         | Phases to Run                                        |
| --------------------------------- | ---------------------------------------------------- |
| Full vibe code (default)          | All 5 phases                                         |
| User says "skip metis"            | Phases 2-5                                           |
| Trivial task (user override)      | Skip entirely — just do it                           |
| Plan already exists               | Phases 3-5 (review existing plan)                    |
| Code already written, want review | Phase 5 only (use `post-impl-review` skill directly) |

## Emergency Override

If user declares EMERGENCY, HOTFIX, or "production is down" — bypass ALL phases. Execute immediately. Log `"pipeline":"emergency_bypass"`.
