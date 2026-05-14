---
name: post-impl-review
description: Use after implementing medium+ risk tasks to run Aristarchus cross-family code review. Catches bugs, security issues, and AI slop that same-family reviewers miss.
---

# Post-Implementation Code Review

Use this skill after completing implementation of medium, high, or critical risk tasks.

## When to Trigger

| Risk Level | Trigger Post-Impl Review? |
|-----------|--------------------------|
| Trivial | No |
| Low | No |
| Medium | Yes |
| High | Yes |
| Critical | Yes |

## Dispatch

```
task(subagent_type="agent-pipeline:aristarchus-code-reviewer", run_in_background=false,
     prompt="Review the implementation for plan at {plan_path}. Focus on: bugs, security issues, performance problems, and AI slop. Produce severity-classified findings with file:line citations. Start with APPROVE/CONCERNS/REJECT verdict.")
```

## Fix Loop

After Aristarchus review:

1. If **APPROVE**: Log stats, proceed
2. If **CONCERNS** (IMPORTANT issues): Fix CRITICAL and IMPORTANT issues. Max 2 fix cycles.
3. If **REJECT**: Fix CRITICAL issues. Max 2 fix cycles.
4. Skip NIT/MINOR unless trivial to fix

**Max fix cycles**: 2 for CRITICAL/IMPORTANT. After 2 cycles, present remaining issues to user.

## Stats Logging

After review completes:

```bash
cat << 'STATS_EOF' >> .sisyphus/stats/$(date +%Y-%m).jsonl
{"type":"impl_review","plan":"{plan_path}","ts":"{iso_timestamp}","agent":"aristarchus","verdict":"{verdict}","issues_by_severity":{"critical":{n},"important":{n},"minor":{n},"nit":{n}},"fix_cycles":{cycles}}
STATS_EOF
```

## Why Cross-Family Review

Aristarchus runs on GPT-5.4 (OpenAI) while the primary implementation agent runs on Claude (Anthropic). Research shows same-model review has <25% true negative rate — it misses most real issues. Cross-family review catches what the author's model could not see.
