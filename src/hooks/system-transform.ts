import type { PipelineConfig } from '../config.js';
import { PROMETHEUS_PROMPT, SISYPHUS_PROMPT } from '../prompts/index.js';

const INTERNAL_AGENT_SIGNATURES = [
  'You are a title generator',
  'You are a helpful AI assistant tasked with summarizing conversations',
  'Summarize what was done in this conversation',
];

type AgentName = 'sisyphus' | 'prometheus' | null;

function detectAgent(systemText: string): AgentName {
  // Use stable HTML comment markers instead of natural language matching.
  // These markers are injected by OMO config and won't change with prompt rewording.
  if (systemText.includes('<!-- OMO_AGENT_ID:SISYPHUS -->')) return 'sisyphus';
  if (systemText.includes('<!-- OMO_AGENT_ID:PROMETHEUS -->')) return 'prometheus';
  return null;
}

export function createSystemTransformHandler(config: PipelineConfig) {
  return async (
    _input: { sessionID?: string; model: { id: string } },
    output: { system: string[] }
  ) => {
    if (!config.enabled) return;

    const systemText = output.system.join('\n');

    if (INTERNAL_AGENT_SIGNATURES.some(sig => systemText.includes(sig))) return;

    const agent = detectAgent(systemText);
    if (!agent) return;

    const prompt = agent === 'prometheus'
      ? PROMETHEUS_PROMPT(config)
      : SISYPHUS_PROMPT(config);

    if (output.system.length > 0) {
      output.system[output.system.length - 1] += '\n\n' + prompt;
    } else {
      output.system.push(prompt);
    }

    if (config.debug) {
      console.error(`[omo-pipeline] Injected ${agent} prompt (${prompt.length} chars)`);
    }
  };
}
