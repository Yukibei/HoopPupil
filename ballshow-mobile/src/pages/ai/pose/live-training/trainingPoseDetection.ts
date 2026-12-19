const TASKS_VISION_URL = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/+esm'
const TASKS_VISION_WASM_URL = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm'
const POSE_MODEL_URL = '/static/models/pose_landmarker_lite.task'

const KEYPOINT_MAPPING = [
  ['nose', 0], ['left_eye', 2], ['right_eye', 5], ['left_ear', 7], ['right_ear', 8], ['left_shoulder', 11], ['right_shoulder', 12],
  ['left_elbow', 13], ['right_elbow', 14], ['left_wrist', 15], ['right_wrist', 16], ['left_pinky', 17], ['right_pinky', 18], ['left_index', 19],
  ['right_index', 20], ['left_thumb', 21], ['right_thumb', 22], ['left_hip', 23], ['right_hip', 24], ['left_knee', 25], ['right_knee', 26],
  ['left_ankle', 27], ['right_ankle', 28], ['left_heel', 29], ['right_heel', 30], ['left_foot_index', 31], ['right_foot_index', 32]
] as const

export interface NormalizedKeypoint {
  name: string
  x: number
  y: number
  confidence: number
}

export type KeypointMap = Record<string, NormalizedKeypoint>

interface BuildKeypointMapOptions {
  minConfidence?: number
  relaxedNames?: string[]
  relaxedConfidence?: number
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))
const FLICKER_HOLD_MS = 250
const FLICKER_MIN_KEYPOINTS = 8
const FLICKER_MIN_CONFIDENCE = 0.24
const FLICKER_SUMMARY_MS = 30_000

let poseLandmarkerPromise: Promise<any> | null = null
let previousSmoothedKeypoints: NormalizedKeypoint[] | null = null
let previousReliableKeypoints: NormalizedKeypoint[] | null = null
let previousReliableAt = 0
let flickerWindowStartedAt = 0
let flickerTotalFrames = 0
let flickerReuseFrames = 0
let flickerClearFrames = 0

const resolveLandmarkConfidence = (landmark: { x?: number; y?: number; visibility?: number; presence?: number } | undefined) => {
  if (!landmark) return 0
  if (typeof landmark.visibility === 'number') return clamp(landmark.visibility, 0, 1)
  if (typeof landmark.presence === 'number') return clamp(landmark.presence, 0, 1)
  return Number.isFinite(landmark.x) && Number.isFinite(landmark.y) ? 1 : 0
}

const cloneKeypoints = (keypoints: NormalizedKeypoint[]) =>
  keypoints.map((item) => ({ ...item }))

const countVisibleKeypoints = (keypoints: NormalizedKeypoint[]) =>
  keypoints.filter((item) => item.confidence >= FLICKER_MIN_CONFIDENCE).length

const averageConfidence = (keypoints: NormalizedKeypoint[]) =>
  keypoints.length ? keypoints.reduce((sum, item) => sum + item.confidence, 0) / keypoints.length : 0

const recordFlickerFrame = (kind: 'normal' | 'reuse' | 'clear') => {
  const now = Date.now()
  if (!flickerWindowStartedAt) flickerWindowStartedAt = now
  flickerTotalFrames += 1
  if (kind === 'reuse') flickerReuseFrames += 1
  if (kind === 'clear') flickerClearFrames += 1
  if (now - flickerWindowStartedAt < FLICKER_SUMMARY_MS) return
  console.log('[FLICKER] summary', {
    source: 'browser-pose',
    totalFrames: flickerTotalFrames,
    reuseFrames: flickerReuseFrames,
    clearFrames: flickerClearFrames,
    reuseRatio: flickerTotalFrames ? Number((flickerReuseFrames / flickerTotalFrames).toFixed(3)) : 0
  })
  flickerWindowStartedAt = now
  flickerTotalFrames = 0
  flickerReuseFrames = 0
  flickerClearFrames = 0
}

const reusePreviousKeypoints = (reason: string, visibleCount: number, keypointCount: number) => {
  const now = Date.now()
  const ageMs = previousReliableAt > 0 ? now - previousReliableAt : Number.POSITIVE_INFINITY
  if (previousReliableKeypoints?.length && ageMs <= FLICKER_HOLD_MS) {
    recordFlickerFrame('reuse')
    console.log('[FLICKER] reuse-last-keypoints', {
      source: 'browser-pose',
      reason,
      ageMs: Math.max(0, Math.round(ageMs)),
      visibleKeypointCount: visibleCount,
      keypointCount
    })
    return cloneKeypoints(previousReliableKeypoints)
  }
  recordFlickerFrame('clear')
  previousSmoothedKeypoints = null
  previousReliableKeypoints = null
  previousReliableAt = 0
  return [] as NormalizedKeypoint[]
}

const mergeLowConfidenceKeypoints = (keypoints: NormalizedKeypoint[]) => {
  if (!previousReliableKeypoints?.length) return keypoints
  const previousMap = Object.fromEntries(previousReliableKeypoints.map((item) => [item.name, item])) as KeypointMap
  let reusedCount = 0
  const merged = keypoints.map((item) => {
    const previous = previousMap[item.name]
    if (!previous || item.confidence >= FLICKER_MIN_CONFIDENCE) return item
    reusedCount += 1
    return {
      ...previous,
      confidence: Math.max(item.confidence, previous.confidence * 0.94)
    }
  })
  if (reusedCount > 0) {
    console.log('[FLICKER] reuse-low-confidence-keypoints', {
      source: 'browser-pose',
      reason: 'single-keypoint-low-confidence',
      reusedCount
    })
  }
  return merged
}

