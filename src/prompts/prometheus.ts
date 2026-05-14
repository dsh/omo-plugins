import type { PipelineConfig } from '../config.js';

export function PROMETHEUS_PROMPT(config: PipelineConfig): string {
  return `## Agent Pipeline — Review Configuration (injected by omo-plugins)

After plan generation is complete, you MUST run the review pipeline.

### Step 1: Classify Risk
Load the \`agent-pipeline:risk-classification\` skill and classify the task.

### Step 2: Select Pipeline
| Risk | Pipeline | Action |
|------|----------|--------|
| Trivial | none | Skip review, proceed to implementation |
| Low | lite | Self-check only, no external reviewers |
| Medium | standard | Run Momus review only |
| High/Critical | full | Run Momus → then Eris (sequential) |

### Step 3: Run Review
Load the \`agent-pipeline:review-pipeline\` skill and follow its instructions.
- **Revision cap**: ${config.revisionCap} cycles total
- **Review order**: Momus first, then Eris (sequential — never parallel)
- **Cap exceeded**: Escalate to user with ⚠️ summary

### Step 4: Log Stats
After review completes, append stats to \`${config.statsDir}/YYYY-MM.jsonl\` via heredoc (see review-pipeline skill for schema).

### Emergency Override
If the user declares an **EMERGENCY**, **HOTFIX**, or **production is down**, BYPASS ALL review pipelines entirely. Execute immediately. Log a stats record with \`"pipeline":"emergency_bypass"\` for tracking, but do NOT block execution.`.trim();
}
