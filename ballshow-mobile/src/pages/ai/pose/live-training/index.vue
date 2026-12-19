<script setup lang="ts">
import { computed, getCurrentInstance, nextTick, ref, watch } from 'vue'
import { onBackPress, onHide, onLoad, onPullDownRefresh, onReady, onShow, onUnload } from '@dcloudio/uni-app'
import AppPageHeader from '../../../_components/AppPageHeader.vue'
import MobileStateCard from '../../../_components/MobileStateCard.vue'
import PoseLabIcon from '../../_components/PoseLabIcon.vue'
import AppNativeLivePusher from './_components/AppNativeLivePusher.vue'
import AppPoseRenderBridge from './_components/AppPoseRenderBridge.vue'
import AppPoseStageOverlay from './_components/AppPoseStageOverlay.vue'
import type { AppNativeLivePusherDiagnosticStatus } from './appNativeLivePusher.diagnostic'
import {
  beginAppNvueTrainingShellSession,
  endAppNvueTrainingShellSession,
  appNvueTrainingShellSessionState,
  isAppNvueTrainingShellSessionActive,
  updateAppNvueTrainingShellSession,
  type AppNvueTrainingShellStatusPayload
} from './appNvueTrainingShellSession'
import { getAppLivePusherDisabledReason, isAppLivePusherComponentContextBackend } from './useTrainingFrameSource'
import { liveTrainingStageLocalImage } from '../../../../utils/media/localGallery'
import { AI_PAGE_ROUTES, DEBUG_PAGE_ROUTES, poseTrainingReviewEntry } from '../../../../utils/pageRoutes'
import { lockAppPortrait } from '../../../../utils/app/orientation'
import { writeDiagnosticLog } from '../../../../utils/app/diagnosticLog'
import type { LiveTrainingModeKey } from './liveTrainingModes'
import { useLivePoseTrainingPage } from './useLivePoseTrainingPage'
import {
  buildTrainingShellOverlayDedupKey,
  buildTrainingShellOverlayPayload as createTrainingShellOverlayPayload,
  clampTrainingUnit,
  parseNativeCoverOverlayState,
  type NativeCoverOverlayState,
  type NativeCoverTarget,
  type TrainingShellEventChannel,
  type TrainingShellHitFeedbackPayload
} from '../live-training-shell/trainingShellOverlay'
import {
  buildTrainingShellRelayToken,
  readTrainingShellRelayMessage,
  removeTrainingShellRelayMessages,
  writeTrainingShellRelayMessage,
  type TrainingShellRelayMessage
} from '../live-training-shell/trainingShellRelay'
import { LIVE_TRAINING_DRIBBLE_TOUCH_REV } from './liveTrainingRevision'

const fallbackTrainingEntry = poseTrainingReviewEntry
const fallbackTrainingRoute = AI_PAGE_ROUTES.poseTrainingReview
const headerBackUrl = AI_PAGE_ROUTES.center
const LIVE_TRAIN_LOG_PREFIX = '[LIVE-TRAIN]'
const LIVE_TRAIN_SHELL_REV = LIVE_TRAINING_DRIBBLE_TOUCH_REV
const LIVE_TRAIN_LATENCY_LOG_INTERVAL = 30
const shouldLogLatencyFrame = (frameId: number, interval = LIVE_TRAIN_LATENCY_LOG_INTERVAL) => {
  const id = Number(frameId || 0)
  return Number.isFinite(id) && id > 0 && (id <= 3 || id % interval === 0)
}
const shouldRelayTrainingShellOverlay = (reason: string) =>
  reason !== 'host:overlay-state-change' && reason !== 'shell:snapshot-ready'
const BRIDGE_NOOP_COMMAND_JSON = JSON.stringify({
  type: 'noop',
  seq: 0
})
console.log(`${LIVE_TRAIN_LOG_PREFIX} page:rev`, { rev: LIVE_TRAIN_SHELL_REV })

interface PoseBridgeCommandPayload {
  bridgeOwnerId: string
  reason: string
  snapshotPath: string
  snapshotVersion: number
  frameId?: number
  t0?: number
  t1?: number
  prewarmDetector?: boolean
  mirrored: boolean
  previewMirrored: boolean
  snapshotMirrored: boolean
  overlayMirrorX: boolean
  isActive: boolean
  detectorEnabled: boolean
}

interface NativePusherPreviewRef {
  startPreview?: () => Promise<{ ok?: boolean; errorMessage?: string }>
}

const buildBridgeCommandJson = (seq: number, payload: PoseBridgeCommandPayload) =>
  JSON.stringify({
    type: 'sync',
    seq,
    bridgeOwnerId: payload.bridgeOwnerId,
    reason: payload.reason,
    snapshotPath: payload.snapshotPath,
    snapshotVersion: payload.snapshotVersion,
    frameId: payload.frameId || 0,
    t0: payload.t0 || 0,
    t1: payload.t1 || 0,
    prewarmDetector: payload.prewarmDetector === true,
    mirrored: payload.mirrored,
    previewMirrored: payload.previewMirrored,
    snapshotMirrored: payload.snapshotMirrored,
    overlayMirrorX: payload.overlayMirrorX,
    isActive: payload.isActive,
    detectorEnabled: payload.detectorEnabled,
    ts: Date.now()
  })

const pageInstance = getCurrentInstance()
const pageOwnerVm = pageInstance?.proxy || null
const appLivePusherUsesComponentContext = isAppLivePusherComponentContextBackend()
const appLiveDisabledReason = getAppLivePusherDisabledReason()
const modeStripScrollLeft = ref(0)
const showModeFadeLeft = ref(false)
const showModeFadeRight = ref(true)
const nativePusherStatus = ref<AppNativeLivePusherDiagnosticStatus | null>(null)
const debugNvueSnapshotPath = ref('')
const debugNvueSnapshotVersion = ref(0)
const debugNvueSnapshotMeta = ref('等待 nvue 实验页回传首张快照')
const debugBridgeReady = ref(false)
const debugBridgeActive = ref(false)
const pendingDebugBridgeSnapshotPath = ref('')
const pendingDebugBridgeSnapshotSource = ref('unknown')
const DEBUG_BRIDGE_REPLAY_DELAY_MS = 180
const stageBridgeCommandSeq = ref(0)
const stageBridgeCommandJson = ref(BRIDGE_NOOP_COMMAND_JSON)
const debugBridgeCommandSeq = ref(0)
const debugBridgeCommandJson = ref(BRIDGE_NOOP_COMMAND_JSON)
const bridgeOwnerSeed = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
const stageBridgeOwnerId = `stage-${bridgeOwnerSeed}`
const debugBridgeOwnerId = `debug-${bridgeOwnerSeed}`
const bridgeCommandLogCounters: Record<'stage' | 'debug', number> = {
  stage: 0,
  debug: 0
}
let lastStageBridgeCommandStateKey = ''
let lastDebugBridgeCommandStateKey = ''
let lastStageBridgeCommandPayloadKey = ''
let lastDebugBridgeCommandPayloadKey = ''
let trainingShellEventChannel: TrainingShellEventChannel | null = null
const trainingShellEventHandlers: Array<{
  eventName: string
  handler: (payload: Record<string, unknown> | null | undefined) => void
}> = []
let lastTrainingShellOverlayPayloadKey = ''
let lastTrainingShellTargetDiagnosticKey = ''
let activeTrainingShellSessionId = ''
let trainingShellRelaySeq = 0
let trainingShellRelayPollTimer: ReturnType<typeof setInterval> | null = null
let lastTrainingShellHostRelayToken = ''
const consumedTrainingShellHostEventTokens: string[] = []
const APP_HIDE_CLEANUP_DELAY_MS = 2500
let appHideCleanupTimer: ReturnType<typeof setTimeout> | null = null
let latestPageQuery: Record<string, unknown> = {}
const TRAINING_SHELL_HOST_EVENT = 'live-training-shell:host-event'
const TRAINING_SHELL_COMMAND_EVENT = 'live-training-shell:command'
const TRAINING_SHELL_OVERLAY_EVENT = 'live-training-shell:overlay'
const NATIVE_CAMERA_DEFAULT_ENABLED = false
const nativePoseOnlyEnabled = ref(true)
const syncNativePoseOnlyQueryFlag = (
  query: Record<string, unknown> | undefined,
  source: string
) => {
  const disabled = query?.nativePoseOnly === '0' || query?.nativePoseOnly === 'false'
  nativePoseOnlyEnabled.value = !disabled
  console.log('[LIVE-TRAIN] nativePoseOnly:enabled', {
    source,
    query: query?.nativePoseOnly,
    enabled: !disabled
  })
}
const MODE_STRIP_QUERY = '.training-mode-strip'
const MODE_STRIP_INNER_QUERY = '.training-mode-strip__inner'
const LIVE_TRAINING_MODE_KEYS: LiveTrainingModeKey[] = [
  'dribble_touch',
  'shooting_form',
  'defense_slide',
  'spot_shooting',
  'free_throw',
  'crossover_drill'
]
const {
  selectedMode,
  selectedModeMeta,
  score,
  reps,
  streak,
  modeOptions,
  videoHostRef,
  overlayCanvasRef,
  supportsLiveTrainingEntry,
  supportsLiveCamera,
  isAppPlusRuntime,
  activeFrameSourceKind,
  nativePreviewComponentId,
  nativeLivePusherRef,
  isStarting,
  isRunning,
  isExpanded,
  startPromptVisible,
  errorMessage,
  cameraStatusLabel,
  ballStatusLabel,
  heroMetrics,
  statusCards,
  performanceCards,
  modeSpecificMetrics,
  trainingHudStats,
  shotRuntimeSummary,
  liveMomentum,
  trainingSummary,
  recentRecord,
  phaseLabel,
  coachLabel,
  trainingTargets,
  targetDurationMs,
  targetTimeLeftMs,
  targetProgressRatio,
  challengeDurationMs,
  challengeTimeLeftMs,
  challengeProgressRatio,
  challengeCompleted,
  lastHitFeedback,
  cameraFacing,
  previewMirrored,
  snapshotMirrored,
  overlayMirrorX,
  isMirrored,
  currentSnapshotPath,
  currentSnapshotVersion,
  currentSnapshotLatency,
  latencyCompletedFrameId,
  bridgeInternalDetectorEnabled,
  bridgeOverlayPoseJson,
  bridgeOverlayStateJson,
  bridgeReady,
  bridgeLastError,
  bridgeFrameCount,
  bridgePoseDetectorReady,
  bridgePoseDelegate,
  bridgePoseResultCount,
  bridgeLatestPose,
  bridgeStagePosePayload,
  bridgeLatestFrameSize,
  bridgeDebugLastTag,
  bridgeDebugLastMethod,
  bridgeDebugLastUrl,
  bridgeDebugCandidateCount,
  bridgeDebugFetchOk,
  bridgeDebugFetchLabel,
  bridgeDebugFetchBytes,
  bridgeDebugLastFailure,
  bridgeDebugLastPayloadPreview,
  bridgeDebugLastUpdatedAt,
  isAppModeEnabled,
  handleBridgeReady,
  handleBridgeFrameLoaded,
  handleBridgeError,
  handlePoseDetectorReady,
  handleBridgeDebug,
  handlePoseResult,
  handleLatencyFrameDropped,
  startTrainingShellSession,
  resumeTrainingShellSession,
  startTraining,
  stopTraining,
  selectMode,
  toggleExpandedTraining,
  confirmExpandedTraining,
  dismissStartPrompt,
  dismissTrainingSummary,
  restartTraining,
  cleanupTraining,
  switchCamera,
  syncNativePreviewLayout,
  formatTrainingRecordTime
} = useLivePoseTrainingPage()
const LIVE_TRAIN_DEBUG_EXPERIMENTS_ENABLED = import.meta.env.DEV
  && import.meta.env.VITE_LIVE_TRAIN_DEBUG_EXPERIMENTS === '1'
