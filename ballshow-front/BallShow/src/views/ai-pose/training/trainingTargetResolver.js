import { DIFFICULTY_RADIUS, MODE_SEQUENCES } from './trainingModeConfig.js'
import {
  buildPoseMetrics,
  resolveDribbleTargets,
} from './trainingDribbleGeometry.js'
import { resolveShootingTargets } from './trainingShootingGeometry.js'

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

function buildFallbackTargets(mode, difficulty, activeTargetId) {
  const radius = DIFFICULTY_RADIUS[difficulty] || DIFFICULTY_RADIUS[1]
  const sequence = MODE_SEQUENCES[mode] || []
  return sequence.map((slot, index) => ({
    id: index + 1,
    x: slot.x,
    y: slot.y,
    label: slot.label,
    radius,
    side: slot.side,
    height: slot.height,
    badgePlacement: slot.badgePlacement,
    active: index + 1 === activeTargetId,
  }))
}

function resolveDefenseTargets(metrics, targets) {
  const y = metrics.hipCenter
    ? clamp(metrics.hipCenter.y, 0.4, 0.78)
    : 0.6

  return targets.map(target => ({ x: target.x, y }))
}

export function createModeTarget(mode, cursor, difficulty) {
  const sequence = MODE_SEQUENCES[mode] || []
  if (!sequence.length) {
    return null
  }

  const slotIndex = cursor % sequence.length
  return {
    id: slotIndex + 1,
    label: sequence[slotIndex].label,
    radius: DIFFICULTY_RADIUS[difficulty] || DIFFICULTY_RADIUS[1],
  }
}

export function resolveModeTargets(mode, difficulty, activeTargetId, keypointMap, options = {}) {
  const fallbackTargets = buildFallbackTargets(mode, difficulty, activeTargetId)
  if (!fallbackTargets.length) {
    return fallbackTargets
  }

  const metrics = buildPoseMetrics(keypointMap)
  let resolvedPoints = null

  if (mode === 'shooting_form') {
    resolvedPoints = resolveShootingTargets(
      metrics,
      DIFFICULTY_RADIUS[difficulty] || DIFFICULTY_RADIUS[1],
      options.shootingSide || '',
    )
  } else if (mode === 'defense_slide') {
    resolvedPoints = resolveDefenseTargets(metrics, fallbackTargets)
  } else if (mode === 'dribble_touch') {
    resolvedPoints = resolveDribbleTargets(metrics, DIFFICULTY_RADIUS[difficulty] || DIFFICULTY_RADIUS[1])
  }

  if (!resolvedPoints?.length) {
    return fallbackTargets
  }

  if (mode === 'shooting_form' && options.prevTargets?.length && resolvedPoints?.length) {
    resolvedPoints = resolvedPoints.map((point, index) => {
      const prev = options.prevTargets[index]
      if (!prev) return point
      const alpha = 0.3
      return {
        ...point,
        x: prev.x + (point.x - prev.x) * alpha,
        y: prev.y + (point.y - prev.y) * alpha,
        radius: point.radius,
      }
    })
  }

  return fallbackTargets.map((target, index) => ({
    ...target,
    x: resolvedPoints[index]?.x ?? target.x,
    y: resolvedPoints[index]?.y ?? target.y,
    radius: resolvedPoints[index]?.radius ?? target.radius,
  }))
}
