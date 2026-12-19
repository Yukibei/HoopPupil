export function createPoseLandmarkerClient() {
  const worker = new Worker(new URL('./poseLandmarkerWorker.js', import.meta.url), { type: 'module' })
  let closed = false
  let detecting = false
  let nextRequestId = 0
  let pendingDetection = null
  let resolveReady
  let rejectReady

  const ready = new Promise((resolve, reject) => {
    resolveReady = resolve
    rejectReady = reject
  })

  function fail(error) {
    if (closed) return
    closed = true
    rejectReady?.(error)
    rejectReady = null
    resolveReady = null
    if (pendingDetection) {
      clearTimeout(pendingDetection.timeoutId)
      pendingDetection.reject(error)
      pendingDetection = null
      detecting = false
    }
    worker.terminate()
  }

  worker.onmessage = ({ data }) => {
    if (data?.type === 'ready') {
      resolveReady?.(data.delegate)
      resolveReady = null
      rejectReady = null
      return
    }
    if (data?.type === 'initialize-error') {
      fail(new Error(data.message || '姿态识别模型初始化失败'))
      return
    }
    if (!pendingDetection || data?.requestId !== pendingDetection.requestId) return

    const request = pendingDetection
    pendingDetection = null
    detecting = false
    clearTimeout(request.timeoutId)
    if (data.type === 'detect-error') {
      request.reject(new Error(data.message || '姿态识别帧处理失败'))
    } else if (data.type === 'result') {
      request.resolve({ landmarks: data.landmarks?.length ? [data.landmarks] : [] })
    } else {
      request.reject(new Error('姿态识别 Worker 返回了未知响应'))
    }
  }

  worker.onerror = (event) => {
    event.preventDefault()
    fail(new Error(event.message || '姿态识别 Worker 已停止'))
  }

  worker.postMessage({ type: 'initialize' })

  return {
    ready,

    get isBusy() {
      return detecting
    },

    async detectForVideo(video, timestamp) {
      if (closed || detecting || !video) return null
      detecting = true

      let bitmap
      try {
        bitmap = await createImageBitmap(video)
      } catch (error) {
        detecting = false
        throw error
      }

      if (closed) {
        bitmap.close()
        detecting = false
        return null
      }

      const requestId = ++nextRequestId
      return new Promise((resolve, reject) => {
        const request = { requestId, resolve, reject, timeoutId: 0 }
        pendingDetection = request
        try {
          worker.postMessage({ type: 'detect', requestId, timestamp, bitmap }, [bitmap])
          request.timeoutId = window.setTimeout(() => {
            if (pendingDetection === request) fail(new Error('姿态识别 Worker 响应超时'))
          }, 3000)
        } catch (error) {
          pendingDetection = null
          detecting = false
          clearTimeout(request.timeoutId)
          bitmap.close()
          reject(error)
        }
      })
    },

    close() {
      fail(new Error('姿态识别 Worker 已关闭'))
    },
  }
}
