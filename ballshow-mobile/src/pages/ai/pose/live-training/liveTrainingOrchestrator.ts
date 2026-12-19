import {
  getCurrentLiveTrainingTarget,
  getLiveTrainingModeMeta,
  getLiveTrainingProgressionType,
  getLiveTrainingTargets,
  type LiveTrainingDecoratedTarget,
  type LiveTrainingMetricDef,
  type LiveTrainingModeKey,
  type LiveTrainingProgressionType,
  type TrainingBox,
  type TrainingPoint
} from './liveTrainingModes.ts'
import { getBallBoxCenter, resolveBallTargetOverlap } from './ballBoxGeometry.ts'
import {
  createDynamicDribbleTargetQueue,
  createDynamicDribbleTarget,
  decorateDynamicDribbleTargets,
  isDynamicDribbleTouchMode,
  resolveDynamicDribbleActiveSlot,
  DRIBBLE_TOUCH_TARGET_QUEUE_SIZE
} from './dribbleTouchTargets.ts'
import {
  createDribbleTouchHitFeedback,
  getModeChallengeDurationMs,
  getModeTargetDurationMs,
  getModeTargetHitDistance,
  getModeTargetScore,
  type DribbleTouchHitFeedback
} from './dribbleTouchChallenge.ts'

export type LiveTrainingBallServiceStatus = 'idle' | 'connecting' | 'online' | 'offline'
export type LiveTrainingTargetStatus = 'pending' | 'active' | 'completed' | 'hit'

export interface LiveTrainingRuntimeState {
  phaseLabel: string
  coachLabel: string
  targetHint: string
  activeTargetId: number | null
  targetCursor: number
  dynamicTarget: LiveTrainingDecoratedTarget | null
  hitSlots: number[]
  ballServiceStatus: LiveTrainingBallServiceStatus
  score: number
  accuracy: number
  reps: number
  streak: number
  bestStreak: number
  elapsedSeconds: number
  shotAttempts: number
  shotsMade: number
  shotPercentage: number
  poseDebugMessage: string
  targetStatuses: Record<number, LiveTrainingTargetStatus>
  targetStartedAt: number
  targetDurationMs: number
  targetExpiresAt: number
  targetTimeLeftMs: number
  challengeDurationMs: number
  challengeStartedAt: number
  challengeExpiresAt: number
  challengeTimeLeftMs: number
  challengeCompleted: boolean
  lastHitFeedback: DribbleTouchHitFeedback | null
  progressionType: LiveTrainingProgressionType
  lastResolvedTargetId: number | null
  lastResolvedAt: number
  lastShotOutcome: 'make' | 'miss' | null
  lastShotEventId: string | null
}

export interface LiveTrainingUiMetric {
  key: string
  label: string
  value: string
  hint: string
}

export interface LiveTrainingUiState {
  isRunning: boolean
  selectedMode: LiveTrainingModeKey
  score: number
  accuracy: number
  reps: number
  streak: number
  bestStreak: number
  shotAttempts: number
  shotsMade: number
  shotPercentage: number
  elapsedSeconds: number
  phaseLabel: string
  coachLabel: string
}

export interface LiveTrainingFrameInput {
  trackingPoint: TrainingPoint | null
  ballBox?: TrainingBox | null
  repIncrement: boolean
  targetTimedOut?: boolean
  phaseLabel: string
  coachLabel: string
  targetHint: string
  score: number
  now: number
}

export interface LiveTrainingShotEvent {
  shotId: string
  result: 'make' | 'miss'
  zone?: string | null
  arcHeight?: number | null
  releasePointY?: number | null
  now: number
}

export const getDefaultTrainingCoachLabel = () => '选好模式后开启摄像头，系统会开始实时动作跟踪。'

const createInitialDynamicTarget = (mode: LiveTrainingModeKey) =>
  isDynamicDribbleTouchMode(mode) ? { ...createDynamicDribbleTarget(0), status: 'active' as const } : null

const getActiveTrainingTarget = (mode: LiveTrainingModeKey, state: LiveTrainingRuntimeState) => {
  if (isDynamicDribbleTouchMode(mode)) {
    const targets = decorateDynamicDribbleTargets(state.targetCursor)
    return targets.find((target) => target.status === 'active') || state.dynamicTarget || createDynamicDribbleTarget(state.targetCursor)
  }
  return getCurrentLiveTrainingTarget(mode, state.targetCursor)
}

