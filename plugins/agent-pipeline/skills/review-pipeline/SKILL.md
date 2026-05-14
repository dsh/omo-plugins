---
name: review-pipeline
description: Use after plan generation to run the agent review pipeline. Handles sequential Momus → Eris review with configurable revision cap and stats logging.
---

# Review Pipeline

Use this skill after generating a plan to run the appropriate review pipeline based on risk level.

## Prerequisites

1. Load `agent-pipeline:risk-classification` skill and classify the task risk
2. Determine which pipeline to run (none/lite/standard/full)

## Pipeline Execution

### Trivial / Low Risk
Skip external review. Proceed to implementation.

### Medium Risk — Standard Pipeline (Momus only)

```
cycle = 1
while cycle <= REVISION_CAP:
  dispatch momus:
    task(subagent_type="momus", run_in_background=false,
         prompt="Review plan at {plan_path}. Check: clarity, completeness, verifiability, task ordering, acceptance criteria. Return OKAY or REJECT with specific issues.")
  
  if verdict == OKAY:
    break
  
  if cycle == REVISION_CAP:
    show escalation banner (see below)
    break
  
  fix issues in plan
  cycle += 1

log pipeline_summary stats
```

### High / Critical Risk — Full Pipeline (Momus → Eris sequential)

```
cycle = 1
while cycle <= REVISION_CAP:
  # Step 1: Momus quality check
  dispatch momus:
    task(subagent_type="momus", run_in_background=false,
         prompt="Review plan at {plan_path}. Check: clarity, completeness, verifiability, task ordering, acceptance criteria. Return OKAY or REJECT with specific issues.")
  
  if momus_verdict == REJECT:
    fix momus issues
    log review_cycle stats (agent=momus, verdict=REJECT)
    # Don't run Eris yet — fix quality issues first
    cycle += 1
    continue
  
  # Step 2: Eris multi-agent adversarial challenge (only after Momus passes)
  # PATH_B: SKILL dispatches 3 sub-reviewers in parallel, then Eris synthesizer

  # Step 2a: Dispatch 3 sub-reviewers in parallel
  sub1 = task(subagent_type="agent-pipeline:logical-consistency-reviewer",
              run_in_background=true,
              prompt="Review the plan at {plan_path}. Score ONLY these dimensions: Assumptions, Evidence Quality, Coherence. Use the specified output format with Sub-Verdict and Critical Findings.")
  sub2 = task(subagent_type="agent-pipeline:adversarial-stress-tester",
              run_in_background=true,
              prompt="Stress test the plan at {plan_path}. Score ONLY these dimensions: Risk, Feasibility, Blind Spots. Use the specified output format with Sub-Verdict and Critical Findings.")
  sub3 = task(subagent_type="agent-pipeline:scope-fidelity-reviewer",
              run_in_background=true,
              prompt="Check scope fidelity of the plan at {plan_path}. Score ONLY these dimensions: Completeness, Alternatives. Verify at least 3 file references. Use the specified output format.")

  # Step 2b: Collect results (300s timeout per sub-reviewer)
  sub1_result = background_output(task_id=sub1.task_id, timeout=300000)
  sub2_result = background_output(task_id=sub2.task_id, timeout=300000)
  sub3_result = background_output(task_id=sub3.task_id, timeout=300000)

  # Step 2c: Quality-check each sub-reviewer output BEFORE synthesis
  # For each result, check for these failure conditions:
  #   a) System errors: output contains "Task failed", "rate limit", "timeout", raw error strings
  #   b) AI refusal: output contains "I cannot", "I apologize", "I'm unable to" without dimension scores
  #   c) Logically empty: formatted but useless (placeholder text, no actual analysis)
  #   d) Missing dimensions: expected dimension scores not found in output
  # If ANY sub-reviewer output matches any failure condition:
  #   → Log which sub-reviewer failed and which condition matched
  #   → Go to step 7b (monolithic fallback — no hybrid synthesis)
  # If background_output call times out or returns empty → also go to step 7b

  # Step 2d: Write successful sub-reviewer outputs to temp files
  # (avoids JSON escaping issues when passing raw markdown into task() prompt strings)
  write("/tmp/omo-eris-sub1-logical.md", sub1_result)
  write("/tmp/omo-eris-sub2-adversarial.md", sub2_result)
  write("/tmp/omo-eris-sub3-scope.md", sub3_result)

  # Step 3: Dispatch Eris synthesizer with temp file paths
  # NOTE on safe prompt passing: pass file paths only — synthesizer reads files via Read tool
  # Do NOT interpolate sub-reviewer output text directly into the prompt string
  task(subagent_type="agent-pipeline:eris-devils-advocate",
       run_in_background=false,
       prompt="Synthesize 3 sub-reviewer reports into a unified 8-dimension verdict.
The plan under review is at: {plan_path}
Sub-reviewer outputs are in temp files — read each with your Read tool:
  1. /tmp/omo-eris-sub1-logical.md (Logical Consistency: Assumptions, Evidence Quality, Coherence)
  2. /tmp/omo-eris-sub2-adversarial.md (Adversarial Stress Test: Risk, Feasibility, Blind Spots)
  3. /tmp/omo-eris-sub3-scope.md (Scope Fidelity: Completeness, Alternatives)
Trust all sub-reviewer findings. Aggregate dimension scores. Produce PROCEED/REVISE/REJECT verdict in the standard Eris format.")

  log review_cycle stats (agent=eris, verdict=eris_verdict, score=eris_score)

  # Step 4: Convergence detection (C5) — check score trajectory BEFORE deciding to loop
  score_history.append(eris_score)
  issue_history.append(eris_issue_count)

  # Rule 1: Auto-accept on sustained high scores
  # If 2 consecutive REVISE cycles with scores >= 3.5 AND issue count declining:
  #   → Treat as PROCEED. Log: "Convergence auto-accept: 2 consecutive scores >= 3.5 with declining issues"
  #   → Break loop

  # Rule 2: Auto-escalate on plateau
  # If 3+ consecutive REVISE cycles with scores >= 3.0:
  #   → Stop looping. Present to user:
  #   "⚠️ Eris convergence plateau — scores stable at {avg_score} but not reaching PROCEED.
  #    Plan quality is acceptable. Options: (a) Accept plan as-is (b) Grant 1 more cycle (c) Override"
  #   → Break loop

  # Rule 3: Score regression detection
  # If score dropped after fixes (current_score < previous_score - 0.3):
  #   → Escalate immediately:
  #   "⚠️ Eris score regression: {previous_score} → {current_score}. Fixes may be making things worse."
  #   → Break loop

  # Rule 4: Contentiousness decay (C3) — on revision cycles, pass previous output to sub-reviewers
  # On next cycle, append to sub-reviewer prompts:
  #   "\n\nPREVIOUS REVIEW (focus on whether these specific concerns were addressed):\n{previous_eris_output}"
  # This shifts sub-reviewers from "find all issues" to "verify fixes" mode

  if eris_verdict == PROCEED:
    break

  if eris_verdict == REJECT:
    present fundamental issues to user
    discuss redesign — do NOT auto-loop on REJECT
    break

  # REVISE: fix and loop
  if cycle == REVISION_CAP:
    show escalation banner (see below)
    break

  fix eris concerns
  cycle += 1
  continue

  # Step 7b: MONOLITHIC FALLBACK (reached only on sub-reviewer failure/timeout)
  # Log the specific failure reason BEFORE dispatching monolithic agent:
  # echo "[ERIS FALLBACK] Reason: {fallback_reason} | Sub-reviewer: {which_failed}" >> /tmp/omo-eris-fallback.log
  task(subagent_type="agent-pipeline:eris-monolithic",
       run_in_background=false,
       prompt="Challenge the plan at {plan_path}. Produce 8-dimension scoring with PROCEED/REVISE/REJECT verdict.")
  # Use this monolithic result as eris_result. Log stats and continue the revision loop normally.

log pipeline_summary stats
```

