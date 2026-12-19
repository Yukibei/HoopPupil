/**
 * Canvas 渲染器 — 定点投篮 / 罚球 / 变向运球
 *
 * 复用 trainingCanvasPrimitives 和 trainingCanvasHud 的绘制原语，
 * 为 trainingCanvasModes.js 提供 spot_shooting / free_throw / crossover_drill 的绘制函数。
 */

import { getTrainingCanvasPalette } from '../../training/trainingLiveVisualConfig.js'
import { drawLevelBar, drawScoreCard, drawTimerCard } from './trainingCanvasHud.js'
import { clamp, traceRoundedRect } from './trainingCanvasPrimitives.js'

// ─── 弧线轨迹绘制 ────────────────────────────────────────

const ARC_FADE_MS = 1200           // 弧线淡出时间
const TRAJECTORY_DOT_RADIUS = 4    // 轨迹点半径
const ARC_LINE_WIDTH = 3           // 预测弧线宽度
const MAX_TRAJECTORY_SEGMENT_DIST = 0.15  // 相邻轨迹点最大距离（归一化）
const MIN_TRAJECTORY_POINTS_FOR_LINE = 3  // 画连线的最少点数

// 活跃的弧线记录（最多保留 2 条，旧的淡出）
const activeArcs = []
const MAX_ARCS = 2

/**
 * 注册一条新弧线（拟合完成后调用）
 */
export function pushShotArc(arcPoints, trajectoryPoints, result, now) {
  if (activeArcs.length >= MAX_ARCS) activeArcs.shift()
  activeArcs.push({
    arcPoints: arcPoints || [],
    trajectoryPoints: trajectoryPoints || [],
    result: result || 'uncertain',
    createdAt: now || Date.now(),
  })
}

/**
 * 绘制轨迹点 + 预测弧线
 */
function drawShotArcs(ctx, width, height, projectPoint, palette) {
  const now = Date.now()

  for (let i = activeArcs.length - 1; i >= 0; i--) {
    const arc = activeArcs[i]
    const age = now - arc.createdAt
    if (age > ARC_FADE_MS) {
      activeArcs.splice(i, 1)
      continue
    }

    const alpha = clamp(1 - age / ARC_FADE_MS, 0, 1)
    const isMake = arc.result === 'make'
    const isPending = arc.result === 'pending'
    const arcColor = isMake
      ? `rgba(34, 197, 94, ${(0.88 * alpha).toFixed(2)})`
      : isPending
        ? `rgba(96, 165, 250, ${(0.5 * alpha).toFixed(2)})`
        : `rgba(239, 68, 68, ${(0.72 * alpha).toFixed(2)})`
    const dotColor = `rgba(96, 165, 250, ${(0.8 * alpha).toFixed(2)})`

    // 绘制实际轨迹点（蓝色小圆点）
    if (arc.trajectoryPoints.length > 0) {
      ctx.save()
      ctx.fillStyle = dotColor
      for (const p of arc.trajectoryPoints) {
        const pp = projectPoint(p)
        ctx.beginPath()
        ctx.arc(pp.x, pp.y, TRAJECTORY_DOT_RADIUS, 0, Math.PI * 2)
        ctx.fill()
      }

      // 轨迹点连线（过滤跳变）
      if (arc.trajectoryPoints.length >= MIN_TRAJECTORY_POINTS_FOR_LINE) {
        ctx.beginPath()
        const first = projectPoint(arc.trajectoryPoints[0])
        ctx.moveTo(first.x, first.y)
        for (let j = 1; j < arc.trajectoryPoints.length; j++) {
          const currNorm = arc.trajectoryPoints[j]
          const prevNorm = arc.trajectoryPoints[j - 1]
          const dist = Math.hypot(currNorm.x - prevNorm.x, currNorm.y - prevNorm.y)
          const pp = projectPoint(currNorm)
          if (dist > MAX_TRAJECTORY_SEGMENT_DIST) {
            ctx.moveTo(pp.x, pp.y)
          } else {
            ctx.lineTo(pp.x, pp.y)
          }
        }
        ctx.strokeStyle = `rgba(96, 165, 250, ${(0.4 * alpha).toFixed(2)})`
        ctx.lineWidth = 2
        ctx.stroke()
      }
      ctx.restore()
    }

    // 绘制预测弧线（虚线抛物线）
    if (arc.arcPoints.length > 1) {
      ctx.save()
      ctx.setLineDash([8, 6])
      ctx.beginPath()
      const firstArc = projectPoint(arc.arcPoints[0])
      ctx.moveTo(firstArc.x, firstArc.y)
      for (let j = 1; j < arc.arcPoints.length; j++) {
        const pp = projectPoint(arc.arcPoints[j])
        ctx.lineTo(pp.x, pp.y)
      }
      ctx.strokeStyle = arcColor
      ctx.lineWidth = ARC_LINE_WIDTH
      ctx.lineCap = 'round'
      ctx.stroke()
      ctx.restore()
    }
  }
}