const showDebugExperiments = LIVE_TRAIN_DEBUG_EXPERIMENTS_ENABLED
const stageBridgeDetectorEnabled = computed(() => !nativePoseOnlyEnabled.value && bridgeInternalDetectorEnabled)
const stageBridgePrewarmDetector = computed(() => (
  stageBridgeDetectorEnabled.value
  && isAppPlusRuntime
  && activeFrameSourceKind === 'app-live-pusher-nvue'
))
const shouldLogBridgeCommand = (
  kind: 'stage' | 'debug',
  payload: {
    reason: string
    isActive: boolean
    mirrored: boolean
    previewMirrored: boolean
    snapshotMirrored: boolean
    overlayMirrorX: boolean
    hasSnapshotPath: boolean
    snapshotVersion: number
    detectorEnabled: boolean
  }
) => {
  bridgeCommandLogCounters[kind] += 1
  const count = bridgeCommandLogCounters[kind]
  const stateKey = [
    payload.reason,
    payload.isActive ? '1' : '0',
    payload.mirrored ? '1' : '0',
    payload.previewMirrored ? '1' : '0',
    payload.snapshotMirrored ? '1' : '0',
    payload.overlayMirrorX ? '1' : '0',
    payload.hasSnapshotPath ? '1' : '0',
    payload.detectorEnabled ? '1' : '0'
  ].join('|')
  const lastStateKey = kind === 'stage' ? lastStageBridgeCommandStateKey : lastDebugBridgeCommandStateKey
  if (kind === 'stage') {
    lastStageBridgeCommandStateKey = stateKey
  } else {
    lastDebugBridgeCommandStateKey = stateKey
  }
  if (count <= 3) {
    return true
  }
  if (stateKey !== lastStateKey) {
    return true
  }
  if (payload.snapshotVersion > 0 && payload.snapshotVersion % 10 === 0) {
    return true
  }
  return false
}
const publishStageBridgeCommand = (reason: string, force = false) => {
  const stageSnapshotPath = currentSnapshotPath.value
  const snapshotLatency = currentSnapshotLatency.value
  const payload = {
    bridgeOwnerId: stageBridgeOwnerId,
    reason,
    snapshotPath: stageSnapshotPath,
    snapshotVersion: currentSnapshotVersion.value,
    frameId: snapshotLatency?.frameId || 0,
    t0: snapshotLatency?.t0 || 0,
    t1: snapshotLatency?.t1 || 0,
    prewarmDetector: stageBridgePrewarmDetector.value,
    mirrored: overlayMirrorX.value,
    previewMirrored: previewMirrored.value,
    snapshotMirrored: snapshotMirrored.value,
    overlayMirrorX: overlayMirrorX.value,
    isActive: isRunning.value || isStarting.value,
    detectorEnabled: stageBridgeDetectorEnabled.value
  }
  const payloadKey = JSON.stringify({
    snapshotPath: payload.snapshotPath,
    snapshotVersion: payload.snapshotVersion,
    frameId: payload.frameId,
    t0: payload.t0,
    t1: payload.t1,
    prewarmDetector: payload.prewarmDetector,
    mirrored: payload.mirrored,
    previewMirrored: payload.previewMirrored,
    snapshotMirrored: payload.snapshotMirrored,
    overlayMirrorX: payload.overlayMirrorX,
    isActive: payload.isActive,
    detectorEnabled: payload.detectorEnabled
  })
  if (!force && payloadKey === lastStageBridgeCommandPayloadKey) {
    return
  }
  lastStageBridgeCommandPayloadKey = payloadKey
  stageBridgeCommandSeq.value += 1
  stageBridgeCommandJson.value = buildBridgeCommandJson(stageBridgeCommandSeq.value, payload)
  const logPayload = {
    seq: stageBridgeCommandSeq.value,
    reason,
    isActive: isRunning.value || isStarting.value,
    mirrored: overlayMirrorX.value,
    previewMirrored: previewMirrored.value,
    snapshotMirrored: snapshotMirrored.value,
    overlayMirrorX: overlayMirrorX.value,
    hasSnapshotPath: !!stageSnapshotPath,
    snapshotVersion: currentSnapshotVersion.value,
    frameId: payload.frameId,
    prewarmDetector: payload.prewarmDetector,
    detectorEnabled: stageBridgeDetectorEnabled.value
  }
  if (shouldLogBridgeCommand('stage', logPayload)) {
    console.log(`${LIVE_TRAIN_LOG_PREFIX} bridge:command:stage`, logPayload)
  }
}
const publishDebugBridgeCommand = (reason: string) => {
  if (!showDebugExperiments) {
    return
  }
  const payload = {
    bridgeOwnerId: debugBridgeOwnerId,
    reason,
    snapshotPath: currentSnapshotPath.value,
    snapshotVersion: debugNvueSnapshotVersion.value,
    mirrored: false,
    previewMirrored: false,
    snapshotMirrored: false,
    overlayMirrorX: false,
    isActive: debugBridgeActive.value,
    detectorEnabled: bridgeInternalDetectorEnabled
  }
  const payloadKey = JSON.stringify({
    snapshotPath: payload.snapshotPath,
    snapshotVersion: payload.snapshotVersion,
    mirrored: payload.mirrored,
    previewMirrored: payload.previewMirrored,
    snapshotMirrored: payload.snapshotMirrored,
    overlayMirrorX: payload.overlayMirrorX,
    isActive: payload.isActive,
    detectorEnabled: payload.detectorEnabled
  })
  if (payloadKey === lastDebugBridgeCommandPayloadKey) {
    return
  }
  lastDebugBridgeCommandPayloadKey = payloadKey
  debugBridgeCommandSeq.value += 1
  debugBridgeCommandJson.value = buildBridgeCommandJson(debugBridgeCommandSeq.value, payload)
  const logPayload = {
    seq: debugBridgeCommandSeq.value,
    reason,
    isActive: debugBridgeActive.value,
    hasSnapshotPath: !!currentSnapshotPath.value,
    snapshotVersion: debugNvueSnapshotVersion.value,
    mirrored: false,
    previewMirrored: false,
    snapshotMirrored: false,
    overlayMirrorX: false,
    detectorEnabled: bridgeInternalDetectorEnabled
  }
  if (shouldLogBridgeCommand('debug', logPayload)) {
    console.log(`${LIVE_TRAIN_LOG_PREFIX} bridge:command:debug`, logPayload)
  }
}
watch([currentSnapshotPath, currentSnapshotVersion, overlayMirrorX, isRunning, isStarting, nativePoseOnlyEnabled], () => {
  publishStageBridgeCommand('stage:watch')
}, { immediate: true })
watch([currentSnapshotPath, debugBridgeActive], () => {
  publishDebugBridgeCommand('debug:watch')
}, { immediate: true })
const dispatchDebugSnapshotToBridge = (path: string, source: string) => {
  if (!showDebugExperiments) {
    return
  }
  currentSnapshotPath.value = ''
  nextTick(() => {
    currentSnapshotPath.value = path
    console.log(`${LIVE_TRAIN_LOG_PREFIX} debug:nvueProbe:snapshot:bridge-dispatch`, {
      path,
      source
    })
  })
}
const handleDebugBridgeReady = (payload: { hasDocument?: boolean; hasHTMLElement?: boolean; hasWindow?: boolean; ts?: number }) => {
  if (!showDebugExperiments) {
    return
  }
  debugBridgeReady.value = true
  handleBridgeReady(payload)
  if (!debugBridgeActive.value) {
    debugBridgeActive.value = true
  }
  if (pendingDebugBridgeSnapshotPath.value) {
    const path = pendingDebugBridgeSnapshotPath.value
    const source = pendingDebugBridgeSnapshotSource.value
    pendingDebugBridgeSnapshotPath.value = ''
    pendingDebugBridgeSnapshotSource.value = 'unknown'
    nextTick(() => {
      dispatchDebugSnapshotToBridge(path, source)
      setTimeout(() => {
        console.log(`${LIVE_TRAIN_LOG_PREFIX} debug:nvueProbe:snapshot:bridge-replay`, {
          path,
          source,
          delayMs: DEBUG_BRIDGE_REPLAY_DELAY_MS
        })
        dispatchDebugSnapshotToBridge(path, `${source}:replay`)
      }, DEBUG_BRIDGE_REPLAY_DELAY_MS)
    })
  }
}

const replayStageBridgeCommandAfterReady = () => {
  if (
    !isAppPlusRuntime
    || activeFrameSourceKind !== 'app-live-pusher-nvue'
    || !(isRunning.value || isStarting.value)
    || !currentSnapshotPath.value
  ) {
    return
  }
  ;[0, 120, 360].forEach((delayMs) => {
    setTimeout(() => {
      publishStageBridgeCommand(`bridge:ready-replay:${delayMs}`, true)
    }, delayMs)
  })
}

const handleStageBridgeReady = (payload: { hasDocument?: boolean; hasHTMLElement?: boolean; hasWindow?: boolean; ts?: number }) => {
  handleBridgeReady(payload)
  replayStageBridgeCommandAfterReady()
}
const handleNvueProbeSnapshotReady = (payload: Record<string, unknown> | null | undefined) => {
  if (!showDebugExperiments) {
    return
  }
  const path = typeof payload?.path === 'string' ? payload.path.trim() : ''
  if (!path) {
    console.warn(`${LIVE_TRAIN_LOG_PREFIX} debug:nvueProbe:snapshot:invalid`, payload)
    return
  }
  debugNvueSnapshotPath.value = path
  debugNvueSnapshotVersion.value += 1
  const source = typeof payload?.source === 'string' ? payload.source : 'unknown'
  debugNvueSnapshotMeta.value = `最近回传：${source} · ${new Date().toLocaleTimeString()}`
  debugBridgeActive.value = false
  console.log(`${LIVE_TRAIN_LOG_PREFIX} debug:nvueProbe:snapshot:ready`, {
    path,
    source,
    payload
  })
  pendingDebugBridgeSnapshotPath.value = path
  pendingDebugBridgeSnapshotSource.value = source
  if (debugBridgeReady.value) {
    pendingDebugBridgeSnapshotPath.value = ''
    pendingDebugBridgeSnapshotSource.value = 'unknown'
    nextTick(() => {
      debugBridgeActive.value = true
      dispatchDebugSnapshotToBridge(path, source)
    })
  } else {
    console.log(`${LIVE_TRAIN_LOG_PREFIX} debug:nvueProbe:snapshot:bridge-pending`, {
      path,
      source
    })
  }
}
const handleNativePusherStatus = (payload: AppNativeLivePusherDiagnosticStatus) => {
  nativePusherStatus.value = payload
}

const openFallbackTraining = () => uni.redirectTo({ url: fallbackTrainingRoute })
let lastHostMirrorLogKey = ''
const syncHostMirrorState = (reason: string, nextPreviewMirrored?: boolean, nextSnapshotMirrored?: boolean) => {
  if (typeof nextPreviewMirrored === 'boolean') {
    previewMirrored.value = nextPreviewMirrored
  }
  if (typeof nextSnapshotMirrored === 'boolean') {
    snapshotMirrored.value = nextSnapshotMirrored
  }
  overlayMirrorX.value = previewMirrored.value !== snapshotMirrored.value
  isMirrored.value = overlayMirrorX.value
  const key = [
    previewMirrored.value ? '1' : '0',
    snapshotMirrored.value ? '1' : '0',
    overlayMirrorX.value ? '1' : '0'
  ].join('|')
  if (key !== lastHostMirrorLogKey) {
    lastHostMirrorLogKey = key
    console.log(`${LIVE_TRAIN_LOG_PREFIX} mirror:host`, {
      reason,
      previewMirrored: previewMirrored.value,
      snapshotMirrored: snapshotMirrored.value,
      overlayMirrorX: overlayMirrorX.value
    })
  }
}

const normalizeTrainingShellStatusPayload = (
  payload: Record<string, unknown> | null | undefined
): AppNvueTrainingShellStatusPayload => ({
  phase: typeof payload?.phase === 'string' ? payload.phase : '',
  detail: typeof payload?.detail === 'string'
    ? payload.detail
    : typeof payload?.reason === 'string'
    ? payload.reason
    : '',
  errorMessage: typeof payload?.errorMessage === 'string'
    ? payload.errorMessage
    : typeof payload?.message === 'string'
    ? payload.message
    : '',
  devicePosition: typeof payload?.devicePosition === 'string' ? payload.devicePosition : '',
  snapshotCount: typeof payload?.snapshotCount === 'number' ? payload.snapshotCount : undefined,
  lastSnapshotPath: typeof payload?.lastSnapshotPath === 'string'
    ? payload.lastSnapshotPath
    : typeof payload?.path === 'string'
    ? payload.path
    : '',
  ts: typeof payload?.ts === 'number' ? payload.ts : undefined
})

const normalizeTrainingShellHitFeedback = (): TrainingShellHitFeedbackPayload | null => {
  const feedback = lastHitFeedback.value
  if (!feedback) return null
  return {
    id: feedback.id,
    targetId: feedback.targetId,
    targetLabel: feedback.targetLabel,
    x: feedback.x,
    y: feedback.y,
    scoreDelta: feedback.scoreDelta,
    streak: feedback.streak,
    at: feedback.at
  }
}

const buildTrainingShellOverlayPayload = (reason: string) => createTrainingShellOverlayPayload({
  reason,
  rev: LIVE_TRAIN_SHELL_REV,
  shellSessionId: activeTrainingShellSessionId,
  modeKey: selectedMode.value,
  modeLabel: selectedModeMeta.value.shortLabel || selectedModeMeta.value.label,
  targetHint: selectedModeMeta.value.targetHint,
  targets: trainingTargets.value,
  targetDurationMs: targetDurationMs.value,
  targetTimeLeftMs: targetTimeLeftMs.value,
  targetProgressRatio: targetProgressRatio.value,
  challengeDurationMs: challengeDurationMs.value,
  challengeTimeLeftMs: challengeTimeLeftMs.value,
  challengeProgressRatio: challengeProgressRatio.value,
  challengeCompleted: challengeCompleted.value,
  score: score.value,
  reps: reps.value,
  streak: streak.value,
  lastHitFeedback: normalizeTrainingShellHitFeedback(),
  phaseLabel: phaseLabel.value,
  statusLabel: coachLabel.value,
  overlayStateJson: bridgeOverlayStateJson.value,
  posePayload: bridgeStagePosePayload.value || null,
  mirrored: overlayMirrorX.value,
  previewMirrored: previewMirrored.value,
  snapshotMirrored: snapshotMirrored.value,
  overlayMirrorX: overlayMirrorX.value,
  frameWidth: bridgeLatestFrameSize.value.width,
  frameHeight: bridgeLatestFrameSize.value.height,
  latencyCompleteFrameId: latencyCompletedFrameId.value || bridgeStagePosePayload.value?.frameId || 0
})

const emitTrainingShellOverlay = (reason: string) => {
  const channel = trainingShellEventChannel
  const payload = buildTrainingShellOverlayPayload(reason)
  const targetDiagnosticKey = JSON.stringify(payload.targets.map((target) => `${target.id}:${target.status}:${Number(target.x).toFixed(3)}:${Number(target.y).toFixed(3)}`))
  if (targetDiagnosticKey !== lastTrainingShellTargetDiagnosticKey) {
    lastTrainingShellTargetDiagnosticKey = targetDiagnosticKey
    writeDiagnosticLog('[LIVE-TRAIN]', 'overlay:targets', {
      reason,
      activeTargetIndex: payload.activeTargetIndex,
      targets: payload.targets.map((target) => ({
        id: target.id,
        status: target.status,
      x: Number(Number(target.x || 0).toFixed(3)),
      y: Number(Number(target.y || 0).toFixed(3)),
        label: target.label
      }))
    })
  }
  const payloadKey = buildTrainingShellOverlayDedupKey(payload)
  if (payloadKey === lastTrainingShellOverlayPayloadKey) {
    return false
  }
  lastTrainingShellOverlayPayloadKey = payloadKey
  let emitted = false
  if (channel?.emit) {
    channel.emit('probe:overlay', payload)
    emitted = true
  }
  try {
    uni.$emit(TRAINING_SHELL_OVERLAY_EVENT, payload)
    emitted = true
  } catch {}
  if (activeTrainingShellSessionId && shouldRelayTrainingShellOverlay(reason)) {
    trainingShellRelaySeq += 1
    emitted = writeTrainingShellRelayMessage(activeTrainingShellSessionId, 'overlay', {
      seq: trainingShellRelaySeq,
      eventName: 'probe:overlay',
      payload,
      ts: Date.now()
    }) || emitted
  }
  return emitted
}

const resolveTrainingShellSessionId = (payload: Record<string, unknown> | null | undefined) =>
  typeof payload?.shellSessionId === 'string' ? payload.shellSessionId.trim() : ''

