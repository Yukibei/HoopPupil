import type { KeypointMap } from './trainingPoseDetection'

export interface TrainingPoint {
  x: number
  y: number
}

export interface TrainingBox {
  x: number
  y: number
  w: number
  h: number
}

export type LiveTrainingModeKey =
  | 'dribble_touch'
  | 'shooting_form'
  | 'defense_slide'
  | 'spot_shooting'
  | 'free_throw'
  | 'crossover_drill'

export type LiveTrainingProgressionType = 'ordered_targets' | 'shooting_flow' | 'shot_event_anchor'

export interface LiveTrainingTarget {
  id: number
  x: number
  y: number
  label: string
  side?: 'left' | 'right' | 'center'
  height?: 'low' | 'high'
  badgePlacement?: string
}

export interface LiveTrainingDecoratedTarget extends LiveTrainingTarget {
  status: 'pending' | 'active' | 'completed' | 'hit'
}

export interface LiveTrainingMetricDef {
  key: string
  label: string
  accent?: boolean
}

export interface LiveTrainingModeMeta {
  key: LiveTrainingModeKey
  label: string
  shortLabel: string
  description: string
  guide: string
  targetHint: string
  ballTracking: boolean
  shotTracking: boolean
  requiresRemoteShot: boolean
  drawerKey: 'dribble' | 'shooting' | 'defense' | 'spot-shooting'
  progressionType: LiveTrainingProgressionType
  targets: LiveTrainingTarget[]
  metricDefs: LiveTrainingMetricDef[]
}

export interface LiveTrainingRuntime {
  shotPrimed: boolean
  dribblePrimed: boolean
  defenseBaseline: number | null
  defenseDirection: 'left' | 'right'
  crossoverStep: 0 | 1 | 2 | 3
  targetCursor: number
}

export interface LiveBallSnapshot {
  point: TrainingPoint | null
  box: TrainingBox | null
  wristFallback?: boolean
}

export interface LiveTrainingSnapshot {
  trackingPoint: TrainingPoint | null
  score: number
  phaseLabel: string
  coachLabel: string
  targetHint: string
  repIncrement: boolean
  ballDetected: boolean
  poseDetected: boolean
}

const TRAINING_MODE_ORDER: LiveTrainingModeKey[] = [
  'dribble_touch',
  'shooting_form',
  'defense_slide',
  'spot_shooting',
  'free_throw',
  'crossover_drill'
]

const MODE_SEQUENCES: Record<LiveTrainingModeKey, Omit<LiveTrainingTarget, 'id'>[]> = {
  dribble_touch: [
    { x: 0.24, y: 0.74, label: '左低触点', side: 'left', height: 'low', badgePlacement: 'left-low' },
    { x: 0.25, y: 0.46, label: '左高触点', side: 'left', height: 'high', badgePlacement: 'left-high' },
    { x: 0.76, y: 0.74, label: '右低触点', side: 'right', height: 'low', badgePlacement: 'right-low' },
    { x: 0.76, y: 0.46, label: '右高触点', side: 'right', height: 'high', badgePlacement: 'right-high' }
  ],
  shooting_form: [
    { x: 0.34, y: 0.64, label: '起手区' },
    { x: 0.4, y: 0.42, label: '抬升区' },
    { x: 0.46, y: 0.22, label: '释放区' }
  ],
  defense_slide: [
    { x: 0.28, y: 0.6, label: '左滑点' },
    { x: 0.72, y: 0.6, label: '右滑点' },
    { x: 0.5, y: 0.7, label: '归位点' }
  ],
  spot_shooting: [
    { x: 0.5, y: 0.24, label: '篮筐位置' }
  ],
  free_throw: [
    { x: 0.5, y: 0.24, label: '罚球目标' }
  ],
  crossover_drill: [
    { x: 0.28, y: 0.72, label: '左手起点', side: 'left' },
    { x: 0.72, y: 0.72, label: '右手起点', side: 'right' },
    { x: 0.5, y: 0.8, label: '胯下转移', side: 'center' },
    { x: 0.28, y: 0.72, label: '左手回收', side: 'left' },
    { x: 0.72, y: 0.72, label: '背后到右', side: 'right' }
  ]
}

