export function createTrainingCameraDetectionLoop({
  videoRef,
  isActive,
  getGeneration,
  getLandmarker,
  onVideoFrame,
  onFrame,
  onFailure,
}) {
  let frameHandle = 0
  let scheduler = 'animation'
  let lastVideoTime = -1

  function scheduleNextFrame(detectFrame) {
    const video = videoRef.value
    if (typeof video?.requestVideoFrameCallback === 'function'
      && typeof video.cancelVideoFrameCallback === 'function') {
      scheduler = 'video'
      frameHandle = video.requestVideoFrameCallback(detectFrame)
      return
    }

    scheduler = 'animation'
    frameHandle = window.requestAnimationFrame(detectFrame)
  }

  function stop() {
    if (!frameHandle) return
    const video = videoRef.value
    if (scheduler === 'video' && typeof video?.cancelVideoFrameCallback === 'function') {
      video.cancelVideoFrameCallback(frameHandle)
    } else {
      window.cancelAnimationFrame(frameHandle)
    }
    frameHandle = 0
  }

  function failIfCurrent(error, generation) {
    if (generation === getGeneration() && isActive()) onFailure(error)
  }

  function detectFrame(frameTime = performance.now()) {
    const video = videoRef.value
    const landmarker = getLandmarker()
    if (!isActive() || !landmarker || !video) return

    try {
      const hasNewVideoFrame = scheduler === 'video' || video.currentTime !== lastVideoTime
      if (video.readyState >= 2 && hasNewVideoFrame) {
        const timestamp = Number.isFinite(frameTime) ? frameTime : performance.now()
        const generation = getGeneration()
        lastVideoTime = video.currentTime
        onVideoFrame(video, timestamp)

        if (!landmarker.isBusy) {
          landmarker.detectForVideo(video, timestamp).then((result) => {
            if (!result || generation !== getGeneration() || !isActive()) return
            onFrame(result.landmarks?.[0] || [], timestamp)
          }).catch((error) => failIfCurrent(error, generation))
        }
      }
    } catch (error) {
      failIfCurrent(error, getGeneration())
      return
    }

    if (isActive()) scheduleNextFrame(detectFrame)
  }

  return {
    start() {
      stop()
      lastVideoTime = -1
      detectFrame()
    },
    stop() {
      stop()
      lastVideoTime = -1
    },
  }
}