const createInitialTargetStatuses = (mode: LiveTrainingModeKey): Record<number, LiveTrainingTargetStatus> => {
  if (isDynamicDribbleTouchMode(mode)) {
    return Object.fromEntries(
      createDynamicDribbleTargetQueue(0).map((item) => [item.id, 'active'])
    ) as Record<number, LiveTrainingTargetStatus>
  }
  const firstTarget = getCurrentLiveTrainingTarget(mode, 0)
  return Object.fromEntries(
    getLiveTrainingTargets(mode).map((item) => [item.id, item.id === firstTarget?.id ? 'active' : 'pending'])
  ) as Record<number, LiveTrainingTargetStatus>
}

const toShotPercentage = (made: number, attempts: number) => (attempts ? Math.round((made / attempts) * 100) : 0)

const getNextOrderedStatuses = (mode: LiveTrainingModeKey, cursor: number, hitSlots: number[] = []) => {
  if (isDynamicDribbleTouchMode(mode)) {
    return Object.fromEntries(
      createDynamicDribbleTargetQueue(cursor, DRIBBLE_TOUCH_TARGET_QUEUE_SIZE, hitSlots)
        .map((item) => [item.id, item.status])
    ) as Record<number, LiveTrainingTargetStatus>
  }
  const currentTarget = getCurrentLiveTrainingTarget(mode, cursor)
  return Object.fromEntries(
    getLiveTrainingTargets(mode).map((item) => [item.id, item.id === currentTarget?.id ? 'active' : item.id < (currentTarget?.id || 1) ? 'completed' : 'pending'])
  ) as Record<number, LiveTrainingTargetStatus>
}

const shouldAdvanceByTargetHit = (progressionType: LiveTrainingProgressionType) => progressionType === 'ordered_targets'

const shouldAdvanceByRepIncrement = (progressionType: LiveTrainingProgressionType) => progressionType === 'shooting_flow'

export const getLiveTrainingTargetHitDistance = (mode: LiveTrainingModeKey) =>
  getModeTargetHitDistance(mode)

export const getLiveTrainingTargetDurationMs = (mode: LiveTrainingModeKey) =>
  getModeTargetDurationMs(mode)

export const getLiveTrainingChallengeDurationMs = (mode: LiveTrainingModeKey) =>
  getModeChallengeDurationMs(mode)

const createTargetTiming = (mode: LiveTrainingModeKey, now = 0) => {
  const duration = getLiveTrainingTargetDurationMs(mode)
  return {
    targetStartedAt: duration > 0 ? now : 0,
    targetDurationMs: duration,
    targetExpiresAt: duration > 0 && now > 0 ? now + duration : 0,
    targetTimeLeftMs: duration
  }
}

const createChallengeTiming = (mode: LiveTrainingModeKey, now = 0) => {
  const duration = getLiveTrainingChallengeDurationMs(mode)
  return {
    challengeDurationMs: duration,
    challengeStartedAt: duration > 0 ? now : 0,
    challengeExpiresAt: duration > 0 && now > 0 ? now + duration : 0,
    challengeTimeLeftMs: duration,
    challengeCompleted: false
  }
}

const refreshTargetTiming = (
  mode: LiveTrainingModeKey,
  state: LiveTrainingRuntimeState,
  now: number
): LiveTrainingRuntimeState => {
  const duration = getLiveTrainingTargetDurationMs(mode)
  if (duration <= 0 || now <= 0) {
    return {
      ...state,
      targetStartedAt: 0,
      targetDurationMs: duration,
      targetExpiresAt: 0,
      targetTimeLeftMs: duration
    }
  }
  const startedAt = state.targetStartedAt > 0 ? state.targetStartedAt : now
  const expiresAt = state.targetExpiresAt > 0 ? state.targetExpiresAt : startedAt + duration
  return {
    ...state,
    targetStartedAt: startedAt,
    targetDurationMs: duration,
    targetExpiresAt: expiresAt,
    targetTimeLeftMs: Math.max(0, expiresAt - now)
  }
}