const MODE_META_CONFIG: Record<
  LiveTrainingModeKey,
  Omit<LiveTrainingModeMeta, 'key' | 'targets'> & { targets?: LiveTrainingTarget[] }
> = {
  dribble_touch: {
    label: '运球触点',
    shortLabel: '运球触点',
    description: '60 秒限时跟随左右触点完成连续运球，适合做控球节奏与反应训练。',
    guide: '让篮球持续入镜，按编号依次触碰左右目标点。',
    targetHint: '目标：60 秒内按编号命中左右触点，保持篮球和手部清晰入镜。',
    ballTracking: true,
    shotTracking: false,
    requiresRemoteShot: false,
    drawerKey: 'dribble',
    progressionType: 'ordered_targets',
    metricDefs: [
      { key: 'reps', label: '命中轮次', accent: true },
      { key: 'streak', label: '当前连击' },
      { key: 'tracking', label: '球路状态' }
    ]
  },
  shooting_form: {
    label: '投篮训练',
    shortLabel: '投篮动作',
    description: '围绕起手、抬升和释放区跟踪手腕轨迹，适合做单人投篮动作规范训练。',
    guide: '先回到起手区，再顺着抬升区把手腕送到释放区。',
    targetHint: '目标：连续走完起手、抬升、释放三段动作。',
    ballTracking: false,
    shotTracking: false,
    requiresRemoteShot: false,
    drawerKey: 'shooting',
    progressionType: 'shooting_flow',
    metricDefs: [
      { key: 'reps', label: '完成轮次', accent: true },
      { key: 'accuracy', label: '动作稳定' },
      { key: 'phase', label: '当前阶段' }
    ]
  },
  defense_slide: {
    label: '防守脚步',
    shortLabel: '防守滑步',
    description: '围绕低重心、横移幅度和归位节奏做实时反馈，适合做防守滑步训练。',
    guide: '沿左滑、右滑、归位点循环完成横移。',
    targetHint: '目标：保持低重心，连续完成左右滑步与归位。',
    ballTracking: false,
    shotTracking: false,
    requiresRemoteShot: false,
    drawerKey: 'defense',
    progressionType: 'ordered_targets',
    metricDefs: [
      { key: 'reps', label: '滑步轮次', accent: true },
      { key: 'streak', label: '最佳连击' },
      { key: 'phase', label: '当前阶段' }
    ]
  },
  spot_shooting: {
    label: '定点投篮',
    shortLabel: '定点投篮',
    description: '围绕固定篮筐位持续追踪出手与跟手路径，适合做定点出手节奏训练。',
    guide: '对准固定篮筐位出手，重点看出手次数、稳定度和连续性。',
    targetHint: '目标：对准固定篮筐位，持续完成稳定定点投篮。',
    ballTracking: true,
    shotTracking: true,
    requiresRemoteShot: false,
    drawerKey: 'spot-shooting',
    progressionType: 'shot_event_anchor',
    metricDefs: [
      { key: 'attempts', label: '出手次数', accent: true },
      { key: 'made', label: '命中球' },
      { key: 'shotPct', label: '命中率' }
    ]
  },
  free_throw: {
    label: '罚球练习',
    shortLabel: '罚球节奏',
    description: '围绕罚球动作一致性与出手节奏做实时反馈，适合做连续罚球训练。',
    guide: '连续完成罚球，重点保持节奏一致和出手稳定。',
    targetHint: '目标：保持罚球动作一致性，连续完成稳定出手。',
    ballTracking: true,
    shotTracking: true,
    requiresRemoteShot: false,
    drawerKey: 'spot-shooting',
    progressionType: 'shot_event_anchor',
    metricDefs: [
      { key: 'attempts', label: '出手次数', accent: true },
      { key: 'made', label: '命中球' },
      { key: 'shotPct', label: '命中率' }
    ]
  },
  crossover_drill: {
    label: '变向运球',
    shortLabel: '变向运球',
    description: '围绕左右手切换与中路下压做连续反馈，适合做快速变向控球训练。',
    guide: '按照左、右、中、左、右的顺序完成变向 pattern。',
    targetHint: '目标：完成左右手之间的快速变向并保持球路连续。',
    ballTracking: true,
    shotTracking: false,
    requiresRemoteShot: false,
    drawerKey: 'dribble',
    progressionType: 'ordered_targets',
    metricDefs: [
      { key: 'reps', label: '完成轮次', accent: true },
      { key: 'streak', label: '当前连击' },
      { key: 'tracking', label: '球路状态' }
    ]
  }
}

