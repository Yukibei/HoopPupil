import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { resolveErrorMessage } from '../../../../utils/format'
import { writeDiagnosticLog } from '../../../../utils/app/diagnosticLog'
import { lockAppLandscape, lockAppPortrait } from '../../../../utils/app/orientation'
import {
  buildLiveTrainingSnapshot,
  createLiveTrainingRuntime,
  getCurrentLiveTrainingTarget,
  getLiveTrainingMetricDefs,
  getLiveTrainingModeMeta,
  LIVE_TRAINING_MODES,
  modeRequiresRemoteShot,
  modeUsesBallTracking,
  modeUsesShotTracking,
  type LiveTrainingDecoratedTarget,
  type LiveTrainingModeKey,
  type LiveTrainingTarget,
  type TrainingBox,
  type TrainingPoint
} from './liveTrainingModes'
import {
  formatTrainingRecordTime,
  getRecentLiveTrainingRecord,
  saveRecentLiveTrainingRecord,
  type LiveTrainingShotRecordItem
} from './liveTrainingStorage'
import { calcFreeThrowScore, calcSpotShootingScore } from './liveTrainingShotScoring'
import { applyBridgeDebugEvent, type BridgeDebugEventPayload } from './liveTrainingBridgeDebug'
import { renderTrainingOverlay, resetTrainingOverlayState } from './trainingCanvas'
import { buildKeypoints, buildKeypointMap, getPoseLandmarker, resetPoseDetectionState, type KeypointMap, type NormalizedKeypoint } from './trainingPoseDetection'
import { createAppRemotePoseScheduler } from './createAppRemotePoseScheduler'
import { createRemoteBallTracking, resolveFreshBallTracking, type BallTrackingSnapshot } from './useRemoteBallTracking'
import {
  applyTrainingFrame,
  applyShotEvent,
  createLiveTrainingUiState,
  decorateTrainingTargets,
  getDefaultTrainingCoachLabel,
  getInitialTrainingState,
  getLiveTrainingTargetHitDistance,
  getModeBallLabel,
  syncTrainingModeState
} from './liveTrainingOrchestrator'
import {
  getBallBoxCenter,
  mirrorTrainingBoxX,
  resolveBallTargetOverlap
} from './ballBoxGeometry'
import { filterBallCandidate } from './ballCandidateFilter'
import { createShotReleaseDetector, resolveShootingSignal } from './shotReleaseDetector'
import { getRuntimePlatformLabel, resolveRuntimePlatform, supportsLivePoseTraining } from '../../../../utils/platform'
import {
  getAppLivePusherDisabledReason,
  isAppLivePusherFrameSourceSupported,
  isBrowserFrameSourceSupported,
  resolveTrainingFrameSource,
  type TrainingFrameSource,
  type TrainingFrameSourceKind
} from './useTrainingFrameSource'
import type { TrainingSnapshotLatencyMeta } from './trainingFrameSource.shared'

const MAIN_TRAINING_LIVE_PUSHER_ID = 'main-training-live-pusher'

const LIVE_TRAIN_LOG_PREFIX = '[LIVE-TRAIN]'
// 由交接单定下的真机诊断通道。打开后所有关键节点都会以统一前缀打到控制台，
// USB 连机时直接在 HBuilderX console 过滤即可。默认 true，发布前可在这里关掉。
const LIVE_TRAIN_DEBUG = true
const liveTrainLogCounters: Record<string, number> = {}
const LATENCY_SUMMARY_INTERVAL = 30
const logLiveTrain = (tag: string, payload?: unknown) => {
  if (!LIVE_TRAIN_DEBUG) return
  writeDiagnosticLog(LIVE_TRAIN_LOG_PREFIX, tag, payload)
}
const logLiveTrainThrottled = (tag: string, interval: number, payload?: unknown) => {
  if (!LIVE_TRAIN_DEBUG) return
  const count = (liveTrainLogCounters[tag] || 0) + 1
  liveTrainLogCounters[tag] = count
  if (count === 1 || count % Math.max(1, interval) === 0) {
    logLiveTrain(`${tag}#${count}`, payload)
  }
}

interface LiveTrainingLatencySample {
  frameId: number
  snapshotRequestMs: number
  imageLoadMs: number
  detectMs: number
  bridgeMs: number
  overlayMs: number
}

const shouldLogLatencyFrame = (frameId: number, interval = LATENCY_SUMMARY_INTERVAL) => {
  const id = Number(frameId || 0)
  return Number.isFinite(id) && id > 0 && (id <= 3 || id % interval === 0)
}

const toLatencyStat = (values: number[]) => {
  const sorted = values
    .filter((value) => Number.isFinite(value) && value >= 0)
    .slice()
    .sort((a, b) => a - b)
  if (!sorted.length) {
    return { avg: 0, p95: 0 }
  }
  const avg = sorted.reduce((sum, value) => sum + value, 0) / sorted.length
  const p95Index = Math.min(sorted.length - 1, Math.ceil(sorted.length * 0.95) - 1)
  return {
    avg: Number(avg.toFixed(1)),
    p95: Number(sorted[p95Index].toFixed(1))
  }
}

const createLatencySummaryReporter = () => {
  const samples: LiveTrainingLatencySample[] = []
  return (sample: LiveTrainingLatencySample) => {
    samples.push(sample)
    if (samples.length % LATENCY_SUMMARY_INTERVAL !== 0) {
      return
    }
    const batch = samples.slice(-LATENCY_SUMMARY_INTERVAL)
    const snapshotRequest = toLatencyStat(batch.map((item) => item.snapshotRequestMs))
    const imageLoad = toLatencyStat(batch.map((item) => item.imageLoadMs))
    const detect = toLatencyStat(batch.map((item) => item.detectMs))
    const bridge = toLatencyStat(batch.map((item) => item.bridgeMs))
    const overlay = toLatencyStat(batch.map((item) => item.overlayMs))
    console.log('[LATENCY] summary', {
      count: samples.length,
      batchCount: batch.length,
      frameIdFrom: batch[0]?.frameId || 0,
      frameIdTo: batch[batch.length - 1]?.frameId || 0,
      avg: {
        t1_t0: snapshotRequest.avg,
        t2_t1: imageLoad.avg,
        t3_t2: detect.avg,
        t4_t3: bridge.avg,
        t5_t4: overlay.avg
      },
      p95: {
        t1_t0: snapshotRequest.p95,
        t2_t1: imageLoad.p95,
        t3_t2: detect.p95,
        t4_t3: bridge.p95,
        t5_t4: overlay.p95
      }
    })
  }
}

const isElementNode = (value: unknown): value is Element =>
  typeof Element !== 'undefined' && value instanceof Element

const formatPercent = (value: number) => `${Math.max(0, Math.min(100, Math.round(value)))}%`
const getNowMs = () => (typeof performance === 'undefined' ? Date.now() : performance.now())
const APP_SHOOTING_RELAXED_KEYPOINT_NAMES = [
  'left_shoulder',
  'right_shoulder',
  'left_elbow',
  'right_elbow',
  'left_wrist',
  'right_wrist'
]
const APP_DRIBBLE_RELAXED_KEYPOINT_NAMES = [
  'left_wrist',
  'right_wrist',
  'left_index',
  'right_index',
  'left_thumb',
  'right_thumb'
]
const APP_BRIDGE_DETECTOR_BOOTSTRAP_GUARD_MS = 1800
const APP_BRIDGE_BALL_MIN_CONFIDENCE = 0.20
const APP_BRIDGE_BALL_CLEAR_MS = 1400
const APP_BRIDGE_OVERLAY_PREDICT_BASE_MS = 60
const APP_BRIDGE_OVERLAY_PREDICT_AGE_WEIGHT = 0.45
// 预测窗口上限收敛到 220ms，避免旧帧在高 frameAge 下被过度前推导致骨架脱离人体。
const APP_BRIDGE_OVERLAY_MAX_PREDICT_MS = 220
const APP_BRIDGE_OVERLAY_MIN_MOVE_DISTANCE = 0.006
const APP_BRIDGE_OVERLAY_MAX_STEP = 0.085
// 0.13 是上一轮的值，0.10 试图收敛"快移飘出去再贴回"，但会让画面跟不上手感卡。
// 结论同 STILL_SMOOTHING：纯 JS predict 调参已触顶，回到 0.13 维持原手感，
// 真正解法走 native 路径（NATIVE_CAMERA_DEFAULT_ENABLED 开关）。
const APP_BRIDGE_OVERLAY_FAST_MAX_STEP = 0.13
const APP_BRIDGE_OVERLAY_FAST_SPEED = 0.00022
const APP_BRIDGE_OVERLAY_MIN_SAMPLE_MS = 40
const APP_BRIDGE_OVERLAY_MAX_SAMPLE_MS = 350
const APP_BRIDGE_OVERLAY_MIN_CONFIDENCE = 0.22
const APP_BRIDGE_FLICKER_HOLD_MS = 180
const APP_BRIDGE_FLICKER_MIN_KEYPOINTS = 8
const APP_BRIDGE_FLICKER_MIN_CONFIDENCE = 0.24
const APP_BRIDGE_FLICKER_REUSE_MAX_DISTANCE = 0.028
const APP_BRIDGE_FLICKER_MIN_MOVING_CONFIDENCE = 0.1
const APP_BRIDGE_FLICKER_SUMMARY_MS = 30_000
const ORDERED_TARGET_HIT_COOLDOWN_MS = 520
const ORDERED_TARGET_TIMEOUT_GRACE_MS = 180
const TARGET_GATE_LOG_INTERVAL = 15
const TARGET_TIMER_LOG_INTERVAL = 30
const clampUnit = (value: number) => Math.max(0, Math.min(1, Number(value || 0)))
const clampRange = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value))

type TargetScoringProjection = 'raw' | 'mirrored'

interface TargetScoringDistance {
  distance: number
  rawDistance: number
  mirroredDistance: number
  projection: TargetScoringProjection
  scoringTarget: TrainingPoint
  scoringBallBox: TrainingBox | null
  overlapHit: boolean
  ballCoverage: number
  targetCoverage: number
}

const createMirroredPoint = (point: TrainingPoint): TrainingPoint => ({
  x: clampUnit(1 - point.x),
  y: clampUnit(point.y)
})

const shouldEvaluateMirroredTarget = (mode: LiveTrainingModeKey) =>
  mode === 'crossover_drill'

const resolveTargetScoringDistance = (
  mode: LiveTrainingModeKey,
  trackingPoint: TrainingPoint,
  ballBox: TrainingBox | null,
  target: TrainingPoint,
  useMirroredTarget: boolean
): TargetScoringDistance => {
  const rawDistance = Math.hypot(trackingPoint.x - target.x, trackingPoint.y - target.y)
  const mirroredTarget = createMirroredPoint(target)
  const mirroredDistance = Math.hypot(trackingPoint.x - mirroredTarget.x, trackingPoint.y - mirroredTarget.y)
  const useMirrored = useMirroredTarget && shouldEvaluateMirroredTarget(mode) && mirroredDistance < rawDistance
  const scoringTarget = useMirrored ? mirroredTarget : target
  const scoringBallBox = useMirrored && ballBox ? mirrorTrainingBoxX(ballBox) : ballBox
  const overlap = mode === 'dribble_touch'
    ? resolveBallTargetOverlap(scoringBallBox, scoringTarget, { radius: getLiveTrainingTargetHitDistance(mode) })
    : { hit: false, ballCoverage: 0, targetCoverage: 0 }
  return {
    distance: useMirrored ? mirroredDistance : rawDistance,
    rawDistance,
    mirroredDistance,
    projection: useMirrored ? 'mirrored' : 'raw',
    scoringTarget,
    scoringBallBox,
    overlapHit: overlap.hit,
    ballCoverage: overlap.ballCoverage,
    targetCoverage: overlap.targetCoverage
  }
}

const getActiveDecoratedTarget = (
  targets: LiveTrainingDecoratedTarget[],
  fallback: LiveTrainingTarget | null
) => targets.find((target) => target.status === 'active') || fallback

const isValidKeypoint = (point: NormalizedKeypoint | undefined): point is NormalizedKeypoint =>
  !!point && Number.isFinite(point.x) && Number.isFinite(point.y)

const cloneNormalizedKeypoints = (keypoints: NormalizedKeypoint[]) =>
  keypoints.map((item) => ({ ...item }))

const countVisibleKeypoints = (keypoints: NormalizedKeypoint[], minConfidence = APP_BRIDGE_FLICKER_MIN_CONFIDENCE) =>
  keypoints.filter((item) => item.confidence >= minConfidence).length