const resolveTrainingShellModeKey = (payload: Record<string, unknown> | null | undefined) => {
  const modeKey = typeof payload?.modeKey === 'string' ? payload.modeKey.trim() : ''
  return LIVE_TRAINING_MODE_KEYS.includes(modeKey as LiveTrainingModeKey)
    ? modeKey as LiveTrainingModeKey
    : null
}

const isActiveTrainingShellPayload = (payload: Record<string, unknown> | null | undefined) => {
  const shellSessionId = resolveTrainingShellSessionId(payload)
  if (activeTrainingShellSessionId) {
    return !shellSessionId || shellSessionId === activeTrainingShellSessionId
  }
  if (appNvueTrainingShellSessionState.active && appNvueTrainingShellSessionState.sessionId) {
    return !shellSessionId || shellSessionId === appNvueTrainingShellSessionState.sessionId
  }
  return !shellSessionId
}

const recoverTrainingShellSessionFromPayload = (
  eventName: string,
  payload: Record<string, unknown> | null | undefined
) => {
  const shellSessionId = resolveTrainingShellSessionId(payload)
  if (!shellSessionId || eventName === 'probe:closed') {
    return
  }
  if (activeTrainingShellSessionId && activeTrainingShellSessionId !== shellSessionId) {
    return
  }
  const globalSessionId = appNvueTrainingShellSessionState.sessionId
  if (globalSessionId && globalSessionId !== shellSessionId && activeTrainingShellSessionId !== shellSessionId) {
    return
  }
  if (
    globalSessionId === shellSessionId
    && !appNvueTrainingShellSessionState.active
    && ['closed', 'error'].includes(appNvueTrainingShellSessionState.phase)
  ) {
    return
  }
  const recoveredMode = resolveTrainingShellModeKey(payload)
  if (recoveredMode && recoveredMode !== selectedMode.value && !isRunning.value && !isStarting.value) {
    selectMode(recoveredMode)
  }
  if (!activeTrainingShellSessionId) {
    activeTrainingShellSessionId = shellSessionId
    trainingShellRelaySeq = 0
    startTrainingShellRelayPoll(shellSessionId)
    if (!isAppNvueTrainingShellSessionActive()) {
      beginAppNvueTrainingShellSession(shellSessionId, '恢复独立训练壳会话')
    }
    console.log(`${LIVE_TRAIN_LOG_PREFIX} shell:session:recover`, {
      eventName,
      shellSessionId,
      modeKey: recoveredMode || selectedMode.value
    })
  }
  resumeTrainingShellSession(`host-event:${eventName}`)
}

const logTrainingShellEvent = (eventName: string, payload: Record<string, unknown> | null | undefined) => {
  const rev = typeof payload?.rev === 'string' ? payload.rev : LIVE_TRAIN_SHELL_REV
  const reason = typeof payload?.reason === 'string' ? payload.reason : ''
  const detail = typeof payload?.detail === 'string' ? payload.detail : ''
  const phase = typeof payload?.phase === 'string' ? payload.phase : ''
  const message = typeof payload?.message === 'string'
    ? payload.message
    : typeof payload?.errorMessage === 'string'
    ? payload.errorMessage
    : ''
  const snapshotCount = typeof payload?.snapshotCount === 'number' ? payload.snapshotCount : undefined
  const hasPath = !!(typeof payload?.path === 'string' ? payload.path : payload?.lastSnapshotPath)
  const stateCode = typeof payload?.stateCode === 'number' ? payload.stateCode : ''
  const previewApiCalled = payload?.previewApiCalled === true
  const previewFrameReady = payload?.previewFrameReady === true
  const snapshotPending = payload?.snapshotPending === true
  const previewMirror = payload?.previewMirrored === true
  const snapshotMirror = payload?.snapshotMirrored === true
  const overlayMirror = payload?.overlayMirrorX === true
  const lastStateMessage = typeof payload?.lastStateMessage === 'string' ? payload.lastStateMessage : ''
  const errorPayloadPreview = typeof payload?.errorPayloadPreview === 'string' ? payload.errorPayloadPreview : ''
  const frameId = typeof payload?.frameId === 'number' ? payload.frameId : 0
  const isNoisyFrameEvent = eventName === 'snapshot-ready'
    || (eventName === 'status' && reason.startsWith('snapshot:'))
  if (isNoisyFrameEvent && !shouldLogLatencyFrame(Number(frameId || snapshotCount || 0))) {
    return
  }
  console.log(
    `${LIVE_TRAIN_LOG_PREFIX} shell:${eventName}:summary ` +
    `rev=${rev} reason=${reason || '-'} detail=${detail || '-'} phase=${phase || '-'} ` +
    `message=${message || '-'} stateCode=${String(stateCode || '-')} ` +
    `previewCalled=${previewApiCalled ? 1 : 0} frameReady=${previewFrameReady ? 1 : 0} ` +
    `snapshotPending=${snapshotPending ? 1 : 0} snapshotCount=${String(snapshotCount ?? '-')} ` +
    `previewMirrored=${previewMirror ? 1 : 0} snapshotMirrored=${snapshotMirror ? 1 : 0} overlayMirrorX=${overlayMirror ? 1 : 0} ` +
    `hasPath=${hasPath ? 1 : 0} lastState=${lastStateMessage || '-'} raw=${errorPayloadPreview || '-'}`
  )
  console.log(`${LIVE_TRAIN_LOG_PREFIX} shell:${eventName}`, {
    rev,
    reason,
    detail,
    phase,
    message,
    stateCode,
    previewApiCalled,
    previewFrameReady,
    snapshotPending,
    previewMirrored: previewMirror,
    snapshotMirrored: snapshotMirror,
    overlayMirrorX: overlayMirror,
    lastStateMessage,
    errorPayloadPreview,
    snapshotCount,
    hasPath,
    shellSessionId: typeof payload?.shellSessionId === 'string' ? payload.shellSessionId : ''
  })
}

const buildTrainingShellHostEventToken = (
  eventName: string,
  payload: Record<string, unknown> | null | undefined
) => [
  eventName,
  typeof payload?.ts === 'number' ? String(payload.ts) : '',
  typeof payload?.rev === 'string' ? payload.rev : '',
  typeof payload?.shellSessionId === 'string' ? payload.shellSessionId : '',
  Number.isFinite(Number(payload?.frameId)) ? String(Number(payload?.frameId)) : '',
  Number.isFinite(Number(payload?.count)) ? String(Number(payload?.count)) : '',
  typeof payload?.reason === 'string' ? payload.reason : '',
  typeof payload?.detail === 'string' ? payload.detail : '',
  typeof payload?.path === 'string' ? payload.path : '',
  typeof payload?.message === 'string' ? payload.message : ''
].join('|')

const shouldIgnoreTrainingShellHostEvent = (
  eventName: string,
  payload: Record<string, unknown> | null | undefined
) => {
  const token = buildTrainingShellHostEventToken(eventName, payload)
  if (!token || token.replace(/\|/g, '') === '') return false
  if (consumedTrainingShellHostEventTokens.includes(token)) return true
  consumedTrainingShellHostEventTokens.push(token)
  if (consumedTrainingShellHostEventTokens.length > 48) consumedTrainingShellHostEventTokens.shift()
  return false
}

const stopTrainingShellRelayPoll = () => {
  if (trainingShellRelayPollTimer) {
    clearInterval(trainingShellRelayPollTimer)
    trainingShellRelayPollTimer = null
  }
}

const closeTrainingShellHostSession = (
  detail: string,
  errorMessage = ''
) => {
  const shellSessionId = activeTrainingShellSessionId || appNvueTrainingShellSessionState.sessionId
  unbindTrainingShellEventChannel()
  stopTrainingShellRelayPoll()
  if (shellSessionId) {
    removeTrainingShellRelayMessages(shellSessionId)
  }
  activeTrainingShellSessionId = ''
  trainingShellRelaySeq = 0
  lastTrainingShellHostRelayToken = ''
  lastTrainingShellOverlayPayloadKey = ''
  lastTrainingShellTargetDiagnosticKey = ''
  endAppNvueTrainingShellSession(detail, errorMessage)
}

const unbindTrainingShellEventChannel = () => {
  const channel = trainingShellEventChannel
  if (channel?.off) {
    for (const item of trainingShellEventHandlers) {
      try {
        channel.off(item.eventName, item.handler)
      } catch {}
    }
  }
  trainingShellEventHandlers.splice(0, trainingShellEventHandlers.length)
  trainingShellEventChannel = null
}

const bindTrainingShellEventChannel = (channel: TrainingShellEventChannel) => {
  unbindTrainingShellEventChannel()
  trainingShellEventChannel = channel
  const eventNames = [
    'probe:snapshot-ready',
    'probe:native-pose-result',
    'probe:native-pose-fallback',
    'probe:status',
    'probe:error',
    'probe:closed'
  ]
  for (const eventName of eventNames) {
    const handler = (payload: Record<string, unknown> | null | undefined) => {
      handleTrainingShellHostEvent({ eventName, payload })
    }
    trainingShellEventHandlers.push({ eventName, handler })
    channel.on?.(eventName, handler)
  }
}

const consumeTrainingShellRelayMessage = (message: TrainingShellRelayMessage | null) => {
  const token = buildTrainingShellRelayToken(message)
  if (!message || !token || token === lastTrainingShellHostRelayToken) {
    return
  }
  lastTrainingShellHostRelayToken = token
  handleTrainingShellHostEvent({
    eventName: message.eventName || '',
    payload: message.payload || {}
  })
}

const startTrainingShellRelayPoll = (sessionId: string) => {
  stopTrainingShellRelayPoll()
  lastTrainingShellHostRelayToken = ''
  trainingShellRelayPollTimer = setInterval(() => {
    if (!activeTrainingShellSessionId || activeTrainingShellSessionId !== sessionId) {
      stopTrainingShellRelayPoll()
      return
    }
    consumeTrainingShellRelayMessage(readTrainingShellRelayMessage(sessionId, 'host-event'))
  }, 180)
}

const handleTrainingShellSnapshotReady = (payload: Record<string, unknown> | null | undefined) => {
  if (!isActiveTrainingShellPayload(payload)) return
  logTrainingShellEvent('snapshot-ready', payload)
  const path = typeof payload?.path === 'string' ? payload.path.trim() : ''
  if (!path) {
    return
  }
  const frameId = Number(payload?.frameId || 0)
  const t0 = Number(payload?.t0 || 0)
  const rawT1 = Number(payload?.t1 || payload?.ts || Date.now())
  const t1 = Number.isFinite(rawT1) && rawT1 > 0 ? rawT1 : Date.now()
  const nextSnapshotVersion = currentSnapshotVersion.value + 1
  currentSnapshotLatency.value = frameId > 0 && t0 > 0
    ? { frameId, t0, t1, source: 'training-shell' }
    : null
  if (shouldLogLatencyFrame(frameId)) {
    console.log('[LATENCY] service:snapshot-path-received', {
      frameId,
      dt: t0 > 0 ? Math.max(0, t1 - t0) : 0,
      source: 'training-shell',
      snapshotVersion: nextSnapshotVersion
    })
  }
  updateAppNvueTrainingShellSession(normalizeTrainingShellStatusPayload(payload))
  if (typeof payload?.snapshotMirrored === 'boolean') {
    syncHostMirrorState('shell:snapshot-ready', undefined, payload.snapshotMirrored)
  }
  currentSnapshotPath.value = path
  currentSnapshotVersion.value = nextSnapshotVersion
  if (showDebugExperiments) {
    debugNvueSnapshotPath.value = path
    debugNvueSnapshotVersion.value += 1
  }
  emitTrainingShellOverlay('shell:snapshot-ready')
}


const handleTrainingShellNativePoseResult = (payload: Record<string, unknown> | null | undefined) => {
  if (!payload || !isActiveTrainingShellPayload(payload)) return
  const rawKeypoints = Array.isArray(payload.keypoints) ? payload.keypoints : []
  const keypoints = rawKeypoints
    .map((point) => {
      if (!point || typeof point !== 'object') return null
      const item = point as Record<string, unknown>
      const name = typeof item.name === 'string' ? item.name : ''
      const x = Number(item.x)
      const y = Number(item.y)
      const confidence = Number(item.confidence)
      if (!name || !Number.isFinite(x) || !Number.isFinite(y)) return null
      return {
        name,
        x: Math.max(0, Math.min(1, x)),
        y: Math.max(0, Math.min(1, y)),
        confidence: Number.isFinite(confidence) ? Math.max(0, Math.min(1, confidence)) : 0
      }
    })
    .filter((point): point is { name: string; x: number; y: number; confidence: number } => Boolean(point))

  const frameId = Number(payload.frameId || 0)
  const ts = Number(payload.ts || Date.now())
  const inferCostMs = Number(payload.inferCostMs || 0)
  if (!keypoints.length) {
    console.warn('[LIVE-TRAIN] nativePoseOnly:fallback', {
      reason: 'empty-keypoints',
      frameId
    })
    return
  }

  console.log('[LIVE-TRAIN] nativePoseOnly:pose-result', {
    frameId,
    keypointCount: keypoints.length,
    inferCostMs
  })

  const rawBallBox = payload.ballDetected && payload.ballBox && typeof payload.ballBox === 'object'
    ? payload.ballBox as Record<string, unknown>
    : null
  const payloadMirrored = payload.mirrored === true
  const ballBox = rawBallBox ? (() => {
    const w = clampTrainingUnit(rawBallBox.w)
    const h = clampTrainingUnit(rawBallBox.h)
    const rawX = clampTrainingUnit(rawBallBox.x)
    const rawY = clampTrainingUnit(rawBallBox.y)
    const x = payloadMirrored ? 1 - rawX - w : rawX
    return {
      x: Math.max(0, Math.min(1 - w, x)),
      y: Math.max(0, Math.min(1 - h, rawY)),
      w,
      h
    }
  })() : undefined
  const ballPoint = ballBox ? {
    x: ballBox.x + ballBox.w / 2,
    y: ballBox.y + ballBox.h / 2
  } : undefined
  const ballConfidence = rawBallBox ? Number(rawBallBox.confidence || 0) : 0

  handlePoseResult('stage', {
    keypoints,
    keypointCount: keypoints.length,
    visibleKeypointCount: Number(payload.visibleKeypointCount || keypoints.length),
    averageConfidence: Number(payload.avgConfidence || payload.averageConfidence || 0),
    ballBox,
    ballPoint,
    ballConfidence,
    fps: 15,
    frameWidth: Number(payload.width || 0),
    frameHeight: Number(payload.height || 0),
    frameId,
    t0: ts,
    t1: ts,
    t2: ts,
    t3: Date.now(),
    ts
  })
  emitTrainingShellOverlay('shell:native-pose-result')
}

