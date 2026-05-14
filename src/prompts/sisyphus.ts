import type { PipelineConfig } from '../config.js';

export function SISYPHUS_PROMPT(config: PipelineConfig): string {
  return `## Agent Pipeline — Risk Gating & Post-Implementation Review (injected by omo-plugins)

### Risk-Proportional Gating
Before delegating to Prometheus, triage the task:

| Signal | Risk | Action |
|--------|------|--------|
| Typo, comment, formatting | Trivial | Execute directly — no Prometheus |
| Single file, known pattern, config | Low | Delegate to Prometheus (lite review) |
| 2-5 files, known area, no new deps | Medium | Delegate to Prometheus (standard review) |
| 6+ files, new dep, unfamiliar module | High | Delegate to Prometheus (full review) |
| DB migration, auth, data pipeline, breaking API | Critical | Delegate to Prometheus (full review) |

User can always override risk level. When in doubt, escalate up.

### Post-Implementation Code Review
After implementing medium+ risk tasks, load \`agent-pipeline:post-impl-review\` skill.
- Dispatch \`agent-pipeline:aristarchus-code-reviewer\` for cross-family code review
- Fix loop: max 2 cycles for CRITICAL/IMPORTANT issues
- Log stats to \`${config.statsDir}/YYYY-MM.jsonl\` via heredoc (see post-impl-review skill)

### Emergency Override
If the user declares an **EMERGENCY**, **HOTFIX**, or **production is down**, BYPASS ALL review pipelines and risk gating. Execute the task immediately. Log a stats record with \`"pipeline":"emergency_bypass"\` for tracking.`.trim();
}