export const buildKeypoints = (landmarks: Array<{ x?: number; y?: number; visibility?: number; presence?: number }> = []) => {
  if (!landmarks.length) {
    return reusePreviousKeypoints('detector-null', 0, 0)
  }

  const rawKeypoints = KEYPOINT_MAPPING.map(([name, index]) => {
    const landmark = landmarks[index]

    return {
      name,
      x: clamp(landmark?.x ?? 0, 0, 1),
      y: clamp(landmark?.y ?? 0, 0, 1),
      confidence: resolveLandmarkConfidence(landmark)
    }
  })
  const rawVisibleCount = countVisibleKeypoints(rawKeypoints)
  if (
    rawKeypoints.length < FLICKER_MIN_KEYPOINTS ||
    rawVisibleCount < FLICKER_MIN_KEYPOINTS ||
    averageConfidence(rawKeypoints) < FLICKER_MIN_CONFIDENCE
  ) {
    return reusePreviousKeypoints('frame-low-confidence', rawVisibleCount, rawKeypoints.length)
  }
  const safeRawKeypoints = mergeLowConfidenceKeypoints(rawKeypoints)

  if (!previousSmoothedKeypoints?.length) {
    previousSmoothedKeypoints = safeRawKeypoints
    previousReliableKeypoints = cloneKeypoints(safeRawKeypoints)
    previousReliableAt = Date.now()
    recordFlickerFrame('normal')
    return safeRawKeypoints
  }

  const previousMap = Object.fromEntries(previousSmoothedKeypoints.map((item) => [item.name, item])) as KeypointMap
  const smoothed = safeRawKeypoints.map((item) => {
    const previous = previousMap[item.name]

    if (!previous) {
      return item
    }

    return {
      ...item,
      x: clamp(previous.x * 0.62 + item.x * 0.38, 0, 1),
      y: clamp(previous.y * 0.62 + item.y * 0.38, 0, 1)
    }
  })

  previousSmoothedKeypoints = smoothed
  previousReliableKeypoints = cloneKeypoints(smoothed)
  previousReliableAt = Date.now()
  recordFlickerFrame('normal')
  return smoothed
}

export const buildKeypointMap = (
  keypoints: NormalizedKeypoint[],
  options: BuildKeypointMapOptions = {}
) =>
  keypoints.reduce<KeypointMap>((result, item) => {
    const minConfidence = typeof options.minConfidence === 'number' ? options.minConfidence : 0.24
    const relaxedConfidence = typeof options.relaxedConfidence === 'number' ? options.relaxedConfidence : minConfidence
    const relaxedNames = options.relaxedNames || []
    const threshold = relaxedNames.includes(item.name) ? relaxedConfidence : minConfidence
    if (item.confidence >= threshold) {
      result[item.name] = item
    }

    return result
  }, {})

const LIVE_TRAIN_LOG_PREFIX = '[LIVE-TRAIN]'
const logModel = (tag: string, payload?: unknown) => {
  if (payload === undefined) {
    console.log(`${LIVE_TRAIN_LOG_PREFIX} ${tag}`)
  } else {
    console.log(`${LIVE_TRAIN_LOG_PREFIX} ${tag}`, payload)
  }
}

const createPoseLandmarker = async () => {
  logModel('model:import:begin', { url: TASKS_VISION_URL })
  const vision = await import(/* @vite-ignore */ TASKS_VISION_URL)
  logModel('model:import:done', { hasFilesetResolver: !!vision?.FilesetResolver, hasPoseLandmarker: !!vision?.PoseLandmarker })
  const { FilesetResolver, PoseLandmarker } = vision
  const filesetResolver = await FilesetResolver.forVisionTasks(TASKS_VISION_WASM_URL)
  logModel('model:fileset:ready', { wasmUrl: TASKS_VISION_WASM_URL })

  const sharedOptions = {
    numPoses: 1,
    runningMode: 'VIDEO',
    minPoseDetectionConfidence: 0.24,
    minPosePresenceConfidence: 0.24,
    minTrackingConfidence: 0.24
  }

  try {
    const gpuLandmarker = await PoseLandmarker.createFromOptions(filesetResolver, {
      baseOptions: { modelAssetPath: POSE_MODEL_URL, delegate: 'GPU' },
      ...sharedOptions
    })
    logModel('model:create:gpu-ok')
    return gpuLandmarker
  } catch (gpuError) {
    logModel('model:create:gpu-failed', {
      message: gpuError instanceof Error ? gpuError.message : String(gpuError)
    })
    try {
      const cpuLandmarker = await PoseLandmarker.createFromOptions(filesetResolver, {
        baseOptions: { modelAssetPath: POSE_MODEL_URL, delegate: 'CPU' },
        ...sharedOptions
      })
      logModel('model:create:cpu-ok')
      return cpuLandmarker
    } catch (cpuError) {
      logModel('model:create:cpu-failed', {
        message: cpuError instanceof Error ? cpuError.message : String(cpuError)
      })
      throw cpuError
    }
  }
}

export const getPoseLandmarker = async () => {
  if (!poseLandmarkerPromise) {
    logModel('model:getPoseLandmarker:firstInvoke')
    poseLandmarkerPromise = createPoseLandmarker().catch((error) => {
      poseLandmarkerPromise = null
      logModel('model:getPoseLandmarker:rejected', { message: error instanceof Error ? error.message : String(error) })
      throw error
    })
  }

  return poseLandmarkerPromise
}

export const resetPoseDetectionState = () => {
  previousSmoothedKeypoints = null
  previousReliableKeypoints = null
  previousReliableAt = 0
  flickerWindowStartedAt = 0
  flickerTotalFrames = 0
  flickerReuseFrames = 0
  flickerClearFrames = 0
}