const averageKeypointConfidence = (keypoints: NormalizedKeypoint[]) =>
  keypoints.length ? keypoints.reduce((sum, item) => sum + item.confidence, 0) / keypoints.length : 0

const resolveBridgeOverlayFrameAt = (
  payload: { t0?: number; t1?: number; t2?: number; t3?: number; ts?: number },
  fallback: number
) => {
  const candidates = [payload.t0, payload.t1, payload.t2, payload.t3, payload.ts]
  const resolved = candidates.find((item) => Number.isFinite(Number(item || 0)) && Number(item || 0) > 0)
  return Number(resolved || fallback)
}

const predictBridgeOverlayKeypoints = (
  currentKeypoints: NormalizedKeypoint[],
  previousKeypoints: NormalizedKeypoint[],
  currentFrameAt: number,
  previousFrameAt: number,
  serviceT4: number
) => {
  const frameAgeMs = Math.max(0, serviceT4 - currentFrameAt)
  const predictMs = clampRange(
    frameAgeMs * APP_BRIDGE_OVERLAY_PREDICT_AGE_WEIGHT + APP_BRIDGE_OVERLAY_PREDICT_BASE_MS,
    0,
    APP_BRIDGE_OVERLAY_MAX_PREDICT_MS
  )
  const sampleMs = currentFrameAt - previousFrameAt

  if (
    !currentKeypoints.length
    || !previousKeypoints.length
    || sampleMs < APP_BRIDGE_OVERLAY_MIN_SAMPLE_MS
    || sampleMs > APP_BRIDGE_OVERLAY_MAX_SAMPLE_MS
    || predictMs <= 0
  ) {
    return { keypoints: currentKeypoints, frameAgeMs, predictMs, predictedCount: 0 }
  }

  const previousByName = new Map(previousKeypoints.map((point) => [point.name, point]))
  let predictedCount = 0
  const keypoints = currentKeypoints.map((point) => {
    const previous = previousByName.get(point.name)
    if (
      !isValidKeypoint(point)
      || !isValidKeypoint(previous)
      || point.confidence < APP_BRIDGE_OVERLAY_MIN_CONFIDENCE
      || previous.confidence < APP_BRIDGE_OVERLAY_MIN_CONFIDENCE
    ) {
      return point
    }

    const vx = (point.x - previous.x) / sampleMs
    const vy = (point.y - previous.y) / sampleMs
    const moveDistance = Math.hypot(point.x - previous.x, point.y - previous.y)
    if (moveDistance < APP_BRIDGE_OVERLAY_MIN_MOVE_DISTANCE) {
      return point
    }
    const speed = Math.hypot(vx, vy)
    const maxStep = speed >= APP_BRIDGE_OVERLAY_FAST_SPEED ? APP_BRIDGE_OVERLAY_FAST_MAX_STEP : APP_BRIDGE_OVERLAY_MAX_STEP
    const dx = clampRange(vx * predictMs, -maxStep, maxStep)
    const dy = clampRange(vy * predictMs, -maxStep, maxStep)
    if (dx === 0 && dy === 0) {
      return point
    }

    predictedCount += 1
    return {
      ...point,
      x: clampUnit(point.x + dx),
      y: clampUnit(point.y + dy)
    }
  })

  return { keypoints, frameAgeMs, predictMs, predictedCount }
}

const createBoxAroundPoint = (
  point: TrainingPoint,
  width: number,
  height: number,
  yOffset = 0
): TrainingBox => {
  const w = clampRange(width, 0.01, 1)
  const h = clampRange(height, 0.01, 1)
  return {
    x: clampRange(point.x - w / 2, 0, 1 - w),
    y: clampRange(point.y + yOffset - h / 2, 0, 1 - h),
    w,
    h
  }
}

const resolveControlWristPoint = (keypointMap: KeypointMap, ballPoint: TrainingPoint | null) => {
  const wrists = [keypointMap.left_wrist, keypointMap.right_wrist].filter((point): point is NormalizedKeypoint => Boolean(point))
  if (!wrists.length) {
    return null
  }
  if (ballPoint) {
    return wrists
      .slice()
      .sort((a, b) => Math.hypot(a.x - ballPoint.x, a.y - ballPoint.y) - Math.hypot(b.x - ballPoint.x, b.y - ballPoint.y))[0]
  }
  return wrists.slice().sort((a, b) => b.y - a.y)[0]
}

const resolveDribbleControlFallback = (
  keypointMap: KeypointMap,
  ball: BallTrackingSnapshot,
  _now: number
) => {
  const controlWrist = resolveControlWristPoint(keypointMap, ball.point)
  const handBox = controlWrist ? createBoxAroundPoint(controlWrist, 0.09, 0.11) : null
  if (ball.point) {
    return { ball, handBox }
  }
  if (!controlWrist) {
    return { ball, handBox }
  }

  return {
    ball: {
      point: null,
      box: null,
      receivedAt: ball.receivedAt,
      wristFallback: true
    },
    handBox
  }
}

const formatTrackingStatus = (isOnline: boolean, ballDetected: boolean) => {
  if (isOnline && ballDetected) {
    return '已锁定'
  }

  if (isOnline) {
    return '待入镜'
  }

  return '骨架跟随'
}

const supportsLiveTrainingEntry = supportsLivePoseTraining()

const resolveLiveCameraSupport = () => {
  if (!supportsLiveTrainingEntry) {
    return false
  }
  // App-Plus 下 requestAnimationFrame 是 plus 基座后挂注入，setup/mount/show
  // 时序点上可能暂时为 undefined。但真正需要 rAF 的地方只有主循环 stepTrainingLoop，
  // 那时 plus 已就绪。"支持摄像头"这步不能被时序假象卡死，直接按平台放行。
  if (resolveRuntimePlatform() === 'app-plus') {
    return isAppLivePusherFrameSourceSupported()
  }
  if (typeof requestAnimationFrame === 'undefined') {
    return false
  }
  return isBrowserFrameSourceSupported()
}

