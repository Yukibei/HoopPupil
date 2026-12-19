function keypointMap(frame) {
  const points = Array.isArray(frame?.keypoints) ? frame.keypoints : []
  const map = new Map()
  points.forEach((kp) => {
    if (kp?.name) map.set(kp.name, kp)
  })
  return map
}

function avgY(...points) {
  const valid = points.filter((p) => p && Number.isFinite(Number(p.y)))
  if (!valid.length) return null
  return valid.reduce((sum, p) => sum + Number(p.y), 0) / valid.length
}

function distance(a, b) {
  if (!a || !b) return 0
  const dx = Number(a.x) - Number(b.x)
  const dy = Number(a.y) - Number(b.y)
  return Math.sqrt(dx * dx + dy * dy)
}

function confidence(kp) {
  return Number.isFinite(Number(kp?.confidence)) ? Number(kp.confidence) : 0
}

function scoreShotReleaseFrame(frame) {
  const points = keypointMap(frame)
  const leftShoulder = points.get('left_shoulder')
  const rightShoulder = points.get('right_shoulder')
  const leftElbow = points.get('left_elbow')
  const rightElbow = points.get('right_elbow')
  const leftWrist = points.get('left_wrist')
  const rightWrist = points.get('right_wrist')
  const nose = points.get('nose')

  const shoulderY = avgY(leftShoulder, rightShoulder)
  const wristY = avgY(leftWrist, rightWrist)
  const elbowY = avgY(leftElbow, rightElbow)
  const noseY = avgY(nose)
  if (shoulderY == null || wristY == null) {
    return -1
  }

  let score = 0

  // Release cue: wrist above shoulder (y smaller means higher in normalized coordinates).
  if (wristY < shoulderY) score += 3
  if (wristY < shoulderY - 0.05) score += 2

  // Stronger cue: wrist close to/above head line.
  if (noseY != null && wristY < noseY + 0.02) score += 2

  // Elbow raised near shoulder line helps exclude low dribble/pass frames.
  if (elbowY != null && elbowY < shoulderY + 0.03) score += 1.5

  // Arm extension cue.
  const leftExt = distance(leftShoulder, leftWrist)
  const rightExt = distance(rightShoulder, rightWrist)
  const ext = Math.max(leftExt, rightExt)
  if (ext > 0.2) score += 1
  if (ext > 0.28) score += 1

  const wristConf = Math.max(confidence(leftWrist), confidence(rightWrist))
  const shoulderConf = Math.max(confidence(leftShoulder), confidence(rightShoulder))
  score += Math.max(0, Math.min(1, wristConf)) * 1.2
  score += Math.max(0, Math.min(1, shoulderConf)) * 0.8

  return score
}

export function pickRepresentativeFrame(frames) {
  if (!Array.isArray(frames) || !frames.length) {
    return null
  }

  let best = null
  let bestScore = -Infinity

  for (const frame of frames) {
    if (!Array.isArray(frame?.keypoints) || !frame.keypoints.length) continue
    const score = scoreShotReleaseFrame(frame)
    if (score > bestScore) {
      bestScore = score
      best = frame
    }
  }

  return best || frames.find((frame) => Array.isArray(frame?.keypoints) && frame.keypoints.length) || frames[0]
}

export function generateKeyFrameThumbnails(videoUrl, frames) {
  if (!videoUrl || !frames?.length) return Promise.resolve()

  return new Promise((resolve) => {
    const video = document.createElement('video')
    video.muted = true
    video.playsInline = true
    video.preload = 'metadata'
    let index = 0

    function cleanup() {
      video.remove()
    }

    function captureNext() {
      if (index >= frames.length) {
        cleanup()
        resolve()
        return
      }

      const frame = frames[index]
      const timestamp = Math.max(0, Number(frame.timestampSec) || 0)

      video.onseeked = () => {
        try {
          const canvas = document.createElement('canvas')
          canvas.width = video.videoWidth
          canvas.height = video.videoHeight
          const ctx = canvas.getContext('2d')
          ctx?.drawImage(video, 0, 0)
          frame.thumbnailUrl = canvas.toDataURL('image/jpeg', 0.85)
        } catch {
          frame.thumbnailUrl = ''
        }

        index += 1
        captureNext()
      }

      video.onerror = () => {
        frame.thumbnailUrl = ''
        index += 1
        captureNext()
      }

      video.currentTime = timestamp
    }

    video.onloadedmetadata = () => {
      captureNext()
    }

    video.onerror = () => {
      cleanup()
      resolve()
    }

    video.src = videoUrl
  })
}

export function captureFrameBlob(videoUrl, timestampSec, mimeType = 'image/jpeg', quality = 0.92) {
  return new Promise((resolve, reject) => {
    if (!videoUrl) {
      reject(new Error('视频地址为空'))
      return
    }

    const video = document.createElement('video')
    video.muted = true
    video.playsInline = true
    video.preload = 'metadata'

    function cleanup() {
      video.remove()
    }

    video.onloadedmetadata = () => {
      video.currentTime = Math.max(0, Number(timestampSec) || 0)
    }

    video.onseeked = () => {
      try {
        const canvas = document.createElement('canvas')
        canvas.width = video.videoWidth
        canvas.height = video.videoHeight
        const ctx = canvas.getContext('2d')
        ctx?.drawImage(video, 0, 0)
        canvas.toBlob((blob) => {
          cleanup()
          if (!blob) {
            reject(new Error('视频帧转图片失败'))
            return
          }
          resolve(blob)
        }, mimeType, quality)
      } catch (error) {
        cleanup()
        reject(error)
      }
    }

    video.onerror = () => {
      cleanup()
      reject(new Error('视频帧读取失败'))
    }

    video.src = videoUrl
  })
}
