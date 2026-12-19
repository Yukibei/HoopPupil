const MAX_CAPTURE_WIDTH = 960
const MAX_CAPTURE_HEIGHT = 540

function resolveCaptureSize(videoWidth, videoHeight) {
  if (!videoWidth || !videoHeight) return null

  const scale = Math.min(
    MAX_CAPTURE_WIDTH / videoWidth,
    MAX_CAPTURE_HEIGHT / videoHeight,
    1,
  )
  return {
    width: Math.max(2, Math.round(videoWidth * scale / 2) * 2),
    height: Math.max(2, Math.round(videoHeight * scale / 2) * 2),
  }
}

export function createTrainingFrameEncoder(quality) {
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('2d', { alpha: false })

  return {
    async encode(video) {
      if (!context || !video || video.readyState < 2) return null
      const size = resolveCaptureSize(video.videoWidth, video.videoHeight)
      if (!size) return null

      if (canvas.width !== size.width || canvas.height !== size.height) {
        canvas.width = size.width
        canvas.height = size.height
      }
      context.drawImage(video, 0, 0, size.width, size.height)

      const blob = await new Promise((resolve) => {
        canvas.toBlob(resolve, 'image/jpeg', quality)
      })
      return blob
    },
  }
}

export function encodeTrainingFrame(image, clientTimestamp) {
  if (!(image instanceof Blob) || !Number.isFinite(clientTimestamp)) return null
  const timestamp = new ArrayBuffer(Float64Array.BYTES_PER_ELEMENT)
  new DataView(timestamp).setFloat64(0, clientTimestamp, false)
  return new Blob([timestamp, image], { type: 'application/octet-stream' })
}