export const LIVE_TRAINING_MODES: LiveTrainingModeMeta[] = TRAINING_MODE_ORDER.map((key) => ({
  key,
  ...MODE_META_CONFIG[key],
  targets: MODE_SEQUENCES[key].map((item, index) => ({ id: index + 1, ...item }))
}))

const MODE_MAP = Object.fromEntries(LIVE_TRAINING_MODES.map((item) => [item.key, item])) as Record<
  LiveTrainingModeKey,
  LiveTrainingModeMeta
>

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

const midpoint = (left?: TrainingPoint, right?: TrainingPoint): TrainingPoint | null => {
  if (!left || !right) {
    return null
  }

  return {
    x: (left.x + right.x) / 2,
    y: (left.y + right.y) / 2
  }
}

const resolveAngle = (a?: TrainingPoint, b?: TrainingPoint, c?: TrainingPoint) => {
  if (!a || !b || !c) {
    return 180
  }

  const abx = a.x - b.x
  const aby = a.y - b.y
  const cbx = c.x - b.x
  const cby = c.y - b.y
  const denominator = Math.hypot(abx, aby) * Math.hypot(cbx, cby)

  if (!denominator) {
    return 180
  }

  const cosine = clamp((abx * cbx + aby * cby) / denominator, -1, 1)
  return (Math.acos(cosine) * 180) / Math.PI
}

export const createLiveTrainingRuntime = (): LiveTrainingRuntime => ({
  shotPrimed: false,
  dribblePrimed: false,
  defenseBaseline: null,
  defenseDirection: 'right',
  crossoverStep: 0,
  targetCursor: 0
})

export const getLiveTrainingModeMeta = (mode: LiveTrainingModeKey) => MODE_MAP[mode]

export const getLiveTrainingTargets = (mode: LiveTrainingModeKey) => MODE_MAP[mode].targets

export const getLiveTrainingMetricDefs = (mode: LiveTrainingModeKey) => MODE_MAP[mode].metricDefs

export const getLiveTrainingProgressionType = (mode: LiveTrainingModeKey) => MODE_MAP[mode].progressionType

export const getCurrentLiveTrainingTarget = (mode: LiveTrainingModeKey, cursor: number) => {
  const targets = getLiveTrainingTargets(mode)
  if (!targets.length) {
    return null
  }

  return targets[cursor % targets.length]
}

export const modeUsesBallTracking = (mode: LiveTrainingModeKey) => MODE_MAP[mode].ballTracking

export const modeUsesShotTracking = (mode: LiveTrainingModeKey) => MODE_MAP[mode].shotTracking

export const modeRequiresBallTracking = (mode: LiveTrainingModeKey) => MODE_MAP[mode].ballTracking

export const modeRequiresRemoteShot = (mode: LiveTrainingModeKey) => MODE_MAP[mode].requiresRemoteShot

export const getLiveTrainingDrawerKey = (mode: LiveTrainingModeKey) => MODE_MAP[mode].drawerKey

const resolveLowerWristPoint = (keypointMap: KeypointMap): TrainingPoint | null => {
  const leftWrist = keypointMap.left_wrist
  const rightWrist = keypointMap.right_wrist

  if (leftWrist && rightWrist) {
    return leftWrist.y >= rightWrist.y ? leftWrist : rightWrist
  }

  return leftWrist || rightWrist || midpoint(keypointMap.left_shoulder, keypointMap.right_shoulder)
}

