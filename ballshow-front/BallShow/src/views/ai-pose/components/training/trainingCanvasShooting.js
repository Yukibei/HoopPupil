import { getTrainingCanvasPalette } from '../../training/trainingLiveVisualConfig.js'
import { drawLevelBar, drawScoreCard, drawTimerCard } from './trainingCanvasHud.js'
import { clamp, traceRoundedRect } from './trainingCanvasPrimitives.js'

function drawFrameGuide(ctx, width, height, palette) {
  const frameX = width * 0.18
  const frameY = height * 0.06
  const frameWidth = width * 0.64
  const frameHeight = height * 0.86

  ctx.save()
  ctx.strokeStyle = palette.anchor
  ctx.lineWidth = 2
  ctx.strokeRect(frameX, frameY, frameWidth, frameHeight)
  ctx.restore()
}

function drawPathGuide(ctx, targets, palette) {
  if (targets.length < 3) {
    return
  }

  const [setup, release, follow] = targets
  ctx.save()
  ctx.setLineDash([7, 9])
  ctx.strokeStyle = palette.outlineSoft
  ctx.lineWidth = 1.3

  ctx.beginPath()
  ctx.moveTo(setup.point.x, setup.point.y + setup.pixelRadius * 0.8)
  ctx.quadraticCurveTo(
    release.point.x - release.pixelRadius * 0.28,
    release.point.y - release.pixelRadius * 0.3,
    follow.point.x,
    follow.point.y + follow.pixelRadius * 0.9,
  )
  ctx.stroke()
  ctx.restore()
}

function resolveBadgeCenter({ point, width, height, target }) {
  const outerDirection = point.x < width / 2 ? -1 : 1
  const phaseOffsets = {
    1: { x: 126, y: 34 },
    2: { x: 120, y: -6 },
    3: { x: 112, y: -56 },
  }
  const offset = phaseOffsets[target.id] || phaseOffsets[2]
  return {
    x: clamp(point.x + outerDirection * offset.x, 88, width - 88),
    y: clamp(point.y + offset.y, 86, height - 86),
  }
}

function drawPhaseBadge(ctx, center, target, palette, hit) {
  const radius = target.active ? 44 : 38
  const badgeAlpha = hit ? 1 : Math.max(0.28, Number(target.opacity || 1))

  ctx.save()
  ctx.globalAlpha = badgeAlpha
  ctx.shadowColor = 'rgba(15, 23, 42, 0.18)'
  ctx.shadowBlur = target.active ? 26 : 18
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
  ctx.strokeStyle = hit ? '#ffffff' : palette.badgeText
  ctx.lineWidth = 5
  ctx.stroke()

  const progress = Math.max(0.08, Number(target.opacity || 0.28))
  ctx.beginPath()
  ctx.arc(center.x, center.y, radius + 7, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress)
  ctx.strokeStyle = target.active ? palette.anchor : palette.outlineSoft
  ctx.lineWidth = target.active ? 5 : 4
  ctx.lineCap = 'round'
  ctx.stroke()

  ctx.fillStyle = palette.badgeText
  ctx.font = target.active ? '900 48px sans-serif' : '900 42px sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(String(target.id), center.x, center.y + 3)
}

function drawActiveLabel(ctx, target, palette) {
  const label = target.label || ''
  if (!label) {
    return
  }

  ctx.font = '800 11px sans-serif'
  const width = ctx.measureText(label).width + 28
  const x = target.point.x - width / 2
  const y = target.point.y - target.pixelRadius * 1.8

  traceRoundedRect(ctx, x, y, width, 26, 13)
  ctx.fillStyle = 'rgba(255,255,255,0.94)'
  ctx.fill()
  ctx.strokeStyle = palette.outlineSoft
  ctx.lineWidth = 1
  ctx.stroke()

  ctx.fillStyle = 'rgba(15,23,42,0.9)'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(label, target.point.x, y + 13.5)
}