// ─── 通用绘制辅助 ────────────────────────────────────────

function drawShotSpot(ctx, point, radius, active, hit, palette) {
  const r = active ? radius * 1.15 : radius
  const alpha = active ? 0.92 : 0.5

  // 外圈光晕
  ctx.beginPath()
  ctx.arc(point.x, point.y, r + 8, 0, Math.PI * 2)
  ctx.fillStyle = active
    ? palette.anchorSoft
    : 'rgba(255, 255, 255, 0.06)'
  ctx.fill()

  // 主圆
  ctx.beginPath()
  ctx.arc(point.x, point.y, r, 0, Math.PI * 2)
  ctx.fillStyle = hit
    ? 'rgba(34, 197, 94, 0.88)'
    : `rgba(255, 255, 255, ${alpha})`
  ctx.fill()

  // 边框
  ctx.beginPath()
  ctx.arc(point.x, point.y, r, 0, Math.PI * 2)
  ctx.strokeStyle = active ? palette.anchor : palette.outlineSoft
  ctx.lineWidth = active ? 4 : 2
  ctx.stroke()
}

function resolveTargetVisual(target, projectPoint, projectRect) {
  if (target?.shape === 'hoop' && target?.displayBox && projectRect) {
    const rect = projectRect(target.displayBox)
    return {
      point: {
        x: rect.x + rect.w / 2,
        y: rect.y + rect.h * 0.58,
      },
      rect,
    }
  }

  return {
    point: projectPoint(target),
    rect: null,
  }
}

