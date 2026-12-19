import { getTrainingCanvasPalette } from '../../training/trainingLiveVisualConfig.js'
import { drawLevelBar, drawScoreCard, drawTimerCard } from './trainingCanvasHud.js'
import { clamp, traceRoundedRect } from './trainingCanvasPrimitives.js'

// ─── 粒子系统 ─────────────────────────────────────────

const PARTICLE_LIFETIME_MS = 400
const PARTICLE_COUNT = 10
const MAX_PARTICLE_GROUPS = 3

const particleGroups = []

function spawnParticles(point) {
  if (particleGroups.length >= MAX_PARTICLE_GROUPS) {
    particleGroups.shift()
  }
  const now = Date.now()
  const particles = []
  for (let i = 0; i < PARTICLE_COUNT; i++) {
    const angle = (Math.PI * 2 * i) / PARTICLE_COUNT + (Math.random() - 0.5) * 0.4
    const speed = 1.8 + Math.random() * 2.2
    particles.push({
      x: point.x,
      y: point.y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius: 3 + Math.random() * 4,
      born: now,
    })
  }
  particleGroups.push({ particles, born: now })
}

function drawParticles(ctx, palette) {
  const now = Date.now()
  for (let g = particleGroups.length - 1; g >= 0; g--) {
    const group = particleGroups[g]
    const groupAge = now - group.born
    if (groupAge > PARTICLE_LIFETIME_MS) {
      particleGroups.splice(g, 1)
      continue
    }
    const progress = groupAge / PARTICLE_LIFETIME_MS
    const alpha = 1 - progress
    group.particles.forEach((p) => {
      const px = p.x + p.vx * progress * 30
      const py = p.y + p.vy * progress * 30
      const r = p.radius * (1 - progress * 0.6)
      ctx.beginPath()
      ctx.arc(px, py, Math.max(0.5, r), 0, Math.PI * 2)
      ctx.fillStyle = `rgba(255, 255, 255, ${(0.9 * alpha).toFixed(2)})`
      ctx.fill()
      ctx.beginPath()
      ctx.arc(px, py, Math.max(0.5, r * 1.6), 0, Math.PI * 2)
      ctx.fillStyle = palette.anchorSoft.replace(/[\d.]+\)$/, `${(0.3 * alpha).toFixed(2)})`)
      ctx.fill()
    })
  }
}

export function resolveDribbleBadgeCenter({ point, width, height, target }) {
  const outerDirection = point.x < width / 2 ? -1 : 1
  const horizontalOffset = target.height === 'high' ? 124 : 146
  const verticalOffset = target.height === 'high' ? -72 : -46
  return {
    x: clamp(point.x + outerDirection * horizontalOffset, 92, width - 92),
    y: clamp(point.y + verticalOffset, 84, height - 84),
  }
}

function getBadgeCenter(point, width, height, target) {
  return resolveDribbleBadgeCenter({ point, width, height, target })
}

function drawTargetBadge(ctx, point, target, hit, palette) {
  const radius = target.active ? 48 : 42
  const badgeAlpha = hit ? 1 : Math.max(0.22, Number(target.opacity || 1))

  ctx.save()
  ctx.globalAlpha = badgeAlpha
  ctx.shadowColor = 'rgba(15, 23, 42, 0.18)'
  ctx.shadowBlur = target.active ? 28 : 18
  ctx.beginPath()
  ctx.arc(point.x, point.y, radius, 0, Math.PI * 2)
  const gradient = ctx.createLinearGradient(point.x - radius, point.y - radius, point.x + radius, point.y + radius)
  gradient.addColorStop(0, palette.badgeA)
  gradient.addColorStop(1, palette.badgeB)
  ctx.fillStyle = gradient
  ctx.fill()
  ctx.restore()

  ctx.beginPath()
  ctx.arc(point.x, point.y, radius, 0.16 * Math.PI, 1.84 * Math.PI)
  ctx.strokeStyle = 'rgba(255,255,255,0.96)'
  ctx.lineWidth = target.active ? 8 : 7
  ctx.lineCap = 'round'
  ctx.stroke()

  ctx.beginPath()
  ctx.arc(point.x, point.y, radius - 3, 0, Math.PI * 2)
  ctx.strokeStyle = hit ? '#ffffff' : palette.badgeText
  ctx.lineWidth = 5
  ctx.stroke()

  const progress = Math.max(0.04, Number(target.progress || 0))
  ctx.beginPath()
  ctx.arc(point.x, point.y, radius + 7, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress)
  ctx.strokeStyle = hit ? 'rgba(255,255,255,0.96)' : (target.active ? palette.anchor : palette.outlineSoft)
  ctx.lineWidth = target.active ? 5 : 4
  ctx.lineCap = 'round'
  ctx.stroke()

  ctx.fillStyle = palette.badgeText
  ctx.font = target.active ? '900 54px sans-serif' : '900 46px sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(String(target.order), point.x, point.y + 3)
  ctx.restore()
}