const resolveHeadTopBoundary = (keypointMap: KeypointMap) => {
  const candidates = [
    keypointMap.nose?.y,
    keypointMap.left_eye?.y,
    keypointMap.right_eye?.y,
    keypointMap.left_ear?.y,
    keypointMap.right_ear?.y
  ].filter((value): value is number => typeof value === 'number')

  if (!candidates.length) {
    return null
  }

  return Math.min(...candidates)
}

const SHOOTING_ARM_SIDES = ['left', 'right'] as const

type ShootingArmSide = (typeof SHOOTING_ARM_SIDES)[number]

const resolveShootingArmScore = (keypointMap: KeypointMap, side: ShootingArmSide) => {
  const points = [
    keypointMap[`${side}_shoulder`],
    keypointMap[`${side}_elbow`],
    keypointMap[`${side}_wrist`]
  ].filter((item): item is NonNullable<typeof item> => Boolean(item))

  return {
    count: points.length,
    confidence: points.reduce((sum, item) => sum + item.confidence, 0)
  }
}

const resolvePreferredShootingArmSide = (keypointMap: KeypointMap): ShootingArmSide | null => {
  let preferredSide: ShootingArmSide | null = null
  let bestCount = 0
  let bestConfidence = -1

  SHOOTING_ARM_SIDES.forEach((side) => {
    const score = resolveShootingArmScore(keypointMap, side)
    if (
      score.count > bestCount
      || (score.count === bestCount && score.confidence > bestConfidence)
    ) {
      preferredSide = score.count > 0 ? side : preferredSide
      bestCount = score.count
      bestConfidence = score.confidence
    }
  })

  return preferredSide
}

const resolveShootingJointPoint = (
  keypointMap: KeypointMap,
  joint: 'shoulder' | 'elbow' | 'wrist',
  preferredSide: ShootingArmSide | null
): TrainingPoint | null => {
  const left = keypointMap[`left_${joint}`]
  const right = keypointMap[`right_${joint}`]
  const centered = midpoint(left, right)

  if (centered) {
    return centered
  }

  if (preferredSide === 'left') {
    return left || right || null
  }

  if (preferredSide === 'right') {
    return right || left || null
  }

  return left || right || null
}

const resolveShootingArmAngle = (keypointMap: KeypointMap, preferredSide: ShootingArmSide | null) => {
  const resolveSideAngle = (side: ShootingArmSide) => {
    const shoulder = keypointMap[`${side}_shoulder`]
    const elbow = keypointMap[`${side}_elbow`]
    const wrist = keypointMap[`${side}_wrist`]
    if (!shoulder || !elbow || !wrist) {
      return null
    }
    return resolveAngle(shoulder, elbow, wrist)
  }

  const leftAngle = resolveSideAngle('left')
  const rightAngle = resolveSideAngle('right')

  if (leftAngle !== null && rightAngle !== null) {
    return (leftAngle + rightAngle) / 2
  }

  if (preferredSide === 'left' && leftAngle !== null) {
    return leftAngle
  }

  if (preferredSide === 'right' && rightAngle !== null) {
    return rightAngle
  }

  return leftAngle ?? rightAngle ?? 180
}

const resolveShootingSnapshot = (
  keypointMap: KeypointMap,
  runtime: LiveTrainingRuntime
): LiveTrainingSnapshot => {
  const preferredArmSide = resolvePreferredShootingArmSide(keypointMap)
  const shoulderAnchor = resolveShootingJointPoint(keypointMap, 'shoulder', preferredArmSide)
  const wristAnchor = resolveShootingJointPoint(keypointMap, 'wrist', preferredArmSide)
  const elbowAnchor = resolveShootingJointPoint(keypointMap, 'elbow', preferredArmSide)
  const elbowAngle = resolveShootingArmAngle(keypointMap, preferredArmSide)
  const releaseReady = Boolean(shoulderAnchor && wristAnchor && wristAnchor.y < shoulderAnchor.y - 0.05)
  const armsLoaded = Boolean(elbowAnchor && shoulderAnchor && elbowAnchor.y < shoulderAnchor.y + 0.08)

  let repIncrement = false
  if (releaseReady && !runtime.shotPrimed) {
    runtime.shotPrimed = true
    repIncrement = true
  } else if (!releaseReady && runtime.shotPrimed && shoulderAnchor && wristAnchor && wristAnchor.y > shoulderAnchor.y) {
    runtime.shotPrimed = false
  }

  return {
    trackingPoint: wristAnchor,
    score: Math.round(clamp(70 + (releaseReady ? 18 : 0) + (armsLoaded ? 8 : 0) - Math.abs(168 - elbowAngle) * 0.15, 35, 98)),
    phaseLabel: releaseReady ? '出手窗口' : armsLoaded ? '举球准备' : '起手调整',
    coachLabel: releaseReady ? '保持跟手，顺着最高点送出去。' : '先把肘部抬起来，再顺势完成出手。',
    targetHint: '建议站在半身入镜位置，保证肩线和双腕都在画面里。',
    repIncrement,
    ballDetected: false,
    poseDetected: Boolean(wristAnchor || elbowAnchor)
  }
}

