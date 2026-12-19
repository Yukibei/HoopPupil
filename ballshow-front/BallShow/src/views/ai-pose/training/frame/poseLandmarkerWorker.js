const TASKS_VISION_URL = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.3.0/+esm'
const TASKS_VISION_WASM_URL = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.3.0/wasm'
const POSE_MODEL_URLS = {
  GPU: 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_heavy/float16/latest/pose_landmarker_heavy.task',
  CPU: 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/latest/pose_landmarker_full.task',
}

let poseLandmarker = null

async function createPoseLandmarker() {
  const { FilesetResolver, PoseLandmarker } = await import(/* @vite-ignore */ TASKS_VISION_URL)
  const filesetResolver = await FilesetResolver.forVisionTasks(TASKS_VISION_WASM_URL)
  const createWithDelegate = (delegate) => PoseLandmarker.createFromOptions(filesetResolver, {
    baseOptions: { modelAssetPath: POSE_MODEL_URLS[delegate], delegate },
    numPoses: 1,
    runningMode: 'VIDEO',
    minPoseDetectionConfidence: 0.5,
    minPosePresenceConfidence: 0.5,
    minTrackingConfidence: 0.5,
  })

  try {
    poseLandmarker = await createWithDelegate('GPU')
    return 'GPU'
  } catch {
    poseLandmarker = await createWithDelegate('CPU')
    return 'CPU'
  }
}

self.addEventListener('message', async ({ data }) => {
  if (data?.type === 'initialize') {
    try {
      const delegate = await createPoseLandmarker()
      self.postMessage({ type: 'ready', delegate })
    } catch (error) {
      self.postMessage({
        type: 'initialize-error',
        message: error instanceof Error ? error.message : String(error),
      })
    }
    return
  }

  if (data?.type !== 'detect') return

  try {
    const result = poseLandmarker.detectForVideo(data.bitmap, data.timestamp)
    self.postMessage({
      type: 'result',
      requestId: data.requestId,
      landmarks: result.landmarks?.[0] || [],
    })
  } catch (error) {
    self.postMessage({
      type: 'detect-error',
      requestId: data.requestId,
      message: error instanceof Error ? error.message : String(error),
    })
  } finally {
    data.bitmap?.close()
  }
})