function drawHitFeedback(ctx, projectPoint, feedback, combo) {
  const now = Date.now()
  const remaining = Math.max(0, Number(feedback.expires_at || 0) - now)
  if (!remaining) {
    return
  }

  const alpha = remaining / 560
  const point = projectPoint(feedback)
  const radius = 66 + (1 - alpha) * 18

  ctx.beginPath()
  ctx.arc(point.x, point.y, radius, 0, Math.PI * 2)
  ctx.strokeStyle = `rgba(255,255,255,${0.42 * alpha})`
  ctx.lineWidth = 12
  ctx.stroke()

  ctx.fillStyle = `rgba(255,255,255,${0.9 * alpha})`
  ctx.font = '900 58px sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(`+${feedback.score}`, point.x + 16, point.y + 4)

  // Combo 浮动文字（3 连击以上）
  if (combo >= 3) {
    ctx.fillStyle = `rgba(255, 220, 80, ${0.92 * alpha})`
    ctx.font = '900 36px sans-serif'
    ctx.fillText(`\u00d7${combo} COMBO`, point.x, point.y - radius - 8)
  }
}

function drawDetectionBox(ctx, rect, color, lineWidth = 3) {
  traceRoundedRect(ctx, rect.x, rect.y, rect.w, rect.h, 12)
  ctx.strokeStyle = color
  ctx.lineWidth = lineWidth
  ctx.stroke()
}

function drawCourtFrame(ctx, width, height, palette) {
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

export function drawDribbleModeTargets(ctx, {
  targets,
  hitTargetId,
  width,
  height,
  projectPoint,
  state,
  isDark,
  showRecognitionOverlay = true,
}) {
  const palette = getTrainingCanvasPalette('dribble_touch', isDark)
  if (showRecognitionOverlay) {
    drawCourtFrame(ctx, width, height, palette)
  }

  const visibleTargets = targets.filter((target) => target.active || target.preview || target.id === hitTargetId)
  visibleTargets.forEach((target) => {
    const point = projectPoint(target)
    const isHit = hitTargetId === target.id
    drawTargetBadge(ctx, getBadgeCenter(point, width, height, target), target, isHit, palette)
    if (isHit) {
      spawnParticles(point)
    }
  })
  drawParticles(ctx, palette)
  const combo = Number(state.combo || 0)
  ;(state.hit_feedbacks || []).forEach((feedback) => drawHitFeedback(ctx, projectPoint, feedback, combo))
}

export function drawDribbleTrackingPoint(ctx, {
  trackingPoint,
  projectPoint,
  ballBox,
  handBoxes,
  projectRect,
  state,
  isDark,
  showRecognitionOverlay = true,
  ballTrackingStatus = 'tracking',
}) {
  if (!showRecognitionOverlay) {
    return
  }

  const palette = getTrainingCanvasPalette('dribble_touch', isDark)
  handBoxes.forEach((box) => {
    const rect = projectRect(box)
    drawDetectionBox(ctx, rect, box.side === state.control_hand_side ? palette.anchor : palette.box, box.side === state.control_hand_side ? 4 : 3)
  })

  if (ballBox) {
    const rect = projectRect(ballBox)
    const isStale = ballTrackingStatus === 'stale'
    const boxColor = state.ball_in_control ? palette.anchor : palette.ball
    const boxAlpha = isStale ? 0.4 : 1.0

    ctx.save()
    ctx.globalAlpha = boxAlpha
    if (isStale) {
      ctx.setLineDash([8, 6])
    }
    // 脉冲呼吸效果（控球状态下）
    const breathScale = state.ball_in_control ? 1 + Math.sin(Date.now() / 200) * 0.04 : 1
    if (breathScale !== 1) {
      const cx = rect.x + rect.w / 2
      const cy = rect.y + rect.h / 2
      ctx.translate(cx, cy)
      ctx.scale(breathScale, breathScale)
      ctx.translate(-cx, -cy)
    }
    drawDetectionBox(ctx, rect, boxColor, state.ball_in_control ? 4.5 : 3.5)
    ctx.restore()
  }

  // 球追踪丢失提示条
  if (ballTrackingStatus === 'lost' && state.ball_ever_seen) {
    const barY = projectRect({ x: 0, y: 0.92, w: 1, h: 0.06 })
    ctx.save()
    ctx.fillStyle = 'rgba(239, 68, 68, 0.82)'
    ctx.fillRect(0, barY.y, barY.w || ctx.canvas.width, barY.h || 30)
    ctx.fillStyle = '#ffffff'
    ctx.font = '600 14px sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('球检测丢失，请调整篮球位置到画面中', (barY.w || ctx.canvas.width) / 2, barY.y + (barY.h || 30) / 2)
    ctx.restore()
  }

  if (!trackingPoint) {
    return
  }

  const point = projectPoint(trackingPoint)
  ctx.beginPath()
  ctx.arc(point.x, point.y, 18, 0, Math.PI * 2)
  ctx.strokeStyle = 'rgba(255,255,255,0.86)'
  ctx.lineWidth = 5
  ctx.stroke()

  ctx.beginPath()
  ctx.arc(point.x, point.y, 12, 0, Math.PI * 2)
  ctx.strokeStyle = state.ball_in_control ? palette.anchor : palette.outline
  ctx.lineWidth = 4
  ctx.stroke()

  ctx.beginPath()
  ctx.arc(point.x, point.y, 6.5, 0, Math.PI * 2)
  ctx.fillStyle = palette.anchor
  ctx.fill()
}

export function drawDribbleTrainingHud(ctx, { state, width, isDark }) {
  const palette = getTrainingCanvasPalette('dribble_touch', isDark)
  drawTimerCard(ctx, state, palette)
  drawLevelBar(ctx, state, width, palette)
  drawScoreCard(ctx, state, width, palette)
}