const handleTrainingShellNativePoseFallback = (payload: Record<string, unknown> | null | undefined) => {
  if (!isActiveTrainingShellPayload(payload)) return
  const reason = typeof payload?.reason === 'string' ? payload.reason : 'native-pose-fallback'
  nativePoseOnlyEnabled.value = false
  const message = typeof payload?.message === 'string' ? payload.message : ''
  const detail = `nativePoseOnly fallback: ${reason}`
  closeTrainingShellHostSession(detail, message)
  if (isRunning.value || isStarting.value) {
    stopTraining({ silent: true })
  } else {
    cleanupTraining()
  }
  console.warn('[LIVE-TRAIN] nativePoseOnly:fallback', {
    reason,
    payload
  })
  if (reason === 'camera-conflict' || reason.includes('CAMERA')) {
    console.warn('[LIVE-TRAIN] nativePoseOnly:camera-conflict', { reason })
  }
}

const handleTrainingShellStatus = (payload: Record<string, unknown> | null | undefined) => {
  if (!payload || !isActiveTrainingShellPayload(payload)) return
  logTrainingShellEvent('status', payload)
  updateAppNvueTrainingShellSession(normalizeTrainingShellStatusPayload(payload))
  if (typeof payload.devicePosition === 'string') {
    cameraFacing.value = payload.devicePosition === 'front' ? 'front' : 'back'
    syncHostMirrorState(
      'shell:status',
      payload.devicePosition === 'front',
      typeof payload.snapshotMirrored === 'boolean' ? payload.snapshotMirrored : payload.devicePosition === 'front'
    )
  }
}

const handleTrainingShellError = (payload: Record<string, unknown> | null | undefined) => {
  if (!isActiveTrainingShellPayload(payload)) return
  logTrainingShellEvent('error', payload)
  updateAppNvueTrainingShellSession(normalizeTrainingShellStatusPayload(payload))
  if (typeof payload?.message === 'string' && payload.message.trim()) {
    bridgeLastError.value = payload.message.trim()
  }
}

const handleTrainingShellClosed = (payload: Record<string, unknown> | null | undefined) => {
  if (!isActiveTrainingShellPayload(payload)) return
  logTrainingShellEvent('closed', payload)
  const detail = typeof payload?.detail === 'string' ? payload.detail : '独立训练壳已关闭'
  const closedSessionId = activeTrainingShellSessionId
  unbindTrainingShellEventChannel()
  activeTrainingShellSessionId = ''
  lastTrainingShellTargetDiagnosticKey = ''
  stopTrainingShellRelayPoll()
  if (closedSessionId) removeTrainingShellRelayMessages(closedSessionId)
  endAppNvueTrainingShellSession(detail)
}

const handleTrainingShellHostEvent = (message: Record<string, unknown> | null | undefined) => {
  const eventName = typeof message?.eventName === 'string' ? message.eventName : ''
  const payload = message?.payload && typeof message.payload === 'object'
    ? message.payload as Record<string, unknown>
    : message as Record<string, unknown> | null | undefined
  if (shouldIgnoreTrainingShellHostEvent(eventName, payload)) return
  recoverTrainingShellSessionFromPayload(eventName, payload)
  if (eventName === 'probe:snapshot-ready') handleTrainingShellSnapshotReady(payload)
  if (eventName === 'probe:native-pose-result') handleTrainingShellNativePoseResult(payload)
  if (eventName === 'probe:native-pose-fallback') handleTrainingShellNativePoseFallback(payload)
  if (eventName === 'probe:status') handleTrainingShellStatus(payload)
  if (eventName === 'probe:error') handleTrainingShellError(payload)
  if (eventName === 'probe:closed') handleTrainingShellClosed(payload)
}

const emitTrainingShellCommand = (channel: TrainingShellEventChannel | null, payload: Record<string, unknown>) => {
  let emitted = false
  if (channel?.emit) {
    channel.emit('probe:command', payload)
    emitted = true
  }
  try {
    uni.$emit(TRAINING_SHELL_COMMAND_EVENT, payload)
    emitted = true
  } catch {}
  const shellSessionId = typeof payload.shellSessionId === 'string' ? payload.shellSessionId : activeTrainingShellSessionId
  if (shellSessionId) {
    trainingShellRelaySeq += 1
    emitted = writeTrainingShellRelayMessage(shellSessionId, 'command', {
      seq: trainingShellRelaySeq,
      eventName: 'probe:command',
      payload,
      ts: Date.now()
    }) || emitted
  }
  return emitted
}

const openTrainingShellSession = () => {
  const shellSessionId = `live-train-shell-${Date.now()}`
  const shellQuery = [
    `rev=${encodeURIComponent(LIVE_TRAIN_SHELL_REV)}`,
    `modeKey=${encodeURIComponent(String(selectedMode.value || 'dribble_touch'))}`,
    `modeLabel=${encodeURIComponent(String(selectedModeMeta.value.shortLabel || selectedModeMeta.value.label || '实时训练'))}`,
    `targetHint=${encodeURIComponent(String(selectedModeMeta.value.targetHint.replace('目标：', '') || '保持手机稳定，按目标点顺序完成动作。'))}`,
    `targetsJson=${encodeURIComponent(JSON.stringify(trainingTargets.value))}`,
    `sessionId=${encodeURIComponent(shellSessionId)}`,
    `nativeCamera=${NATIVE_CAMERA_DEFAULT_ENABLED ? '1' : '0'}`,
    `nativePoseOnly=${nativePoseOnlyEnabled.value ? '1' : '0'}`
  ].join('&')
  const shellUrl = `${AI_PAGE_ROUTES.poseTrainingShell}?${shellQuery}`
  activeTrainingShellSessionId = shellSessionId
  trainingShellRelaySeq = 0
  lastTrainingShellTargetDiagnosticKey = ''
  removeTrainingShellRelayMessages(shellSessionId)
  startTrainingShellRelayPoll(shellSessionId)
  beginAppNvueTrainingShellSession(shellSessionId, '正在打开独立训练壳')
  currentSnapshotPath.value = ''
    currentSnapshotVersion.value = 0
    debugNvueSnapshotPath.value = ''
    debugNvueSnapshotVersion.value = 0
    lastTrainingShellOverlayPayloadKey = ''
  uni.navigateTo({
    url: shellUrl,
    success: (result) => {
      const channel = result.eventChannel as TrainingShellEventChannel | undefined
      if (!channel) {
        endAppNvueTrainingShellSession('独立训练壳通信初始化失败', '缺少 eventChannel')
        stopTraining({ silent: true })
        return
      }
      bindTrainingShellEventChannel(channel)
      emitTrainingShellCommand(channel, {
        type: 'configure',
        rev: LIVE_TRAIN_SHELL_REV,
        shellSessionId,
        config: {
          modeKey: selectedMode.value,
          modeLabel: selectedModeMeta.value.shortLabel || selectedModeMeta.value.label,
          targetHint: selectedModeMeta.value.targetHint.replace('目标：', ''),
          targets: trainingTargets.value
        }
      })
      emitTrainingShellOverlay('shell:navigate-success')
    },
    fail: (error) => {
      const message = error && typeof error === 'object' && 'errMsg' in error
        ? String((error as { errMsg?: unknown }).errMsg || '打开独立训练壳失败')
        : '打开独立训练壳失败'
      unbindTrainingShellEventChannel()
      activeTrainingShellSessionId = ''
      lastTrainingShellTargetDiagnosticKey = ''
      stopTrainingShellRelayPoll()
      removeTrainingShellRelayMessages(shellSessionId)
      endAppNvueTrainingShellSession('独立训练壳打开失败', message)
      stopTraining({ silent: true })
    }
  })
}

watch([bridgeStagePosePayload, bridgeOverlayStateJson, trainingTargets, targetTimeLeftMs, targetProgressRatio, challengeTimeLeftMs, challengeProgressRatio, lastHitFeedback, phaseLabel, coachLabel, bridgeLatestFrameSize, latencyCompletedFrameId], () => {
  emitTrainingShellOverlay('host:overlay-state-change')
})

const originalStartTraining = startTraining
const startTrainingViaShell = async () => {
  if (isAppPlusRuntime && activeFrameSourceKind === 'app-live-pusher-nvue') {
    const ok = await startTrainingShellSession()
    if (!ok) {
      return
    }
    await nextTick()
    openTrainingShellSession()
    return
  }
  await originalStartTraining()
}

const openUtsCaptureProbe = () => {
  if (!showDebugExperiments) {
    uni.showToast({ title: '调试入口未开启', icon: 'none' })
    return
  }
  const probeTs = Date.now()
  const probeUrl = `${DEBUG_PAGE_ROUTES.utsCaptureProbe}?probeTs=${probeTs}`
  const currentPages = getCurrentPages()
  const currentRoute = currentPages[currentPages.length - 1]?.route || ''
  console.log(`${LIVE_TRAIN_LOG_PREFIX} debug:utsProbe:navigate:begin`, {
    url: probeUrl,
    probeTs,
    currentRoute,
    pageStackSize: currentPages.length,
    platform: isAppPlusRuntime ? 'app-plus' : 'other'
  })
  uni.navigateTo({
    url: probeUrl,
    success: () => {
      console.log(`${LIVE_TRAIN_LOG_PREFIX} debug:utsProbe:navigate:success`, {
        url: probeUrl,
        probeTs,
        from: currentRoute
      })
    },
    fail: (error) => {
      console.error(`${LIVE_TRAIN_LOG_PREFIX} debug:utsProbe:navigate:fail`, {
        error,
        target: probeUrl,
        probeTs
      })
    },
    complete: (result) => {
      console.log(`${LIVE_TRAIN_LOG_PREFIX} debug:utsProbe:navigate:complete`, {
        result,
        probeTs
      })
    }
  })
}