## Revision Cap

Default cap: 2 cycles (configurable via `PIPELINE_REVISION_CAP` env var).

**Cap-exceeded escalation banner**:
```
⚠️ Review cap reached (N/N cycles)
Unresolved Momus concerns: [list or "none"]
Unresolved Eris concerns: [list or "none"]
Options:
  (a) Proceed with known issues documented
  (b) Grant 1 more review cycle
  (c) Override and start work immediately
```
Never silently proceed. Never silently keep looping.

## Disagreement Resolution

- **Momus** owns plan quality: clarity, completeness, verifiability, task ordering
- **Eris** owns assumption validity: hidden risks, alternatives, blind spots
- Neither can override the other
- If both flag different issues, fix both before proceeding
- If stuck after cap, escalate to user with domain-tagged concerns

## Stats Logging

After each review cycle, append to `.sisyphus/stats/YYYY-MM.jsonl` via heredoc:

```bash
cat << 'STATS_EOF' >> .sisyphus/stats/$(date +%Y-%m).jsonl
{"type":"review_cycle","plan":"{plan_path}","ts":"{iso_timestamp}","pipeline":"{pipeline}","risk":"{risk}","agent":"{agent}","cycle":{cycle},"verdict":"{verdict}","issues":{issue_count}}
STATS_EOF
```

After pipeline completes, log summary:

```bash
cat << 'STATS_EOF' >> .sisyphus/stats/$(date +%Y-%m).jsonl
{"type":"pipeline_summary","plan":"{plan_path}","ts":"{iso_timestamp}","pipeline":"{pipeline}","risk":"{risk}","agents_used":["{agents}"],"total_cycles":{cycles},"cap_hit":{cap_hit},"final_verdict":"{verdict}"}
STATS_EOF
```

**CRITICAL**: Use single-quoted `'STATS_EOF'` delimiter to prevent shell interpolation. Do NOT use `echo` — single quotes in LLM-generated content will break shell syntax.

## Emergency Override

If the user declares EMERGENCY, HOTFIX, or "production is down":
- Bypass ALL review pipelines immediately
- Execute the task without review
- Log stats with `"pipeline":"emergency_bypass"` for tracking
- Do NOT block execution
