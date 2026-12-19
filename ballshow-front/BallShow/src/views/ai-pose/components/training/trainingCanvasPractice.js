import { getTrainingCanvasPalette } from '../../training/trainingLiveVisualConfig.js'
import { drawLevelBar, drawTimerCard } from './trainingCanvasHud.js'
import { traceRoundedRect } from './trainingCanvasPrimitives.js'

function drawObservationGrid(ctx, width, height, palette) {
  ctx.save()
  ctx.setLineDash([6, 10])
  ctx.strokeStyle = palette.outlineSoft
  ctx.lineWidth = 1

  for (let index = 1; index <= 4; index += 1) {
    const x = (width / 5) * index
    ctx.beginPath()
    ctx.moveTo(x, height * 0.12)
    ctx.lineTo(x, height * 0.88)
    ctx.stroke()
  }
  for (let index = 1; index <= 3; index += 1) {
    const y = (height / 4) * index
    ctx.beginPath()
    ctx.moveTo(width * 0.1, y)
    ctx.lineTo(width * 0.9, y)
    ctx.stroke()
  }
  ctx.restore()
}

function drawObservationFrame(ctx, width, height, palette) {
  const frameX = width * 0.18
  const frameY = height * 0.08
  const frameWidth = width * 0.64
  const frameHeight = height * 0.84

  ctx.save()
  ctx.strokeStyle = palette.anchor
  ctx.lineWidth = 2
  ctx.strokeRect(frameX, frameY, frameWidth, frameHeight)
  ctx.restore()
}

function drawStatusCard(ctx, width, palette) {
  const x = width - 184
  const y = 16
  traceRoundedRect(ctx, x, y, 164, 86, 24)
  ctx.fillStyle = palette.scoreBg
  ctx.fill()
  ctx.strokeStyle = palette.scoreBorder
  ctx.lineWidth = 2
  ctx.stroke()

  ctx.fillStyle = palette.scoreText
  ctx.font = '900 16px sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'alphabetic'
  ctx.fillText('FREE MODE', x + 82, y + 34)

  ctx.fillStyle = 'rgba(15,23,42,0.78)'
  ctx.font = '700 12px sans-serif'
  ctx.fillText('纯净观察', x + 82, y + 58)
}

export function drawPracticeModeTargets(ctx, {
  width,
  height,
  isDark,
  showRecognitionOverlay = true,
}) {
  const palette = getTrainingCanvasPalette('free_practice', isDark)
  drawObservationGrid(ctx, width, height, palette)
  if (showRecognitionOverlay) {
    drawObservationFrame(ctx, width, height, palette)
  }
}

export function drawPracticeTrackingPoint(ctx, {
  trackingPoint,
  projectPoint,
  isDark,
  showRecognitionOverlay = true,
}) {
  if (!trackingPoint || !showRecognitionOverlay) {
    return
  }

  const palette = getTrainingCanvasPalette('free_practice', isDark)
  const point = projectPoint(trackingPoint)

  ctx.beginPath()
  ctx.arc(point.x, point.y, 22, 0, Math.PI * 2)
  ctx.strokeStyle = palette.trackingOuter
  ctx.lineWidth = 4.5
  ctx.stroke()

  ctx.beginPath()
  ctx.arc(point.x, point.y, 13, 0, Math.PI * 2)
  ctx.strokeStyle = palette.outline
  ctx.lineWidth = 3.5
  ctx.stroke()

  ctx.beginPath()
  ctx.moveTo(point.x - 18, point.y)
  ctx.lineTo(point.x + 18, point.y)
  ctx.moveTo(point.x, point.y - 18)
  ctx.lineTo(point.x, point.y + 18)
  ctx.strokeStyle = palette.outlineSoft
  ctx.lineWidth = 1.2
  ctx.stroke()
}

export function drawPracticeTrainingHud(ctx, { state, width, isDark }) {
  const palette = getTrainingCanvasPalette('free_practice', isDark)
  drawTimerCard(ctx, state, palette)
  drawLevelBar(ctx, state, width, palette)
  drawStatusCard(ctx, width, palette)
}