const openNvueProbe = () => {
  if (!showDebugExperiments) {
    uni.showToast({ title: '调试入口未开启', icon: 'none' })
    return
  }
  const probeTs = Date.now()
  const probeUrl = `${DEBUG_PAGE_ROUTES.livePusherNvueProbe}?probeTs=${probeTs}`
  const currentPages = getCurrentPages()
  const currentRoute = currentPages[currentPages.length - 1]?.route || ''
  const pageStack = currentPages.map((page) => page.route || '')
  console.log(`${LIVE_TRAIN_LOG_PREFIX} debug:nvueProbe:navigate:begin`, {
    url: probeUrl,
    probeTs,
    supportsLiveCamera: supportsLiveCamera.value,
    isRunning: isRunning.value,
    isStarting: isStarting.value,
    currentRoute,
    pageStack,
    pageStackSize: currentPages.length,
    platform: isAppPlusRuntime ? 'app-plus' : 'other'
  })
  uni.navigateTo({
    url: probeUrl,
    success: (result) => {
      result.eventChannel?.on('probe:snapshot-ready', handleNvueProbeSnapshotReady)
      console.log(`${LIVE_TRAIN_LOG_PREFIX} debug:nvueProbe:navigate:success`, {
        url: probeUrl,
        probeTs,
        from: currentRoute,
        pageStackSize: getCurrentPages().length,
        hasEventChannel: !!result.eventChannel
      })
    },
    fail: (error) => {
      console.error(`${LIVE_TRAIN_LOG_PREFIX} debug:nvueProbe:navigate:fail`, {
        error,
        from: currentRoute,
        pageStack,
        target: probeUrl,
        probeTs
      })
    },
    complete: (result) => {
      console.log(`${LIVE_TRAIN_LOG_PREFIX} debug:nvueProbe:navigate:complete`, {
        result,
        probeTs,
        pageStackAfter: getCurrentPages().map((page) => page.route || '')
      })
    }
  })
}
const nativePusherHoldVisible = ref(false)
let nativePusherHoldTimer: ReturnType<typeof setTimeout> | null = null
const nativePusherActive = computed(
  () => isAppPlusRuntime && activeFrameSourceKind === 'app-live-pusher' && (isRunning.value || isStarting.value)
)
watch(nativePusherActive, (active) => {
  if (nativePusherHoldTimer) {
    clearTimeout(nativePusherHoldTimer)
    nativePusherHoldTimer = null
  }
  if (active) {
    nativePusherHoldVisible.value = true
    return
  }
  nativePusherHoldTimer = setTimeout(() => {
    nativePusherHoldVisible.value = false
    nativePusherHoldTimer = null
  }, 1000)
}, { immediate: true })
const showHiddenPusher = computed(
  () => nativePusherActive.value || nativePusherHoldVisible.value
)
const shouldMountNativePusher = computed(
  () => isAppPlusRuntime && activeFrameSourceKind === 'app-live-pusher'
)
const isAppComponentPreviewActive = computed(
  () => isAppPlusRuntime && activeFrameSourceKind === 'app-live-pusher' && (isRunning.value || isStarting.value)
)
const isAppNvuePreviewActive = computed(
  () => isAppPlusRuntime && activeFrameSourceKind === 'app-live-pusher-nvue' && (isRunning.value || isStarting.value)
)
const isAppNativeStageActive = computed(
  () => isAppComponentPreviewActive.value || isAppNvuePreviewActive.value
)
const useBridgeCanvasOverlay = computed(() => isAppNvuePreviewActive.value)
const showFixedTrainingSession = computed(() => isAppNvuePreviewActive.value)
const showScrollableTrainingContent = computed(() => !showFixedTrainingSession.value)
const stageBridgeVisible = computed(() => (
  isAppPlusRuntime
  && activeFrameSourceKind === 'app-live-pusher-nvue'
  && !nativePoseOnlyEnabled.value
))
const stageOverlayVisible = computed(() => (
  isAppNvuePreviewActive.value
  && isRunning.value
  && !startPromptVisible.value
  && !!bridgeStagePosePayload.value
))
const appStageOverlayVisible = computed(() => isAppComponentPreviewActive.value && isRunning.value && !startPromptVisible.value)
const shouldRenderParentStartPrompt = computed(() => startPromptVisible.value && !isAppNvuePreviewActive.value)
const shouldShowParentStageHud = computed(() => !isAppNvuePreviewActive.value)
const showSwitchCameraAction = computed(() => isAppPlusRuntime && (isRunning.value || isStarting.value))
const modeStripEnhanced = computed(() => !isAppPlusRuntime)
const showTrainingActionBar = computed(() => supportsLiveTrainingEntry && supportsLiveCamera.value)
const startActionButtonLabel = computed(() => {
  if (!isStarting.value) {
    return '开始训练'
  }
  return currentSnapshotPath.value ? '摄像头已接入，准备训练' : '连接摄像头中...'
})
type StageControlAction = 'toggle-expanded' | 'switch-camera'
const stageControlActionAt: Record<StageControlAction, number> = {
  'toggle-expanded': 0,
  'switch-camera': 0
}
const stageControlTapAt = ref(0)
const runStageControlAction = (action: StageControlAction, runner: () => void) => {
  const now = Date.now()
  if (now - stageControlActionAt[action] < 220) {
    return
  }

  stageControlActionAt[action] = now
  stageControlTapAt.value = now
  runner()
}
const handleToggleExpandedTraining = () => {
  runStageControlAction('toggle-expanded', toggleExpandedTraining)
}
const handleSwitchCamera = () => {
  runStageControlAction('switch-camera', () => {
    void switchCamera()
  })
}
const readWindowNumber = (value: unknown, fallback: number) => (
  typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : fallback
)
const resolveNativeFullscreenSize = () => {
  try {
    const info = typeof uni.getWindowInfo === 'function'
      ? uni.getWindowInfo()
      : uni.getSystemInfoSync()
    const width = readWindowNumber((info as { windowWidth?: number; screenWidth?: number }).windowWidth, readWindowNumber((info as { screenWidth?: number }).screenWidth, 800))
    const height = readWindowNumber((info as { windowHeight?: number; screenHeight?: number }).windowHeight, readWindowNumber((info as { screenHeight?: number }).screenHeight, 360))
    return {
      width,
      height
    }
  } catch {
    return { width: 800, height: 360 }
  }
}
const nativeFullscreenSize = ref(resolveNativeFullscreenSize())
const refreshNativeFullscreenSize = () => {
  nativeFullscreenSize.value = resolveNativeFullscreenSize()
}
const buildNativeFullscreenStyle = (zIndex: number) => {
  if (!isExpanded.value) {
    return ''
  }
  const size = nativeFullscreenSize.value
  return [
    'position:fixed',
    'left:0px',
    'top:0px',
    `width:${size.width}px`,
    `height:${size.height}px`,
    `min-width:${size.width}px`,
    `min-height:${size.height}px`,
    'right:auto',
    'bottom:auto',
    'margin:0px',
    'border-radius:0px',
    'overflow:hidden',
    'background-color:#000000',
    'max-width:none',
    'max-height:none',
    'box-sizing:border-box',
    'z-index:3000'
  ].map((rule) => rule === 'z-index:3000' ? `z-index:${zIndex}` : rule).join(';')
}
const buildNativeEmbeddedStyle = (zIndex: number) => [
  'position:absolute',
  'left:0px',
  'top:0px',
  'width:100%',
  'height:100%',
  'right:auto',
  'bottom:auto',
  'margin:0px',
  'overflow:hidden',
  'background-color:transparent',
  'box-sizing:border-box',
  `z-index:${zIndex}`
].join(';')
const buildNativeHiddenStyle = () => [
  'position:absolute',
  'left:-9999px',
  'top:0px',
  'width:1px',
  'height:1px',
  'right:auto',
  'bottom:auto',
  'margin:0px',
  'overflow:hidden',
  'opacity:0',
  'background-color:transparent',
  'box-sizing:border-box',
  'z-index:0'
].join(';')
const nativeStageStyle = computed(() => (
  isAppComponentPreviewActive.value ? buildNativeFullscreenStyle(2990) : ''
))
const nativeViewportStyle = computed(() => (
  isAppComponentPreviewActive.value ? buildNativeFullscreenStyle(2991) : ''
))
const nativePusherStyle = computed(() => (
  isAppPlusRuntime
    ? !showHiddenPusher.value
      ? buildNativeHiddenStyle()
      : isExpanded.value
      ? buildNativeFullscreenStyle(3000)
      : buildNativeEmbeddedStyle(3000)
    : ''
))
const nativePusherOrientation = computed(() => (isExpanded.value ? 'horizontal' : 'vertical'))
const nativePusherAspect = computed(() => (isExpanded.value ? '16:9' : '9:16'))
const restartNativePreviewForLayout = async () => {
  if (!isAppPlusRuntime || activeFrameSourceKind !== 'app-live-pusher' || !(isRunning.value || isStarting.value)) {
    return
  }

  try {
    await nextTick()
    if (!appLivePusherUsesComponentContext) {
      await syncNativePreviewLayout('appLive:layoutSync:orientation')
      return
    }
    const livePusherVm = nativeLivePusherRef.value as NativePusherPreviewRef | null
    if (typeof livePusherVm?.startPreview !== 'function') {
      return
    }

    const result = await livePusherVm.startPreview()
    if (result?.ok) {
      return
    }
    console.warn(`${LIVE_TRAIN_LOG_PREFIX} appLive:layoutPreviewRestart:fail`, {
      errorMessage: result?.errorMessage || ''
    })
  } catch (error) {
    console.warn(`${LIVE_TRAIN_LOG_PREFIX} appLive:layoutPreviewRestart:exception`, {
      errorMessage: error instanceof Error ? error.message : String(error)
    })
  }
}
const scheduleNativeFullscreenRefresh = () => {
  refreshNativeFullscreenSize()
  ;[80, 180, 320, 640, 1000].forEach((delay) => {
    setTimeout(refreshNativeFullscreenSize, delay)
  })
  ;[180, 520, 900].forEach((delay) => {
    setTimeout(() => {
      void restartNativePreviewForLayout()
    }, delay)
  })
}
watch(isExpanded, () => {
  scheduleNativeFullscreenRefresh()
})
const clampUnit = (value: unknown, fallback = 0) => {
  const numeric = Number(value)
  if (!Number.isFinite(numeric)) {
    return fallback
  }
  return Math.max(0, Math.min(1, numeric))
}
const nativeCoverOverlayVisible = computed(() => false)
const nativeCoverOverlayMounted = computed(() => false)
const nativeCoverClass = computed(() => ({
  'training-stage-card__native-cover--hidden': !nativeCoverOverlayVisible.value,
  'training-stage-card__native-cover--expanded': isExpanded.value
}))
const nativeCoverStyle = computed(() => buildNativeFullscreenStyle(3001))
const nativeCoverOverlayState = computed<NativeCoverOverlayState | null>(() => {
  return parseNativeCoverOverlayState(String(bridgeOverlayStateJson.value || ''))
})
const nativeCoverTargets = computed<NativeCoverTarget[]>(() => {
  if (startPromptVisible.value || !isRunning.value) {
    return []
  }
  return (nativeCoverOverlayState.value?.targets || []).map((target, index) => {
    const x = clampUnit(target.x, 0.5)
    const y = clampUnit(target.y, 0.5)
    const status = target.status || 'pending'
    return {
      id: Number(target.id || index + 1),
      label: String(target.label || ''),
      status,
      style: `left:${x * 100}%;top:${y * 100}%;`
    }
  })
})
const nativeCoverPhaseLabel = computed(() => nativeCoverOverlayState.value?.phaseLabel || '训练中')
const nativeCoverStatusLabel = computed(() => (
  stageBridgeDetectorEnabled.value
    ? nativeCoverOverlayState.value?.statusLabel || '等待动作反馈'
    : '摄像头已接通，识别链路调试中'
))
const stageBridgeViewportSizeJson = computed(() => {
  if (!isExpanded.value) {
    return ''
  }
  const size = nativeFullscreenSize.value
  return JSON.stringify({
    width: size.width,
    height: size.height
  })
})
const stitchStageImage = liveTrainingStageLocalImage
const MODE_LABEL_MAP: Record<LiveTrainingModeKey, string> = {
  dribble_touch: '运球触点',
  shooting_form: '投篮动作',
  defense_slide: '防守滑步',
  spot_shooting: '定点投篮',
  free_throw: '罚球节奏',
  crossover_drill: '变向运球'
}
const MODE_PILL_IDS: Record<LiveTrainingModeKey, string> = {
  dribble_touch: 'live-mode-pill-dribble-touch',
  shooting_form: 'live-mode-pill-shooting-form',
  defense_slide: 'live-mode-pill-defense-slide',
  spot_shooting: 'live-mode-pill-spot-shooting',
  free_throw: 'live-mode-pill-free-throw',
  crossover_drill: 'live-mode-pill-crossover-drill'
}
const formatModePillLabel = (mode: LiveTrainingModeKey, label: string) => MODE_LABEL_MAP[mode] || label.replace('训练', '').replace('脚步', '').trim()
const selectedModeHint = computed(() => (isRunning.value ? '训练中暂不可切换' : '左右滑动或点击切换'))
const modeSummary = computed(() => selectedModeMeta.value.description)
const modeSummaryWithAvailability = computed(() => {
  if (isAppPlusRuntime && !isAppModeEnabled(selectedMode.value) && selectedModeMeta.value.ballTracking) {
    return '球检测临时不可用，请先选择投篮动作或防守滑步模式。'
  }
  return modeSummary.value
})
const modeScrollTarget = computed(() => (isAppPlusRuntime ? '' : MODE_PILL_IDS[selectedMode.value]))
const resolveModePillId = (mode: LiveTrainingModeKey) => MODE_PILL_IDS[mode]
const handleModeStripScroll = (event: { detail?: { scrollLeft?: number } }) => {
  modeStripScrollLeft.value = event.detail?.scrollLeft || 0
  updateModeFadeState()
}
const updateModeFadeState = () => {
  // App-Plus 下 scroll-view / view 的 boundingClientRect 在页面切后台、权限弹窗、
  // live-pusher 切原生层时会偶发打到 uni-app-view 内部 null.getBoundingClientRect。
  // 这块只影响模式条两侧渐隐，是纯装饰效果，先在 App 端禁用，避免干扰训练主链路。
  if (isAppPlusRuntime) {
    showModeFadeLeft.value = false
    showModeFadeRight.value = false
    return
  }
  if (!pageInstance) {
    return
  }

  const query = uni.createSelectorQuery().in(pageInstance)
  query.select(MODE_STRIP_QUERY).boundingClientRect()
  query.select(MODE_STRIP_INNER_QUERY).boundingClientRect()
  query.exec((result) => {
    const stripRect = result?.[0] as { width?: number } | null
    const innerRect = result?.[1] as { width?: number } | null
    const containerWidth = stripRect?.width || 0
    const contentWidth = innerRect?.width || 0
    const maxScrollLeft = Math.max(contentWidth - containerWidth, 0)
    showModeFadeLeft.value = modeStripScrollLeft.value > 8
    showModeFadeRight.value = modeStripScrollLeft.value < maxScrollLeft - 8
  })
}
const syncModeStripState = () => {
  if (isAppPlusRuntime) {
    modeStripScrollLeft.value = 0
    showModeFadeLeft.value = false
    showModeFadeRight.value = false
    return
  }
  nextTick(() => {
    modeStripScrollLeft.value = 0
    updateModeFadeState()
  })
}

const primaryMetric = computed(() => heroMetrics.value[1] || { label: '主指标', value: '0', hint: '--' })
const tertiaryMetric = computed(() => heroMetrics.value[2] || { label: '当前阶段', value: '待开始', hint: '--' })
const accuracyValue = computed(() => performanceCards.value[1]?.value || '0%')
const coachSuggestion = computed(() => statusCards.value[1]?.value || '选好模式后开启摄像头，系统会开始实时动作跟踪。')
const bridgeDebugUpdatedAtLabel = computed(() => (
  bridgeDebugLastUpdatedAt.value
    ? `最近 bridge 事件：${new Date(bridgeDebugLastUpdatedAt.value).toLocaleTimeString()}`
    : '等待 bridge 关键事件'
))
const nativePusherUpdatedAtLabel = computed(() => (
  nativePusherStatus.value?.ts
    ? `最近 native 事件：${new Date(nativePusherStatus.value.ts).toLocaleTimeString()}`
    : '等待 native 关键事件'
))
const nativePusherDiagRows = computed(() => [
  {
    label: 'Backend',
    value: `${activeFrameSourceKind}${nativePreviewComponentId ? ` · ${nativePreviewComponentId}` : ''}`
  },
  {
    label: 'Context',
    value: nativePusherStatus.value
      ? `${nativePusherStatus.value.ownerKind} · page=${nativePusherStatus.value.hasOwnerPage ? 'Y' : 'N'} · meta=${nativePusherStatus.value.hasOwnerMeta ? 'Y' : 'N'}`
      : '等待组件上报'
  },
  {
    label: 'Preview',
    value: nativePusherStatus.value
      ? [
          nativePusherStatus.value.previewPending ? 'pending' : 'idle',
          nativePusherStatus.value.previewApiCalled ? 'api-ok' : 'api-no',
          nativePusherStatus.value.previewFrameReady ? 'frame-ready' : 'frame-wait'
        ].join(' · ')
      : '等待组件上报'
  },
  {
    label: 'State',
    value: nativePusherStatus.value
      ? [String(nativePusherStatus.value.stateCode ?? '--'), nativePusherStatus.value.stateMessage || '--'].join(' · ')
      : '--'
  },
  {
    label: 'Snapshot',
    value: nativePusherStatus.value
      ? `${nativePusherStatus.value.snapshotHung ? 'hung' : 'stable'} · v${currentSnapshotVersion.value} · ${currentSnapshotPath.value ? 'path-ready' : 'path-empty'}`
      : '--'
  },
  {
    label: 'Bridge',
    value: `${bridgeReady.value ? 'ready' : 'wait'} · ${bridgeFrameCount.value} 帧 · ${bridgePoseResultCount.value} 结果`
  }
])
const bridgeDebugRows = computed(() => [
  {
    label: 'Bridge',
    value: bridgeReady.value ? `已就绪 · ${bridgeFrameCount.value} 帧` : '未就绪'
  },
  {
    label: 'Detector',
    value: bridgePoseDetectorReady.value ? `已就绪 · ${bridgePoseDelegate.value || 'CPU'}` : '未就绪'
  },
  {
    label: 'Detect',
    value: bridgePoseResultCount.value
      ? `${bridgePoseResultCount.value} 帧 · ${bridgeLatestPose.value?.keypointCount || 0} 点 / 可见 ${bridgeLatestPose.value?.visibleKeypointCount || 0} · ${bridgeLatestPose.value?.fps || 0} FPS`
      : '尚未开始'
  },
  {
    label: '最近尝试',
    value: [bridgeDebugLastMethod.value, bridgeDebugLastUrl.value].filter(Boolean).join(' · ') || '--'
  },
  {
    label: '模型读取',
    value: bridgeDebugFetchOk.value
      ? `成功 · ${bridgeDebugFetchBytes.value}B${bridgeDebugFetchLabel.value ? ` · ${bridgeDebugFetchLabel.value}` : ''}`
      : '未确认'
  },
  {
    label: '候选数',
    value: bridgeDebugCandidateCount.value ? String(bridgeDebugCandidateCount.value) : '--'
  }
])
const nativePusherFailureText = computed(() => nativePusherStatus.value?.errorMessage || bridgeLastError.value || '暂无失败信息')
const nativePusherDetailText = computed(() => nativePusherStatus.value?.detail || '等待组件细节')
const bridgeDebugFailureText = computed(() => bridgeDebugLastFailure.value || bridgeLastError.value || '暂无失败信息')
const bridgeDebugPayloadText = computed(() => bridgeDebugLastPayloadPreview.value || '等待关键 payload')
const showNativePusherDiagnostics = computed(() => (
  isAppPlusRuntime
  && showDebugExperiments
  && showHiddenPusher.value
  && !!(nativePusherStatus.value?.errorMessage || bridgeLastError.value)
))
const showMainBridgeDiagnostics = computed(() => (
  isAppPlusRuntime
  && showDebugExperiments
  && !!(bridgeLastError.value || bridgeDebugLastFailure.value)
))
const recentScore = computed(() => (recentRecord.value ? String(recentRecord.value.score) : performanceCards.value[0]?.value || '--'))
const recentBadge = computed(() => {
  if (!recentRecord.value) {
    return '等待首轮结果'
  }

  return recentRecord.value.accuracy >= 85 ? '超越 85% 同龄人' : '继续提升稳定度'
})

