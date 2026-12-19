export {
  META_EVENT_TYPES,
  META_LEARNING_SCHEMA_VERSION,
  createMetaEventId,
  normalizeMetaLearningEvent,
  normalizeMetaLearningEventBatch,
  summarizeMetaLearningEvent,
  validateMetaLearningEvent
} from './core/eventSchema.js'

export { createTraceCollector } from './core/traceCollector.js'
export { buildReplayDataset, buildReplayBaselineStats } from './core/replayDatasetBuilder.js'
export { recommendIntentTagAdjustments } from './core/intentTagOptimizer.js'
export { analyzeScriptSuccess } from './core/scriptSuccessAnalyzer.js'
export { generateManifestPatches } from './core/manifestPatchGenerator.js'
export { createPatchReviewStore } from './support/patchReviewStore.js'
export {
  clearMetaLearningEvents,
  configureMetaLearningRuntime,
  flushMetaLearningRuntimeTasks,
  getMetaLearningEvents,
  getMetaLearningRuntimeState,
  isMetaLearningEnabled,
  safeRecordActionExecution,
  safeRecordIntentMatch,
  setMetaLearningEnabled
} from './support/metaLearningRuntime.js'
export {
  buildMetaLearningDashboardModel,
  useMetaLearningDashboard
} from './dashboard/useMetaLearningDashboard.js'
