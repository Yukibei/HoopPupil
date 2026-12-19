const WIDE_MODES = new Set(['dribble_touch', 'shooting_form', 'defense_slide', 'spot_shooting', 'free_throw', 'crossover_drill', 'free_practice'])
const ACTION_MODES = new Set(['dribble_touch', 'shooting_form', 'defense_slide', 'spot_shooting', 'free_throw', 'crossover_drill', 'free_practice'])

const WIDE_CANVAS_SIZE = Object.freeze({ width: 1110, height: 660 })
const STANDARD_CANVAS_SIZE = Object.freeze({ width: 760, height: 570 })

const ACTION_PANEL_LIGHT = Object.freeze({
  accent: '#2563eb',
  accentSoft: 'rgba(37, 99, 235, 0.1)',
  accentBorder: 'rgba(37, 99, 235, 0.22)',
  secondary: '#ef4444',
})

const ACTION_PANEL_DARK = Object.freeze({
  accent: '#ef4444',
  accentSoft: 'rgba(239, 68, 68, 0.08)',
  accentBorder: 'rgba(239, 68, 68, 0.18)',
  secondary: '#dc2626',
})

const NEUTRAL_PANEL_LIGHT = Object.freeze({
  accent: '#475569',
  accentSoft: 'rgba(71, 85, 105, 0.08)',
  accentBorder: 'rgba(71, 85, 105, 0.2)',
  secondary: '#2563eb',
})

const NEUTRAL_PANEL_DARK = Object.freeze({
  accent: '#f87171',
  accentSoft: 'rgba(248, 113, 113, 0.08)',
  accentBorder: 'rgba(248, 113, 113, 0.16)',
  secondary: '#dc2626',
})

const CANVAS_ACTION_LIGHT = Object.freeze({
  outline: 'rgba(37, 99, 235, 0.92)',
  outlineSoft: 'rgba(37, 99, 235, 0.44)',
  anchor: 'rgba(239, 68, 68, 0.96)',
  anchorSoft: 'rgba(239, 68, 68, 0.16)',
  badgeA: '#ffffff',
  badgeB: '#dbeafe',
  badgeText: '#111827',
  cardBg: 'rgba(17, 24, 39, 0.9)',
  scoreBg: 'rgba(240, 249, 255, 0.96)',
  scoreBorder: 'rgba(59, 130, 246, 0.62)',
  scoreText: '#dc2626',
  timerBg: 'rgba(17, 24, 39, 0.9)',
  levelBg: 'rgba(75, 85, 99, 0.88)',
  levelFill: '#60a5fa',
  box: 'rgba(59, 130, 246, 0.88)',
  ball: 'rgba(239, 68, 68, 0.96)',
  trackingOuter: 'rgba(255, 255, 255, 0.86)',
  trackingInner: 'rgba(37, 99, 235, 0.92)',
})

const CANVAS_ACTION_DARK = Object.freeze({
  outline: 'rgba(239, 68, 68, 0.88)',
  outlineSoft: 'rgba(239, 68, 68, 0.24)',
  anchor: 'rgba(239, 68, 68, 0.92)',
  anchorSoft: 'rgba(239, 68, 68, 0.14)',
  badgeA: '#101317',
  badgeB: '#1b2129',
  badgeText: '#f8fafc',
  cardBg: 'rgba(8, 10, 13, 0.94)',
  scoreBg: 'rgba(10, 12, 16, 0.96)',
  scoreBorder: 'rgba(239, 68, 68, 0.54)',
  scoreText: '#ff6b6b',
  timerBg: 'rgba(10, 12, 16, 0.94)',
  levelBg: 'rgba(17, 21, 27, 0.92)',
  levelFill: '#ef4444',
  box: 'rgba(239, 68, 68, 0.82)',
  ball: 'rgba(248, 250, 252, 0.9)',
  trackingOuter: 'rgba(255, 255, 255, 0.84)',
  trackingInner: 'rgba(248, 113, 113, 0.92)',
})

const CANVAS_NEUTRAL_LIGHT = Object.freeze({
  ...CANVAS_ACTION_LIGHT,
  outline: 'rgba(71, 85, 105, 0.86)',
  outlineSoft: 'rgba(71, 85, 105, 0.28)',
  trackingInner: 'rgba(71, 85, 105, 0.82)',
})

const CANVAS_NEUTRAL_DARK = Object.freeze({
  ...CANVAS_ACTION_DARK,
  outline: 'rgba(148, 163, 184, 0.72)',
  outlineSoft: 'rgba(148, 163, 184, 0.22)',
  trackingInner: 'rgba(226, 232, 240, 0.82)',
})

const MODE_BADGES = Object.freeze({
  dribble_touch: '运球训练',
  shooting_form: '投篮训练',
  defense_slide: '防守脚步',
  spot_shooting: '定点投篮',
  free_throw: '罚球练习',
  crossover_drill: '变向运球',
  free_practice: '自由练习',
})

function cloneSize(size) {
  return {
    width: size.width,
    height: size.height,
  }
}

export function isWideTrainingMode(mode) {
  return WIDE_MODES.has(mode)
}

export function isActionTrainingMode(mode) {
  return ACTION_MODES.has(mode)
}

export function getTrainingCanvasSize(mode) {
  return cloneSize(isWideTrainingMode(mode) ? WIDE_CANVAS_SIZE : STANDARD_CANVAS_SIZE)
}

export function getTrainingPanelTheme(mode, isDark) {
  const palette = isActionTrainingMode(mode)
    ? (isDark ? ACTION_PANEL_DARK : ACTION_PANEL_LIGHT)
    : (isDark ? NEUTRAL_PANEL_DARK : NEUTRAL_PANEL_LIGHT)

  return {
    ...palette,
    badge: MODE_BADGES[mode] || MODE_BADGES.free_practice,
  }
}

export function getTrainingCanvasPalette(mode, isDark) {
  if (isActionTrainingMode(mode)) {
    return isDark ? CANVAS_ACTION_DARK : CANVAS_ACTION_LIGHT
  }
  return isDark ? CANVAS_NEUTRAL_DARK : CANVAS_NEUTRAL_LIGHT
}

export function getTrainingSkeletonTheme(mode, isDark) {
  if (isDark && isActionTrainingMode(mode)) {
    return {
      boneColor: '#ef4444',
      wristRingColor: 'rgba(248, 113, 113, 0.48)',
    }
  }

  return {
    boneColor: '#35a7ff',
    wristRingColor: 'rgba(56, 189, 248, 0.48)',
  }
}