const refreshChallengeTiming = (
  mode: LiveTrainingModeKey,
  state: LiveTrainingRuntimeState,
  now: number
): LiveTrainingRuntimeState => {
  const duration = getLiveTrainingChallengeDurationMs(mode)
  if (duration <= 0 || now <= 0) {
    return {
      ...state,
      challengeDurationMs: duration,
      challengeStartedAt: 0,
      challengeExpiresAt: 0,
      challengeTimeLeftMs: duration,
      challengeCompleted: false
    }
  }
  const startedAt = state.challengeStartedAt > 0 ? state.challengeStartedAt : now
  const expiresAt = state.challengeExpiresAt > 0 ? state.challengeExpiresAt : startedAt + duration
  const timeLeft = Math.max(0, expiresAt - now)
  return {
    ...state,
    challengeDurationMs: duration,
    challengeStartedAt: startedAt,
    challengeExpiresAt: expiresAt,
    challengeTimeLeftMs: timeLeft,
    challengeCompleted: state.challengeCompleted || timeLeft <= 0
  }
}

const resolveTargetHit = (mode: LiveTrainingModeKey, trackingPoint: TrainingPoint | null, cursor: number) => {
  const currentTarget = getCurrentLiveTrainingTarget(mode, cursor)
  if (!trackingPoint || !currentTarget) {
    return null
  }

  const distance = Math.hypot(trackingPoint.x - currentTarget.x, trackingPoint.y - currentTarget.y)
  if (distance > getLiveTrainingTargetHitDistance(mode)) {
    return null
  }

  return currentTarget
}

const buildPrimaryMetric = (metricDefs: LiveTrainingMetricDef[], state: LiveTrainingUiState): LiveTrainingUiMetric => {
  const primaryDef = metricDefs.find((item) => item.accent) || metricDefs[0]

  if (!primaryDef) {
    return { key: 'primary', label: '训练时长', value: `${state.elapsedSeconds}s`, hint: getLiveTrainingModeMeta(state.selectedMode).label }
  }

  if (primaryDef.key === 'attempts') {
    return { key: primaryDef.key, label: primaryDef.label, value: String(state.shotAttempts), hint: `命中 ${state.shotsMade} 球` }
  }

  if (primaryDef.key === 'reps') {
    return { key: primaryDef.key, label: primaryDef.label, value: String(state.selectedMode === 'spot_shooting' || state.selectedMode === 'free_throw' ? state.shotAttempts : state.reps || state.streak), hint: state.phaseLabel }
  }

  return { key: primaryDef.key, label: primaryDef.label, value: `${state.elapsedSeconds}s`, hint: state.phaseLabel }
}


export const getInitialTrainingState = (mode: LiveTrainingModeKey): LiveTrainingRuntimeState => ({
  phaseLabel: '待开始',
  coachLabel: getDefaultTrainingCoachLabel(),
  targetHint: getLiveTrainingModeMeta(mode).targetHint,
  activeTargetId: isDynamicDribbleTouchMode(mode)
    ? createDynamicDribbleTarget(0).id
    : getCurrentLiveTrainingTarget(mode, 0)?.id || null,
  targetCursor: 0,
  dynamicTarget: createInitialDynamicTarget(mode),
  hitSlots: [],
  ballServiceStatus: 'idle',
  score: 0,
  accuracy: 0,
  reps: 0,
  streak: 0,
  bestStreak: 0,
  elapsedSeconds: 0,
  shotAttempts: 0,
  shotsMade: 0,
  shotPercentage: 0,
  poseDebugMessage: '等待姿态模型',
  targetStatuses: createInitialTargetStatuses(mode),
  ...createTargetTiming(mode),
  ...createChallengeTiming(mode),
  lastHitFeedback: null,
  progressionType: getLiveTrainingProgressionType(mode),
  lastResolvedTargetId: null,
  lastResolvedAt: 0,
  lastShotOutcome: null,
  lastShotEventId: null
})

export const syncTrainingModeState = (_state: LiveTrainingRuntimeState, mode: LiveTrainingModeKey) => getInitialTrainingState(mode)

