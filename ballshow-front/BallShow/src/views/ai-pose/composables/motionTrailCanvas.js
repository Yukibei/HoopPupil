const LIGHT_ROLE_COLORS = { handler: '#2563eb', drive: '#f59e0b', support: '#14b8a6' }
const DARK_ROLE_COLORS = { handler: '#fb7185', drive: '#fb923c', support: '#38bdf8' }

function getKeypointMap(frame) {
  return Object.fromEntries((Array.isArray(frame?.keypoints) ? frame.keypoints : []).map((point) => [point.name, point]))
}

function hasPose(frame) {
  return Array.isArray(frame?.keypoints) && frame.keypoints.length > 0
}

function average(values) {
  return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0
}

function sampleFrames(frames, activeFrameIndex, maxPoints = 18) {
  if (frames.length <= maxPoints) return frames
  const picked = new Map()
  for (let index = 0; index < maxPoints; index += 1) {
    const frameIndex = Math.round(index * (frames.length - 1) / (maxPoints - 1))
    picked.set(frameIndex, frames[frameIndex])
  }
  const activeIndex = frames.findIndex((frame) => Number(frame?.frameIndex) === Number(activeFrameIndex))
  if (activeIndex >= 0) picked.set(activeIndex, frames[activeIndex])
  return [...picked.entries()].sort((left, right) => left[0] - right[0]).map(([, frame]) => frame).filter(Boolean)
}

function projectPoint(point, canvas) {
  const paddingX = 20
  const paddingY = 18
  const width = canvas.width - paddingX * 2
  const height = canvas.height - paddingY * 2
  return {
    x: paddingX + Number(point.x || 0) * width,
    y: paddingY + Number(point.y || 0) * height
  }
}

function getBodyCenter(frame, canvas) {
  const pointMap = getKeypointMap(frame)
  const shoulderLeft = pointMap.left_shoulder
  const shoulderRight = pointMap.right_shoulder
  const hipLeft = pointMap.left_hip
  const hipRight = pointMap.right_hip
  if (!shoulderLeft || !shoulderRight || !hipLeft || !hipRight) return null
  return projectPoint({
    x: (shoulderLeft.x + shoulderRight.x + hipLeft.x + hipRight.x) / 4,
    y: (shoulderLeft.y + shoulderRight.y + hipLeft.y + hipRight.y) / 4
  }, canvas)
}

function pickMotionSide(frames, leftJoint, rightJoint) {
  const leftValues = []
  const rightValues = []
  frames.forEach((frame) => {
    const pointMap = getKeypointMap(frame)
    if (pointMap[leftJoint]) leftValues.push(Number(pointMap[leftJoint].y || 0))
    if (pointMap[rightJoint]) rightValues.push(Number(pointMap[rightJoint].y || 0))
  })
  return average(rightValues) < average(leftValues) ? 'right' : 'left'
}

function drawBackground(ctx, canvas, isDark) {
  const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height)
  gradient.addColorStop(0, isDark ? '#0b1017' : '#f8fbff')
  gradient.addColorStop(1, isDark ? '#121826' : '#eef6ff')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, canvas.width, canvas.height)

  ctx.strokeStyle = isDark ? 'rgba(248, 113, 113, 0.18)' : 'rgba(37, 99, 235, 0.16)'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.roundRect(12, 12, canvas.width - 24, canvas.height - 24, 18)
  ctx.stroke()

  ctx.strokeStyle = isDark ? 'rgba(248, 113, 113, 0.11)' : 'rgba(37, 99, 235, 0.09)'
  ctx.setLineDash([5, 5])
  ctx.beginPath()
  ctx.moveTo(canvas.width / 2, 18)
  ctx.lineTo(canvas.width / 2, canvas.height - 18)
  ctx.moveTo(18, canvas.height / 2)
  ctx.lineTo(canvas.width - 18, canvas.height / 2)
  ctx.stroke()
  ctx.setLineDash([])
}

function drawFallbackGlow(ctx, canvas, fallbackGrid, isDark) {
  if (!Array.isArray(fallbackGrid) || !fallbackGrid.length) return
  const rows = fallbackGrid.length
  const cols = fallbackGrid[0]?.length || 1
  const cellWidth = canvas.width / cols
  const cellHeight = canvas.height / rows
  fallbackGrid.forEach((row, rowIndex) => {
    row.forEach((value, colIndex) => {
      const numeric = Number(value || 0)
      if (numeric <= 0.03) return
      const centerX = colIndex * cellWidth + cellWidth / 2
      const centerY = rowIndex * cellHeight + cellHeight / 2
      const radius = Math.max(cellWidth, cellHeight) * (0.42 + numeric * 0.78)
      const gradient = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, radius)
      gradient.addColorStop(0, isDark ? 'rgba(248, 113, 113, 0.18)' : 'rgba(59, 130, 246, 0.2)')
      gradient.addColorStop(1, 'transparent')
      ctx.fillStyle = gradient
      ctx.fillRect(centerX - radius, centerY - radius, radius * 2, radius * 2)
    })
  })
}