function drawHoopTarget(ctx, target, projectRect, palette, { active, hit }) {
  const visual = resolveTargetVisual(target, null, projectRect)
  const rect = visual.rect
  if (!rect) {
    return visual
  }

  const boardX = rect.x + rect.w * 0.08
  const boardY = rect.y - rect.h * 0.72
  const boardW = rect.w * 0.84
  const boardH = Math.max(rect.h * 0.58, 8)
  const rimX = rect.x + rect.w / 2
  const rimY = rect.y + rect.h * 0.58
  const rimRadiusX = Math.max(rect.w * 0.42, 14)
  const rimRadiusY = Math.max(rect.h * 0.32, 5)
  const netBottomY = rimY + Math.max(rect.h * 1.05, 18)
  const glowAlpha = hit ? 0.34 : (active ? 0.24 : 0.12)

  ctx.save()

  ctx.beginPath()
  ctx.ellipse(rimX, rimY, rimRadiusX + 10, rimRadiusY + 10, 0, 0, Math.PI * 2)
  ctx.fillStyle = hit
    ? 'rgba(34, 197, 94, 0.22)'
    : `rgba(251, 191, 36, ${glowAlpha.toFixed(2)})`
  ctx.fill()

  traceRoundedRect(ctx, boardX, boardY, boardW, boardH, 8)
  ctx.fillStyle = active ? 'rgba(255, 255, 255, 0.28)' : 'rgba(255, 255, 255, 0.18)'
  ctx.fill()
  ctx.strokeStyle = active ? 'rgba(255, 255, 255, 0.86)' : palette.outlineSoft
  ctx.lineWidth = active ? 3 : 2
  ctx.stroke()

  ctx.beginPath()
  ctx.moveTo(rimX, boardY + boardH)
  ctx.lineTo(rimX, rimY - rimRadiusY * 0.7)
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)'
  ctx.lineWidth = 3
  ctx.stroke()

  ctx.beginPath()
  ctx.ellipse(rimX, rimY, rimRadiusX, rimRadiusY, 0, 0, Math.PI * 2)
  ctx.strokeStyle = hit ? 'rgba(34, 197, 94, 0.92)' : 'rgba(249, 115, 22, 0.94)'
  ctx.lineWidth = active ? 5 : 4
  ctx.stroke()

  const netAnchors = [-0.72, -0.36, 0, 0.36, 0.72]
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.44)'
  ctx.lineWidth = 1.8
  netAnchors.forEach((ratio, index) => {
    const startX = rimX + rimRadiusX * ratio
    const endX = rimX + rimRadiusX * ratio * 0.46
    const endY = netBottomY - index * 2
    ctx.beginPath()
    ctx.moveTo(startX, rimY + rimRadiusY * 0.75)
    ctx.lineTo(endX, endY)
    ctx.stroke()
  })

  ctx.restore()

  return visual
}

function drawShotTarget(ctx, target, {
  projectPoint,
  projectRect,
  width,
  palette,
  active,
  hit,
}) {
  if (target?.shape === 'hoop' && target?.displayBox && projectRect) {
    return drawHoopTarget(ctx, target, projectRect, palette, { active, hit })
  }

  const point = projectPoint(target)
  drawShotSpot(ctx, point, (target.radius || 0.06) * width, active, hit, palette)
  return { point, rect: null }
}

function drawShotResult(ctx, point, result) {
  if (!result || result === 'pending') return
  const isMake = result === 'make'
  const label = isMake ? 'IN' : 'OUT'
  const color = isMake ? 'rgba(34, 197, 94, 0.94)' : 'rgba(239, 68, 68, 0.88)'

  ctx.save()
  ctx.fillStyle = color
  ctx.font = '900 32px sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(label, point.x, point.y - 48)
  ctx.restore()
}

function resolveShotTrackingVisual(state, palette) {
  const status = state.ball_tracking_status || 'tracking'
  if (status === 'lost') {
    return {
      status,
      stroke: 'rgba(239, 68, 68, 0.88)',
      fill: 'rgba(248, 113, 113, 0.9)',
      boxStroke: 'rgba(248, 113, 113, 0.86)',
      label: 'LOCAL',
    }
  }
  if (status === 'stale') {
    return {
      status,
      stroke: 'rgba(245, 158, 11, 0.88)',
      fill: 'rgba(251, 191, 36, 0.92)',
      boxStroke: 'rgba(251, 191, 36, 0.82)',
      label: 'DELAY',
    }
  }
  return {
    status: 'tracking',
    stroke: palette.trackingOuter,
    fill: palette.trackingInner,
    boxStroke: palette.ball,
    label: '',
  }
}

function drawShotTrackingLabel(ctx, point, label, color) {
  if (!label) {
    return
  }
  ctx.save()
  ctx.fillStyle = color
  ctx.font = '700 14px sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'bottom'
  ctx.fillText(label, point.x, point.y - 22)
  ctx.restore()
}