export const decorateTrainingTargets = (mode: LiveTrainingModeKey, state: LiveTrainingRuntimeState): LiveTrainingDecoratedTarget[] =>
  isDynamicDribbleTouchMode(mode)
    ? decorateDynamicDribbleTargets(state.targetCursor, state.hitSlots)
    : getLiveTrainingTargets(mode).map((item) => ({
      ...item,
      status: state.targetStatuses[item.id] || 'pending'
    }))

export const applyTrainingFrame = (
  mode: LiveTrainingModeKey,
  state: LiveTrainingRuntimeState,
  frame: LiveTrainingFrameInput
): LiveTrainingRuntimeState => {
  const timedState = refreshChallengeTiming(mode, refreshTargetTiming(mode, state, frame.now), frame.now)
  const nextState: LiveTrainingRuntimeState = {
    ...timedState,
    phaseLabel: frame.phaseLabel,
    coachLabel: frame.coachLabel,
    targetHint: frame.targetHint,
    score: shouldAdvanceByRepIncrement(timedState.progressionType) ? frame.score : timedState.score,
    lastResolvedAt: frame.now
  }

  if (timedState.challengeCompleted) {
    return {
      ...nextState,
      phaseLabel: '挑战完成',
      coachLabel: '本轮 60 秒运球触点结束，查看得分后可以再来一轮。'
    }
  }

  if (timedState.progressionType === 'shot_event_anchor') {
    return {
      ...nextState,
      score: timedState.score
    }
  }

  if (shouldAdvanceByRepIncrement(timedState.progressionType)) {
    if (!frame.repIncrement) {
      return nextState
    }

    const nextScore = Math.max(timedState.score, frame.score)
    return {
      ...nextState,
      score: nextScore,
      reps: timedState.reps + 1,
      streak: timedState.streak + 1,
      bestStreak: Math.max(timedState.bestStreak, timedState.streak + 1),
      lastResolvedTargetId: getActiveTrainingTarget(mode, timedState)?.id || null
    }
  }

  if (!shouldAdvanceByTargetHit(timedState.progressionType)) {
    return nextState
  }

  const hitDistance = getLiveTrainingTargetHitDistance(mode)
  const ballPoint = frame.ballBox ? getBallBoxCenter(frame.ballBox) : frame.trackingPoint

  if (isDynamicDribbleTouchMode(mode)) {
    if (!ballPoint && !frame.targetTimedOut) return nextState
    const allTargets = decorateDynamicDribbleTargets(timedState.targetCursor, timedState.hitSlots)
    const activeTargets = allTargets.filter((t) => t.status === 'active')

    let closestTarget: typeof activeTargets[0] | null = null
    let closestDist = Infinity
    if (ballPoint) {
      for (const t of activeTargets) {
        const overlapResult = frame.ballBox
          ? resolveBallTargetOverlap(frame.ballBox, t, { radius: hitDistance })
          : null
        const dist = Math.hypot(ballPoint.x - t.x, ballPoint.y - t.y)
        const isHit = (overlapResult?.hit) || dist <= hitDistance
        if (isHit && dist < closestDist) {
          closestDist = dist
          closestTarget = t
        }
      }
    }

    if (!closestTarget && !frame.targetTimedOut) return nextState

    if (frame.targetTimedOut) {
      const nextCursor = timedState.targetCursor + DRIBBLE_TOUCH_TARGET_QUEUE_SIZE
      const nextTiming = createTargetTiming(mode, frame.now)
      return {
        ...nextState,
        targetCursor: nextCursor,
        hitSlots: [],
        dynamicTarget: { ...createDynamicDribbleTarget(nextCursor), status: 'active' as const },
        targetStatuses: createInitialTargetStatuses(mode),
        ...nextTiming,
        lastResolvedTargetId: null
      }
    }

    const hitSlot = closestTarget!.id - 1
    const nextHitSlots = [...timedState.hitSlots, hitSlot]
    const scoreDelta = getModeTargetScore(mode)
    const nextScore = timedState.score + scoreDelta
    const nextStreak = timedState.streak + 1
    const lastHitFeedback = createDribbleTouchHitFeedback(
      (timedState.lastHitFeedback?.id || 0) + 1,
      closestTarget!,
      scoreDelta,
      nextStreak,
      frame.now
    )

    if (nextHitSlots.length >= DRIBBLE_TOUCH_TARGET_QUEUE_SIZE) {
      const nextCursor = timedState.targetCursor + DRIBBLE_TOUCH_TARGET_QUEUE_SIZE
      const nextTiming = createTargetTiming(mode, frame.now)
      return {
        ...nextState,
        score: nextScore,
        reps: timedState.reps + 1,
        streak: nextStreak,
        bestStreak: Math.max(timedState.bestStreak, nextStreak),
        targetCursor: nextCursor,
        hitSlots: [],
        dynamicTarget: { ...createDynamicDribbleTarget(nextCursor), status: 'active' as const },
        targetStatuses: createInitialTargetStatuses(mode),
        ...nextTiming,
        lastHitFeedback,
        lastResolvedTargetId: closestTarget!.id
      }
    }

    return {
      ...nextState,
      score: nextScore,
      streak: nextStreak,
      bestStreak: Math.max(timedState.bestStreak, nextStreak),
      hitSlots: nextHitSlots,
      targetStatuses: getNextOrderedStatuses(mode, timedState.targetCursor, nextHitSlots),
      lastHitFeedback,
      lastResolvedTargetId: closestTarget!.id
    }
  }

  const activeTarget = getActiveTrainingTarget(mode, timedState)
  const pointHit = activeTarget && ballPoint
    ? Math.hypot(ballPoint.x - activeTarget.x, ballPoint.y - activeTarget.y) <= hitDistance
    : false
  const hitTarget = activeTarget && pointHit ? activeTarget : null
  if (!hitTarget && !frame.targetTimedOut) {
    return nextState
  }

  const resolvedTarget = hitTarget || activeTarget
  if (!resolvedTarget) {
    return nextState
  }

  const scoreDelta = hitTarget ? getModeTargetScore(mode) : 0
  const nextScore = timedState.score + scoreDelta
  const targets = getLiveTrainingTargets(mode)
  const isRoundComplete = timedState.targetCursor >= targets.length - 1
  const nextTiming = createTargetTiming(mode, frame.now)
  const nextStreak = hitTarget ? timedState.streak + 1 : 0
  const lastHitFeedback = hitTarget
    ? createDribbleTouchHitFeedback(
        (timedState.lastHitFeedback?.id || 0) + 1,
        hitTarget,
        scoreDelta,
        nextStreak,
        frame.now
      )
    : timedState.lastHitFeedback

  if (isRoundComplete) {
    return {
      ...nextState,
      score: nextScore,
      reps: hitTarget ? timedState.reps + 1 : timedState.reps,
      streak: nextStreak,
      bestStreak: hitTarget ? Math.max(timedState.bestStreak, nextStreak) : timedState.bestStreak,
      targetCursor: 0,
      hitSlots: [],
      activeTargetId: getCurrentLiveTrainingTarget(mode, 0)?.id || null,
      dynamicTarget: createInitialDynamicTarget(mode),
      targetStatuses: createInitialTargetStatuses(mode),
      ...nextTiming,
      lastHitFeedback,
      lastResolvedTargetId: resolvedTarget.id
    }
  }

  const nextCursor = timedState.targetCursor + 1
  return {
    ...nextState,
    score: nextScore,
    reps: hitTarget ? timedState.reps + 1 : timedState.reps,
    streak: nextStreak,
    bestStreak: hitTarget ? Math.max(timedState.bestStreak, nextStreak) : timedState.bestStreak,
    targetCursor: nextCursor,
    hitSlots: [],
    activeTargetId: getCurrentLiveTrainingTarget(mode, nextCursor)?.id || null,
    dynamicTarget: timedState.dynamicTarget,
    targetStatuses: getNextOrderedStatuses(mode, nextCursor),
    ...nextTiming,
    lastHitFeedback,
    lastResolvedTargetId: resolvedTarget.id
  }
}

