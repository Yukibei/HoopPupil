import { getTrainingCanvasPalette } from '../../training/trainingLiveVisualConfig.js'
import { drawLevelBar, drawScoreCard, drawTimerCard } from './trainingCanvasHud.js'
import { clamp, traceRoundedRect } from './trainingCanvasPrimitives.js'

function resolveBadgeCenter({ point, width, height, target }) {
  const offsetX = target.id === 3 ? 0 : (target.point.x < width / 2 ? -118 : 118)
  const offsetY = target.id === 3 ? 88 : -72
  return {
    x: clamp(point.x + offsetX, 88, width - 88),
    y: clamp(point.y + offsetY, 86, height - 86),
  }
}

function drawTargetBadge(ctx, center, target, palette, hit) {
  const radius = target.active ? 42 : 36
  const alpha = hit ? 1 : Math.max(0.24, Number(target.opacity || (target.active ? 1 : 0.48)))

  ctx.save()
  ctx.globalAlpha = alpha
  ctx.shadowColor = 'rgba(15, 23, 42, 0.16)'
  ctx.shadowBlur = target.active ? 24 : 16
  ctx.beginPath()
  ctx.arc(center.x, center.y, radius, 0, Math.PI * 2)
  const gradient = ctx.createLinearGradient(center.x - radius, center.y - radius, center.x + radius, center.y + radius)
  gradient.addColorStop(0, palette.badgeA)
  gradient.addColorStop(1, palette.badgeB)
  ctx.fillStyle = gradient
  ctx.fill()
  ctx.restore()

  ctx.beginPath()
  ctx.arc(center.x, center.y, radius, 0.16 * Math.PI, 1.84 * Math.PI)
  ctx.strokeStyle = 'rgba(255,255,255,0.96)'
  ctx.lineWidth = target.active ? 8 : 7
  ctx.lineCap = 'round'
  ctx.stroke()

  ctx.beginPath()
  ctx.arc(center.x, center.y, radius - 3, 0, Math.PI * 2)
  ctx.strokeStyle = palette.badgeText
  ctx.lineWidth = 5
  ctx.stroke()

  ctx.fillStyle = palette.badgeText
  ctx.font = target.active ? '900 46px sans-serif' : '900 40px sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(String(target.id), center.x, center.y + 2.5)
}

function drawTargetWindow(ctx, target, palette, hit) {
  const intensity = hit ? 1 : target.active ? 0.9 : (target.preview ? 0.56 : 0.22)
  const width = target.pixelRadius * (target.id === 3 ? 2.16 : 1.84)
  const height = target.pixelRadius * (target.id === 3 ? 1.52 : 2.42)
  const x = target.point.x - width / 2
  const y = target.point.y - height / 2

  ctx.save()
  ctx.shadowColor = palette.anchorSoft
  ctx.shadowBlur = target.active ? 28 : 14
  traceRoundedRect(ctx, x, y, width, height, target.pixelRadius * 0.52)
  ctx.fillStyle = target.active ? palette.anchorSoft : 'rgba(255,255,255,0.04)'
  ctx.fill()
  ctx.restore()

  traceRoundedRect(ctx, x, y, width, height, target.pixelRadius * 0.52)
  ctx.strokeStyle = target.active ? palette.anchor : palette.outline
  ctx.lineWidth = 2 + intensity
  ctx.stroke()

  const corner = Math.min(width, height) * 0.2
  const corners = [
    [x, y, 1, 1],
    [x + width, y, -1, 1],
    [x, y + height, 1, -1],
    [x + width, y + height, -1, -1],
  ]
  ctx.strokeStyle = target.active ? palette.anchor : palette.outlineSoft
  ctx.lineWidth = 3
  corners.forEach(([cx, cy, dirX, dirY]) => {
    ctx.beginPath()
    ctx.moveTo(cx, cy + corner * dirY)
    ctx.lineTo(cx, cy)
    ctx.lineTo(cx + corner * dirX, cy)
    ctx.stroke()
  })
}