function drawFallbackShotPoint(ctx, point, visual) {
  ctx.save()
  ctx.strokeStyle = visual.stroke
  ctx.lineWidth = 2.5
  ctx.setLineDash([5, 4])
  ctx.beginPath()
  ctx.arc(point.x, point.y, 12, 0, Math.PI * 2)
  ctx.stroke()
  ctx.setLineDash([])
  ctx.beginPath()
  ctx.moveTo(point.x - 10, point.y)
  ctx.lineTo(point.x + 10, point.y)
  ctx.moveTo(point.x, point.y - 10)
  ctx.lineTo(point.x, point.y + 10)
  ctx.stroke()
  ctx.restore()
}

function drawRoundProgress(ctx, x, y, radius, current, total, palette) {
  // 背景圆环
  ctx.beginPath()
  ctx.arc(x, y, radius, 0, Math.PI * 2)
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)'
  ctx.lineWidth = 6
  ctx.stroke()

  // 进度圆环
  if (total > 0) {
    const progress = clamp(current / total, 0, 1)
    ctx.beginPath()
    ctx.arc(x, y, radius, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress)
    ctx.strokeStyle = palette.anchor
    ctx.lineWidth = 6
    ctx.lineCap = 'round'
    ctx.stroke()
  }

  // 文字
  ctx.fillStyle = 'rgba(255, 255, 255, 0.96)'
  ctx.font = '900 28px sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(`${current}/${total}`, x, y)
}

function drawDirectionArrow(ctx, point, direction, palette) {
  const arrowSize = 24
  const dx = direction === 'left' ? -arrowSize : arrowSize

  ctx.save()
  ctx.strokeStyle = palette.anchor
  ctx.lineWidth = 4
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'

  ctx.beginPath()
  ctx.moveTo(point.x - dx, point.y - arrowSize * 0.5)
  ctx.lineTo(point.x + dx, point.y)
  ctx.lineTo(point.x - dx, point.y + arrowSize * 0.5)
  ctx.stroke()
  ctx.restore()
}

// ─── 定点投篮 (spot_shooting) ────────────────────────────

export function drawSpotShootingTargets(ctx, {
  targets,
  hitTargetId,
  width,
  height,
  projectPoint,
  projectRect,
  state,
  isDark,
}) {
  const palette = getTrainingCanvasPalette('spot_shooting', isDark)
  let hoopVisual = null

  targets.forEach((target) => {
    const isHit = hitTargetId === target.id
    const visual = drawShotTarget(ctx, target, {
      projectPoint,
      projectRect,
      width,
      palette,
      active: target.active,
      hit: isHit,
    })
    if (target.active) {
      hoopVisual = visual
    }
  })

  // 最近投篮结果
  const lastResult = state.last_shot_result
  if (lastResult && state.shot_display_point) {
    drawShotResult(ctx, projectPoint(state.shot_display_point), lastResult)
  }

  // 弧线轨迹可视化
  drawShotArcs(ctx, width, height, projectPoint, palette)

  // 篮筐进球闪烁
  if (lastResult === 'make' && targets.length > 0) {
    const hoopPoint = hoopVisual?.point || resolveTargetVisual(targets[0], projectPoint, projectRect).point
    const highlightRadius = hoopVisual?.rect
      ? Math.max(hoopVisual.rect.w, hoopVisual.rect.h) * 0.7 + 12
      : (targets[0].radius || 0.06) * width + 14
    const flashPhase = (Date.now() % 600) / 600
    if (flashPhase < 0.5) {
      ctx.beginPath()
      ctx.arc(hoopPoint.x, hoopPoint.y, highlightRadius, 0, Math.PI * 2)
      ctx.strokeStyle = 'rgba(34, 197, 94, 0.6)'
      ctx.lineWidth = 6
      ctx.stroke()
    }
  }
}