export const applyShotEvent = (
  mode: LiveTrainingModeKey,
  state: LiveTrainingRuntimeState,
  event: LiveTrainingShotEvent
): LiveTrainingRuntimeState => {
  if (state.lastShotEventId === event.shotId) {
    return state
  }

  const isMake = event.result === 'make'
  const shotAttempts = state.shotAttempts + 1
  const shotsMade = state.shotsMade + (isMake ? 1 : 0)
  const anchorTarget = getCurrentLiveTrainingTarget(mode, 0)

  return {
    ...state,
    shotAttempts,
    shotsMade,
    shotPercentage: toShotPercentage(shotsMade, shotAttempts),
    streak: isMake ? state.streak + 1 : 0,
    bestStreak: isMake ? Math.max(state.bestStreak, state.streak + 1) : state.bestStreak,
    lastShotOutcome: event.result,
    lastShotEventId: event.shotId,
    lastResolvedAt: event.now,
    targetStatuses: anchorTarget
      ? { [anchorTarget.id]: isMake ? 'hit' : 'completed' }
      : state.targetStatuses
  }
}

export const getModeBallLabel = (
  mode: LiveTrainingModeKey,
  ballServiceStatus: LiveTrainingBallServiceStatus,
  ballDetected: boolean,
  cameraReady: boolean
) => {
  if (mode === 'spot_shooting' || mode === 'free_throw') {
    if (ballServiceStatus === 'online') return ballDetected ? '篮球已识别' : '等待篮球入镜'
    if (ballServiceStatus === 'connecting') return '投篮链路连接中'
    if (ballServiceStatus === 'offline') return '投篮链路未接通'
    return cameraReady ? '投篮链路预备中' : '待启动'
  }

  if (mode === 'dribble_touch' || mode === 'crossover_drill') {
    if (ballServiceStatus === 'online') return ballDetected ? '篮球已识别' : '等待篮球入镜'
    if (ballServiceStatus === 'connecting') return '识别服务连接中'
    if (ballServiceStatus === 'offline') return '识别服务未接通'
    return '待启动'
  }

  return '本模式不启用'
}