const resolveLowestWrist = (keypointMap: KeypointMap): TrainingPoint | null => {
  const left = keypointMap.left_wrist
  const right = keypointMap.right_wrist
  if (left && right) return left.y > right.y ? left : right
  return left || right || null
}

const resolveDribbleSnapshot = (
  keypointMap: KeypointMap,
  ball: LiveBallSnapshot,
  runtime: LiveTrainingRuntime
): LiveTrainingSnapshot => {
  const hipMid = midpoint(keypointMap.left_hip, keypointMap.right_hip)
  const trackingPoint = ball.point || null
  const lowDribble = Boolean(hipMid && trackingPoint && trackingPoint.y > hipMid.y + 0.03)

  let repIncrement = false
  if (lowDribble && !runtime.dribblePrimed) {
    runtime.dribblePrimed = true
  } else if (!trackingPoint) {
    runtime.dribblePrimed = false
  } else if (!lowDribble && runtime.dribblePrimed) {
    runtime.dribblePrimed = false
    repIncrement = true
  }

  return {
    trackingPoint,
    score: trackingPoint ? Math.round(clamp(84 + (lowDribble ? 6 : 0), 25, 96)) : 0,
    phaseLabel: trackingPoint ? '篮球已锁定' : '等待篮球入镜',
    coachLabel: trackingPoint ? '保持低运球节奏。' : '让篮球完整入镜后开始运球。',
    targetHint: '运球到目标点位置得分。',
    repIncrement,
    ballDetected: Boolean(trackingPoint),
    poseDetected: Boolean(midpoint(keypointMap.left_shoulder, keypointMap.right_shoulder) || hipMid)
  }
}

const resolveSpotShootingSnapshot = (
  keypointMap: KeypointMap,
  runtime: LiveTrainingRuntime
): LiveTrainingSnapshot => {
  const base = resolveShootingSnapshot(keypointMap, runtime)
  return {
    ...base,
    phaseLabel: base.poseDetected ? '定点出手' : '等待入镜',
    coachLabel: base.poseDetected ? '保持脚下站位稳定，对准固定出手点完成投篮。' : '先完整入镜，再开始定点投篮。',
    targetHint: '定点投篮重点看起手、抬升和出手一致性。'
  }
}

const resolveFreeThrowSnapshot = (
  keypointMap: KeypointMap,
  runtime: LiveTrainingRuntime
): LiveTrainingSnapshot => {
  const base = resolveShootingSnapshot(keypointMap, runtime)
  return {
    ...base,
    phaseLabel: base.poseDetected ? '罚球出手' : '等待入镜',
    coachLabel: base.poseDetected ? '保持罚球节奏一致，注意出手点和跟手稳定。' : '先站稳罚球位，再开始连续罚球。',
    targetHint: '罚球练习重点看动作一致性和稳定出手。'
  }
}

