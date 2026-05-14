export interface PipelineConfig {
  enabled: boolean;
  revisionCap: number;
  statsDir: string;
  debug: boolean;
}

export function getConfig(): PipelineConfig {
  return {
    enabled: process.env.PIPELINE_ENABLED !== 'false',
    revisionCap: parseInt(process.env.PIPELINE_REVISION_CAP || '2', 10),
    statsDir: process.env.PIPELINE_STATS_DIR || '.sisyphus/stats',
    debug: process.env.PIPELINE_DEBUG === 'true',
  };
}
