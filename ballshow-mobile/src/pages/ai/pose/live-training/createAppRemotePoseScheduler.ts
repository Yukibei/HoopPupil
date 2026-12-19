import { analyzeEnhancedPose, getPoseTask } from '../../../../api/ai/pose'
import { resolveErrorMessage, sleep } from '../../../../utils/format'
import { prepareAppRemotePoseUploadPath } from './appRemotePoseUpload'
import type { LiveTrainingModeKey } from './liveTrainingModes'
import type { NormalizedKeypoint } from './trainingPoseDetection'

const APP_REMOTE_POSE_POLL_INTERVAL_MS = 350
const APP_REMOTE_POSE_MAX_POLL_TIMES = 20
const APP_REMOTE_POSE_MAX_CONCURRENT_TASKS = 2
const APP_REMOTE_POSE_PROGRESS_LOG_INTERVAL = 10
const APP_REMOTE_POSE_MIN_CONFIDENCE = 0.24
const APP_REMOTE_POSE_INFERRED_CONFIDENCE = 1
const APP_REMOTE_POSE_ALL_ZERO_CONFIDENCE_FALLBACK = 0.6
const APP_REMOTE_POSE_MIN_LOCATED_POINTS_FOR_FALLBACK = 5
const BALL_DETECT_DISABLED = true
const REMOTE_POSE_17_KEYPOINT_NAMES = [
  'nose',
  'left_eye',
  'right_eye',
  'left_ear',
  'right_ear',
  'left_shoulder',
  'right_shoulder',
  'left_elbow',
  'right_elbow',
  'left_wrist',
  'right_wrist',
  'left_hip',
  'right_hip',
  'left_knee',
  'right_knee',
  'left_ankle',
  'right_ankle'
] as const

interface AppRemotePoseSnapshot {
  path: string
  version: number
  timestampMs: number
}

export interface AppRemotePoseResultPayload {
  keypoints: NormalizedKeypoint[]
  keypointCount: number
  visibleKeypointCount: number
  averageConfidence: number
  fps: number
  frameWidth: number
  frameHeight: number
  ts: number
}

interface CreateAppRemotePoseSchedulerOptions {
  isAppPlusRuntime: boolean
  getIsStarting: () => boolean
  getIsRunning: () => boolean
  getSelectedMode: () => LiveTrainingModeKey
  shouldScheduleMode: (mode: LiveTrainingModeKey) => boolean
  getBridgeDetectorReady: () => boolean
  setPoseDebugMessage: (value: string) => void
  setBridgeLastError: (value: string) => void
  setBridgeOverlayPoseJson: (value: string) => void
  resetBridgeDetectorState: () => void
  handlePoseDetectorReady: (payload: { delegate?: 'GPU' | 'CPU'; ts?: number }) => void
  handlePoseResult: (payload: AppRemotePoseResultPayload) => void
  log: (tag: string, payload?: unknown) => void
}

interface ParsedRemotePoseTaskKeypoints {
  keypoints: NormalizedKeypoint[]
  locatedKeypointCount: number
  rawPointKeys: string[]
  sourceKind: 'keypoints' | 'keypointsJson' | 'none'
  usedAllZeroConfidenceFallback: boolean
}

const isRemotePoseTaskCompletedStatus = (status: string) => {
  const normalized = String(status || '').trim().toLowerCase()
  return normalized === '1' || normalized === 'success' || normalized === 'done' || normalized === 'completed'
}

const normalizeRemotePoseUnit = (value: unknown) => {
  const parsed = Number(value)
  if (!Number.isFinite(parsed)) {
    return 0
  }
  if (parsed >= 0 && parsed <= 1) {
    return parsed
  }
  if (parsed >= 0 && parsed <= 100) {
    return parsed / 100
  }
  return 0
}

const normalizeRemotePoseUnitOrNull = (value: unknown) => {
  if (value === null || value === undefined || value === '') {
    return null
  }
  const parsed = Number(value)
  if (!Number.isFinite(parsed)) {
    return null
  }
  if (parsed >= 0 && parsed <= 1) {
    return parsed
  }
  if (parsed >= 0 && parsed <= 100) {
    return parsed / 100
  }
  return null
}

const resolveRemotePoseConfidence = (point: Record<string, unknown>) => {
  const candidates = [
    point.confidence,
    point.visibility,
    point.score,
    point.presence,
    point.probability,
    point.likelihood,
    point.conf
  ]
  for (let index = 0; index < candidates.length; index += 1) {
    const normalized = normalizeRemotePoseUnitOrNull(candidates[index])
    if (normalized !== null) {
      return normalized
    }
  }
  return APP_REMOTE_POSE_INFERRED_CONFIDENCE
}