export function drawSpotShootingTrackingPoint(ctx, {
  trackingPoint,
  projectPoint,
  ballBox,
  projectRect,
  state,
  isDark,
  showRecognitionOverlay = true,
}) {
  if (!showRecognitionOverlay) return

  const palette = getTrainingCanvasPalette('spot_shooting', isDark)
  const visual = resolveShotTrackingVisual(state, palette)
  const effectiveTrackingPoint = trackingPoint || (visual.status === 'lost' ? state.shot_display_point : null)
  if (!effectiveTrackingPoint) return

  if (ballBox) {
    const rect = projectRect(ballBox)
    if (visual.status === 'stale') {
      ctx.save()
      ctx.setLineDash([8, 6])
    }
    traceRoundedRect(ctx, rect.x, rect.y, rect.w, rect.h, 8)
    ctx.strokeStyle = visual.boxStroke
    ctx.lineWidth = 3
    ctx.stroke()
    if (visual.status === 'stale') {
      ctx.restore()
    }
  }

  const point = projectPoint(effectiveTrackingPoint)
  if (visual.status === 'lost') {
    drawFallbackShotPoint(ctx, point, visual)
  }

  if (visual.status === 'stale') {
    ctx.save()
    ctx.setLineDash([9, 6])
  }
  ctx.beginPath()
  ctx.arc(point.x, point.y, 14, 0, Math.PI * 2)
  ctx.strokeStyle = visual.stroke
  ctx.lineWidth = 4
  ctx.stroke()
  if (visual.status === 'stale') {
    ctx.restore()
  }

  ctx.beginPath()
  ctx.arc(point.x, point.y, 6, 0, Math.PI * 2)
  ctx.fillStyle = visual.fill
  ctx.fill()

  drawShotTrackingLabel(ctx, point, visual.label, visual.stroke)
}

export function drawSpotShootingHud(ctx, { state, width, isDark }) {
  const palette = getTrainingCanvasPalette('spot_shooting', isDark)
  drawTimerCard(ctx, state, palette)
  drawScoreCard(ctx, state, width, palette)

  // 投篮统计 — 右下角
  const makes = Number(state.shot_makes || state.shots_made || 0)
  const total = Number(state.shot_total || state.shots_total || 0)
  if (total > 0) {
    const pct = total > 0 ? Math.round((makes / total) * 100) : 0
    ctx.fillStyle = 'rgba(255, 255, 255, 0.88)'
    ctx.font = '700 18px sans-serif'
    ctx.textAlign = 'right'
    ctx.textBaseline = 'bottom'
    ctx.fillText(`${makes}/${total} (${pct}%)`, width - 24, 120)
  }
}

// ─── 罚球 (free_throw) ──────────────────────────────────

export function drawFreeThrowTargets(ctx, {
  targets,
  hitTargetId,
  width,
  height,
  projectPoint,
  projectRect,
  state,
  isDark,
}) {
  const palette = getTrainingCanvasPalette('free_throw', isDark)

  // 罚球线指示
  if (!state.court_calibrated) {
    const lineY = height * 0.7
    ctx.save()
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)'
    ctx.lineWidth = 2
    ctx.setLineDash([12, 8])
    ctx.beginPath()
    ctx.moveTo(width * 0.2, lineY)
    ctx.lineTo(width * 0.8, lineY)
    ctx.stroke()
    ctx.restore()
  }

  targets.forEach((target) => {
    drawShotTarget(ctx, target, {
      projectPoint,
      projectRect,
      width,
      palette,
      active: target.active,
      hit: hitTargetId === target.id,
    })
  })

  // 弧线轨迹可视化（罚球共用）
  drawShotArcs(ctx, width, height, projectPoint, palette)
}

export function drawFreeThrowTrackingPoint(ctx, options) {
  // 复用定点投篮的追踪点渲染
  drawSpotShootingTrackingPoint(ctx, options)
}