const summaryModeMeta = computed(() => (trainingSummary.value ? modeOptions.find((item) => item.key === trainingSummary.value?.mode) || selectedModeMeta.value : selectedModeMeta.value))

const recentBoardTitle = computed(() => {
  if (summaryModeMeta.value.shotTracking) {
    return '投篮战报'
  }

  if (selectedMode.value === 'defense_slide') {
    return '防守战报'
  }

  if (selectedMode.value === 'crossover_drill') {
    return '变向战报'
  }

  return '最近结果'
})

const trainingSummaryRows = computed(() => {
  if (!trainingSummary.value) {
    return []
  }

  if (summaryModeMeta.value.shotTracking) {
    return [
      { label: '出手次数', value: String(trainingSummary.value.shotAttempts) },
      { label: '命中球', value: String(trainingSummary.value.shotsMade) },
      { label: '命中率', value: `${trainingSummary.value.shotPercentage}%` },
      { label: '当前阶段', value: trainingSummary.value.phaseLabel }
    ]
  }

  return [
    { label: '完成次数', value: String(trainingSummary.value.reps) },
    { label: '最佳连击', value: String(trainingSummary.value.bestStreak) },
    { label: '识别稳定度', value: `${trainingSummary.value.accuracy}%` },
    { label: '当前阶段', value: trainingSummary.value.phaseLabel }
  ]
})

const trainingSummaryTitle = computed(() => {
  if (!trainingSummary.value) {
    return ''
  }

  if (trainingSummary.value.score >= 90) {
    return '本轮表现非常强'
  }

  if (trainingSummary.value.score >= 75) {
    return '这一轮已经进入节奏'
  }

  return '继续打磨动作稳定性'
})

const trainingSummaryAction = computed(() => {
  if (!trainingSummary.value) {
    return ''
  }

  return trainingSummary.value.coachLabel || '保持当前节奏，继续下一轮训练。'
})

const shotBreakdownRows = computed(() => {
  const breakdown = trainingSummary.value?.scoreBreakdown || recentRecord.value?.scoreBreakdown || shotRuntimeSummary.value?.scoreBreakdown || null
  if (!breakdown || !summaryModeMeta.value.shotTracking) {
    return []
  }

  if (trainingSummary.value?.mode === 'spot_shooting' || (!trainingSummary.value && selectedMode.value === 'spot_shooting')) {
    return [
      { label: '命中率评分', value: `${breakdown.hitRate ?? 0}` },
      { label: '区域完成度', value: `${breakdown.zoneCompletion ?? 0}` },
      { label: '热区覆盖', value: `${breakdown.heatmapCoverage ?? 0}` }
    ]
  }

  return [
    { label: '命中率评分', value: `${breakdown.hitRate ?? 0}` },
    { label: '连续命中', value: `${breakdown.streak ?? 0}` },
    { label: '出手一致性', value: `${breakdown.consistency ?? 0}` }
  ]
})

const recentBattleCards = computed(() => {
  if (!recentRecord.value) {
    return []
  }

  if (summaryModeMeta.value.shotTracking) {
    return [
      { label: '出手', value: String(recentRecord.value.shotAttempts ?? recentRecord.value.reps ?? 0), tone: 'primary' },
      { label: '命中', value: String(recentRecord.value.shotsMade ?? 0), tone: 'success' },
      { label: '效率', value: `${recentRecord.value.shotPercentage ?? 0}%`, tone: 'accent' }
    ]
  }

  if (selectedMode.value === 'defense_slide') {
    return [
      { label: '轮次', value: String(recentRecord.value.reps), tone: 'primary' },
      { label: '稳定度', value: `${recentRecord.value.accuracy}%`, tone: 'accent' },
      { label: '最佳连击', value: String(recentRecord.value.bestStreak), tone: 'success' }
    ]
  }

  if (selectedMode.value === 'crossover_drill') {
    return [
      { label: '变向轮次', value: String(recentRecord.value.reps), tone: 'primary' },
      { label: '连贯度', value: `${recentRecord.value.accuracy}%`, tone: 'accent' },
      { label: '最佳连击', value: String(recentRecord.value.bestStreak), tone: 'success' }
    ]
  }

  return [
    { label: '完成次数', value: String(recentRecord.value.reps), tone: 'primary' },
    { label: '最佳连击', value: String(recentRecord.value.bestStreak), tone: 'success' },
    { label: '稳定度', value: `${recentRecord.value.accuracy}%`, tone: 'accent' }
  ]
})

const hasResolvedShotStats = computed(() => {
  if (!recentRecord.value) {
    return false
  }

  return typeof recentRecord.value.shotAttempts === 'number' && typeof recentRecord.value.shotsMade === 'number'
})

const recentSummary = computed(() => {
  if (!recentRecord.value) {
    return '完成首轮训练后，这里会保留最近一次结果。'
  }

  if (summaryModeMeta.value.shotTracking) {
    return hasResolvedShotStats.value
      ? `${formatTrainingRecordTime(recentRecord.value.createdAt)} · ${recentRecord.value.modeLabel} · 命中率 ${recentRecord.value.shotPercentage ?? 0}%`
      : `${formatTrainingRecordTime(recentRecord.value.createdAt)} · ${recentRecord.value.modeLabel} · 当前仅记录动作完成反馈`
  }

  return `${formatTrainingRecordTime(recentRecord.value.createdAt)} · ${recentRecord.value.modeLabel} · 最佳连击 ${recentRecord.value.bestStreak}`
})

const recentDetailRows = computed(() => {
  if (!recentRecord.value) {
    return selectedModeMeta.value.shotTracking
      ? [
          { label: '出手次数', value: '--' },
          { label: '命中球', value: '--' },
          { label: '训练建议', value: '先完成一次训练，系统再按该模式生成结果。' }
        ]
      : [
          { label: '完成次数', value: '--' },
          { label: '最佳连击', value: '--' },
          { label: '训练建议', value: '先完成一次训练，系统再按该模式生成结果。' }
        ]
  }

  if (summaryModeMeta.value.shotTracking) {
    return hasResolvedShotStats.value
      ? [
          { label: '出手次数', value: String(recentRecord.value.shotAttempts ?? 0) },
          { label: '命中球', value: String(recentRecord.value.shotsMade ?? 0) },
          { label: '训练建议', value: recentRecord.value.coachLabel }
        ]
      : [
          { label: '动作完成', value: String(recentRecord.value.reps) },
          { label: '识别稳定度', value: `${recentRecord.value.accuracy}%` },
          { label: '训练建议', value: '当前未接入真实命中链路，仅保留动作完成反馈。' }
        ]
  }

  return [
    { label: '完成次数', value: String(recentRecord.value.reps) },
    { label: '最佳连击', value: String(recentRecord.value.bestStreak) },
    { label: '训练建议', value: recentRecord.value.coachLabel }
  ]
})

const closeTrainingSummary = () => dismissTrainingSummary()
const restartTrainingFromSummary = () => {
  void restartTraining()
}
const modalInnerTapAt = ref(0)
const markModalInnerTap = () => {
  modalInnerTapAt.value = Date.now()
}
const shouldSkipModalMaskTap = () => Date.now() - modalInnerTapAt.value < 220
const handleStartPromptMaskTap = () => {
  if (shouldSkipModalMaskTap()) {
    return
  }

  dismissStartPrompt()
}
const handleTrainingSummaryMaskTap = () => {
  if (shouldSkipModalMaskTap()) {
    return
  }

  dismissTrainingSummary()
}

const stageTapAt = ref(0)
const handleStageTap = () => {
  if (!isRunning.value) {
    return
  }

  const now = Date.now()
  if (now - stageControlTapAt.value < 320) {
    return
  }

  if (now - stageTapAt.value < 280) {
    toggleExpandedTraining()
    stageTapAt.value = 0
    return
  }

  stageTapAt.value = now
}

onPullDownRefresh(() => {
  uni.stopPullDownRefresh()
})

onBackPress(() => {
  if (!isExpanded.value) {
    return false
  }

  toggleExpandedTraining()
  return true
})

onReady(() => {
  syncModeStripState()
})

watch(selectedMode, () => {
  syncModeStripState()
})

onLoad((query) => {
  latestPageQuery = { ...(query || {}) }
  syncNativePoseOnlyQueryFlag(latestPageQuery, 'onLoad')
})

onShow(() => {
  syncNativePoseOnlyQueryFlag(latestPageQuery, 'onShow')
  lockAppPortrait('live-training:onShow')
  if (appHideCleanupTimer) {
    clearTimeout(appHideCleanupTimer)
    appHideCleanupTimer = null
  }
  if (
    isAppPlusRuntime
    && activeFrameSourceKind === 'app-live-pusher-nvue'
    && !isAppNvueTrainingShellSessionActive()
  ) {
    if (isRunning.value) {
      stopTraining()
      return
    }
    if (isStarting.value) {
      cleanupTraining()
    }
  }
})

onHide(() => {
  if (appHideCleanupTimer) {
    clearTimeout(appHideCleanupTimer)
    appHideCleanupTimer = null
  }

  if (
    isAppPlusRuntime
    && activeFrameSourceKind === 'app-live-pusher-nvue'
    && isAppNvueTrainingShellSessionActive()
  ) {
    console.log(`${LIVE_TRAIN_LOG_PREFIX} page:hide:keep-session`, {
      activeFrameSourceKind,
      isRunning: isRunning.value,
      isStarting: isStarting.value
    })
    return
  }

  if (isAppPlusRuntime) {
    appHideCleanupTimer = setTimeout(() => {
      appHideCleanupTimer = null
      cleanupTraining()
    }, APP_HIDE_CLEANUP_DELAY_MS)
    return
  }

  cleanupTraining()
})

onUnload(() => {
  if (appHideCleanupTimer) {
    clearTimeout(appHideCleanupTimer)
    appHideCleanupTimer = null
  }
  if (nativePusherHoldTimer) {
    clearTimeout(nativePusherHoldTimer)
    nativePusherHoldTimer = null
  }
  unbindTrainingShellEventChannel()
  cleanupTraining()
})

try {
  uni.$on(TRAINING_SHELL_HOST_EVENT, handleTrainingShellHostEvent)
} catch {}

onUnload(() => {
  unbindTrainingShellEventChannel()
  try {
    uni.$off(TRAINING_SHELL_HOST_EVENT, handleTrainingShellHostEvent)
  } catch {}
  stopTrainingShellRelayPoll()
  if (activeTrainingShellSessionId) removeTrainingShellRelayMessages(activeTrainingShellSessionId)
})
</script>