function drawLaneGuide(ctx, targets, palette) {
  if (targets.length < 3) {
    return
  }

  const [left, right, center] = targets
  ctx.save()
  ctx.setLineDash([7, 10])
  ctx.strokeStyle = palette.outlineSoft
  ctx.lineWidth = 1.2

  ctx.beginPath()
  ctx.moveTo(left.point.x, left.point.y)
  ctx.lineTo(center.point.x, center.point.y)
  ctx.lineTo(right.point.x, right.point.y)
  ctx.stroke()

  ;[left, center, right].forEach((target) => {
    ctx.beginPath()
    ctx.moveTo(target.point.x, target.point.y - target.pixelRadius * 2)
    ctx.lineTo(target.point.x, target.point.y + target.pixelRadius * 1.6)
    ctx.stroke()
  })
  ctx.restore()
}

function drawActiveLabel(ctx, target, palette) {
  if (!target.active || !target.label) {
    return
  }

  ctx.font = '800 11px sans-serif'
  const width = ctx.measureText(target.label).width + 28
  const x = target.point.x - width / 2
  const y = target.point.y - target.pixelRadius * 2.1
  traceRoundedRect(ctx, x, y, width, 26, 13)
  ctx.fillStyle = 'rgba(255,255,255,0.94)'
  ctx.fill()
  ctx.strokeStyle = palette.outlineSoft
  ctx.lineWidth = 1
  ctx.stroke()
  ctx.fillStyle = 'rgba(15,23,42,0.9)'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(target.label, target.point.x, y + 13.5)
}

export function drawDefenseModeTargets(ctx, {
  targets,
  hitTargetId,
  width,
  height,
  projectPoint,
  isDark,
  showRecognitionOverlay = true,
}) {
  const palette = getTrainingCanvasPalette('defense_slide', isDark)
  const projectedTargets = targets.map((target) => ({
    ...target,
    point: projectPoint(target),
    pixelRadius: target.radius * Math.min(width, height),
  }))

  if (showRecognitionOverlay) {
    drawLaneGuide(ctx, projectedTargets, palette)
  }

  projectedTargets.forEach((target) => {
    drawTargetWindow(ctx, target, palette, hitTargetId === target.id)
    drawTargetBadge(
      ctx,
      resolveBadgeCenter({ point: target.point, width, height, target }),
      target,
      palette,
      hitTargetId === target.id,
    )
    drawActiveLabel(ctx, target, palette)
  })
}

export function drawDefenseTrackingPoint(ctx, {
  trackingPoint,
  projectPoint,
  isDark,
  showRecognitionOverlay = true,
}) {
  if (!trackingPoint || !showRecognitionOverlay) {
    return
  }

  const palette = getTrainingCanvasPalette('defense_slide', isDark)
  const point = projectPoint(trackingPoint)

  ctx.beginPath()
  ctx.arc(point.x, point.y, 24, 0, Math.PI * 2)
  ctx.strokeStyle = palette.trackingOuter
  ctx.lineWidth = 5
  ctx.stroke()

  ctx.beginPath()
  ctx.moveTo(point.x - 20, point.y)
  ctx.lineTo(point.x + 20, point.y)
  ctx.moveTo(point.x, point.y - 20)
  ctx.lineTo(point.x, point.y + 20)
  ctx.strokeStyle = palette.outlineSoft
  ctx.lineWidth = 1.3
  ctx.stroke()

  ctx.beginPath()
  ctx.arc(point.x, point.y, 7, 0, Math.PI * 2)
  ctx.fillStyle = palette.anchor
  ctx.fill()
}

export function drawDefenseTrainingHud(ctx, { state, width, isDark }) {
  const palette = getTrainingCanvasPalette('defense_slide', isDark)
  drawTimerCard(ctx, state, palette)
  drawLevelBar(ctx, state, width, palette)
  drawScoreCard(ctx, state, width, palette)
}