export const createLiveTrainingUiState = (state: LiveTrainingUiState) => {
  const selectedModeMeta = getLiveTrainingModeMeta(state.selectedMode)
  const metricDefs = selectedModeMeta.metricDefs
  const primaryMetric = buildPrimaryMetric(metricDefs, state)
  const secondaryMetric: LiveTrainingUiMetric = {
    key: 'accuracy',
    label: '识别稳定度',
    value: `${state.accuracy}%`,
    hint: '骨架关键点平均置信度'
  }
  const tertiaryMetric: LiveTrainingUiMetric = selectedModeMeta.shotTracking
    ? {
        key: 'shotPct',
        label: state.shotAttempts ? '命中率' : '动作完成',
        value: state.shotAttempts ? `${state.shotPercentage}%` : String(state.reps),
        hint: state.shotAttempts ? `命中 ${state.shotsMade}/${state.shotAttempts}` : state.phaseLabel
      }
    : {
        key: 'phase',
        label: '当前阶段',
        value: state.phaseLabel,
        hint: state.isRunning ? '动作跟踪中' : '等待入镜'
      }

  return {
    heroMetrics: [
      { key: 'duration', label: '训练时长', value: `${state.elapsedSeconds}s`, hint: selectedModeMeta.label },
      primaryMetric,
      tertiaryMetric
    ],
    performanceCards: [
      { key: 'score', label: '训练得分', value: `${state.score}`, hint: selectedModeMeta.shotTracking ? '综合动作与评分结果' : '综合动作完成度' },
      secondaryMetric,
      selectedModeMeta.shotTracking
        ? { key: 'shotPct', label: state.shotAttempts ? '命中率' : '动作完成', value: state.shotAttempts ? `${state.shotPercentage}%` : String(state.reps), hint: state.shotAttempts ? `命中 ${state.shotsMade}/${state.shotAttempts}` : state.phaseLabel }
        : { key: 'streak', label: '最佳连击', value: `${state.bestStreak}`, hint: `当前连击 ${state.streak}` }
    ],
    trainingHudStats: [
      { key: 'score', label: '得分', value: String(state.score) },
      selectedModeMeta.shotTracking
        ? { key: 'shotPct', label: state.shotAttempts ? '命中率' : '动作完成', value: state.shotAttempts ? `${state.shotPercentage}%` : String(state.reps) }
        : { key: 'streak', label: '连击', value: String(state.streak) },
      { key: 'timer', label: '时间', value: `${state.elapsedSeconds}s` }
    ]
  }
}