export const useLivePoseTrainingPage = () => {
  const isAppPlusRuntime = resolveRuntimePlatform() === 'app-plus'
  const selectedMode = ref<LiveTrainingModeKey>('dribble_touch')
  const videoHostRef = shallowRef<unknown>(null)
  const overlayCanvasRef = shallowRef<unknown>(null)
  const supportsLiveCamera = ref(resolveLiveCameraSupport())
  const runtimePlatformLabel = getRuntimePlatformLabel()
  const isStarting = ref(false)
  const isRunning = ref(false)
  const isExpanded = ref(false)
  const startPromptVisible = ref(false)
  const errorMessage = ref('')
  const phaseLabel = ref('待开始')
  const coachLabel = ref(getDefaultTrainingCoachLabel())
  const targetHint = ref(getLiveTrainingModeMeta(selectedMode.value).targetHint)
  const targetCursor = ref(0)
  const activeTargetId = ref<number | null>(getCurrentLiveTrainingTarget(selectedMode.value, 0)?.id || null)
  const ballServiceStatus = ref<'idle' | 'connecting' | 'online' | 'offline'>('idle')
  const cameraReady = ref(false)
  const poseDetected = ref(false)
  const ballDetected = ref(false)
  const fps = ref(0)
  const poseDebugMessage = ref('等待姿态模型')
  const score = ref(0)
  const accuracy = ref(0)
  const reps = ref(0)
  const bestStreak = ref(0)
  const streak = ref(0)
  const elapsedSeconds = ref(0)
  const shotAttempts = ref(0)
  const shotsMade = ref(0)
  const shotPercentage = ref(0)
  const recentRecord = ref(getRecentLiveTrainingRecord(selectedMode.value))
  const trainingState = ref(getInitialTrainingState(selectedMode.value))
  const currentKeypoints = ref<NormalizedKeypoint[]>([])
  const currentBallBox = ref<TrainingBox | null>(null)
  const currentHandBox = ref<TrainingBox | null>(null)
  const currentTrackingPoint = ref<TrainingPoint | null>(null)
  const shotScoreBreakdown = ref<Record<string, number> | null>(null)
  const courtShots = ref<LiveTrainingShotRecordItem[]>([])
  const hadEffectiveTraining = ref(false)
  const liveMomentum = ref<null | {
    title: string
    value: string
    tone: 'hit' | 'streak' | 'phase'
  }>(null)
  const trainingSummary = ref<null | {
    mode: LiveTrainingModeKey
    modeLabel: string
    score: number
    durationSec: number
    accuracy: number
    reps: number
    bestStreak: number
    shotAttempts: number
    shotsMade: number
    shotPercentage: number
    coachLabel: string
    phaseLabel: string
    scoreBreakdown: Record<string, number> | null
  }>(null)

  // App-Plus 下 live-pusher 的 snapshot 只能在 View 线程（AppPoseRenderBridge
  // 的 renderjs 模块）解码绘制；这里持有一个 Service 侧的 ref 作为管道。
  // 注意：真机上 tempImagePath 可能复用同一个文件路径，所以不能只靠 path 字符串
  // 触发桥接，还要额外带一个单调递增版本号告诉 renderjs“这是新帧”。
  const currentSnapshotPath = ref('')
  const currentSnapshotVersion = ref(0)
  const currentSnapshotTimestamp = ref(0)
  const currentSnapshotLatency = ref<TrainingSnapshotLatencyMeta | null>(null)
  const latencyCompletedFrameId = ref(0)
  const recordLatencySummary = createLatencySummaryReporter()
  let lastLatencyCompletedFrameId = 0
  const bridgeReady = ref(false)
  const bridgeLastError = ref('')
  const bridgeFrameCount = ref(0)
  const nativeLivePusherRef = shallowRef<unknown>(null)
  // Phase 2：MediaPipe detector 在 View 线程（AppPoseRenderBridge renderjs）
  // 异步加载。detector 加载好 + 每帧识别结果都通过 $emit 回传到 Service 层。
  // 这里只做可观测性与透传：先让真机日志能看到链路通没通，
  // Phase 3 再用 bridgeLatestPose 驱动 stepTrainingLoop 的 App 分支。
  const bridgePoseDetectorReady = ref(false)
  const bridgePoseDelegate = ref<'GPU' | 'CPU' | ''>('')
  const bridgePoseResultCount = ref(0)
  const bridgeLatestPose = ref<null | {
    keypointCount: number
    visibleKeypointCount: number
    averageConfidence: number
    fps: number
    frameWidth: number
    frameHeight: number
    ts: number
  }>(null)
  const bridgeStagePosePayload = ref<null | {
    keypoints: NormalizedKeypoint[]
    frameWidth: number
    frameHeight: number
    frameId?: number
    t0?: number
    t1?: number
    t2?: number
    t3?: number
    t4?: number
    ts: number
  }>(null)
  const bridgeLatestFrameSize = ref({
    width: 0,
    height: 0
  })
  const bridgeOverlayPoseJson = ref('')
  // nvue 预览已补回受控 snapshot 回传，重新启用本地 bridge detector 闭合 App 训练链路。
  const bridgeInternalDetectorEnabled = true
  const bridgeDebugLastTag = ref('')
  const bridgeDebugLastMethod = ref('')
  const bridgeDebugLastUrl = ref('')
  const bridgeDebugCandidateCount = ref(0)
  const bridgeDebugFetchOk = ref(false)
  const bridgeDebugFetchLabel = ref('')
  const bridgeDebugFetchBytes = ref(0)
  const bridgeDebugLastFailure = ref('')
  const bridgeDebugLastPayloadPreview = ref('')
  const bridgeDebugLastUpdatedAt = ref(0)
  const bridgeDebugState = {
    lastTag: bridgeDebugLastTag,
    lastMethod: bridgeDebugLastMethod,
    lastUrl: bridgeDebugLastUrl,
    candidateCount: bridgeDebugCandidateCount,
    fetchOk: bridgeDebugFetchOk,
    fetchLabel: bridgeDebugFetchLabel,
    fetchBytes: bridgeDebugFetchBytes,
    lastFailure: bridgeDebugLastFailure,
    lastPayloadPreview: bridgeDebugLastPayloadPreview,
    lastUpdatedAt: bridgeDebugLastUpdatedAt
  }
  let lastBridgeOverlayRawKeypoints: NormalizedKeypoint[] = []
  let lastBridgeOverlayRawAt = 0
  let lastBridgeFlickerSafeKeypoints: NormalizedKeypoint[] = []
  let lastBridgeFlickerSafeAt = 0
  let bridgeOverlayPredictLogCount = 0
  let bridgeFlickerWindowStartedAt = 0
  let bridgeFlickerTotalFrames = 0
  let bridgeFlickerReuseFrames = 0
  let bridgeFlickerClearFrames = 0
  let bridgeLowConfidenceReuseLogCount = 0
  const resetBridgeOverlayPredictionState = () => {
    lastBridgeOverlayRawKeypoints = []
    lastBridgeOverlayRawAt = 0
    lastBridgeFlickerSafeKeypoints = []
    lastBridgeFlickerSafeAt = 0
    bridgeOverlayPredictLogCount = 0
    bridgeFlickerWindowStartedAt = 0
    bridgeFlickerTotalFrames = 0
    bridgeFlickerReuseFrames = 0
    bridgeFlickerClearFrames = 0
    bridgeLowConfidenceReuseLogCount = 0
  }
  const recordBridgeFlickerFrame = (kind: 'normal' | 'reuse' | 'clear', now: number) => {
    if (!bridgeFlickerWindowStartedAt) bridgeFlickerWindowStartedAt = now
    bridgeFlickerTotalFrames += 1
    if (kind === 'reuse') bridgeFlickerReuseFrames += 1
    if (kind === 'clear') bridgeFlickerClearFrames += 1
    if (now - bridgeFlickerWindowStartedAt < APP_BRIDGE_FLICKER_SUMMARY_MS) return
    console.log('[FLICKER] summary', {
      source: 'service-overlay',
      totalFrames: bridgeFlickerTotalFrames,
      reuseFrames: bridgeFlickerReuseFrames,
      clearFrames: bridgeFlickerClearFrames,
      reuseRatio: bridgeFlickerTotalFrames
        ? Number((bridgeFlickerReuseFrames / bridgeFlickerTotalFrames).toFixed(3))
        : 0
    })
    bridgeFlickerWindowStartedAt = now
    bridgeFlickerTotalFrames = 0
    bridgeFlickerReuseFrames = 0
    bridgeFlickerClearFrames = 0
  }
  const mergeBridgeLowConfidenceKeypoints = (keypoints: NormalizedKeypoint[]) => {
    if (!lastBridgeFlickerSafeKeypoints.length) return keypoints
    const previousMap = new Map(lastBridgeFlickerSafeKeypoints.map((item) => [item.name, item]))
    let reusedCount = 0
    const merged = keypoints.map((item) => {
      const previous = previousMap.get(item.name)
      if (!previous || item.confidence >= APP_BRIDGE_FLICKER_MIN_CONFIDENCE) return item
      const moveDistance = Math.hypot(item.x - previous.x, item.y - previous.y)
      const shouldReuse = item.confidence < APP_BRIDGE_FLICKER_MIN_MOVING_CONFIDENCE
        || moveDistance <= APP_BRIDGE_FLICKER_REUSE_MAX_DISTANCE
      if (!shouldReuse) return item
      reusedCount += 1
      return {
        ...previous,
        confidence: Math.max(item.confidence, previous.confidence * 0.94)
      }
    })
    if (reusedCount > 0) {
      bridgeLowConfidenceReuseLogCount += 1
      if (bridgeLowConfidenceReuseLogCount <= 3 || bridgeLowConfidenceReuseLogCount % 30 === 0) {
        console.log('[FLICKER] reuse-low-confidence-keypoints', {
          source: 'service-overlay',
          reason: 'single-keypoint-low-confidence',
          reusedCount
        })
      }
    }
    return merged
  }
  const resolveBridgeFlickerSafeKeypoints = (
    keypoints: NormalizedKeypoint[],
    now: number
  ) => {
    const visibleCount = countVisibleKeypoints(keypoints)
    const rejectReason = keypoints.length < APP_BRIDGE_FLICKER_MIN_KEYPOINTS
      ? 'keypoint-count-low'
      : visibleCount < APP_BRIDGE_FLICKER_MIN_KEYPOINTS
      ? 'visible-keypoint-count-low'
      : averageKeypointConfidence(keypoints) < APP_BRIDGE_FLICKER_MIN_CONFIDENCE
      ? 'average-confidence-low'
      : ''
    if (rejectReason) {
      const ageMs = lastBridgeFlickerSafeAt > 0 ? now - lastBridgeFlickerSafeAt : Number.POSITIVE_INFINITY
      if (lastBridgeFlickerSafeKeypoints.length && ageMs <= APP_BRIDGE_FLICKER_HOLD_MS) {
        recordBridgeFlickerFrame('reuse', now)
        console.log('[FLICKER] reuse-last-keypoints', {
          source: 'service-overlay',
          reason: rejectReason,
          ageMs: Math.max(0, Math.round(ageMs)),
          visibleKeypointCount: visibleCount,
          keypointCount: keypoints.length
        })
        return cloneNormalizedKeypoints(lastBridgeFlickerSafeKeypoints)
      }
      recordBridgeFlickerFrame('clear', now)
      lastBridgeFlickerSafeKeypoints = []
      lastBridgeFlickerSafeAt = 0
      return []
    }
    const safeKeypoints = mergeBridgeLowConfidenceKeypoints(keypoints)
    lastBridgeFlickerSafeKeypoints = cloneNormalizedKeypoints(safeKeypoints)
    lastBridgeFlickerSafeAt = now
    recordBridgeFlickerFrame('normal', now)
    return safeKeypoints
  }
  const isAppPoseOnlyMode = (mode: LiveTrainingModeKey) => !modeUsesBallTracking(mode) && !modeUsesShotTracking(mode)
  const ENABLE_NATIVE_BALL_DETECTION = true
  const isAppModeEnabled = (mode: LiveTrainingModeKey) => {
    if (!isAppPlusRuntime) return true
    if (ENABLE_NATIVE_BALL_DETECTION) return true
    return isAppPoseOnlyMode(mode)
  }
  // App 主舞台已经启用 renderjs 本地 detector。
  // 远端姿态接口当前长期返回 17 个占位点，而且会额外触发 4K snapshot 压缩/上传，
  // 真机上会直接拖慢第二帧 snapshot，导致舞台停在首帧静态图。
  // 因此先彻底关闭 App 端远端姿态链路，只保留本地 bridge detector。
  const shouldUseAppRemotePose = (_mode: LiveTrainingModeKey) => false
  const appRemotePoseScheduler = createAppRemotePoseScheduler({
    isAppPlusRuntime,
    getIsStarting: () => isStarting.value,
    getIsRunning: () => isRunning.value,
    getSelectedMode: () => selectedMode.value,
    shouldScheduleMode: shouldUseAppRemotePose,
    getBridgeDetectorReady: () => bridgePoseDetectorReady.value,
    setPoseDebugMessage: (value) => {
      poseDebugMessage.value = value
    },
    setBridgeLastError: (value) => {
      bridgeLastError.value = value
    },
    setBridgeOverlayPoseJson: (value) => {
      bridgeOverlayPoseJson.value = value
    },
    resetBridgeDetectorState: () => {
      bridgePoseDetectorReady.value = false
      bridgePoseDelegate.value = ''
      bridgeStagePosePayload.value = null
      resetBridgeOverlayPredictionState()
    },
    handlePoseDetectorReady: (payload) => {
      handlePoseDetectorReady(payload)
    },
    handlePoseResult: (payload) => {
      handlePoseResult('stage', payload)
    },
    log: logLiveTrain
  })

  const frameSource: TrainingFrameSource = resolveTrainingFrameSource({
    hostRef: videoHostRef,
    hostSelector: '.training-stage-card__media-layer',
    appLivePusherComponentId: MAIN_TRAINING_LIVE_PUSHER_ID,
    appLivePusherRef: nativeLivePusherRef,
    getAppNvueShellPayload: () => ({
      modeKey: selectedMode.value,
      modeLabel: selectedModeMeta.value.shortLabel || selectedModeMeta.value.label,
      targetHint: selectedModeMeta.value.targetHint.replace('目标：', ''),
      targets: selectedModeMeta.value.targets.map((target) => ({
        id: target.id,
        x: target.x,
        y: target.y,
        label: target.label
      }))
    }),
    getIsExpanded: () => isExpanded.value,
    onSetExpanded: (expanded) => {
      if ((isRunning.value || isStarting.value) && isExpanded.value !== expanded) {
        isExpanded.value = expanded
      }
    },
    onClosed: (detail) => {
      logLiveTrain('frameSource:closed', {
        detail,
        activeFrameSourceKind,
        isRunning: isRunning.value,
        isStarting: isStarting.value
      })
      if (isRunning.value || isStarting.value) {
        stopTraining({ silent: true })
      }
    },
    onSnapshotPath: (tempImagePath, timestampMs, latency) => {
      if (!tempImagePath) return
      const nextSnapshotVersion = currentSnapshotVersion.value + 1
      currentSnapshotLatency.value = latency || null
      if (latency?.frameId) {
        console.log('[LATENCY] service:snapshot-path-received', {
          frameId: latency.frameId,
          dt: Math.max(0, Number(latency.t1 || timestampMs) - Number(latency.t0 || 0)),
          source: latency.source || '',
          snapshotVersion: nextSnapshotVersion
        })
      }
      if (nextSnapshotVersion === 1 || nextSnapshotVersion % 30 === 0) {
        logLiveTrain(`bridge:snapshotPath#${nextSnapshotVersion}`, {
          path: tempImagePath,
          timestampMs,
          frameId: latency?.frameId || 0,
          phase: 'received'
        })
      }
      currentSnapshotPath.value = tempImagePath
      currentSnapshotVersion.value = nextSnapshotVersion
      currentSnapshotTimestamp.value = timestampMs
    },
    beforeRequestSnapshot: () => {
      if (
        isAppPlusRuntime
        && bridgeInternalDetectorEnabled
        && currentSnapshotVersion.value <= 1
        && !bridgePoseDetectorReady.value
      ) {
        const elapsedMs = currentSnapshotTimestamp.value > 0
          ? Math.max(0, Date.now() - currentSnapshotTimestamp.value)
          : 0
        const hasDetectorFailure = String(bridgeLastError.value || '').startsWith('detector:')
        if (!hasDetectorFailure && elapsedMs < APP_BRIDGE_DETECTOR_BOOTSTRAP_GUARD_MS) {
          logLiveTrainThrottled('bridge:snapshot:waitDetectorReady', 20, {
            elapsedMs,
            snapshotVersion: currentSnapshotVersion.value,
            bridgeReady: bridgeReady.value,
            bridgePoseDetectorReady: bridgePoseDetectorReady.value
          })
          return false
        }
      }
      return appRemotePoseScheduler.beforeRequestSnapshot()
    }
  })
  const activeFrameSourceKind: TrainingFrameSourceKind = frameSource.kind
  const nativePreviewComponentId = frameSource.nativePreviewComponentId || ''
  const cameraFacing = frameSource.cameraFacing
  const previewMirrored = frameSource.previewMirrored
  const snapshotMirrored = frameSource.snapshotMirrored
  const overlayMirrorX = frameSource.overlayMirrorX
  const isMirrored = frameSource.isMirrored

  let poseLandmarker: any = null
  let animationId = 0
  let lastFrameAt = 0
  let processedFrameCount = 0
  let startedAt = 0
  let ballSnapshot: BallTrackingSnapshot | null = null
  let ballSnapshotSource: 'remote' | 'bridge' | null = null
  let runtime = createLiveTrainingRuntime()
  let shotDetector = createShotReleaseDetector()
  let shotEventSeq = 0
  let trainingSessionId = 0
  let bridgeBallResultCount = 0
  let bridgeLastBallAt = 0
  let bridgeBallMissCount = 0
  let bridgeBallRejectedCount = 0
  let bridgeBallAcceptedStreak = 0
  let lastBridgeBallRejectedReason = ''
  let lastOrderedTargetHit: {
    targetId: number
    at: number
  } | null = null
  let targetGateLogCount = 0
  let targetTimerLogCount = 0
  const liveCameraSupportTimers: ReturnType<typeof setTimeout>[] = []
  const getAppUnsupportedModeMessage = (mode: LiveTrainingModeKey) => {
    if (modeUsesBallTracking(mode)) {
      return '球检测临时不可用，请先使用纯骨架模式训练。'
    }
    const modeMeta = getLiveTrainingModeMeta(mode)
    return `App 端当前先开放投篮动作、防守滑步和运球触点，${modeMeta.label} 还在调试。`
  }

  const clearLiveCameraSupportTimers = () => {
    while (liveCameraSupportTimers.length) {
      const timer = liveCameraSupportTimers.pop()
      if (timer) {
        clearTimeout(timer)
      }
    }
  }

  const refreshLiveCameraSupport = () => {
    supportsLiveCamera.value = resolveLiveCameraSupport()
    return supportsLiveCamera.value
  }

  const scheduleLiveCameraSupportRefresh = () => {
    refreshLiveCameraSupport()
    clearLiveCameraSupportTimers()
    ;[120, 600].forEach((delay) => {
      liveCameraSupportTimers.push(setTimeout(() => {
        refreshLiveCameraSupport()
      }, delay))
    })
  }

  const resolveTagElement = <T extends Element>(value: unknown, tag: 'video' | 'canvas') => {
    const source = value && typeof value === 'object' && '$el' in (value as Record<string, unknown>) ? (value as { $el?: unknown }).$el : value
    if (!isElementNode(source)) return null
    return (source.tagName?.toLowerCase() === tag ? source : source.querySelector(tag)) as T | null
  }

  const ballTracker = createRemoteBallTracking({
    onResult(snapshot) {
      ballSnapshot = snapshot
      ballSnapshotSource = 'remote'
    },
    onError(message) {
      ballDetected.value = false
      if (modeUsesBallTracking(selectedMode.value)) {
        coachLabel.value = message
      }
    },
    onStatusChange(status) {
      ballServiceStatus.value = status
    }
  })

  const selectedModeMeta = computed(() => getLiveTrainingModeMeta(selectedMode.value))
  const trainingTargets = computed(() => decorateTrainingTargets(selectedMode.value, trainingState.value))
  const selectedModeTarget = computed(() => (activeTargetId.value
    ? getActiveDecoratedTarget(trainingTargets.value, getCurrentLiveTrainingTarget(selectedMode.value, targetCursor.value))
    : null))
  const targetDurationMs = computed(() => trainingState.value.targetDurationMs || 0)
  const targetTimeLeftMs = computed(() => {
    const value = Number(trainingState.value.targetTimeLeftMs)
    return Number.isFinite(value) ? Math.max(0, value) : targetDurationMs.value
  })
  const targetProgressRatio = computed(() => {
    const duration = targetDurationMs.value
    if (duration <= 0) return 0
    return Math.max(0, Math.min(1, targetTimeLeftMs.value / duration))
  })
  const challengeDurationMs = computed(() => trainingState.value.challengeDurationMs || 0)
  const challengeTimeLeftMs = computed(() => {
    const value = Number(trainingState.value.challengeTimeLeftMs)
    return Number.isFinite(value) ? Math.max(0, value) : challengeDurationMs.value
  })
  const challengeProgressRatio = computed(() => {
    const duration = challengeDurationMs.value
    if (duration <= 0) return 0
    return Math.max(0, Math.min(1, challengeTimeLeftMs.value / duration))
  })
  const challengeCompleted = computed(() => trainingState.value.challengeCompleted)
  const lastHitFeedback = computed(() => trainingState.value.lastHitFeedback)
  const cameraStatusLabel = computed(() => {
    if (isStarting.value) return '连接中'
    if (isRunning.value && cameraReady.value) return '实时采集中'
    if (!supportsLiveTrainingEntry) return '当前端不支持'
    return supportsLiveCamera.value ? '待启动' : '待就绪'
  })
  const ballStatusLabel = computed(() => getModeBallLabel(selectedMode.value, ballServiceStatus.value, ballDetected.value, cameraReady.value))
  const heroDescription = computed(() => selectedModeMeta.value.description)
  const heroMetrics = computed(() => createLiveTrainingUiState({
    isRunning: isRunning.value,
    selectedMode: selectedMode.value,
    score: score.value,
    accuracy: accuracy.value,
    reps: reps.value,
    streak: streak.value,
    bestStreak: bestStreak.value,
    shotAttempts: shotAttempts.value,
    shotsMade: shotsMade.value,
    shotPercentage: shotPercentage.value,
    elapsedSeconds: elapsedSeconds.value,
    phaseLabel: phaseLabel.value,
    coachLabel: coachLabel.value
  }).heroMetrics)
  const heroFootnote = computed(() => {
    if (!supportsLiveTrainingEntry) {
      return `${runtimePlatformLabel} 暂不支持实时摄像头训练，建议改用训练校验继续完成姿态链路。`
    }
    if (!supportsLiveCamera.value) {
      return resolveRuntimePlatform() === 'app-plus'
        ? `${runtimePlatformLabel} 端实时互动训练已临时关闭：${getAppLivePusherDisabledReason()}`
        : `${runtimePlatformLabel} 正在等待摄像头能力就绪，若刚更新安装包，请重新进入页面后再试。`
    }
    if (isRunning.value) return `${phaseLabel.value} · ${coachLabel.value}`
    if (recentRecord.value) return `最近一次 ${formatTrainingRecordTime(recentRecord.value.createdAt)} 完成 ${recentRecord.value.modeLabel}，得分 ${recentRecord.value.score}。`
    return '互动训练是独立实时能力，启动后会直接打开摄像头做骨架和篮球跟踪。'
  })
  const statusCards = computed(() => [
    { key: 'phase', label: '当前阶段', value: phaseLabel.value, hint: selectedModeTarget.value?.label || targetHint.value },
    { key: 'coach', label: '即时反馈', value: coachLabel.value, hint: selectedModeMeta.value.guide },
    {
      key: 'ball',
      label: modeUsesShotTracking(selectedMode.value) ? '投篮链路' : '篮球状态',
      value: ballStatusLabel.value,
      hint: modeUsesBallTracking(selectedMode.value)
        ? '运球模式会优先连接篮球识别服务。'
        : modeUsesShotTracking(selectedMode.value)
          ? '投篮模式后续会接通篮筐/命中链路。'
          : '当前模式只做骨架跟踪。'
    }
  ])
  const performanceCards = computed(() => createLiveTrainingUiState({
    isRunning: isRunning.value,
    selectedMode: selectedMode.value,
    score: score.value,
    accuracy: accuracy.value,
    reps: reps.value,
    streak: streak.value,
    bestStreak: bestStreak.value,
    shotAttempts: shotAttempts.value,
    shotsMade: shotsMade.value,
    shotPercentage: shotPercentage.value,
    elapsedSeconds: elapsedSeconds.value,
    phaseLabel: phaseLabel.value,
    coachLabel: coachLabel.value
  }).performanceCards)
  const modeOptions = LIVE_TRAINING_MODES
  const bridgeOverlayStateJson = computed(() => JSON.stringify({
    mode: selectedMode.value,
    targets: trainingTargets.value,
    trackingPoint: currentTrackingPoint.value,
    ballBox: currentBallBox.value,
    handBox: currentHandBox.value,
    phaseLabel: phaseLabel.value,
    statusLabel: coachLabel.value,
    targetHint: selectedModeTarget.value?.label || targetHint.value,
    fps: fps.value,
    ballDetected: ballDetected.value,
    score: score.value,
    reps: reps.value,
    streak: streak.value,
    challengeDurationMs: challengeDurationMs.value,
    challengeTimeLeftMs: challengeTimeLeftMs.value,
    challengeProgressRatio: challengeProgressRatio.value,
    challengeCompleted: challengeCompleted.value,
    lastHitFeedback: lastHitFeedback.value,
    targetDurationMs: targetDurationMs.value,
    targetTimeLeftMs: targetTimeLeftMs.value,
    targetProgressRatio: targetProgressRatio.value,
    activeTargetId: selectedModeTarget.value?.id || null
  }))
  const modeSpecificMetrics = computed(() => {
    const metricDefs = getLiveTrainingMetricDefs(selectedMode.value)
    return metricDefs.map((item) => {
      if (item.key === 'reps') {
        return { ...item, value: String(reps.value) }
      }
      if (item.key === 'streak') {
        return { ...item, value: String(streak.value) }
      }
      if (item.key === 'tracking') {
        return { ...item, value: formatTrackingStatus(ballServiceStatus.value === 'online', ballDetected.value) }
      }
      if (item.key === 'accuracy') {
        return { ...item, value: formatPercent(accuracy.value) }
      }
      if (item.key === 'phase') {
        return { ...item, value: phaseLabel.value }
      }
      if (item.key === 'attempts') {
        return { ...item, value: String(shotAttempts.value) }
      }
      if (item.key === 'made') {
        return { ...item, value: String(shotsMade.value) }
      }
      if (item.key === 'shotPct') {
        return { ...item, value: `${shotPercentage.value}%` }
      }
      return { ...item, value: '--' }
    })
  })
  const trainingHudStats = computed(() => createLiveTrainingUiState({
    isRunning: isRunning.value,
    selectedMode: selectedMode.value,
    score: score.value,
    accuracy: accuracy.value,
    reps: reps.value,
    streak: streak.value,
    bestStreak: bestStreak.value,
    shotAttempts: shotAttempts.value,
    shotsMade: shotsMade.value,
    shotPercentage: shotPercentage.value,
    elapsedSeconds: elapsedSeconds.value,
    phaseLabel: phaseLabel.value,
    coachLabel: coachLabel.value
  }).trainingHudStats)
  const hasResolvedShotStats = computed(() => modeUsesShotTracking(selectedMode.value) && shotAttempts.value > 0 && courtShots.value.length > 0)
  const shotRuntimeSummary = computed(() => {
    if (!modeUsesShotTracking(selectedMode.value)) {
      return null
    }

    return {
      shotAttempts: shotAttempts.value,
      shotsMade: shotsMade.value,
      shotPercentage: shotPercentage.value,
      scoreBreakdown: hasResolvedShotStats.value ? shotScoreBreakdown.value : null,
      courtShots: courtShots.value
    }
  })

  const restoreRecentRecord = () => { recentRecord.value = getRecentLiveTrainingRecord(selectedMode.value) }

  const markEffectiveTraining = (reason: string, extra: Record<string, unknown> = {}) => {
    if (hadEffectiveTraining.value) {
      return
    }
    hadEffectiveTraining.value = true
    logLiveTrain('training:effective', {
      reason,
      selectedMode: selectedMode.value,
      processedFrameCount,
      ...extra
    })
  }

  const resolveSummaryMinProcessedFrames = () => {
    if (isAppPlusRuntime && isAppModeEnabled(selectedMode.value)) {
      return 3
    }
    return 7
  }

  const clearTrainingRuntimeState = () => {
    const initialState = getInitialTrainingState(selectedMode.value)
    trainingState.value = initialState
    runtime = createLiveTrainingRuntime()
    shotDetector.reset()
    shotEventSeq = 0
    targetCursor.value = initialState.targetCursor
    lastFrameAt = 0
    processedFrameCount = 0
    startedAt = 0
    ballSnapshot = null
    ballSnapshotSource = null
    phaseLabel.value = initialState.phaseLabel
    coachLabel.value = initialState.coachLabel
    targetHint.value = initialState.targetHint
    activeTargetId.value = initialState.activeTargetId
    ballServiceStatus.value = initialState.ballServiceStatus
    poseDetected.value = false
    ballDetected.value = false
    fps.value = 0
    poseDebugMessage.value = initialState.poseDebugMessage
    score.value = initialState.score
    accuracy.value = initialState.accuracy
    reps.value = initialState.reps
    bestStreak.value = initialState.bestStreak
    streak.value = initialState.streak
    elapsedSeconds.value = initialState.elapsedSeconds
    shotAttempts.value = initialState.shotAttempts
    shotsMade.value = initialState.shotsMade
    shotPercentage.value = initialState.shotPercentage
    shotScoreBreakdown.value = null
    courtShots.value = []
    hadEffectiveTraining.value = false
    currentKeypoints.value = []
    currentBallBox.value = null
    currentHandBox.value = null
    currentTrackingPoint.value = null
    liveMomentum.value = null
    lastMomentumAt = {}
    errorMessage.value = ''
    currentSnapshotPath.value = ''
    currentSnapshotVersion.value = 0
    currentSnapshotTimestamp.value = 0
    currentSnapshotLatency.value = null
    latencyCompletedFrameId.value = 0
    lastLatencyCompletedFrameId = 0
    bridgeFrameCount.value = 0
    // bridge 内部会把 detector 复用（避免每轮都重新下 wasm + model），
    // 这里只清本轮的识别计数与最新帧，detectorReady / delegate 跨轮保留。
    bridgePoseResultCount.value = 0
    bridgeBallResultCount = 0
    bridgeLastBallAt = 0
    bridgeBallMissCount = 0
    lastOrderedTargetHit = null
    targetGateLogCount = 0
    targetTimerLogCount = 0
    bridgeLatestPose.value = null
    bridgeDebugLastTag.value = ''
    bridgeDebugLastMethod.value = ''
    bridgeDebugLastUrl.value = ''
    bridgeDebugCandidateCount.value = 0
    bridgeDebugFetchOk.value = false
    bridgeDebugFetchLabel.value = ''
    bridgeDebugFetchBytes.value = 0
    bridgeDebugLastFailure.value = ''
    bridgeDebugLastPayloadPreview.value = ''
    bridgeDebugLastUpdatedAt.value = 0
    appRemotePoseScheduler.reset()
    resetPoseDetectionState()
    resetTrainingOverlayState()
  }

  const resetSessionState = () => {
    clearTrainingRuntimeState()
    trainingSummary.value = null
  }

  const buildSyntheticShotRecord = (made: boolean, trackingPoint: TrainingPoint | null): LiveTrainingShotRecordItem => {
    const x = trackingPoint?.x || 0.5
    const y = trackingPoint?.y || 0.4
    let zone = 'mid_range'

    if (y < 0.3) {
      zone = 'restricted'
    } else if (y < 0.38) {
      zone = 'paint'
    } else if (y > 0.62 && (x < 0.24 || x > 0.76)) {
      zone = 'corner_three'
    } else if (y > 0.56 || x < 0.18 || x > 0.82) {
      zone = 'three_point'
    }

    return {
      make: made,
      zone,
      arcHeight: Number(Math.max(0.04, 0.52 - y).toFixed(3)),
      releasePointY: Number(y.toFixed(3)),
      timestamp: Date.now()
    }
  }

  const updateShotDerivedState = () => {
    if (!modeUsesShotTracking(selectedMode.value)) {
      shotScoreBreakdown.value = null
      return
    }

    if (!shotAttempts.value || !courtShots.value.length) {
      shotScoreBreakdown.value = null
      return
    }

    const scoringResult = selectedMode.value === 'spot_shooting'
      ? calcSpotShootingScore(courtShots.value)
      : calcFreeThrowScore(courtShots.value)

    score.value = scoringResult.score
    shotScoreBreakdown.value = scoringResult.breakdown
    shotPercentage.value = shotAttempts.value ? Math.round((shotsMade.value / shotAttempts.value) * 100) : 0
  }

  const applyTrainingStateToRefs = (nextState = trainingState.value) => {
    trainingState.value = nextState
    phaseLabel.value = nextState.phaseLabel
    coachLabel.value = nextState.coachLabel
    targetHint.value = nextState.targetHint
    activeTargetId.value = nextState.activeTargetId
    targetCursor.value = nextState.targetCursor
    score.value = nextState.score
    accuracy.value = nextState.accuracy
    reps.value = nextState.reps
    streak.value = nextState.streak
    bestStreak.value = nextState.bestStreak
    elapsedSeconds.value = nextState.elapsedSeconds
    shotAttempts.value = nextState.shotAttempts
    shotsMade.value = nextState.shotsMade
    shotPercentage.value = nextState.shotPercentage
    poseDebugMessage.value = nextState.poseDebugMessage
  }

  let lastMomentumAt: Record<string, number> = {}
  const MOMENTUM_COOLDOWN_MS = 3000

  const flashMomentum = (title: string, value: string, tone: 'hit' | 'streak' | 'phase') => {
    const now = Date.now()
    if (lastMomentumAt[tone] && now - lastMomentumAt[tone] < MOMENTUM_COOLDOWN_MS) {
      return
    }
    lastMomentumAt[tone] = now
    liveMomentum.value = { title, value, tone }
    if (typeof setTimeout !== 'undefined') {
      setTimeout(() => {
        if (liveMomentum.value?.title === title && liveMomentum.value?.value === value) {
          liveMomentum.value = null
        }
      }, 1400)
    }
  }

  const stopTraining = (options: { silent?: boolean } = {}) => {
    logLiveTrain('stopTraining', {
      silent: options.silent,
      isRunning: isRunning.value,
      isStarting: isStarting.value,
      processedFrameCount,
      hadEffectiveTraining: hadEffectiveTraining.value,
      selectedMode: selectedMode.value
    })
    trainingSessionId += 1
    isStarting.value = false
    startPromptVisible.value = false
    if (animationId) {
      cancelAnimationFrame(animationId)
      animationId = 0
    }

    const sessionBallTrackingActive = (modeUsesBallTracking(selectedMode.value) || modeUsesShotTracking(selectedMode.value)) && cameraReady.value
    const minProcessedFramesForSummary = resolveSummaryMinProcessedFrames()
    const shouldPersistSummary = isRunning.value
      && !options.silent
      && processedFrameCount >= minProcessedFramesForSummary
      && hadEffectiveTraining.value

    logLiveTrain(shouldPersistSummary ? 'stopTraining:summary:persist' : 'stopTraining:summary:skip', {
      silent: options.silent,
      processedFrameCount,
      minProcessedFramesForSummary,
      hadEffectiveTraining: hadEffectiveTraining.value,
      selectedMode: selectedMode.value,
      isAppPlusRuntime,
      isAppModeEnabled: isAppModeEnabled(selectedMode.value)
    })

    ballTracker.stop()
    frameSource.stop()
    resetBridgeOverlayPredictionState()
    cameraReady.value = false

    if (shouldPersistSummary) {
      trainingSummary.value = {
        mode: selectedMode.value,
        modeLabel: selectedModeMeta.value.label,
        score: score.value,
        durationSec: elapsedSeconds.value,
        accuracy: accuracy.value,
        reps: reps.value,
        bestStreak: bestStreak.value,
        shotAttempts: shotAttempts.value,
        shotsMade: shotsMade.value,
        shotPercentage: shotPercentage.value,
        coachLabel: coachLabel.value,
        phaseLabel: phaseLabel.value,
        scoreBreakdown: shotScoreBreakdown.value
      }
      saveRecentLiveTrainingRecord({
        mode: selectedMode.value,
        modeLabel: selectedModeMeta.value.label,
        score: score.value,
        accuracy: accuracy.value,
        reps: reps.value,
        durationSec: elapsedSeconds.value,
        bestStreak: bestStreak.value,
        phaseLabel: phaseLabel.value,
        coachLabel: coachLabel.value,
        ballTrackingActive: sessionBallTrackingActive,
        createdAt: new Date().toISOString(),
        shotAttempts: shotAttempts.value,
        shotsMade: shotsMade.value,
        shotPercentage: shotPercentage.value,
        courtShots: courtShots.value,
        scoreBreakdown: shotScoreBreakdown.value
      })
    }

    isRunning.value = false
    isExpanded.value = false
    restoreRecentRecord()
  }

  let stepLoopTickCount = 0
  let loggedFirstDetect = false
  const applyDetectedPoseFrame = (keypoints: NormalizedKeypoint[], now: number, source: 'browser' | 'bridge') => {
    const useRelaxedBridgeThreshold = isAppPlusRuntime
      && source === 'bridge'
      && (selectedMode.value === 'shooting_form' || selectedMode.value === 'dribble_touch')
    const relaxedNames = selectedMode.value === 'dribble_touch'
      ? APP_DRIBBLE_RELAXED_KEYPOINT_NAMES
      : APP_SHOOTING_RELAXED_KEYPOINT_NAMES
    const keypointMap = buildKeypointMap(keypoints, useRelaxedBridgeThreshold
      ? {
          minConfidence: 0.24,
          relaxedNames,
          relaxedConfidence: 0.12
        }
      : undefined)
    const freshBallSnapshot = resolveFreshBallTracking(ballSnapshot, now)
    const dribbleFallback = selectedMode.value === 'dribble_touch'
      ? resolveDribbleControlFallback(keypointMap, freshBallSnapshot, now)
      : { ball: freshBallSnapshot, handBox: null }
    const nextBallSnapshot = dribbleFallback.ball
    currentKeypoints.value = keypoints
    poseDebugMessage.value = keypoints.length ? `骨架已识别 ${keypoints.length}` : '未识别到人体骨架'
    if (!loggedFirstDetect && keypoints.length > 0) {
      loggedFirstDetect = true
      logLiveTrain('stepLoop:firstDetect', {
        keypointsCount: keypoints.length,
        elapsedMs: Math.round(now - startedAt),
        frameKind: source
      })
    }
    logLiveTrainThrottled('stepLoop:detect', 30, {
      keypoints: keypoints.length,
      processedCount: processedFrameCount + 1,
      source
    })
    const nextSnapshot = buildLiveTrainingSnapshot(selectedMode.value, keypointMap, nextBallSnapshot, runtime, now)
    const hasVisibleBall = Boolean(nextBallSnapshot.box)
    currentBallBox.value = nextBallSnapshot.box
    currentHandBox.value = hasVisibleBall ? null : dribbleFallback.handBox
    currentTrackingPoint.value = nextSnapshot.trackingPoint

    if (selectedMode.value === 'shooting_form' && processedFrameCount < 4) {
      const upperBodyConfidence = keypoints
        .filter((item) => APP_SHOOTING_RELAXED_KEYPOINT_NAMES.includes(item.name))
        .map((item) => ({
          name: item.name,
          confidence: Number(item.confidence.toFixed(3)),
          x: Number(item.x.toFixed(3)),
          y: Number(item.y.toFixed(3))
        }))
      logLiveTrain('stepLoop:shootingPoseDiagnostic', {
        source,
        useRelaxedUpperBodyThreshold: useRelaxedBridgeThreshold,
        inputKeypointCount: keypoints.length,
        mappedKeypointCount: Object.keys(keypointMap).length,
        upperBodyKeys: Object.keys(keypointMap).filter((name) =>
          name.includes('shoulder') || name.includes('elbow') || name.includes('wrist')
        ),
        hasLeftShoulder: !!keypointMap.left_shoulder,
        hasRightShoulder: !!keypointMap.right_shoulder,
        hasLeftElbow: !!keypointMap.left_elbow,
        hasRightElbow: !!keypointMap.right_elbow,
        hasLeftWrist: !!keypointMap.left_wrist,
        hasRightWrist: !!keypointMap.right_wrist,
        poseDetected: nextSnapshot.poseDetected,
        phaseLabel: nextSnapshot.phaseLabel,
        hasTrackingPoint: !!nextSnapshot.trackingPoint,
        upperBodyConfidence
      })
    }

    processedFrameCount += 1
    poseDetected.value = nextSnapshot.poseDetected
    ballDetected.value = nextSnapshot.ballDetected

    const previousState = trainingState.value
    const previousPhase = phaseLabel.value
    const nextFrameScore = !modeUsesShotTracking(selectedMode.value)
      ? (processedFrameCount === 1 ? nextSnapshot.score : Math.round((score.value * (processedFrameCount - 1) + nextSnapshot.score) / processedFrameCount))
      : score.value

    const activeTarget = getActiveDecoratedTarget(
      decorateTrainingTargets(selectedMode.value, previousState),
      getCurrentLiveTrainingTarget(selectedMode.value, previousState.targetCursor)
    )
    let scoringTrackingPoint = nextSnapshot.trackingPoint
    let activeTargetDistance: number | null = null
    let targetGateReason = ''
    const nowMs = Number(now || Date.now())
    const targetTimeLeftBeforeFrame = previousState.targetExpiresAt > 0
      ? Math.max(0, previousState.targetExpiresAt - nowMs)
      : previousState.targetTimeLeftMs
    const targetTimedOut = selectedMode.value !== 'dribble_touch'
      && previousState.progressionType === 'ordered_targets'
      && previousState.targetDurationMs > 0
      && previousState.targetExpiresAt > 0
      && nowMs - previousState.targetExpiresAt >= ORDERED_TARGET_TIMEOUT_GRACE_MS
    const hasScoringBallPoint = Boolean(nextBallSnapshot.point && !nextBallSnapshot.wristFallback)
    if (activeTarget && nextSnapshot.trackingPoint && hasScoringBallPoint && previousState.progressionType === 'ordered_targets') {
      const hitDistance = getLiveTrainingTargetHitDistance(selectedMode.value)
      const scoringPoint = nextBallSnapshot.box
        ? getBallBoxCenter(nextBallSnapshot.box)
        : nextSnapshot.trackingPoint
      const targetDistance = resolveTargetScoringDistance(
        selectedMode.value,
        scoringPoint,
        nextBallSnapshot.box,
        activeTarget,
        previewMirrored.value === true
      )
      const distance = targetDistance.distance
      activeTargetDistance = distance
      if (
        lastOrderedTargetHit
        && lastOrderedTargetHit.targetId === activeTarget.id
        && nowMs - lastOrderedTargetHit.at < ORDERED_TARGET_HIT_COOLDOWN_MS
      ) {
        scoringTrackingPoint = null
        targetGateReason = 'cooldown'
      } else if (targetTimedOut) {
        scoringTrackingPoint = null
        targetGateReason = 'timeout'
      } else if (targetDistance.overlapHit || distance <= hitDistance) {
        lastOrderedTargetHit = { targetId: activeTarget.id, at: nowMs }
        targetGateReason = 'hit'
        scoringTrackingPoint = activeTarget
      } else {
        targetGateReason = 'miss'
      }
      targetGateLogCount += 1
      if (targetGateReason === 'hit' || targetGateLogCount === 1 || targetGateLogCount % TARGET_GATE_LOG_INTERVAL === 0) {
        logLiveTrain('score:target-gate', {
          source,
          mode: selectedMode.value,
          targetId: activeTarget.id,
          targetLabel: activeTarget.label,
          target: {
            x: Number(activeTarget.x.toFixed(3)),
            y: Number(activeTarget.y.toFixed(3))
          },
          scoringTarget: {
            x: Number(targetDistance.scoringTarget.x.toFixed(3)),
            y: Number(targetDistance.scoringTarget.y.toFixed(3))
          },
          trackingPoint: {
            x: Number(scoringPoint.x.toFixed(3)),
            y: Number(scoringPoint.y.toFixed(3))
          },
          rawTrackingPoint: {
            x: Number(nextSnapshot.trackingPoint.x.toFixed(3)),
            y: Number(nextSnapshot.trackingPoint.y.toFixed(3))
          },
          distance: Number(distance.toFixed(3)),
          rawDistance: Number(targetDistance.rawDistance.toFixed(3)),
          mirroredDistance: Number(targetDistance.mirroredDistance.toFixed(3)),
          targetProjection: targetDistance.projection,
          overlapHit: targetDistance.overlapHit,
          ballCoverage: Number(targetDistance.ballCoverage.toFixed(3)),
          targetCoverage: Number(targetDistance.targetCoverage.toFixed(3)),
          previewMirrored: previewMirrored.value,
          snapshotMirrored: snapshotMirrored.value,
          overlayMirrorX: overlayMirrorX.value,
          hitDistance,
          targetDurationMs: previousState.targetDurationMs,
          targetTimeLeftMs: Math.round(targetTimeLeftBeforeFrame),
          reason: targetGateReason,
          hasBallPoint: hasScoringBallPoint,
          wristFallback: nextBallSnapshot.wristFallback === true,
          ballSnapshotSource
        })
      }
    } else if (previousState.progressionType === 'ordered_targets') {
      targetGateLogCount += 1
      if (targetGateLogCount === 1 || targetGateLogCount % TARGET_GATE_LOG_INTERVAL === 0) {
        logLiveTrain('score:target-gate', {
          source,
          mode: selectedMode.value,
          targetId: activeTarget?.id || null,
          reason: activeTarget
            ? nextSnapshot.trackingPoint
              ? 'no-real-ball-point'
              : 'no-tracking-point'
            : 'no-active-target',
          previewMirrored: previewMirrored.value,
          snapshotMirrored: snapshotMirrored.value,
          overlayMirrorX: overlayMirrorX.value,
          targetDurationMs: previousState.targetDurationMs,
          targetTimeLeftMs: Math.round(targetTimeLeftBeforeFrame),
          hasKeypoints: keypoints.length > 0,
          hasBallPoint: hasScoringBallPoint,
          wristFallback: nextBallSnapshot.wristFallback === true,
          ballSnapshotSource
        })
      }
    }
    if (previousState.progressionType === 'ordered_targets' && previousState.targetDurationMs > 0) {
      targetTimerLogCount += 1
      if (targetTimedOut || targetTimerLogCount === 1 || targetTimerLogCount % TARGET_TIMER_LOG_INTERVAL === 0) {
        logLiveTrain('score:target-timer', {
          source,
          mode: selectedMode.value,
          targetId: activeTarget?.id || null,
          targetLabel: activeTarget?.label || '',
          durationMs: previousState.targetDurationMs,
          timeLeftMs: Math.round(targetTimeLeftBeforeFrame),
          timedOut: targetTimedOut
        })
      }
    }

    const nextState = applyTrainingFrame(selectedMode.value, previousState, {
      trackingPoint: scoringTrackingPoint,
      ballBox: nextBallSnapshot.box,
      repIncrement: nextSnapshot.repIncrement,
      targetTimedOut,
      phaseLabel: nextSnapshot.phaseLabel,
      coachLabel: nextSnapshot.coachLabel,
      targetHint: nextSnapshot.targetHint,
      score: nextFrameScore,
      now
    })
    const didProgressTarget = nextState.targetCursor !== previousState.targetCursor || nextState.reps !== previousState.reps
    applyTrainingStateToRefs(nextState)
    if (!previousState.challengeCompleted && nextState.challengeCompleted) {
      flashMomentum('挑战完成', `${nextState.score} 分`, 'hit')
      markEffectiveTraining('challenge-completed', {
        source,
        score: nextState.score,
        reps: nextState.reps
      })
      setTimeout(() => {
        if (isRunning.value && trainingState.value.challengeCompleted) {
          stopTraining()
        }
      }, 700)
    }

    if (didProgressTarget) {
      logLiveTrain('score:target-progress', {
        source,
        mode: selectedMode.value,
        previousCursor: previousState.targetCursor,
        nextCursor: nextState.targetCursor,
        targetId: activeTarget?.id || null,
        distance: activeTargetDistance === null ? null : Number(activeTargetDistance.toFixed(3)),
        reason: targetTimedOut ? 'timeout' : 'hit',
        targetDurationMs: previousState.targetDurationMs,
        targetTimeLeftMs: Math.round(targetTimeLeftBeforeFrame),
        previewMirrored: previewMirrored.value,
        snapshotMirrored: snapshotMirrored.value,
        overlayMirrorX: overlayMirrorX.value,
        score: nextState.score,
        reps: nextState.reps,
        streak: nextState.streak
      })
      flashMomentum(
        targetTimedOut ? '目标刷新' : '目标命中',
        targetTimedOut
          ? `${activeTarget?.label || '当前目标'} 超时`
          : `${activeTarget?.label || '当前目标'} +${nextState.lastHitFeedback?.scoreDelta || 0}`,
        targetTimedOut ? 'phase' : 'hit'
      )
    } else if (nextSnapshot.phaseLabel !== previousPhase && !nextSnapshot.phaseLabel.includes('等待') && !nextSnapshot.phaseLabel.includes('已锁定') && !nextSnapshot.phaseLabel.includes('入镜')) {
      flashMomentum('阶段切换', nextSnapshot.phaseLabel, 'phase')
    }

    if (nextSnapshot.ballDetected) {
      markEffectiveTraining('ball-detected', {
        source
      })
    } else if (nextSnapshot.repIncrement) {
      markEffectiveTraining('rep-increment', {
        source,
        phaseLabel: nextSnapshot.phaseLabel
      })
    } else if (didProgressTarget) {
      markEffectiveTraining('target-progress', {
        source,
        phaseLabel: nextSnapshot.phaseLabel
      })
    } else if (nextSnapshot.poseDetected && !modeUsesBallTracking(selectedMode.value)) {
      markEffectiveTraining('pose-detected', {
        source,
        phaseLabel: nextSnapshot.phaseLabel,
        keypointCount: keypoints.length
      })
    }

    accuracy.value = Math.round(
      keypoints.length
        ? keypoints.reduce((sum, item) => sum + item.confidence, 0) / keypoints.length * 100
        : 0
    )
    trainingState.value = { ...trainingState.value, accuracy: accuracy.value }

    if (!modeUsesShotTracking(selectedMode.value) && nextState.streak > previousState.streak && nextState.streak >= 2) {
      flashMomentum('连击提升', `${nextState.streak} 连击`, 'streak')
    }

    if (modeUsesShotTracking(selectedMode.value) && nextSnapshot.repIncrement && modeRequiresRemoteShot(selectedMode.value)) {
      flashMomentum('完成出手动作', nextSnapshot.phaseLabel, 'phase')
    }

    if (modeUsesShotTracking(selectedMode.value) && !modeRequiresRemoteShot(selectedMode.value)) {
      const shotSignal = resolveShootingSignal(keypointMap)
      const shotResult = shotDetector.update(shotSignal, now)
      if (shotResult.released && shotResult.event) {
        shotEventSeq += 1
        const shotId = `local-${shotEventSeq}-${now}`
        const made = (shotResult.event.peakHeightScore >= 0.7 && shotResult.event.peakExtensionScore >= 0.6)
        const shotRecord = buildSyntheticShotRecord(made, shotResult.event.releasePoint)
        courtShots.value = [...courtShots.value, shotRecord]
        const shotState = applyShotEvent(selectedMode.value, trainingState.value, {
          shotId,
          result: made ? 'make' : 'miss',
          zone: shotRecord.zone,
          arcHeight: shotRecord.arcHeight,
          releasePointY: shotRecord.releasePointY,
          now
        })
        applyTrainingStateToRefs(shotState)
        updateShotDerivedState()
        markEffectiveTraining('local-shot-released', {
          source,
          shotId,
          made,
          peakHeight: shotResult.event.peakHeightScore,
          peakExtension: shotResult.event.peakExtensionScore
        })
        flashMomentum(made ? '命中' : '出手', made ? `${shotState.shotsMade}/${shotState.shotAttempts}` : `第 ${shotState.shotAttempts} 次`, made ? 'hit' : 'phase')
        logLiveTrain('shotDetector:released', {
          shotId,
          made,
          peakHeight: shotResult.event.peakHeightScore,
          peakExtension: shotResult.event.peakExtensionScore,
          shootingSide: shotResult.event.shootingSide,
          phase: shotDetector.phase
        })
      }
    }

    return {
      nextBallSnapshot,
      nextSnapshot
    }
  }
  const stepTrainingLoop = () => {
    if (!isRunning.value) {
      logLiveTrain('stepLoop:exit', { reason: 'not-running', tickCount: stepLoopTickCount })
      return
    }

    stepLoopTickCount += 1
    const overlayCanvas = resolveTagElement<HTMLCanvasElement>(overlayCanvasRef.value, 'canvas')
    const snapshot = frameSource.getCurrentFrame()

    if (!overlayCanvas || !poseLandmarker || !snapshot) {
      logLiveTrainThrottled('stepLoop:waiting', 60, {
        hasCanvas: !!overlayCanvas,
        hasLandmarker: !!poseLandmarker,
        hasSnapshot: !!snapshot
      })
      animationId = requestAnimationFrame(stepTrainingLoop)
      return
    }

    const frameElement = snapshot.element
    const now = snapshot.timestamp
    const nextBallSnapshot = resolveFreshBallTracking(ballSnapshot, now)

    try {
      if (snapshot.isNewFrame) {
        poseDebugMessage.value = '姿态检测中'
        const result = poseLandmarker.detectForVideo(frameElement, now)
        const keypoints = buildKeypoints(result?.landmarks?.[0] || [])
        const { nextBallSnapshot, nextSnapshot } = applyDetectedPoseFrame(keypoints, now, 'browser')
        renderTrainingOverlay({
          canvas: overlayCanvas,
          frame: frameElement,
          mode: selectedMode.value,
          keypoints,
          ballBox: nextBallSnapshot.box,
          trackingPoint: nextSnapshot.trackingPoint,
          targets: trainingTargets.value,
          phaseLabel: phaseLabel.value,
          statusLabel: coachLabel.value,
          targetHint: selectedModeTarget.value?.label || nextSnapshot.targetHint,
          fps: fps.value,
          ballDetected: nextSnapshot.ballDetected,
          mirrored: isMirrored.value
        })

        // H5 video 和 App-Plus snapshot 都走 ballTracker，drawImage 原生支持。
        if (modeUsesBallTracking(selectedMode.value)) {
          ballTracker.sendFrame(frameElement, now)
        }

        fps.value = lastFrameAt ? Math.round(1000 / Math.max(now - lastFrameAt, 16)) : 0
        lastFrameAt = now
      } else {
        // 非新帧分支。主循环 rAF 约 60fps，但 App-Plus 下 snapshot 只有 ~6.7fps，
        // 大多数 rAF 回合会走到这里。**绝对不能**在这里清空 keypoints 或用空数据
        // 重绘 overlay，否则 App 上骨架会一闪一灭变成"偶尔出现"。
        // 正确做法：保留上一次成功识别的 keypoints / ballBox / trackingPoint 与
        // canvas 画面，仅刷新调试消息。等下一张 snapshot 到来再整体重绘。
        poseDebugMessage.value = snapshot.width > 0 ? '等待新视频帧' : '等待视频尺寸就绪'
        logLiveTrainThrottled('stepLoop:noNewFrame', 120, {
          width: snapshot.width,
          height: snapshot.height,
          elementKind: frameElement instanceof HTMLVideoElement ? 'video' : 'image'
        })
      }
    } catch (error) {
      const message = resolveErrorMessage(error, '姿态识别失败')
      logLiveTrain('stepLoop:detectError', {
        message,
        tickCount: stepLoopTickCount,
        processedCount: processedFrameCount
      })
      currentKeypoints.value = []
      currentBallBox.value = nextBallSnapshot.box
      currentHandBox.value = null
      currentTrackingPoint.value = null
      poseDebugMessage.value = resolveErrorMessage(error, '姿态识别失败')
      coachLabel.value = resolveErrorMessage(error, '实时骨架绘制失败')
      renderTrainingOverlay({
        canvas: overlayCanvas,
        frame: frameElement,
        mode: selectedMode.value,
        keypoints: [],
        ballBox: nextBallSnapshot.box,
        trackingPoint: null,
        targets: trainingTargets.value,
        phaseLabel: phaseLabel.value,
        statusLabel: coachLabel.value,
        targetHint: selectedModeTarget.value?.label || targetHint.value,
        fps: fps.value,
        ballDetected: ballDetected.value,
        mirrored: isMirrored.value
      })
    }

    elapsedSeconds.value = startedAt ? Math.max(1, Math.round((now - startedAt) / 1000)) : 0
    animationId = requestAnimationFrame(stepTrainingLoop)
  }
  const startTrainingShellSession = async () => {
    refreshLiveCameraSupport()
    if (!supportsLiveTrainingEntry) {
      errorMessage.value = `${runtimePlatformLabel} 暂不支持实时摄像头训练，请改用训练校验。`
      return false
    }
    if (!supportsLiveCamera.value) {
      errorMessage.value = resolveRuntimePlatform() === 'app-plus'
        ? `${runtimePlatformLabel} 端实时互动训练已临时关闭：${getAppLivePusherDisabledReason()}`
        : `${runtimePlatformLabel} 当前环境还没有暴露实时摄像头能力，请检查权限后重试。`
      return false
    }
    if (isAppPlusRuntime && !isAppModeEnabled(selectedMode.value)) {
      errorMessage.value = getAppUnsupportedModeMessage(selectedMode.value)
      uni.showToast({ title: '请切换到已开放模式', icon: 'none' })
      return false
    }
    if (isRunning.value || isStarting.value) {
      return false
    }

    isStarting.value = true
    resetSessionState()
    await nextTick()

    poseDebugMessage.value = '等待训练壳回传截图'
    cameraReady.value = true
    startedAt = getNowMs()
    isRunning.value = true
    startPromptVisible.value = false
    isExpanded.value = true
    isStarting.value = false
    return true
  }

  const resumeTrainingShellSession = (reason = 'shell:resume') => {
    if (!isAppPlusRuntime || activeFrameSourceKind !== 'app-live-pusher-nvue') {
      return false
    }
    if (isRunning.value || isStarting.value) {
      return true
    }
    resetSessionState()
    poseDebugMessage.value = '训练壳已恢复，等待骨架识别'
    cameraReady.value = true
    startedAt = getNowMs()
    isRunning.value = true
    isStarting.value = false
    startPromptVisible.value = false
    isExpanded.value = true
    errorMessage.value = ''
    logLiveTrain('trainingShell:resume', {
      reason,
      selectedMode: selectedMode.value,
      activeFrameSourceKind
    })
    return true
  }

  const startTraining = async () => startTrainingShellSession()

  const switchCamera = async () => {
    if (typeof frameSource.switchCamera !== 'function') {
      uni.showToast({ title: '当前环境不支持切换摄像头', icon: 'none' })
      return false
    }
    const ok = await frameSource.switchCamera()
    if (!ok) {
      uni.showToast({ title: '切换摄像头失败', icon: 'none' })
    }
    return ok
  }

  const syncNativePreviewLayout = async (reason = 'appLive:layoutSync:manual') => {
    if (typeof frameSource.syncLayout !== 'function') {
      return false
    }
    return frameSource.syncLayout(reason)
  }

  const selectMode = (mode: LiveTrainingModeKey) => {
    if (mode === selectedMode.value) {
      return
    }

    if (isAppPlusRuntime && !isAppModeEnabled(mode)) {
      uni.showToast({
        title: 'App 端暂未开放该模式',
        icon: 'none'
      })
      errorMessage.value = getAppUnsupportedModeMessage(mode)
      return
    }

    if (isRunning.value) {
      uni.showToast({
        title: '请先结束当前训练，再切换模式',
        icon: 'none'
      })
      return
    }

    selectedMode.value = mode
    const syncedState = syncTrainingModeState(getInitialTrainingState(selectedMode.value), mode)
    trainingState.value = syncedState
    targetHint.value = syncedState.targetHint
    activeTargetId.value = syncedState.activeTargetId
    targetCursor.value = syncedState.targetCursor
    ballServiceStatus.value = syncedState.ballServiceStatus
    phaseLabel.value = syncedState.phaseLabel
    coachLabel.value = syncedState.coachLabel
    poseDebugMessage.value = syncedState.poseDebugMessage
    resetSessionState()
    restoreRecentRecord()
  }

  const toggleExpandedTraining = () => {
    if (!isRunning.value) {
      return
    }

    isExpanded.value = !isExpanded.value
  }

  const confirmExpandedTraining = () => {
    startPromptVisible.value = false
    isExpanded.value = true
  }

  const dismissStartPrompt = () => {
    startPromptVisible.value = false
  }

  const dismissTrainingSummary = () => {
    trainingSummary.value = null
  }

  const restartTraining = async () => {
    dismissTrainingSummary()
    await nextTick()
    await startTraining()
  }

  const cleanupTraining = () => stopTraining({ silent: true })

  // ========== AppPoseRenderBridge 事件桥 ==========
  // bridge 在 View 线程（renderjs）里 $ownerInstance.callMethod 回调 Service 层
  // Vue 组件方法，组件再 $emit 给 index.vue，index.vue 透传到这里。三条事件：
  //   - bridge-ready: renderjs mounted 后回报环境指纹，表明 View 线程 DOM 已就位
  //   - frame-loaded: 每次 snapshot 解码 + drawImage 成功后回报帧尺寸
  //   - bridge-error: bootstrap / img 解码 / drawImage 出错
  // 目前只做可观测性（日志 + 简单计数）；Phase 3 会把 bridge 回传的 keypoints
  // 同样走这条路回来，驱动 stepTrainingLoop 的 App 分支。
  const handleBridgeReady = (payload: { hasDocument?: boolean; hasHTMLElement?: boolean; hasWindow?: boolean; ts?: number }) => {
    bridgeReady.value = true
    bridgeLastError.value = ''
    logLiveTrain('bridge:ready', payload)
  }

  const handleBridgeFrameLoaded = (payload: {
    width: number
    height: number
    path: string
    frameId?: number
    t0?: number
    t1?: number
    t2?: number
    ts: number
  }) => {
    bridgeFrameCount.value += 1
    bridgeLatestFrameSize.value = {
      width: Number(payload.width || 0),
      height: Number(payload.height || 0)
    }
    if (shouldLogLatencyFrame(Number(payload.frameId || 0))) {
      console.log('[LATENCY] service:frame-loaded', {
        frameId: payload.frameId,
        dt: payload.t1 && payload.t2 ? Math.max(0, payload.t2 - payload.t1) : 0
      })
    }
    if (bridgeFrameCount.value === 1 || bridgeFrameCount.value % 15 === 0) {
      logLiveTrain('bridge:frameLoaded#' + bridgeFrameCount.value, payload)
    }
  }

  const handleBridgeError = (message: string) => {
    bridgeLastError.value = message
    logLiveTrain('bridge:error', { message })
  }

  const handlePoseDetectorReady = (payload: { delegate?: 'GPU' | 'CPU'; runtimeMode?: string; ts?: number }) => {
    bridgePoseDetectorReady.value = true
    bridgePoseDelegate.value = payload?.delegate || ''
    if (isAppPlusRuntime && modeUsesBallTracking(selectedMode.value)) {
      ballServiceStatus.value = 'online'
    }
    logLiveTrain('bridge:poseDetectorReady', {
      ...payload,
      detectorRuntimeMode: payload?.runtimeMode || ''
    })
  }

  type BridgePoseResultPayload = {
    keypoints: NormalizedKeypoint[]
    keypointCount: number
    visibleKeypointCount?: number
    averageConfidence: number
    ballBox?: TrainingBox | null
    ballPoint?: TrainingPoint | null
    ballConfidence?: number
    frameId?: number
    t0?: number
    t1?: number
    t2?: number
    t3?: number
    t4?: number
    fps: number
    frameWidth: number
    frameHeight: number
    ts: number
  }

  const publishBridgeOverlayPose = (
    keypoints: NormalizedKeypoint[],
    payload: {
      frameId: number
      frameWidth: number
      frameHeight: number
      t0?: number
      t1?: number
      t2?: number
      t3?: number
    },
    ts: number
  ) => {
    bridgeStagePosePayload.value = {
      keypoints,
      frameWidth: payload.frameWidth,
      frameHeight: payload.frameHeight,
      frameId: payload.frameId,
      t0: payload.t0,
      t1: payload.t1,
      t2: payload.t2,
      t3: payload.t3,
      t4: ts,
      ts
    }
  }

  const completeLatencyFrameAfterOverlay = (
    source: 'stage' | 'debug',
    payload: BridgePoseResultPayload,
    serviceT4: number
  ) => {
    const frameId = Number(payload.frameId || 0)
    if (source !== 'stage' || frameId <= 0 || frameId <= lastLatencyCompletedFrameId) {
      return
    }
    const t0 = Number(payload.t0 || currentSnapshotLatency.value?.t0 || 0)
    const t1 = Number(payload.t1 || currentSnapshotLatency.value?.t1 || 0)
    const t2 = Number(payload.t2 || 0)
    const t3 = Number(payload.t3 || 0)
    void nextTick(() => {
      if (frameId <= lastLatencyCompletedFrameId) {
        return
      }
      lastLatencyCompletedFrameId = frameId
      latencyCompletedFrameId.value = frameId
      const t5 = Date.now()
      if (shouldLogLatencyFrame(frameId)) {
        console.log('[LATENCY] t5:overlay-drawn', {
          frameId,
          dt: Math.max(0, t5 - serviceT4),
          source,
          note: 'service-nextTick-overlay-commit'
        })
      }
      if (t0 > 0 && t1 > 0 && t2 > 0 && t3 > 0 && serviceT4 > 0) {
        recordLatencySummary({
          frameId,
          snapshotRequestMs: Math.max(0, t1 - t0),
          imageLoadMs: Math.max(0, t2 - t1),
          detectMs: Math.max(0, t3 - t2),
          bridgeMs: Math.max(0, serviceT4 - t3),
          overlayMs: Math.max(0, t5 - serviceT4)
        })
      }
      frameSource.markLatencyFrameComplete?.(frameId)
    })
  }

  const handleLatencyFrameDropped = (source: 'stage' | 'debug', payload: {
    frameId?: number
    reason?: string
    stage?: string
    ts?: number
  }) => {
    const frameId = Number(payload?.frameId || 0)
    if (source !== 'stage' || frameId <= 0 || frameId <= lastLatencyCompletedFrameId) {
      return
    }
    lastLatencyCompletedFrameId = frameId
    latencyCompletedFrameId.value = frameId
    console.log('[LATENCY] dropped', {
      frameId,
      source,
      stage: payload?.stage || 'service',
      reason: payload?.reason || 'renderjs-dropped-service-release'
    })
    frameSource.markLatencyFrameComplete?.(frameId)
  }

  const handlePoseResult = (source: 'stage' | 'debug', payload: BridgePoseResultPayload) => {
    const serviceT4 = Date.now()
    const frameId = Number(payload.frameId || 0)
    if (shouldLogLatencyFrame(frameId)) {
      console.log('[LATENCY] t4:keypoints-service-received', {
        frameId,
        dt: payload.t3 ? Math.max(0, serviceT4 - payload.t3) : 0,
        source
      })
    }
    bridgePoseResultCount.value += 1
    const visibleKeypointCount = payload.visibleKeypointCount ?? payload.keypointCount
    bridgeLatestPose.value = {
      keypointCount: payload.keypointCount,
      visibleKeypointCount,
      averageConfidence: payload.averageConfidence,
      fps: payload.fps,
      frameWidth: payload.frameWidth,
      frameHeight: payload.frameHeight,
      ts: payload.ts
    }
    const rawStageKeypoints = payload.keypoints || []
    const flickerSafeStageKeypoints = source === 'stage'
      ? resolveBridgeFlickerSafeKeypoints(rawStageKeypoints, serviceT4)
      : rawStageKeypoints
    let overlayKeypoints = flickerSafeStageKeypoints
    if (source === 'stage') {
      const previousRawKeypoints = lastBridgeOverlayRawKeypoints
      const previousRawAt = lastBridgeOverlayRawAt
      const overlayFrameAt = resolveBridgeOverlayFrameAt(payload, serviceT4)
      const prediction = predictBridgeOverlayKeypoints(
        flickerSafeStageKeypoints,
        previousRawKeypoints,
        overlayFrameAt,
        previousRawAt,
        serviceT4
      )
      overlayKeypoints = prediction.keypoints
      if (flickerSafeStageKeypoints.length) {
        lastBridgeOverlayRawKeypoints = flickerSafeStageKeypoints
        lastBridgeOverlayRawAt = overlayFrameAt
      } else {
        lastBridgeOverlayRawKeypoints = []
        lastBridgeOverlayRawAt = 0
      }
      bridgeOverlayPredictLogCount += 1
      if (bridgeOverlayPredictLogCount === 1 || bridgeOverlayPredictLogCount % 30 === 0) {
        console.log('[LATENCY] overlay-predict', {
          frameId,
          frameAgeMs: Number(prediction.frameAgeMs.toFixed(1)),
          predictMs: Number(prediction.predictMs.toFixed(1)),
          keypointCount: overlayKeypoints.length,
          predictedCount: prediction.predictedCount
        })
      }
      publishBridgeOverlayPose(overlayKeypoints, {
        frameId,
        frameWidth: payload.frameWidth,
        frameHeight: payload.frameHeight,
        t0: payload.t0,
        t1: payload.t1,
        t2: payload.t2,
        t3: payload.t3
      }, serviceT4)
    }
    if (bridgePoseResultCount.value === 1 || bridgePoseResultCount.value % 30 === 0) {
      logLiveTrain('bridge:poseResult#' + bridgePoseResultCount.value, {
        source,
        keypointCount: payload.keypointCount,
        visibleKeypointCount,
        averageConfidence: payload.averageConfidence,
        fps: payload.fps
      })
    }
    const bridgeBallConfidence = Number(payload.ballConfidence || 0)
    const bridgeBallFilter = source === 'stage'
      ? filterBallCandidate({
          box: payload.ballBox,
          point: payload.ballPoint,
          confidence: bridgeBallConfidence,
          minConfidence: APP_BRIDGE_BALL_MIN_CONFIDENCE,
          keypointMap: buildKeypointMap(flickerSafeStageKeypoints, {
            minConfidence: 0.24,
            relaxedNames: APP_DRIBBLE_RELAXED_KEYPOINT_NAMES,
            relaxedConfidence: 0.12
          }),
          rejectUpperBody: selectedMode.value === 'dribble_touch',
          rejectFaceRegion: selectedMode.value !== 'dribble_touch'
        })
      : { accepted: false, reason: 'not-stage' }
    const bridgeBallValid = source === 'stage' && bridgeBallFilter.accepted
    const bridgeBallStable = bridgeBallValid && payload.ballBox && payload.ballPoint
      ? (() => {
          bridgeBallAcceptedStreak += 1
          if (bridgeBallAcceptedStreak < 2) {
            bridgeBallMissCount = 0
            if (bridgeBallAcceptedStreak === 1) {
              logLiveTrain('bridge:ballPending', {
                confidence: bridgeBallConfidence,
                minStableFrames: 2,
                box: payload.ballBox,
                point: payload.ballPoint
              })
            }
            return false
          }
          return true
        })()
      : false
    if (bridgeBallStable && payload.ballBox && payload.ballPoint) {
      bridgeBallResultCount += 1
      bridgeBallMissCount = 0
      bridgeBallRejectedCount = 0
      lastBridgeBallRejectedReason = ''
      bridgeLastBallAt = payload.ts || Date.now()
      ballSnapshot = {
        box: payload.ballBox,
        point: payload.ballPoint,
        receivedAt: payload.ts || Date.now()
      }
      ballSnapshotSource = 'bridge'
      if (modeUsesBallTracking(selectedMode.value)) {
        ballServiceStatus.value = 'online'
      }
      if (bridgeBallResultCount === 1 || bridgeBallResultCount % 20 === 0) {
        logLiveTrain('bridge:ballResult#' + bridgeBallResultCount, {
          confidence: bridgeBallConfidence,
          box: payload.ballBox,
          point: payload.ballPoint
        })
      }
    } else if (source === 'stage' && modeUsesBallTracking(selectedMode.value) && !bridgeBallValid) {
      bridgeBallAcceptedStreak = 0
      if (payload.ballBox || payload.ballPoint || bridgeBallConfidence > 0) {
        bridgeBallRejectedCount += 1
        if (
          bridgeBallRejectedCount === 1
          || bridgeBallRejectedCount % 20 === 0
          || bridgeBallFilter.reason !== lastBridgeBallRejectedReason
        ) {
          lastBridgeBallRejectedReason = bridgeBallFilter.reason
          logLiveTrain('bridge:ballRejected#' + bridgeBallRejectedCount, {
            reason: bridgeBallFilter.reason,
            confidence: bridgeBallConfidence,
            minConfidence: APP_BRIDGE_BALL_MIN_CONFIDENCE,
            box: payload.ballBox || null,
            point: payload.ballPoint || null
          })
        }
      }
      bridgeBallMissCount += 1
      const now = payload.ts || Date.now()
      if (ballSnapshotSource === 'bridge' && (!bridgeLastBallAt || now - bridgeLastBallAt >= APP_BRIDGE_BALL_CLEAR_MS)) {
        ballSnapshot = null
        ballSnapshotSource = null
        bridgeLastBallAt = 0
        if (bridgeBallMissCount === 1 || bridgeBallMissCount % 20 === 0) {
          logLiveTrain('bridge:ballLost#' + bridgeBallMissCount, {
            confidence: bridgeBallConfidence,
            clearMs: APP_BRIDGE_BALL_CLEAR_MS
          })
        }
      }
    }
    const shouldApplyStagePose = source === 'stage'
      && isRunning.value
      && isAppPlusRuntime
      && isAppModeEnabled(selectedMode.value)

    if (source === 'stage' && (bridgePoseResultCount.value === 1 || bridgePoseResultCount.value % 20 === 0)) {
      logLiveTrain(
        shouldApplyStagePose ? 'bridge:poseResult:stage:apply' : 'bridge:poseResult:stage:skip',
        {
          keypointCount: payload.keypointCount,
          visibleKeypointCount,
          fps: payload.fps,
          isRunning: isRunning.value,
          isAppPlusRuntime,
          selectedMode: selectedMode.value,
          useAppModeEnabled: isAppModeEnabled(selectedMode.value)
        }
      )
    }

    if (shouldApplyStagePose) {
      fps.value = payload.fps
      applyDetectedPoseFrame(flickerSafeStageKeypoints, payload.ts || Date.now(), 'bridge')
    }
    completeLatencyFrameAfterOverlay(source, payload, serviceT4)
  }

  const handleBridgeDebug = (event: BridgeDebugEventPayload) => {
    applyBridgeDebugEvent(bridgeDebugState, event)
  }

  const syncExpandedStageOrientation = (expanded: boolean) => {
    if (!isAppPlusRuntime) {
      return
    }
    const orientation = expanded ? 'landscape-primary' : 'portrait-primary'
    const locked = expanded
      ? lockAppLandscape('live-training:expanded')
      : lockAppPortrait('live-training:embedded')
    logLiveTrain('page:orientation', { expanded, orientation, locked })
  }

  const scheduleFrameSourceLayoutSync = (reason: string) => {
    if (typeof frameSource.syncLayout !== 'function') {
      return
    }
    void nextTick(() => {
      void frameSource.syncLayout?.(`${reason}:nextTick`)
    })
    ;[120, 320, 720, 1200].forEach((delay) => {
      setTimeout(() => {
        void frameSource.syncLayout?.(`${reason}:${delay}`)
      }, delay)
    })
  }

  watch([currentSnapshotPath, currentSnapshotVersion, currentSnapshotTimestamp, isRunning, selectedMode], ([path, version, timestampMs, running, mode]) => {
    if (!running || !shouldUseAppRemotePose(mode)) {
      return
    }
    appRemotePoseScheduler.schedule(path, version, timestampMs)
  })

  watch([previewMirrored, snapshotMirrored, overlayMirrorX], () => {
    logLiveTrain('mirror:state', {
      previewMirrored: previewMirrored.value,
      snapshotMirrored: snapshotMirrored.value,
      overlayMirrorX: overlayMirrorX.value,
      activeFrameSourceKind
    })
  }, { immediate: true })

  watch(isExpanded, (expanded) => {
    syncExpandedStageOrientation(expanded)
    scheduleFrameSourceLayoutSync(`appLive:nvue:expanded-${expanded ? 'landscape' : 'embedded'}`)
  }, { immediate: true })

  onMounted(() => {
    scheduleLiveCameraSupportRefresh()
    logLiveTrain('page:mount', {
      platform: resolveRuntimePlatform(),
      supportsLiveTrainingEntry,
      supportsLiveCamera: supportsLiveCamera.value,
      activeFrameSourceKind,
      nativePreviewComponentId,
      browserSourceSupported: isBrowserFrameSourceSupported(),
      appLivePusherSourceSupported: isAppLivePusherFrameSourceSupported()
    })
    if (typeof document !== 'undefined') {
      document.addEventListener('plusready', refreshLiveCameraSupport)
    }
  })

  onShow(() => {
    scheduleLiveCameraSupportRefresh()
    logLiveTrain('page:show', {
      supportsLiveCamera: supportsLiveCamera.value,
      activeFrameSourceKind,
      isRunning: isRunning.value,
      isStarting: isStarting.value
    })
  })

  onBeforeUnmount(() => {
    clearLiveCameraSupportTimers()
    appRemotePoseScheduler.reset()
    syncExpandedStageOrientation(false)
    if (typeof document !== 'undefined') {
      document.removeEventListener('plusready', refreshLiveCameraSupport)
    }
  })

  restoreRecentRecord()

  return {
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
    isStarting,
    isRunning,
    isExpanded,
    isAppPlusRuntime,
    activeFrameSourceKind,
    nativePreviewComponentId,
    nativeLivePusherRef,
    cameraFacing,
    previewMirrored,
    snapshotMirrored,
    overlayMirrorX,
    isMirrored,
    startPromptVisible,
    errorMessage,
    cameraStatusLabel,
    ballStatusLabel,
    phaseLabel,
    coachLabel,
    heroDescription,
    heroMetrics,
    heroFootnote,
    statusCards,
    performanceCards,
    modeSpecificMetrics,
    trainingHudStats,
    shotRuntimeSummary,
    liveMomentum,
    trainingSummary,
    trainingTargets,
    recentRecord,
    currentKeypoints,
    currentBallBox,
    currentHandBox,
    currentTrackingPoint,
    poseDebugMessage,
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
    formatTrainingRecordTime,
    // AppPoseRenderBridge 联动（App-Plus 主舞台专用）
    currentSnapshotPath,
    currentSnapshotVersion,
    currentSnapshotLatency,
    latencyCompletedFrameId,
    bridgeInternalDetectorEnabled,
    bridgeOverlayPoseJson,
    bridgeOverlayStateJson,
    targetDurationMs,
    targetTimeLeftMs,
    targetProgressRatio,
    challengeDurationMs,
    challengeTimeLeftMs,
    challengeProgressRatio,
    challengeCompleted,
    lastHitFeedback,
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
    handlePoseResult,
    handleLatencyFrameDropped,
    handleBridgeDebug
  }
}
