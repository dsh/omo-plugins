# Agent Pipeline

Risk-proportional review pipeline with Momus, Eris, and Aristarchus agents. This plugin routes tasks through appropriate review agents based on risk level to ensure high-quality implementations and architectural alignment.

## Agents

- **eris-devils-advocate**: Adversarial plan challenger using Gemini 3.1 Pro. Reviews plans before implementation, produces 8-dimension scoring with PROCEED/REVISE/REJECT verdict.
- **aristarchus-code-reviewer**: Cross-family code reviewer using GPT-5.4. Reviews implementation, produces severity-classified findings with file:line citations.

## Skills

- **risk-classification**: Classify task risk level (Trivial, Low, Medium, High, or Critical) using the signal table.
- **review-pipeline**: Run sequential Momus and Eris review loop with configurable revision cap (default 2).
- **post-impl-review**: Trigger Aristarchus code review after implementation of medium+ risk tasks.

## Commands

- **/agent-pipeline:review <plan-path>**: Run the full review pipeline on a plan file.

## Configuration

The following environment variables configure the pipeline behavior:

| Variable | Description | Default |
|----------|-------------|---------|
| `PIPELINE_REVISION_CAP` | Number of revision cycles | `2` |
| `PIPELINE_STATS_DIR` | JSONL stats output directory | `.sisyphus/stats` |
| `PIPELINE_ENABLED` | Enable or disable the pipeline | `true` |
| `PIPELINE_DEBUG` | Enable debug logging | `false` |

## Emergency Bypass

If a user declares an **EMERGENCY**, **HOTFIX**, or that **production is down**, the pipeline is bypassed. Stats for these events are logged with `"pipeline": "emergency_bypass"`.
