import { clamp, traceRoundedRect } from './trainingCanvasPrimitives.js'

export function formatHudClock(totalSeconds) {
  const seconds = Math.max(0, Number(totalSeconds || 0))
  const minute = Math.floor(seconds / 60)
  const second = Math.floor(seconds % 60)
  return `${minute}:${second.toString().padStart(2, '0')}`
}

export function resolveTimerCardModel(state = {}) {
  if (state.session_paused) {
    return {
      urgent: false,
      label: state.pause_label || '校准中',
      value: formatHudClock(state.elapsed_sec || 0),
    }
  }

  if (state.timer_display_mode === 'elapsed') {
    return {
      urgent: false,
      label: state.timer_label || '训练时长',
      value: formatHudClock(state.elapsed_sec || 0),
    }
  }

  return {
    urgent: Number(state.remaining_sec || 0) <= 10,
    label: state.timer_label || '剩余时间',
    value: state.remaining_label || '1:00',
  }
}

export function resolveLevelBarLayout({ width, labelWidth }) {
  const boxWidth = Math.min(420, width * 0.42)
  const x = width / 2 - boxWidth / 2
  const labelX = x + 18
  const labelGap = 18
  const rightPadding = 18
  const minBarWidth = 160
  const preferredBarX = labelX + labelWidth + labelGap
  const maxBarX = x + boxWidth - rightPadding - minBarWidth
  const barX = Math.min(Math.max(x + 78, preferredBarX), maxBarX)
  const barWidth = Math.max(minBarWidth, x + boxWidth - rightPadding - barX)

  return {
    boxWidth,
    x,
    labelX,
    barX,
    barWidth,
  }
}

export function drawTimerCard(ctx, state, palette) {
  const timerModel = resolveTimerCardModel(state)
  traceRoundedRect(ctx, 20, 16, 140, 86, 24)
  ctx.fillStyle = timerModel.urgent ? 'rgba(239, 68, 68, 0.94)' : palette.timerBg
  ctx.fill()

  ctx.fillStyle = 'rgba(255,255,255,0.98)'
  ctx.font = '800 13px sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(timerModel.label, 90, 28)

  ctx.font = '900 48px sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(timerModel.value, 90, 62)
}

export function drawLevelBar(ctx, state, width, palette) {
  const label = state.level_label || 'Lv1'
  ctx.font = '900 22px sans-serif'
  const labelWidth = ctx.measureText(label).width
  const { boxWidth, x, labelX, barX, barWidth } = resolveLevelBarLayout({ width, labelWidth })
  traceRoundedRect(ctx, x, 10, boxWidth, 48, 20)
  ctx.fillStyle = palette.levelBg
  ctx.fill()

  ctx.fillStyle = 'rgba(255,255,255,0.96)'
  ctx.textAlign = 'left'
  ctx.textBaseline = 'middle'
  ctx.fillText(label, labelX, 34)

  const barY = 20
  traceRoundedRect(ctx, barX, barY, barWidth, 18, 9)
  ctx.fillStyle = 'rgba(0, 0, 0, 0.94)'
  ctx.fill()

  const filledWidth = (barWidth - 4) * clamp(Number(state.level_progress || 0), 0, 1)
  if (filledWidth > 0) {
    traceRoundedRect(ctx, barX + 2, barY + 2, filledWidth, 14, 7)
    ctx.fillStyle = palette.levelFill
    ctx.fill()
  }
}

export function drawScoreCard(ctx, state, width, palette) {
  const x = width - 176
  const y = 16
  traceRoundedRect(ctx, x, y, 156, 86, 24)
  ctx.fillStyle = palette.scoreBg
  ctx.fill()
  ctx.strokeStyle = palette.scoreBorder
  ctx.lineWidth = 2
  ctx.stroke()

  ctx.fillStyle = palette.scoreText
  ctx.font = '900 62px sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(String(state.score || 0), x + 78, y + 44)
}
