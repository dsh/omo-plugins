import type { Plugin } from '@opencode-ai/plugin';
import { getConfig } from './config.js';
import { createSystemTransformHandler } from './hooks/system-transform.js';

const plugin: Plugin = async (_input, _options) => {
  const config = getConfig();

  if (!config.enabled) {
    return {};
  }

  if (config.debug) {
    console.error('[omo-pipeline] Plugin initialized', {
      revisionCap: config.revisionCap,
      statsDir: config.statsDir,
    });
  }

  return {
    'experimental.chat.system.transform': createSystemTransformHandler(config),
  };
};

export default plugin;
