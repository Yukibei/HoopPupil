function waitForVideo(video, eventName, signal) {
  return new Promise((resolve, reject) => {
    signal?.throwIfAborted()
    const finish = (error) => {
      clearTimeout(timeout)
      video.removeEventListener(eventName, onReady)
      video.removeEventListener('error', onError)
      signal?.removeEventListener('abort', onAbort)
      if (error) reject(error)
      else resolve()
    }
    const onReady = () => finish()
    const onError = () => finish(new Error('视频帧读取失败'))
    const onAbort = () => finish(signal.reason)
    const timeout = setTimeout(onError, 10000)
    video.addEventListener(eventName, onReady, { once: true })
    video.addEventListener('error', onError, { once: true })
    signal?.addEventListener('abort', onAbort, { once: true })
  })
}

export async function verifyVideoPlayback(url, signal) {
  const video = document.createElement('video')
  try {
    video.preload = 'auto'
    video.muted = true
    const ready = waitForVideo(video, 'loadeddata', signal)
    video.src = url
    await ready
    if (!video.videoWidth) throw new Error('浏览器无法解码视频画面。')
  } finally {
    video.removeAttribute('src')
    video.load()
  }
}

export async function* readVideoFrames(file, timestamps, { maxWidth = Infinity, signal } = {}) {
  const objectUrl = URL.createObjectURL(file)
  const video = document.createElement('video')
  try {
    video.preload = 'auto'
    video.muted = true
    const ready = waitForVideo(video, 'loadeddata', signal)
    video.src = objectUrl
    await ready
    const canvas = document.createElement('canvas')
    const context = canvas.getContext('2d')
    if (!context || !video.videoWidth || !video.videoHeight) throw new Error('视频画面不可用')
    canvas.width = Math.min(video.videoWidth, maxWidth)
    canvas.height = Math.max(1, Math.round(video.videoHeight * canvas.width / video.videoWidth))

    for (const timestamp of timestamps) {
      signal?.throwIfAborted()
      const time = Number.isFinite(video.duration) ? Math.min(timestamp, Math.max(0, video.duration - 0.05)) : timestamp
      if (Math.abs(video.currentTime - time) > 0.001) {
        const seek = waitForVideo(video, 'seeked', signal)
        video.currentTime = time
        await seek
      }
      context.drawImage(video, 0, 0, canvas.width, canvas.height)
      const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.9))
      if (!blob) throw new Error('视频帧导出失败')
      signal?.throwIfAborted()
      yield { timestamp, blob }
    }
  } finally {
    video.removeAttribute('src')
    video.load()
    URL.revokeObjectURL(objectUrl)
  }
}