const resolveCrossoverSnapshot = (
  keypointMap: KeypointMap,
  ball: LiveBallSnapshot,
  runtime: LiveTrainingRuntime
): LiveTrainingSnapshot => {
  const base = resolveDribbleSnapshot(keypointMap, ball, runtime)
  const trackingPoint = ball.point || null
  const isLeft = Boolean(trackingPoint && trackingPoint.x < 0.45)
  const isRight = Boolean(trackingPoint && trackingPoint.x > 0.55)

  let repIncrement = false
  if (trackingPoint) {
    if (runtime.crossoverStep === 0 && isLeft) {
      runtime.crossoverStep = 1
    } else if (runtime.crossoverStep === 1 && isRight) {
      runtime.crossoverStep = 2
      repIncrement = true
    } else if (runtime.crossoverStep === 2 && isLeft) {
      runtime.crossoverStep = 1
      repIncrement = true
    }
  } else {
    runtime.crossoverStep = 0
  }

  return {
    ...base,
    trackingPoint,
    phaseLabel: trackingPoint ? (isLeft ? '左手控制' : isRight ? '右手控制' : '中路过渡') : '等待篮球入镜',
    coachLabel: trackingPoint ? '保持左右手变向衔接。' : '让篮球完整入镜后开始变向训练。',
    targetHint: '变向运球追踪篮球位置判断左右手切换。',
    repIncrement,
    score: trackingPoint ? Math.round(clamp(base.score + (isLeft || isRight ? 4 : 0), 25, 98)) : 0
  }
}

const resolveDefenseSnapshot = (
  keypointMap: KeypointMap,
  runtime: LiveTrainingRuntime
): LiveTrainingSnapshot => {
  const hipMid = midpoint(keypointMap.left_hip, keypointMap.right_hip)
  const shoulderMid = midpoint(keypointMap.left_shoulder, keypointMap.right_shoulder)
  const kneeAngle = (resolveAngle(keypointMap.left_hip, keypointMap.left_knee, keypointMap.left_ankle)
    + resolveAngle(keypointMap.right_hip, keypointMap.right_knee, keypointMap.right_ankle)) / 2

  if (runtime.defenseBaseline === null && hipMid) {
    runtime.defenseBaseline = hipMid.x
  }

  const lateralOffset = hipMid && runtime.defenseBaseline !== null ? hipMid.x - runtime.defenseBaseline : 0
  const threshold = 0.08
  let repIncrement = false

  if (runtime.defenseDirection === 'right' && lateralOffset > threshold) {
    runtime.defenseDirection = 'left'
    repIncrement = true
  } else if (runtime.defenseDirection === 'left' && lateralOffset < -threshold) {
    runtime.defenseDirection = 'right'
    repIncrement = true
  }

  return {
    trackingPoint: hipMid || shoulderMid,
    score: Math.round(clamp(88 - Math.abs(118 - kneeAngle) * 0.18 + Math.min(Math.abs(lateralOffset) * 120, 10), 28, 97)),
    phaseLabel: runtime.defenseDirection === 'right' ? '向右压步' : '向左压步',
    coachLabel: kneeAngle < 130 ? '低重心做得不错，继续保持横移。' : '再屈膝一些，重心别抬高。',
    targetHint: '防守脚步看髋部横移幅度和膝角，整个人尽量完整入镜。',
    repIncrement,
    ballDetected: false,
    poseDetected: Boolean(hipMid || shoulderMid)
  }
}

export const buildLiveTrainingSnapshot = (
  mode: LiveTrainingModeKey,
  keypointMap: KeypointMap,
  ball: LiveBallSnapshot,
  runtime: LiveTrainingRuntime,
  now: number
): LiveTrainingSnapshot => {
  void now

  if (mode === 'dribble_touch') {
    return resolveDribbleSnapshot(keypointMap, ball, runtime)
  }

  if (mode === 'defense_slide') {
    return resolveDefenseSnapshot(keypointMap, runtime)
  }

  if (mode === 'spot_shooting') {
    return resolveSpotShootingSnapshot(keypointMap, runtime)
  }

  if (mode === 'free_throw') {
    return resolveFreeThrowSnapshot(keypointMap, runtime)
  }

  if (mode === 'crossover_drill') {
    return resolveCrossoverSnapshot(keypointMap, ball, runtime)
  }

  return resolveShootingSnapshot(keypointMap, runtime)
}
