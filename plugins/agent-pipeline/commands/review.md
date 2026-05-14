---
description: Run the agent review pipeline on a plan file
---

# /agent-pipeline:review

Run the risk-proportional review pipeline on a plan.

## Usage

```
/agent-pipeline:review <plan-path>
```

## Steps

1. **Load risk-classification skill** (`agent-pipeline:risk-classification`) and classify the task risk level
2. **Select pipeline** based on risk:
   - Trivial → skip review, proceed directly
   - Low → lite review (self-check only)
   - Medium → standard pipeline (Momus only)
   - High/Critical → full pipeline (Momus → Eris sequential)
3. **Run review** by loading the `agent-pipeline:review-pipeline` skill and following its instructions
4. **Report results** with verdict and any unresolved concerns

## Emergency Override

If the user declares EMERGENCY, HOTFIX, or production is down: bypass all pipelines, execute immediately, log stats with `"pipeline":"emergency_bypass"`.