const resolveRemotePosePointName = (point: Record<string, unknown>, index: number, sourceLength: number) => {
  const directName = [
    point.name,
    point.part,
    point.label,
    point.landmark,
    point.type
  ].find((item) => typeof item === 'string' && item.trim())

  if (typeof directName === 'string' && directName.trim()) {
    return directName.trim()
  }

  if (sourceLength === REMOTE_POSE_17_KEYPOINT_NAMES.length) {
    return REMOTE_POSE_17_KEYPOINT_NAMES[index] || `point-${index}`
  }

  return `point-${index}`
}

const parseRemotePoseTaskKeypoints = (taskData: Record<string, unknown>): ParsedRemotePoseTaskKeypoints => {
  const direct = Array.isArray(taskData.keypoints) ? taskData.keypoints : null
  let parsedJson: unknown[] | null = null

  if (!direct && typeof taskData.keypointsJson === 'string' && taskData.keypointsJson.trim()) {
    try {
      const raw = JSON.parse(taskData.keypointsJson)
      parsedJson = Array.isArray(raw) ? raw : null
    } catch {
      parsedJson = null
    }
  }

  const source = direct || parsedJson || []
  const sourceKind: ParsedRemotePoseTaskKeypoints['sourceKind'] = direct
    ? 'keypoints'
    : parsedJson
      ? 'keypointsJson'
      : 'none'
  const firstPoint = (source[0] && typeof source[0] === 'object' ? source[0] : null) as Record<string, unknown> | null
  const keypoints = source
    .map((item, index) => {
      const point = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>
      return {
        name: resolveRemotePosePointName(point, index, source.length),
        x: normalizeRemotePoseUnit(point.x),
        y: normalizeRemotePoseUnit(point.y),
        confidence: resolveRemotePoseConfidence(point)
      }
    })
    .filter((item) => Number.isFinite(item.x) && Number.isFinite(item.y))
  const locatedKeypointCount = keypoints.filter((item) => item.x > 0 || item.y > 0).length
  const hasPositiveConfidence = keypoints.some((item) => item.confidence > 0)
  const shouldFallbackAllZeroConfidence = keypoints.length > 0
    && !hasPositiveConfidence
    && locatedKeypointCount >= Math.min(APP_REMOTE_POSE_MIN_LOCATED_POINTS_FOR_FALLBACK, keypoints.length)

  if (!shouldFallbackAllZeroConfidence) {
    return {
      keypoints,
      locatedKeypointCount,
      rawPointKeys: firstPoint ? Object.keys(firstPoint).slice(0, 8) : [],
      sourceKind,
      usedAllZeroConfidenceFallback: false
    }
  }

  return {
    keypoints: keypoints.map((item) => ({
      ...item,
      confidence: APP_REMOTE_POSE_ALL_ZERO_CONFIDENCE_FALLBACK
    })),
    locatedKeypointCount,
    rawPointKeys: firstPoint ? Object.keys(firstPoint).slice(0, 8) : [],
    sourceKind,
    usedAllZeroConfidenceFallback: true
  }
}

const shouldLogRemotePoseProgress = (version: number) =>
  version > 0 && (version <= 3 || version % APP_REMOTE_POSE_PROGRESS_LOG_INTERVAL === 0)