<template>
  <view
    class="live-training-screen"
    :class="{
      'live-training-screen--nvue-preview': isAppNvuePreviewActive,
      'live-training-screen--expanded': isExpanded
    }"
  >
    <AppPageHeader v-if="!isExpanded" subtitle="实战训练" :back-url="headerBackUrl">
      <template #default>
        <view class="live-training-header__action" @tap="openFallbackTraining">
          <PoseLabIcon name="camera" class="live-training-header__action-icon" />
        </view>
      </template>
    </AppPageHeader>

    <view class="live-training-screen__body">
      <view class="training-status-strip">
        <view class="training-status-strip__item training-status-strip__item--mode">
          <view class="training-status-strip__dot"></view>
          <text class="training-status-strip__text">当前模式: {{ formatModePillLabel(selectedMode, selectedModeMeta.label) }}</text>
        </view>
        <view class="training-status-strip__item">
          <PoseLabIcon name="camera" class="training-status-strip__meta-icon" />
          <text class="training-status-strip__meta-text">摄像头: {{ cameraStatusLabel }}</text>
        </view>
        <view class="training-status-strip__item">
          <PoseLabIcon name="spark" class="training-status-strip__meta-icon" />
          <text class="training-status-strip__meta-text">球路追踪: {{ ballStatusLabel }}</text>
        </view>
      </view>

      <view v-if="showFixedTrainingSession" class="live-training-fixed-session">
        <view
          class="training-stage-card live-training-fixed-session__stage"
          :style="nativeStageStyle"
          :class="{
            'training-stage-card--expanded': isExpanded,
            'training-stage-card--app-preview': isAppNativeStageActive
          }"
        >
          <view
            class="training-stage-card__viewport"
            :style="nativeViewportStyle"
            :class="{ 'training-stage-card__viewport--app-preview': isAppNativeStageActive }"
            @tap="handleStageTap"
          >
            <image v-if="!isRunning" class="training-stage-card__poster" :src="stitchStageImage" mode="aspectFill" />

            <!-- #ifdef APP-PLUS -->
            <AppPoseRenderBridge
              v-if="stageBridgeVisible"
              :bridge-owner-id="stageBridgeOwnerId"
              :command-json="stageBridgeCommandJson"
              :external-pose-json="bridgeOverlayPoseJson"
              :overlay-state-json="bridgeOverlayStateJson"
              :mirrored="overlayMirrorX"
              :is-active="isRunning || isStarting"
              :is-expanded="isExpanded"
              :draw-background="false"
              :visualize="false"
              :viewport-size-json="stageBridgeViewportSizeJson"
              @bridge-ready="handleStageBridgeReady"
              @frame-loaded="handleBridgeFrameLoaded"
              @bridge-error="handleBridgeError"
              @bridge-debug="handleBridgeDebug"
              @pose-detector-ready="handlePoseDetectorReady"
              @pose-result="handlePoseResult('stage', $event)"
              @latency-frame-dropped="handleLatencyFrameDropped('stage', $event)"
            />
            <AppPoseStageOverlay
              v-if="stageOverlayVisible"
              :pose-payload="bridgeStagePosePayload"
              :overlay-state-json="bridgeOverlayStateJson"
              :mirrored="overlayMirrorX"
              :frame-width="bridgeLatestFrameSize.width"
              :frame-height="bridgeLatestFrameSize.height"
              :is-expanded="isExpanded"
            />
            <view v-show="false" ref="videoHostRef"></view>
            <canvas v-show="false" ref="overlayCanvasRef" />
            <!-- #endif -->

            <view v-if="!isRunning" class="training-stage-card__hint">
              <image class="training-stage-card__hint-image" :src="stitchStageImage" mode="aspectFill" />
              <view class="training-stage-card__hint-copy">
                <text class="training-stage-card__hint-title">等待球员进入区域</text>
                <text class="training-stage-card__hint-text">目标：{{ selectedModeMeta.targetHint.replace('目标：', '') }}</text>
              </view>
            </view>

            <view v-if="liveMomentum && isRunning" class="training-stage-card__momentum" :class="`training-stage-card__momentum--${liveMomentum.tone}`">
              <text class="training-stage-card__momentum-title">{{ liveMomentum.title }}</text>
              <text class="training-stage-card__momentum-value">{{ liveMomentum.value }}</text>
            </view>
          </view>
        </view>

        <view v-if="shouldRenderParentStartPrompt" class="training-start-sheet-mask" @tap="handleStartPromptMaskTap">
          <view class="training-start-sheet" @tap="markModalInnerTap">
            <view class="training-start-sheet__badge">
              <text>预览建议</text>
            </view>
            <text class="training-start-sheet__title">建议横屏放大后再训练</text>
            <text class="training-start-sheet__text">
              当前预览已经按真实画面比例显示目标点；切到横屏放大后，会更容易观察触点、篮球位置和动作反馈。
            </text>
            <view class="training-start-sheet__actions">
              <button class="training-start-sheet__button training-start-sheet__button--ghost" @tap="dismissStartPrompt">
                先这样
              </button>
              <button class="training-start-sheet__button training-start-sheet__button--primary" @tap="confirmExpandedTraining">
                横屏放大
              </button>
            </view>
          </view>
        </view>
      </view>

      <view v-if="showScrollableTrainingContent">
        <view class="training-mode-strip-wrap">
          <view class="training-mode-strip__meta">
            <text class="training-mode-strip__title">训练模式</text>
            <text class="training-mode-strip__hint">{{ selectedModeHint }}</text>
          </view>
          <view class="training-mode-strip-shell">
            <view
              v-if="showModeFadeLeft"
              class="training-mode-strip-fade training-mode-strip-fade--left"
            ></view>
            <view
              v-if="showModeFadeRight"
              class="training-mode-strip-fade training-mode-strip-fade--right"
            ></view>
            <scroll-view
              class="training-mode-strip"
              scroll-x
              enable-flex
              :show-scrollbar="false"
              :enhanced="modeStripEnhanced"
              :scroll-into-view="modeScrollTarget"
              scroll-with-animation
              @scroll="handleModeStripScroll"
            >
              <view class="training-mode-strip__inner">
                <view
                  v-for="item in modeOptions"
                  :id="resolveModePillId(item.key)"
                  :key="item.key"
                  class="training-mode-pill"
                  :class="{
                    'training-mode-pill--active': item.key === selectedMode,
                    'training-mode-pill--disabled': (isRunning && item.key !== selectedMode) || (isAppPlusRuntime && !isAppModeEnabled(item.key))
                  }"
                  @tap="!isRunning && isAppModeEnabled(item.key) && selectMode(item.key)"
                >
                  <text>{{ formatModePillLabel(item.key, item.label) }}</text>
                </view>
              </view>
            </scroll-view>
          </view>
          <view class="training-mode-strip__summary">
            <text class="training-mode-strip__summary-label">当前模式说明</text>
            <text class="training-mode-strip__summary-text">{{ modeSummaryWithAvailability }}</text>
          </view>
        </view>

        <view
          class="training-stage-card"
          :style="nativeStageStyle"
          :class="{
            'training-stage-card--expanded': isExpanded,
            'training-stage-card--app-preview': isAppNativeStageActive
          }"
        >
          <view
            class="training-stage-card__viewport"
            :style="nativeViewportStyle"
            :class="{ 'training-stage-card__viewport--app-preview': isAppNativeStageActive }"
            @tap="handleStageTap"
          >
            <image v-if="!isRunning" class="training-stage-card__poster" :src="stitchStageImage" mode="aspectFill" />

            <!-- #ifdef APP-PLUS -->
            <AppNativeLivePusher
              v-if="shouldMountNativePusher"
              ref="nativeLivePusherRef"
              :component-id="nativePreviewComponentId || 'main-training-live-pusher'"
              :host-mode="appLivePusherUsesComponentContext ? 'live-pusher' : 'rect-host'"
              :device-position="cameraFacing"
              :pusher-orientation="nativePusherOrientation"
              :pusher-aspect="nativePusherAspect"
              :pusher-style="nativePusherStyle"
              :owner-vm="pageOwnerVm"
              @status="handleNativePusherStatus"
            />
            <AppPoseRenderBridge
              v-if="showHiddenPusher && useBridgeCanvasOverlay"
              :bridge-owner-id="stageBridgeOwnerId"
              :command-json="stageBridgeCommandJson"
              :external-pose-json="bridgeOverlayPoseJson"
              :overlay-state-json="''"
              :mirrored="overlayMirrorX"
              :is-active="isRunning || isStarting"
              :is-expanded="isExpanded"
              :draw-background="false"
              :visualize="useBridgeCanvasOverlay"
              :viewport-size-json="stageBridgeViewportSizeJson"
              @bridge-ready="handleStageBridgeReady"
              @frame-loaded="handleBridgeFrameLoaded"
              @bridge-error="handleBridgeError"
              @bridge-debug="handleBridgeDebug"
              @pose-detector-ready="handlePoseDetectorReady"
              @pose-result="handlePoseResult('stage', $event)"
              @latency-frame-dropped="handleLatencyFrameDropped('stage', $event)"
            />
            <AppPoseStageOverlay
              v-if="false"
              :pose-payload="bridgeStagePosePayload"
              :overlay-state-json="bridgeOverlayStateJson"
              :mirrored="overlayMirrorX"
              :frame-width="bridgeLatestFrameSize.width"
              :frame-height="bridgeLatestFrameSize.height"
              :is-expanded="isExpanded"
            />
            <view v-if="appStageOverlayVisible" class="training-stage-card__app-overlay">
              <view class="training-stage-card__app-overlay-hud">
                <text class="training-stage-card__app-overlay-title">{{ nativeCoverPhaseLabel }}</text>
                <text class="training-stage-card__app-overlay-text">{{ nativeCoverStatusLabel }}</text>
              </view>
              <view
                v-for="target in nativeCoverTargets"
                :key="target.id"
                class="training-stage-card__app-target"
                :class="{
                  'training-stage-card__app-target--active': target.status === 'active',
                  'training-stage-card__app-target--hit': target.status === 'hit' || target.status === 'completed'
                }"
                :style="target.style"
              >
                <view class="training-stage-card__app-target-halo"></view>
                <view class="training-stage-card__app-target-core">
                  <text class="training-stage-card__app-target-text">{{ target.id }}</text>
                </view>
              </view>
            </view>
            <cover-view
              v-if="nativeCoverOverlayMounted"
              class="training-stage-card__native-cover"
              :class="nativeCoverClass"
              :style="nativeCoverStyle"
            >
              <cover-view v-if="!startPromptVisible" class="training-stage-card__native-cover-controls">
                <cover-view class="training-stage-card__native-cover-chip training-stage-card__native-cover-chip--primary" @tap="handleToggleExpandedTraining">
                  <cover-view class="training-stage-card__native-cover-chip-text" @tap="handleToggleExpandedTraining">{{ isExpanded ? '退出全屏' : '横屏放大' }}</cover-view>
                </cover-view>
                <cover-view
                  v-if="showSwitchCameraAction"
                  class="training-stage-card__native-cover-chip training-stage-card__native-cover-chip--secondary"
                  @tap="handleSwitchCamera"
                >
                  <cover-view class="training-stage-card__native-cover-chip-text" @tap="handleSwitchCamera">翻转镜头</cover-view>
                </cover-view>
              </cover-view>
              <cover-view
                v-if="isExpanded && !startPromptVisible"
                class="training-stage-card__native-cover-exit"
                @tap="handleToggleExpandedTraining"
              >
                <cover-view class="training-stage-card__native-cover-exit-text" @tap="handleToggleExpandedTraining">退出</cover-view>
              </cover-view>
              <cover-view v-if="isRunning && !startPromptVisible" class="training-stage-card__native-cover-hud">
                <cover-view class="training-stage-card__native-cover-title">{{ nativeCoverPhaseLabel }}</cover-view>
                <cover-view class="training-stage-card__native-cover-text">{{ nativeCoverStatusLabel }}</cover-view>
              </cover-view>
              <cover-view
                v-for="target in nativeCoverTargets"
                :key="target.id"
                class="training-stage-card__native-cover-target"
                :class="{
                  'training-stage-card__native-cover-target--active': target.status === 'active',
                  'training-stage-card__native-cover-target--hit': target.status === 'hit' || target.status === 'completed'
                }"
                :style="target.style"
              >
                <cover-view class="training-stage-card__native-cover-target-halo"></cover-view>
                <cover-view class="training-stage-card__native-cover-target-core">
                  <cover-view class="training-stage-card__native-cover-target-text">{{ target.id }}</cover-view>
                </cover-view>
              </cover-view>
              <cover-view
                v-if="startPromptVisible && !useBridgeCanvasOverlay"
                class="training-start-sheet-mask training-start-sheet-mask--native"
                @tap="handleStartPromptMaskTap"
              >
                <cover-view class="training-start-sheet training-start-sheet--native" @tap="markModalInnerTap">
                  <cover-view class="training-start-sheet__native-badge">预览建议</cover-view>
                  <cover-view class="training-start-sheet__native-title">建议横屏放大后再训练</cover-view>
                  <cover-view class="training-start-sheet__native-line training-start-sheet__native-line--one">画面已接入，可先确认目标点位置。</cover-view>
                  <cover-view class="training-start-sheet__native-line training-start-sheet__native-line--two">横屏会更容易观察触点和动作反馈。</cover-view>
                  <cover-view class="training-start-sheet__native-button training-start-sheet__native-button--ghost" @tap="dismissStartPrompt">
                    <cover-view class="training-start-sheet__native-button-text training-start-sheet__native-button-text--ghost">先这样</cover-view>
                  </cover-view>
                  <cover-view class="training-start-sheet__native-button training-start-sheet__native-button--primary" @tap="confirmExpandedTraining">
                    <cover-view class="training-start-sheet__native-button-text training-start-sheet__native-button-text--primary">横屏放大</cover-view>
                  </cover-view>
                </cover-view>
              </cover-view>
            </cover-view>
            <!-- #endif -->

            <!-- #ifndef APP-PLUS -->
            <view v-show="isRunning || isStarting" ref="videoHostRef" class="training-stage-card__media-layer"></view>
            <canvas v-show="isRunning || isStarting" ref="overlayCanvasRef" class="training-stage-card__canvas" />
            <!-- #endif -->
            <!-- #ifdef APP-PLUS -->
            <view v-show="false" ref="videoHostRef"></view>
            <canvas v-show="false" ref="overlayCanvasRef" />
            <!-- #endif -->

            <view
              v-if="shouldShowParentStageHud && !nativeCoverOverlayVisible"
              class="training-stage-card__hud"
              :class="{ 'training-stage-card__hud--running': isRunning }"
            >
              <view v-if="!isRunning" class="training-stage-card__status-badge">
                <text>等待球员进入区域</text>
              </view>
              <view v-if="isRunning" class="training-stage-card__controls">
                <view class="training-stage-card__control-chip" @tap="handleToggleExpandedTraining">
                  <text>{{ isExpanded ? '退出全屏' : '横屏放大' }}</text>
                </view>
                <view
                  v-if="showSwitchCameraAction"
                  class="training-stage-card__control-chip"
                  @tap="handleSwitchCamera"
                >
                  <text>翻转镜头</text>
                </view>
              </view>
            </view>

            <view v-if="!isRunning && !isAppNvuePreviewActive" class="training-stage-card__hint">
              <image class="training-stage-card__hint-image" :src="stitchStageImage" mode="aspectFill" />
              <view class="training-stage-card__hint-copy">
                <text class="training-stage-card__hint-title">等待球员进入区域</text>
                <text class="training-stage-card__hint-text">目标：{{ selectedModeMeta.targetHint.replace('目标：', '') }}</text>
              </view>
            </view>

            <view v-if="liveMomentum && isRunning" class="training-stage-card__momentum" :class="`training-stage-card__momentum--${liveMomentum.tone}`">
              <text class="training-stage-card__momentum-title">{{ liveMomentum.title }}</text>
              <text class="training-stage-card__momentum-value">{{ liveMomentum.value }}</text>
            </view>
          </view>

          <view v-if="showMainBridgeDiagnostics" class="training-stage-card__bridge-diag">
            <text class="training-stage-card__bridge-diag-title">App 主舞台诊断</text>
            <view class="training-stage-card__bridge-diag-grid">
              <view v-for="item in bridgeDebugRows" :key="item.label" class="training-stage-card__bridge-diag-item">
                <text class="training-stage-card__bridge-diag-label">{{ item.label }}</text>
                <text class="training-stage-card__bridge-diag-value">{{ item.value }}</text>
              </view>
            </view>
            <view class="training-stage-card__bridge-diag-block">
              <text class="training-stage-card__bridge-diag-label">最近事件</text>
              <text class="training-stage-card__bridge-diag-value">{{ bridgeDebugLastTag || '--' }}</text>
            </view>
            <view class="training-stage-card__bridge-diag-block">
              <text class="training-stage-card__bridge-diag-label">最近失败</text>
              <text class="training-stage-card__bridge-diag-value training-stage-card__bridge-diag-value--danger">{{ bridgeDebugFailureText }}</text>
            </view>
          </view>

          <view v-if="showNativePusherDiagnostics" class="training-stage-card__bridge-diag training-stage-card__bridge-diag--native">
            <text class="training-stage-card__bridge-diag-title">Native 采集诊断</text>
            <text class="training-stage-card__bridge-diag-meta">{{ nativePusherUpdatedAtLabel }}</text>
            <view class="training-stage-card__bridge-diag-grid">
              <view v-for="item in nativePusherDiagRows" :key="item.label" class="training-stage-card__bridge-diag-item">
                <text class="training-stage-card__bridge-diag-label">{{ item.label }}</text>
                <text class="training-stage-card__bridge-diag-value">{{ item.value }}</text>
              </view>
            </view>
            <view class="training-stage-card__bridge-diag-block">
              <text class="training-stage-card__bridge-diag-label">最近状态</text>
              <text class="training-stage-card__bridge-diag-value">{{ nativePusherStatus?.reason || '--' }}</text>
            </view>
            <view class="training-stage-card__bridge-diag-block">
              <text class="training-stage-card__bridge-diag-label">最近细节</text>
              <text class="training-stage-card__bridge-diag-value training-stage-card__bridge-diag-value--mono">{{ nativePusherDetailText }}</text>
            </view>
            <view class="training-stage-card__bridge-diag-block">
              <text class="training-stage-card__bridge-diag-label">最近失败</text>
              <text class="training-stage-card__bridge-diag-value training-stage-card__bridge-diag-value--danger">{{ nativePusherFailureText }}</text>
            </view>
          </view>

          <view v-if="shouldRenderParentStartPrompt && (!nativeCoverOverlayMounted || useBridgeCanvasOverlay)" class="training-start-sheet-mask" @tap="handleStartPromptMaskTap">
            <view class="training-start-sheet" @tap="markModalInnerTap">
              <view class="training-start-sheet__badge">
                <text>预览建议</text>
              </view>
              <text class="training-start-sheet__title">建议横屏放大后再训练</text>
              <text class="training-start-sheet__text">
                当前预览已经按真实画面比例显示目标点；切到横屏放大后，会更容易观察触点、篮球位置和动作反馈。
              </text>
              <view class="training-start-sheet__actions">
                <button class="training-start-sheet__button training-start-sheet__button--ghost" @tap="dismissStartPrompt">
                  先这样
                </button>
                <button class="training-start-sheet__button training-start-sheet__button--primary" @tap="confirmExpandedTraining">
                  横屏放大
                </button>
              </view>
            </view>
          </view>
        </view>

        <view v-if="!supportsLiveTrainingEntry" class="training-state-wrap">
          <MobileStateCard
            title="当前环境不支持实时训练"
            :message="`当前平台不提供实时摄像头训练，建议先切到${fallbackTrainingEntry.title}继续完成姿态链路。`"
            :button-text="`去${fallbackTrainingEntry.title}`"
            @action="openFallbackTraining"
          />
        </view>
        <view v-else-if="!supportsLiveCamera" class="training-state-wrap">
          <MobileStateCard
            title="摄像头能力未就绪"
            :message="isAppPlusRuntime
              ? `App 端实时互动训练已临时关闭：${appLiveDisabledReason} 请先到${fallbackTrainingEntry.title}完成动作评估。`
              : `浏览器未授权摄像头或当前环境不支持 getUserMedia，请在设置中开启权限后重新进入。`"
            :button-text="`去${fallbackTrainingEntry.title}`"
            @action="openFallbackTraining"
          />
          <!-- #ifdef APP-PLUS -->
          <view v-if="isAppPlusRuntime && showDebugExperiments" class="training-debug-panel">
            <button class="training-debug-panel__button" @tap="openUtsCaptureProbe">
              打开 UTS 采帧实验页
            </button>
            <button class="training-debug-panel__button training-debug-panel__button--ghost" @tap="openNvueProbe">
              打开 nvue 实验页
            </button>
          </view>
          <!-- #endif -->
        </view>
        <view v-else-if="errorMessage" class="training-state-wrap">
          <MobileStateCard title="训练提示" :message="errorMessage" tone="error" />
          <!-- #ifdef APP-PLUS -->
          <view v-if="isAppPlusRuntime && showDebugExperiments" class="training-debug-panel">
            <button class="training-debug-panel__button" @tap="openUtsCaptureProbe">
              打开 UTS 采帧实验页
            </button>
            <button class="training-debug-panel__button training-debug-panel__button--ghost" @tap="openNvueProbe">
              打开 nvue 实验页
            </button>
          </view>
          <!-- #endif -->
        </view>

        <view v-if="isAppPlusRuntime && showDebugExperiments && debugNvueSnapshotPath" class="training-debug-preview">
          <text class="training-debug-preview__title">nvue 回传快照</text>
          <text class="training-debug-preview__meta">{{ debugNvueSnapshotMeta }}</text>
          <text class="training-debug-preview__path">{{ debugNvueSnapshotPath }}</text>
          <image
            :key="debugNvueSnapshotVersion"
            class="training-debug-preview__image"
            :src="debugNvueSnapshotPath"
            mode="aspectFit"
          />
          <view class="training-debug-preview__bridge-stage">
            <AppPoseRenderBridge
              :bridge-owner-id="debugBridgeOwnerId"
              :command-json="debugBridgeCommandJson"
              :external-pose-json="''"
              :overlay-state-json="''"
              :mirrored="false"
              :is-active="debugBridgeActive"
              @bridge-ready="handleDebugBridgeReady"
              @frame-loaded="handleBridgeFrameLoaded"
              @bridge-error="handleBridgeError"
              @bridge-debug="handleBridgeDebug"
              @pose-detector-ready="handlePoseDetectorReady"
              @pose-result="handlePoseResult('debug', $event)"
              @latency-frame-dropped="handleLatencyFrameDropped('debug', $event)"
            />
          </view>
          <view class="training-debug-preview__diag">
            <text class="training-debug-preview__diag-meta">{{ bridgeDebugUpdatedAtLabel }}</text>
            <view class="training-debug-preview__diag-grid">
              <view v-for="item in bridgeDebugRows" :key="item.label" class="training-debug-preview__diag-item">
                <text class="training-debug-preview__diag-label">{{ item.label }}</text>
                <text class="training-debug-preview__diag-value">{{ item.value }}</text>
              </view>
            </view>
            <view class="training-debug-preview__diag-block">
              <text class="training-debug-preview__diag-label">最近事件</text>
              <text class="training-debug-preview__diag-value">{{ bridgeDebugLastTag || '--' }}</text>
            </view>
            <view class="training-debug-preview__diag-block">
              <text class="training-debug-preview__diag-label">最近失败</text>
              <text class="training-debug-preview__diag-value training-debug-preview__diag-value--danger">{{ bridgeDebugFailureText }}</text>
            </view>
            <view class="training-debug-preview__diag-block">
              <text class="training-debug-preview__diag-label">关键 Payload</text>
              <text class="training-debug-preview__diag-value training-debug-preview__diag-value--mono">{{ bridgeDebugPayloadText }}</text>
            </view>
          </view>
        </view>

        <view class="training-metrics-grid">
          <view class="training-metric-card">
            <text class="training-metric-card__label">{{ primaryMetric.label }}</text>
            <text class="training-metric-card__value">{{ primaryMetric.value }}</text>
          </view>
          <view class="training-metric-card">
            <text class="training-metric-card__label">识别稳定度</text>
            <text class="training-metric-card__value training-metric-card__value--accent">{{ accuracyValue }}</text>
          </view>
          <view class="training-metric-card">
            <text class="training-metric-card__label">{{ tertiaryMetric.label }}</text>
            <text class="training-metric-card__value training-metric-card__value--small">{{ tertiaryMetric.value }}</text>
          </view>
        </view>

        <view v-if="isRunning" class="training-runtime-grid">
          <view v-for="item in trainingHudStats" :key="item.key" class="training-runtime-card training-runtime-card--hud">
            <text class="training-runtime-card__label">{{ item.label }}</text>
            <text class="training-runtime-card__value">{{ item.value }}</text>
          </view>
        </view>

        <view class="training-runtime-grid">
          <view v-for="item in modeSpecificMetrics" :key="item.key" class="training-runtime-card" :class="{ 'training-runtime-card--accent': item.accent }">
            <text class="training-runtime-card__label">{{ item.label }}</text>
            <text class="training-runtime-card__value">{{ item.value }}</text>
          </view>
        </view>

        <view class="training-coach-card">
          <view class="training-coach-card__icon-wrap">
            <PoseLabIcon name="spark" class="training-coach-card__icon" />
          </view>
          <view class="training-coach-card__content">
            <text class="training-coach-card__eyebrow">AI 建议</text>
            <text class="training-coach-card__text">{{ coachSuggestion }}</text>
          </view>
        </view>

        <view class="training-recent-card">
          <view class="training-recent-card__main">
            <view>
              <text class="training-recent-card__eyebrow">{{ recentBoardTitle }}</text>
              <view class="training-recent-card__score-row">
                <text class="training-recent-card__score">{{ recentScore }}</text>
                <text class="training-recent-card__unit">分</text>
              </view>
            </view>
            <view class="training-recent-card__badge">
              <text>{{ recentBadge }}</text>
            </view>
          </view>
          <view class="training-recent-card__summary">
            <text>{{ recentSummary }}</text>
          </view>
          <view v-if="recentBattleCards.length" class="training-recent-card__battle-grid">
            <view v-for="item in recentBattleCards" :key="item.label" class="training-recent-card__battle-item" :class="`training-recent-card__battle-item--${item.tone}`">
              <text class="training-recent-card__battle-label">{{ item.label }}</text>
              <text class="training-recent-card__battle-value">{{ item.value }}</text>
            </view>
          </view>
          <view class="training-recent-card__details">
            <view v-for="item in recentDetailRows" :key="item.label" class="training-recent-card__detail-item">
              <text class="training-recent-card__detail-label">{{ item.label }}</text>
              <text class="training-recent-card__detail-value">{{ item.value }}</text>
            </view>
          </view>
          <view v-if="shotBreakdownRows.length && hasResolvedShotStats" class="training-recent-card__scoreboard">
            <view class="training-recent-card__scoreboard-title">投篮评分拆解</view>
            <view class="training-recent-card__scoreboard-grid">
              <view v-for="item in shotBreakdownRows" :key="item.label" class="training-recent-card__scoreboard-item">
                <text class="training-recent-card__scoreboard-label">{{ item.label }}</text>
                <text class="training-recent-card__scoreboard-value">{{ item.value }}</text>
              </view>
            </view>
          </view>
        </view>
      </view>
    </view>

    <view
      v-if="showTrainingActionBar"
      class="training-action-bar"
      :class="{ 'training-action-bar--running': isRunning }"
    >
      <button
        v-if="!isRunning"
        class="training-action-bar__button training-action-bar__button--primary"
        :class="{ 'training-action-bar__button--pending': isStarting }"
        :disabled="isStarting"
        @tap="startTrainingViaShell"
      >
        <text class="training-action-bar__button-icon">▶</text>
        <text>{{ startActionButtonLabel }}</text>
      </button>
      <template v-else>
        <button class="training-action-bar__button training-action-bar__button--ghost" @tap="handleToggleExpandedTraining">
          <text>{{ isExpanded ? '退出全屏' : '全屏预览' }}</text>
        </button>
        <button
          v-if="showSwitchCameraAction"
          class="training-action-bar__button training-action-bar__button--ghost"
          @tap="handleSwitchCamera"
        >
          <text>翻转镜头</text>
        </button>
        <button class="training-action-bar__button training-action-bar__button--danger" @tap="stopTraining()">
          <text>结束训练</text>
        </button>
      </template>
    </view>

    <view v-if="trainingSummary" class="training-summary-mask" @tap="handleTrainingSummaryMaskTap">
      <view class="training-summary-sheet" @tap="markModalInnerTap">
        <view class="training-summary-sheet__head">
          <text class="training-summary-sheet__eyebrow">训练结束</text>
          <text class="training-summary-sheet__title">{{ trainingSummaryTitle }}</text>
          <text class="training-summary-sheet__score">{{ trainingSummary.score }} 分</text>
          <text class="training-summary-sheet__mode">{{ trainingSummary.modeLabel }} · {{ trainingSummary.durationSec }}s</text>
        </view>
        <view class="training-summary-sheet__grid">
          <view v-for="item in trainingSummaryRows" :key="item.label" class="training-summary-sheet__metric">
            <text class="training-summary-sheet__metric-label">{{ item.label }}</text>
            <text class="training-summary-sheet__metric-value">{{ item.value }}</text>
          </view>
        </view>
        <view v-if="shotBreakdownRows.length && hasResolvedShotStats" class="training-summary-sheet__scoreboard">
          <text class="training-summary-sheet__scoreboard-title">投篮模式评分拆解</text>
          <view class="training-summary-sheet__scoreboard-grid">
            <view v-for="item in shotBreakdownRows" :key="item.label" class="training-summary-sheet__scoreboard-item">
              <text class="training-summary-sheet__scoreboard-label">{{ item.label }}</text>
              <text class="training-summary-sheet__scoreboard-value">{{ item.value }}</text>
            </view>
          </view>
        </view>
        <view class="training-summary-sheet__coach">
          <text class="training-summary-sheet__coach-label">AI 复盘</text>
          <text class="training-summary-sheet__coach-text">{{ trainingSummaryAction }}</text>
        </view>
        <view class="training-summary-sheet__actions">
          <button class="training-summary-sheet__button training-summary-sheet__button--ghost" @tap="closeTrainingSummary">关闭结果</button>
          <button class="training-summary-sheet__button training-summary-sheet__button--primary" @tap="restartTrainingFromSummary">再来一轮</button>
        </view>
      </view>
    </view>
  </view>
</template>

<style scoped lang="scss">
@import './index.scss';
</style>
