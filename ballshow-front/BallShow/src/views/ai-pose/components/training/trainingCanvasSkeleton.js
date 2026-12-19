export const BONE_CONNECTIONS = [
  ['nose', 'neck', '#35a7ff'],
  ['neck', 'left_shoulder', '#35a7ff'],
  ['neck', 'right_shoulder', '#35a7ff'],
  ['left_shoulder', 'right_shoulder', '#35a7ff'],
  ['left_shoulder', 'left_elbow', '#35a7ff'],
  ['left_elbow', 'left_wrist', '#35a7ff'],
  ['right_shoulder', 'right_elbow', '#35a7ff'],
  ['right_elbow', 'right_wrist', '#35a7ff'],
  ['left_shoulder', 'left_hip', '#35a7ff'],
  ['right_shoulder', 'right_hip', '#35a7ff'],
  ['left_hip', 'pelvis', '#35a7ff'],
  ['pelvis', 'right_hip', '#35a7ff'],
  ['left_hip', 'right_hip', '#35a7ff'],
  ['left_hip', 'left_knee', '#35a7ff'],
  ['left_knee', 'left_ankle', '#35a7ff'],
  ['right_hip', 'right_knee', '#35a7ff'],
  ['right_knee', 'right_ankle', '#35a7ff'],
]

export const BODY_POINT_NAMES = [
  'nose', 'neck',
  'left_shoulder', 'right_shoulder', 'left_elbow', 'right_elbow',
  'left_wrist', 'right_wrist',
  'left_hip', 'pelvis', 'right_hip',
  'left_knee', 'right_knee',
  'left_ankle', 'right_ankle',
]

export function getBoneWidth(from, to) {
  if ((from === 'nose' && to === 'neck') || (from === 'neck' && to === 'nose')) return 8.2
  if (from.includes('shoulder') && to.includes('shoulder')) return 8.8
  if ((from.includes('shoulder') && to.includes('hip')) || (from.includes('hip') && to.includes('hip')) || from === 'pelvis' || to === 'pelvis') return 9.4
  if (from.includes('hip') || to.includes('hip') || from.includes('knee') || to.includes('knee')) return 8.2
  return 7.4
}

export function getPointRadius(name) {
  if (name === 'nose' || name === 'neck') return 8.4
  if (name.includes('shoulder') || name.includes('hip') || name === 'pelvis') return 8
  if (name.includes('elbow') || name.includes('knee')) return 7.4
  return 7
}

export function getPointColor(name) {
  return '#ffb31a'
}

const PERSON_BOUNDING_POINTS = [
  'nose', 'left_shoulder', 'right_shoulder', 'left_elbow', 'right_elbow',
  'left_wrist', 'right_wrist', 'left_hip', 'right_hip', 'left_knee',
  'right_knee', 'left_ankle', 'right_ankle',
]

export function drawPersonDetectionBounds(ctx, keypointMap, width, height) {
  const visiblePoints = PERSON_BOUNDING_POINTS
    .map((name) => keypointMap[name])
    .filter((point) => point && point.conf >= 0.42)
  const shoulders = ['left_shoulder', 'right_shoulder']
    .filter((name) => keypointMap[name]?.conf >= 0.42).length
  const hips = ['left_hip', 'right_hip']
    .filter((name) => keypointMap[name]?.conf >= 0.42).length
  if (visiblePoints.length < 6 || !shoulders || !hips) return

  const xs = visiblePoints.map((point) => point.x)
  const ys = visiblePoints.map((point) => point.y)
  const paddingX = Math.max(12, width * 0.025)
  const paddingY = Math.max(12, height * 0.025)
  const left = Math.max(0, Math.min(...xs) - paddingX)
  const top = Math.max(0, Math.min(...ys) - paddingY)
  const right = Math.min(width, Math.max(...xs) + paddingX)
  const bottom = Math.min(height, Math.max(...ys) + paddingY)

  ctx.save()
  ctx.strokeStyle = '#55c9ff'
  ctx.lineWidth = 2
  ctx.setLineDash([8, 6])
  ctx.strokeRect(left, top, right - left, bottom - top)
  ctx.setLineDash([])
  ctx.font = '600 13px sans-serif'
  const label = '人物识别'
  const labelWidth = ctx.measureText(label).width + 14
  const labelTop = top >= 24 ? top - 23 : top + 4
  ctx.fillStyle = '#102b3ccc'
  ctx.fillRect(left, labelTop, labelWidth, 20)
  ctx.fillStyle = '#e8f8ff'
  ctx.fillText(label, left + 7, labelTop + 14)
  ctx.restore()
}