export const createAppRemotePoseScheduler = (options: CreateAppRemotePoseSchedulerOptions) => {
  if (BALL_DETECT_DISABLED) {
    console.log('[LATENCY] remote-ball-disabled', {
      stage: 'createAppRemotePoseScheduler:init'
    })
    return {
      beforeRequestSnapshot: () => true,
      reset: () => {
        options.setBridgeOverlayPoseJson('')
      },
      schedule: (_path: string, version: number) => {
        if (shouldLogRemotePoseProgress(version)) {
          console.log('[LATENCY] remote-ball-disabled', {
            stage: 'createAppRemotePoseScheduler:schedule',
            version
          })
        }
      }
    }
  }
  let sessionToken = 0
  let taskRunSeed = 0
  const activeTaskRuns = new Set<number>()
  let queuedSnapshot: AppRemotePoseSnapshot | null = null
  let lastQueuedVersion = 0
  let lastCompletedVersion = 0
  let lastAppliedVersion = 0
  let lastAppliedSnapshotAt = 0
  const getActiveDetectionCount = () => activeTaskRuns.size

  const reset = () => {
    sessionToken += 1
    activeTaskRuns.clear()
    queuedSnapshot = null
    lastQueuedVersion = 0
    lastCompletedVersion = 0
    lastAppliedVersion = 0
    lastAppliedSnapshotAt = 0
    options.setBridgeOverlayPoseJson('')
    if (options.isAppPlusRuntime) {
      options.resetBridgeDetectorState()
    }
  }

  const beforeRequestSnapshot = async () => {
    if (!options.isAppPlusRuntime || !options.shouldScheduleMode(options.getSelectedMode())) {
      return true
    }

    const hasActiveSession = options.getIsStarting() || options.getIsRunning()
    if (!hasActiveSession) {
      return false
    }

    const pendingVersion = queuedSnapshot?.version || lastQueuedVersion
    const activeDetectionCount = getActiveDetectionCount()
    const hasPendingRemotePose = activeDetectionCount > 0 || (!!pendingVersion && pendingVersion > lastCompletedVersion)
    if (hasPendingRemotePose && shouldLogRemotePoseProgress(pendingVersion)) {
      options.log('appPoseRemote:wait:skip-blocking', {
        pendingVersion,
        activeDetectionCount,
        lastCompletedVersion
      })
    }
    return true
  }

  const isSessionActive = (token: number) =>
    token === sessionToken && options.getIsRunning() && options.isAppPlusRuntime

  const pollTask = async (taskId: string, version: number, token: number) => {
    for (let index = 0; index < APP_REMOTE_POSE_MAX_POLL_TIMES; index += 1) {
      await sleep(APP_REMOTE_POSE_POLL_INTERVAL_MS)
      if (!isSessionActive(token)) {
        return null
      }

      const response = await getPoseTask(taskId)
      if (!isSessionActive(token)) {
        return null
      }

      const taskData = (response.data || {}) as Record<string, unknown>
      const status = String(taskData.status ?? '')
      if (shouldLogRemotePoseProgress(version)) {
        options.log(`appPoseRemote:poll#${index + 1}`, {
          taskId,
          status,
          hasKeypoints: Array.isArray(taskData.keypoints) || (typeof taskData.keypointsJson === 'string' && taskData.keypointsJson.trim().length > 0)
        })
      }
      const parsedKeypoints = parseRemotePoseTaskKeypoints(taskData)
      const keypoints = parsedKeypoints.keypoints
      if (parsedKeypoints.usedAllZeroConfidenceFallback && shouldLogRemotePoseProgress(version)) {
        options.log('appPoseRemote:confidence:fallbackAllZero', {
          taskId,
          sourceKind: parsedKeypoints.sourceKind,
          keypointCount: keypoints.length,
          locatedKeypointCount: parsedKeypoints.locatedKeypointCount,
          rawPointKeys: parsedKeypoints.rawPointKeys
        })
      }
      if (keypoints.length && shouldLogRemotePoseProgress(version)) {
        options.log('appPoseRemote:keypoints', {
          taskId,
          sourceKind: parsedKeypoints.sourceKind,
          keypointCount: keypoints.length,
          locatedKeypointCount: parsedKeypoints.locatedKeypointCount,
          rawPointKeys: parsedKeypoints.rawPointKeys,
          sampleNames: keypoints.slice(0, 8).map((item) => item.name)
        })
      }
      const isCompleted = isRemotePoseTaskCompletedStatus(status)
      const hasUsableCoordinates = parsedKeypoints.locatedKeypointCount > 0
      if (keypoints.length && (hasUsableCoordinates || isCompleted)) {
        return keypoints
      }
      if (keypoints.length && shouldLogRemotePoseProgress(version)) {
        options.log('appPoseRemote:keypoints:placeholder', {
          taskId,
          status,
          keypointCount: keypoints.length,
          locatedKeypointCount: parsedKeypoints.locatedKeypointCount,
          waitingForCompletion: !isCompleted
        })
      }

      if (status !== '' && status !== '0' && status !== '1') {
        const taskError = [taskData.errorMsg, taskData.msg, taskData.message]
          .map((item) => (typeof item === 'string' ? item.trim() : ''))
          .find(Boolean)
        throw new Error(taskError || '远端姿态分析失败')
      }
    }

    throw new Error('远端姿态分析轮询超时')
  }

  const runDetection = async (snapshot: AppRemotePoseSnapshot) => {
    const { path, version, timestampMs } = snapshot
    const token = sessionToken
    if (shouldLogRemotePoseProgress(version)) {
      options.log('appPoseRemote:submit', { version, path })
    }
    options.setPoseDebugMessage('远端姿态分析中')

    const preparedUpload = await prepareAppRemotePoseUploadPath(path)
    if (!isSessionActive(token)) {
      return
    }
    if ((preparedUpload.compressed || preparedUpload.fallbackReason) && shouldLogRemotePoseProgress(version)) {
      options.log('appPoseRemote:prepared', {
        version,
        sourcePath: path,
        uploadPath: preparedUpload.uploadPath || path,
        compressed: preparedUpload.compressed,
        fallbackReason: preparedUpload.fallbackReason || ''
      })
    }

    const submitResponse = await analyzeEnhancedPose(preparedUpload.uploadPath || path)
    if (!isSessionActive(token)) {
      return
    }

    const submitData = submitResponse.data
    const taskIdCandidate = typeof submitData === 'object' && submitData !== null
      ? (submitData as { taskId?: unknown }).taskId
      : submitData
    const taskId = String(taskIdCandidate ?? '').trim()
    if (shouldLogRemotePoseProgress(version)) {
      options.log('appPoseRemote:submit:returned', {
        version,
        compressed: preparedUpload.compressed,
        submitDataType: typeof submitData,
        taskId
      })
    }
    if (!taskId) {
      throw new Error('远端姿态分析未返回 taskId')
    }
    if (shouldLogRemotePoseProgress(version)) {
      options.log('appPoseRemote:task', { version, taskId })
    }

    const keypoints = await pollTask(taskId, version, token)
    if (!keypoints || !isSessionActive(token)) {
      return
    }
    if (version < lastAppliedVersion) {
      if (shouldLogRemotePoseProgress(version)) {
        options.log('appPoseRemote:result:stale', {
          version,
          taskId,
          keypointCount: keypoints.length,
          lastAppliedVersion
        })
      }
      return
    }

    const now = Date.now()
    const fps = lastAppliedSnapshotAt
      ? Number((1000 / Math.max(timestampMs - lastAppliedSnapshotAt, 16)).toFixed(1))
      : 1
    lastAppliedVersion = version
    lastAppliedSnapshotAt = timestampMs
    const visibleKeypointCount = keypoints.filter((item) => item.confidence >= APP_REMOTE_POSE_MIN_CONFIDENCE).length

    const payload: AppRemotePoseResultPayload = {
      keypoints,
      keypointCount: keypoints.length,
      visibleKeypointCount,
      averageConfidence: Number(
        (
          keypoints.reduce((sum, item) => sum + item.confidence, 0) /
          Math.max(keypoints.length, 1)
        ).toFixed(3)
      ),
      fps,
      frameWidth: 0,
      frameHeight: 0,
      ts: now
    }

    options.setBridgeOverlayPoseJson(JSON.stringify(payload))
    if (!options.getBridgeDetectorReady()) {
      options.handlePoseDetectorReady({ delegate: 'CPU', ts: now })
    }
    options.handlePoseResult(payload)
    if (shouldLogRemotePoseProgress(version)) {
      options.log('appPoseRemote:result', {
        version,
        taskId,
        keypointCount: payload.keypointCount,
        visibleKeypointCount: payload.visibleKeypointCount,
        averageConfidence: payload.averageConfidence,
        fps: payload.fps
      })
    }
  }

  const consumeQueue = async () => {
    if (getActiveDetectionCount() >= APP_REMOTE_POSE_MAX_CONCURRENT_TASKS) {
      return
    }

    const snapshot = queuedSnapshot
    if (!snapshot || snapshot.version <= lastCompletedVersion) {
      return
    }

    queuedSnapshot = null
    const taskRunId = ++taskRunSeed
    activeTaskRuns.add(taskRunId)
    try {
      await runDetection(snapshot)
      if (snapshot.version > lastCompletedVersion) {
        lastCompletedVersion = snapshot.version
      }
    } catch (error) {
      const message = resolveErrorMessage(error, '远端姿态分析失败')
      options.setBridgeLastError(`app-remote:${message}`)
      options.setPoseDebugMessage(message)
      options.log('appPoseRemote:error', {
        version: snapshot.version,
        message
      })
      if (snapshot.version > lastCompletedVersion) {
        lastCompletedVersion = snapshot.version
      }
    } finally {
      activeTaskRuns.delete(taskRunId)
      if (queuedSnapshot) {
        void consumeQueue()
      }
    }
  }

  const schedule = (path: string, version: number, timestampMs: number) => {
    if (!options.isAppPlusRuntime || !options.getIsRunning() || !options.shouldScheduleMode(options.getSelectedMode())) {
      return
    }
    if (options.getBridgeDetectorReady()) {
      if (shouldLogRemotePoseProgress(version)) {
        options.log('appPoseRemote:schedule:skip-local-detector-ready', {
          version
        })
      }
      return
    }
    if (!path || version <= lastQueuedVersion) {
      return
    }

    lastQueuedVersion = version
    queuedSnapshot = { path, version, timestampMs }
    void consumeQueue()
  }

  return {
    beforeRequestSnapshot,
    reset,
    schedule
  }
}
