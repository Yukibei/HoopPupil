import { createPoseLandmarkerClient } from './frame/poseLandmarkerClient.js'

const KEYPOINT_MAPPING = [
  ['nose', 0], ['left_eye', 2], ['right_eye', 5], ['left_ear', 7], ['right_ear', 8], ['left_shoulder', 11], ['right_shoulder', 12],
  ['left_elbow', 13], ['right_elbow', 14], ['left_wrist', 15], ['right_wrist', 16], ['left_pinky', 17], ['right_pinky', 18], ['left_index', 19],
  ['right_index', 20], ['left_thumb', 21], ['right_thumb', 22], ['left_hip', 23], ['right_hip', 24], ['left_knee', 25], ['right_knee', 26],
  ['left_ankle', 27], ['right_ankle', 28], ['left_heel', 29], ['right_heel', 30], ['left_foot_index', 31], ['right_foot_index', 32],
]

let poseLandmarkerPromise = null
let previousSmoothedKeypoints = null
let previousSmoothingTimestamp = 0
const SMOOTHING_REFERENCE_FRAME_MS = 33
const SMOOTHING_RESET_GAP_MS = 250

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

function midpoint(left, right) {
  if (!left || !right) {
    return null
  }
  return { x: (left.x + right.x) / 2, y: (left.y + right.y) / 2 }
}

export function smoothKeypoints(previousKeypoints, currentKeypoints, alpha = 0.4) {
  if (!currentKeypoints?.length) {
    return []
  }
  if (!previousKeypoints?.length) {
    return currentKeypoints
  }

  const previousMap = Object.fromEntries(previousKeypoints.map((item) => [item.name, item]))
  return currentKeypoints.map((current) => {
    const previous = previousMap[current.name]
    if (!previous) {
      return current
    }
    return {
      ...current,
      x: clamp(previous.x * (1 - alpha) + current.x * alpha, 0, 1),
      y: clamp(previous.y * (1 - alpha) + current.y * alpha, 0, 1),
      confidence: current.confidence,
    }
  })
}

export function buildKeypoints(landmarks, timestamp = performance.now()) {
  if (!landmarks?.length) {
    previousSmoothedKeypoints = null
    previousSmoothingTimestamp = 0
    return []
  }

  const rawKeypoints = KEYPOINT_MAPPING.map(([name, index]) => {
    const landmark = landmarks[index]
    return {
      name,
      x: clamp(landmark?.x ?? 0, 0, 1),
      y: clamp(landmark?.y ?? 0, 0, 1),
      confidence: clamp(landmark?.visibility ?? 0, 0, 1),
    }
  })

  const elapsedSincePrevious = previousSmoothingTimestamp > 0
    ? timestamp - previousSmoothingTimestamp
    : SMOOTHING_REFERENCE_FRAME_MS
  const shouldResetSmoothing = !Number.isFinite(elapsedSincePrevious)
    || elapsedSincePrevious > SMOOTHING_RESET_GAP_MS
    || elapsedSincePrevious <= 0
  if (shouldResetSmoothing) {
    previousSmoothedKeypoints = null
  }
  const elapsed = shouldResetSmoothing
    ? SMOOTHING_REFERENCE_FRAME_MS
    : Math.min(elapsedSincePrevious, SMOOTHING_RESET_GAP_MS)
  const alpha = 1 - Math.pow(1 - 0.4, elapsed / SMOOTHING_REFERENCE_FRAME_MS)
  const smoothed = smoothKeypoints(previousSmoothedKeypoints, rawKeypoints, alpha)
  previousSmoothedKeypoints = smoothed
  previousSmoothingTimestamp = timestamp
  return smoothed
}

export function buildKeypointMap(keypoints) {
  const map = {}
  keypoints.forEach((keypoint) => {
    if (keypoint.confidence >= 0.3) {
      map[keypoint.name] = keypoint
    }
  })
  return map
}

export function resolveTrackingPoint(mode, keypointMap) {
  const leftWrist = keypointMap.left_wrist
  const rightWrist = keypointMap.right_wrist

  if (mode === 'dribble_touch') {
    const activeWrist = leftWrist && rightWrist
      ? (leftWrist.y > rightWrist.y ? leftWrist : rightWrist)
      : (leftWrist || rightWrist || null)

    return activeWrist
      ? { x: activeWrist.x, y: clamp(activeWrist.y + 0.06, 0, 1) }
      : null
  }

  if (mode === 'shooting_form') {
    const releasePoint = midpoint(leftWrist, rightWrist) || leftWrist || rightWrist || null
    return releasePoint
      ? { x: releasePoint.x, y: clamp(releasePoint.y - 0.04, 0, 1) }
      : null
  }

  if (mode === 'defense_slide') {
    return midpoint(keypointMap.left_hip, keypointMap.right_hip)
      || midpoint(keypointMap.left_shoulder, keypointMap.right_shoulder)
      || null
  }

  return midpoint(leftWrist, rightWrist)
    || leftWrist
    || rightWrist
    || midpoint(keypointMap.left_shoulder, keypointMap.right_shoulder)
    || null
}

async function createPoseLandmarker() {
  const client = createPoseLandmarkerClient()
  await client.ready
  return client
}

export async function getPoseLandmarker() {
  if (!poseLandmarkerPromise) {
    poseLandmarkerPromise = createPoseLandmarker().catch((error) => {
      poseLandmarkerPromise = null
      throw error
    })
  }
  return poseLandmarkerPromise
}

export function resetPoseSmoothing() {
  previousSmoothedKeypoints = null
  previousSmoothingTimestamp = 0
}

export function resetPoseLandmarker() {
  const activePromise = poseLandmarkerPromise
  poseLandmarkerPromise = null
  resetPoseSmoothing()
  activePromise?.then((client) => client.close()).catch(() => {})
}

export function resolveTrackedPoint(mode, poseTrackingPoint, ballTrackingPoint) {
  if (mode === 'dribble_touch' && ballTrackingPoint) {
    return { point: ballTrackingPoint, source: 'ball' }
  }
  return { point: poseTrackingPoint, source: poseTrackingPoint ? 'pose' : '' }
}