function drawCurve(ctx, points) {
  if (points.length < 2) return
  ctx.beginPath()
  ctx.moveTo(points[0].x, points[0].y)
  for (let index = 1; index < points.length - 1; index += 1) {
    const current = points[index]
    const next = points[index + 1]
    ctx.quadraticCurveTo(current.x, current.y, (current.x + next.x) / 2, (current.y + next.y) / 2)
  }
  const last = points[points.length - 1]
  ctx.lineTo(last.x, last.y)
  ctx.stroke()
}

function drawTrailArrow(ctx, from, to, color) {
  const angle = Math.atan2(to.y - from.y, to.x - from.x)
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.moveTo(to.x, to.y)
  ctx.lineTo(to.x - Math.cos(angle - Math.PI / 6) * 7, to.y - Math.sin(angle - Math.PI / 6) * 7)
  ctx.lineTo(to.x - Math.cos(angle + Math.PI / 6) * 7, to.y - Math.sin(angle + Math.PI / 6) * 7)
  ctx.closePath()
  ctx.fill()
}

function drawBodyCenterTrail(ctx, canvas, frames, activeFrameIndex, isDark) {
  const points = frames
    .map((frame) => {
      const center = getBodyCenter(frame, canvas)
      return center ? { frameIndex: Number(frame.frameIndex), ...center } : null
    })
    .filter(Boolean)

  if (points.length < 2) return

  ctx.save()
  ctx.strokeStyle = isDark ? 'rgba(255, 241, 242, 0.22)' : 'rgba(15, 23, 42, 0.14)'
  ctx.lineWidth = 2
  ctx.setLineDash([8, 6])
  drawCurve(ctx, points)
  ctx.setLineDash([])
  points.forEach((point) => {
    ctx.beginPath()
    ctx.arc(point.x, point.y, point.frameIndex === Number(activeFrameIndex) ? 4.6 : 2.4, 0, Math.PI * 2)
    ctx.fillStyle = isDark ? 'rgba(255, 241, 242, 0.82)' : 'rgba(255, 255, 255, 0.92)'
    ctx.fill()
  })
  ctx.restore()
}

function drawRoleTrails(ctx, canvas, frames, roles, activeFrameIndex, isDark) {
  roles.forEach((role) => {
    const points = frames
      .map((frame) => {
        const point = getKeypointMap(frame)[role.key]
        return point ? { frameIndex: Number(frame.frameIndex), ...projectPoint(point, canvas) } : null
      })
      .filter(Boolean)

    if (!points.length) return

    ctx.strokeStyle = role.color
    ctx.lineWidth = 3
    ctx.lineJoin = 'round'
    ctx.lineCap = 'round'
    ctx.globalAlpha = 0.92
    drawCurve(ctx, points)
    ctx.globalAlpha = 1

    if (points.length > 1) drawTrailArrow(ctx, points[points.length - 2], points[points.length - 1], role.color)

    points.forEach((point, index) => {
      const isActive = point.frameIndex === Number(activeFrameIndex)
      const radius = isActive ? 5.8 : index === 0 ? 4.4 : 3.8
      ctx.beginPath()
      ctx.arc(point.x, point.y, radius, 0, Math.PI * 2)
      ctx.fillStyle = role.color
      ctx.fill()
      if (isActive) {
        ctx.strokeStyle = isDark ? 'rgba(255, 241, 242, 0.96)' : 'rgba(255, 255, 255, 0.96)'
        ctx.lineWidth = 2
        ctx.stroke()
      }
    })
  })
}

export function resolveMotionRoles(frames, isDark = false) {
  const validFrames = Array.isArray(frames) ? frames.filter(hasPose) : []
  if (!validFrames.length) return []
  const colors = isDark ? DARK_ROLE_COLORS : LIGHT_ROLE_COLORS
  const handSide = pickMotionSide(validFrames, 'left_wrist', 'right_wrist')
  const legSide = pickMotionSide(validFrames, 'left_knee', 'right_knee')
  const supportSide = legSide === 'right' ? 'left' : 'right'
  return [
    { key: `${handSide}_wrist`, label: '持球手', color: colors.handler },
    { key: `${legSide}_knee`, label: '起跳膝', color: colors.drive },
    { key: `${supportSide}_ankle`, label: '支撑脚', color: colors.support }
  ]
}

export function drawMotionTrailCanvas({ canvas, frames = [], activeFrameIndex = -1, isDark = false, fallbackGrid = [] }) {
  if (!canvas) return
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  ctx.clearRect(0, 0, canvas.width, canvas.height)
  drawBackground(ctx, canvas, isDark)
  drawFallbackGlow(ctx, canvas, fallbackGrid, isDark)

  const validFrames = Array.isArray(frames) ? sampleFrames(frames.filter(hasPose), activeFrameIndex, 18) : []
  if (!validFrames.length) return

  drawBodyCenterTrail(ctx, canvas, validFrames, activeFrameIndex, isDark)
  drawRoleTrails(ctx, canvas, validFrames, resolveMotionRoles(validFrames, isDark), activeFrameIndex, isDark)
}