function drawPhaseWindow(ctx, target, palette, hit) {
  const intensity = hit ? 1 : target.active ? 0.88 : (target.preview ? 0.54 : 0.24)
  const frameWidth = target.pixelRadius * 1.68
  const frameHeight = target.pixelRadius * 2.28
  const x = target.point.x - frameWidth / 2
  const y = target.point.y - frameHeight / 2

  ctx.save()
  ctx.shadowColor = palette.anchorSoft
  ctx.shadowBlur = target.active ? 28 : 14
  traceRoundedRect(ctx, x, y, frameWidth, frameHeight, target.pixelRadius * 0.54)
  ctx.fillStyle = target.active ? palette.anchorSoft : 'rgba(255,255,255,0.04)'
  ctx.fill()
  ctx.restore()

  traceRoundedRect(ctx, x, y, frameWidth, frameHeight, target.pixelRadius * 0.54)
  ctx.strokeStyle = target.active ? palette.anchor : palette.outline
  ctx.lineWidth = 1.8 + intensity
  ctx.stroke()

  ctx.beginPath()
  ctx.moveTo(target.point.x - frameWidth * 0.32, target.point.y)
  ctx.lineTo(target.point.x + frameWidth * 0.32, target.point.y)
  ctx.moveTo(target.point.x, target.point.y - frameHeight * 0.26)
  ctx.lineTo(target.point.x, target.point.y + frameHeight * 0.26)
  ctx.strokeStyle = target.active ? palette.anchor : palette.outlineSoft
  ctx.lineWidth = 1.2
  ctx.stroke()

  const corner = frameWidth * 0.16
  const cornerHeight = frameHeight * 0.16
  const corners = [
    [x, y, 1, 1],
    [x + frameWidth, y, -1, 1],
    [x, y + frameHeight, 1, -1],
    [x + frameWidth, y + frameHeight, -1, -1],
  ]

  ctx.strokeStyle = target.active ? palette.anchor : palette.outline
  ctx.lineWidth = 3
  corners.forEach(([cx, cy, dirX, dirY]) => {
    ctx.beginPath()
    ctx.moveTo(cx, cy + cornerHeight * dirY)
    ctx.lineTo(cx, cy)
    ctx.lineTo(cx + corner * dirX, cy)
    ctx.stroke()
  })
}

export function drawShootingModeTargets(ctx, {
  targets,
  hitTargetId,
  width,
  height,
  projectPoint,
  isDark,
  showRecognitionOverlay = true,
}) {
  const palette = getTrainingCanvasPalette('shooting_form', isDark)
  const projectedTargets = targets.map((target) => ({
    ...target,
    point: projectPoint(target),
    pixelRadius: target.radius * Math.min(width, height),
  }))

  if (showRecognitionOverlay) {
    drawFrameGuide(ctx, width, height, palette)
  }
  drawPathGuide(ctx, projectedTargets, palette)

  projectedTargets.forEach((target) => {
    drawPhaseWindow(ctx, target, palette, hitTargetId === target.id)
    drawPhaseBadge(
      ctx,
      resolveBadgeCenter({ point: target.point, width, height, target }),
      target,
      palette,
      hitTargetId === target.id,
    )
    if (target.active) {
      drawActiveLabel(ctx, target, palette)
    }
  })
}

export function drawShootingTrackingPoint(ctx, {
  trackingPoint,
  projectPoint,
  isDark,
  showRecognitionOverlay = true,
}) {
  if (!trackingPoint || !showRecognitionOverlay) {
    return
  }

  const palette = getTrainingCanvasPalette('shooting_form', isDark)
  const point = projectPoint(trackingPoint)

  ctx.beginPath()
  ctx.arc(point.x, point.y, 22, 0, Math.PI * 2)
  ctx.strokeStyle = palette.trackingOuter
  ctx.lineWidth = 5
  ctx.stroke()

  ctx.beginPath()
  ctx.arc(point.x, point.y, 14, 0, Math.PI * 2)
  ctx.strokeStyle = palette.anchor
  ctx.lineWidth = 4
  ctx.stroke()

  ctx.beginPath()
  ctx.moveTo(point.x - 18, point.y)
  ctx.lineTo(point.x + 18, point.y)
  ctx.moveTo(point.x, point.y - 18)
  ctx.lineTo(point.x, point.y + 18)
  ctx.strokeStyle = palette.outlineSoft
  ctx.lineWidth = 1.2
  ctx.stroke()

  ctx.beginPath()
  ctx.arc(point.x, point.y, 6.5, 0, Math.PI * 2)
  ctx.fillStyle = palette.anchor
  ctx.fill()
}

export function drawShootingTrainingHud(ctx, { state, width, isDark }) {
  const palette = getTrainingCanvasPalette('shooting_form', isDark)
  drawTimerCard(ctx, state, palette)
  drawLevelBar(ctx, state, width, palette)
  drawScoreCard(ctx, state, width, palette)
}