export function drawFreeThrowHud(ctx, { state, targets, width, isDark }) {
  const palette = getTrainingCanvasPalette('free_throw', isDark)
  drawTimerCard(ctx, state, palette)
  drawScoreCard(ctx, state, width, palette)

  const makes = Number(state.shot_makes || state.shots_made || 0)
  const total = Number(state.shot_total || state.shots_total || 0)
  if (total > 0) {
    const pct = Math.round((makes / total) * 100)
    ctx.fillStyle = 'rgba(255, 255, 255, 0.88)'
    ctx.font = '700 18px sans-serif'
    ctx.textAlign = 'right'
    ctx.textBaseline = 'bottom'
    ctx.fillText(`${makes}/${total} (${pct}%)`, width - 24, 120)
  }
}

// ─── 变向运球 (crossover_drill) ──────────────────────────

export function drawCrossoverTargets(ctx, {
  targets,
  hitTargetId,
  width,
  height,
  projectPoint,
  state,
  isDark,
  showRecognitionOverlay = true,
}) {
  const palette = getTrainingCanvasPalette('crossover_drill', isDark)

  if (showRecognitionOverlay) {
    // 左右区域分割线
    ctx.save()
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)'
    ctx.lineWidth = 1
    ctx.setLineDash([8, 12])
    ctx.beginPath()
    ctx.moveTo(width / 2, height * 0.1)
    ctx.lineTo(width / 2, height * 0.9)
    ctx.stroke()
    ctx.restore()
  }

  const visibleTargets = targets.filter((t) => t.active || t.preview || t.id === hitTargetId)
  visibleTargets.forEach((target) => {
    const point = projectPoint(target)
    const isHit = hitTargetId === target.id
    const r = (target.radius || 0.08) * width * (target.active ? 1.1 : 0.9)

    // 圆形目标
    ctx.beginPath()
    ctx.arc(point.x, point.y, r, 0, Math.PI * 2)
    ctx.fillStyle = isHit
      ? 'rgba(34, 197, 94, 0.6)'
      : (target.active ? palette.anchorSoft : 'rgba(255,255,255,0.08)')
    ctx.fill()

    ctx.beginPath()
    ctx.arc(point.x, point.y, r, 0, Math.PI * 2)
    ctx.strokeStyle = target.active ? palette.anchor : palette.outlineSoft
    ctx.lineWidth = target.active ? 4 : 2
    ctx.stroke()

    // 方向箭头
    if (target.active && target.side) {
      drawDirectionArrow(ctx, { x: point.x, y: point.y - r - 16 }, target.side, palette)
    }
  })
}

export function drawCrossoverTrackingPoint(ctx, options) {
  // 复用运球模式的追踪点渲染（含手框、球框等）
  // 导入成本过高，直接内联简化版
  const { trackingPoint, projectPoint, ballBox, projectRect, state, isDark, showRecognitionOverlay = true } = options
  if (!showRecognitionOverlay || !trackingPoint) return

  const palette = getTrainingCanvasPalette('crossover_drill', isDark)

  if (ballBox) {
    const rect = projectRect(ballBox)
    traceRoundedRect(ctx, rect.x, rect.y, rect.w, rect.h, 10)
    ctx.strokeStyle = state.ball_in_control ? palette.anchor : palette.ball
    ctx.lineWidth = state.ball_in_control ? 4 : 3
    ctx.stroke()
  }

  const point = projectPoint(trackingPoint)
  ctx.beginPath()
  ctx.arc(point.x, point.y, 16, 0, Math.PI * 2)
  ctx.strokeStyle = palette.trackingOuter
  ctx.lineWidth = 4
  ctx.stroke()

  ctx.beginPath()
  ctx.arc(point.x, point.y, 8, 0, Math.PI * 2)
  ctx.fillStyle = state.ball_in_control ? palette.anchor : palette.trackingInner
  ctx.fill()
}

export function drawCrossoverHud(ctx, { state, width, isDark }) {
  const palette = getTrainingCanvasPalette('crossover_drill', isDark)
  drawTimerCard(ctx, state, palette)
  drawLevelBar(ctx, state, width, palette)
  drawScoreCard(ctx, state, width, palette)
}
