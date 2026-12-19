import { fitVisualBallBox, resolveBallTargetOverlap } from '../../src/pages/ai/pose/live-training/ballBoxGeometry.ts'
import { filterBallCandidate } from '../../src/pages/ai/pose/live-training/ballCandidateFilter.ts'
import { createDynamicDribbleTargetQueue } from '../../src/pages/ai/pose/live-training/dribbleTouchTargets.ts'
import {
  applyTrainingFrame,
  decorateTrainingTargets,
  getInitialTrainingState
} from '../../src/pages/ai/pose/live-training/liveTrainingOrchestrator.ts'
import {
  __trainingShellSupportInternals,
  buildTrainingShellTargetViews,
  summarizeTrainingShellTargets
} from '../../src/pages/ai/pose/live-training-shell/trainingShellSupport.ts'
import type { KeypointMap } from '../../src/pages/ai/pose/live-training/trainingPoseDetection.ts'

const assertEqual = (actual: unknown, expected: unknown, message: string) => {
  if (actual !== expected) {
    throw new Error(`${message}: expected ${String(expected)}, received ${String(actual)}`)
  }
}

const assertTrue = (value: boolean, message: string) => {
  if (!value) throw new Error(message)
}

const distance = (a: { x: number; y: number }, b: { x: number; y: number }) =>
  Math.hypot(a.x - b.x, a.y - b.y)

const run = () => {
  const queue = createDynamicDribbleTargetQueue(0, 8)
  assertEqual(queue[0]?.id, 1, 'initial dribble queue should start from target 1')
  assertEqual(queue[0]?.status, 'active', 'initial dribble target should be active')
  assertEqual(queue.filter((target) => target.status === 'active').length, 1, 'only one target should be active')
  assertEqual(queue.length, 4, 'dribble queue should keep only the four visible slots')
  assertEqual(queue.filter((target) => target.status === 'pending').length, 3, 'remaining targets should stay pending')
  assertEqual(queue.map((target) => target.id).join(','), '1,2,3,4', 'dribble target labels should stay fixed at 1-4')
  assertTrue(queue.some((target) => target.height === 'high'), 'visible queue should include high targets')
  assertTrue(queue.some((target) => target.height === 'low'), 'visible queue should include low targets')
  assertTrue(queue.some((target) => target.side === 'left'), 'visible queue should include left targets')
  assertTrue(queue.some((target) => target.side === 'right'), 'visible queue should include right targets')
  for (let index = 1; index < queue.length; index += 1) {
    assertTrue(distance(queue[index - 1], queue[index]) >= 0.24, 'consecutive dribble targets should require visible movement')
  }

  const firstHit = applyTrainingFrame('dribble_touch', getInitialTrainingState('dribble_touch'), {
    trackingPoint: null,
    ballBox: { x: queue[0].x - 0.04, y: queue[0].y - 0.04, w: 0.08, h: 0.08 },
    repIncrement: false,
    phaseLabel: '篮球已锁定',
    coachLabel: '继续推进',
    targetHint: '沿顺序命中触点',
    score: 0,
    now: 1000
  })
  const afterFirstHitTargets = decorateTrainingTargets('dribble_touch', firstHit)
  assertEqual(firstHit.score, 8, 'ball box overlap should score the active target')
  assertEqual(afterFirstHitTargets.map((target) => target.id).join(','), '1,2,3,4', 'hit target should refresh without changing slot labels')
  assertEqual(afterFirstHitTargets[1]?.status, 'active', 'next slot should become active after a hit')
  assertEqual(afterFirstHitTargets[1]?.id, 2, 'target 2 should become active after target 1 is hit')
  assertTrue(distance(queue[0], afterFirstHitTargets[0]) >= 0.04, 'hit slot should refresh to a nearby lane variant instead of staying on the exact point')

  const normalized = __trainingShellSupportInternals.normalizeTrainingShellTargets([
    { id: 10, x: 0.8, y: 0.55, label: '右侧高触点', status: 'active' },
    { id: 11, x: 0.24, y: 0.62, label: '左侧高触点', status: 'pending' },
    { id: 12, x: 0.74, y: 0.8, label: '右侧低触点', status: 'completed' }
  ], 0)
  assertEqual(normalized.length, 2, 'completed targets should not stay visible in shell target normalization')
  assertEqual(normalized[0]?.id, 10, 'explicit active target should keep the first rendering slot')
  assertEqual(normalized[0]?.status, 'active', 'explicit active status should not be overwritten')

  const fallbackSummary = summarizeTrainingShellTargets([
    { id: 20, x: 0.2, y: 0.75, label: '左侧低触点' },
    { id: 21, x: 0.78, y: 0.54, label: '右侧高触点' }
  ], 1)
  assertEqual(fallbackSummary[0]?.id, 21, 'shell should restore active target from activeTargetIndex when status is missing')
  assertEqual(fallbackSummary[0]?.status, 'active', 'restored target should be active')

  const targetViews = buildTrainingShellTargetViews([
    { id: 1, x: 0.5, y: 0.95, label: '右下', status: 'active' },
    { id: 2, x: 0.52, y: 0.95, label: '右下近点', status: 'pending' }
  ], 0, true, { width: 960, height: 540 })
  assertTrue(targetViews.every((target) => !target.style.includes('top:522px')), 'target layout should reserve bottom actions')
  assertTrue(targetViews.every((target) => !target.style.includes('left:922px')), 'larger target layout should reserve enough right edge space')

  const overlap = resolveBallTargetOverlap(
    { x: 0.18, y: 0.72, w: 0.12, h: 0.12 },
    { x: 0.3, y: 0.78 },
    { radius: 0.16 }
  )
  assertEqual(overlap.hit, true, 'ball box overlap should count as target hit')
  const fitted = fitVisualBallBox({ x: 0.07, y: 0.07, w: 0.48, h: 0.89 })
  assertTrue(Boolean(fitted && fitted.w > 0.11), 'visual ball box should no longer clamp large real balls to a tiny circle')

  const missWithLegacyTimeout = applyTrainingFrame('dribble_touch', getInitialTrainingState('dribble_touch'), {
    trackingPoint: null,
    ballBox: { x: 0.78, y: 0.5, w: 0.08, h: 0.08 },
    repIncrement: false,
    targetTimedOut: true,
    phaseLabel: '篮球已锁定',
    coachLabel: '继续找目标',
    targetHint: '沿顺序命中触点',
    score: 0,
    now: 4200
  })
  assertEqual(missWithLegacyTimeout.score, 0, 'legacy dribble timeout payload should not award score')
  assertEqual(missWithLegacyTimeout.targetCursor, 0, 'legacy dribble timeout payload should not advance without a hit')

  const upperBodyRejected = filterBallCandidate({
    box: { x: 0.43, y: 0.04, w: 0.12, h: 0.12 },
    point: { x: 0.49, y: 0.1 },
    confidence: 0.92,
    minConfidence: 0.6,
    rejectUpperBody: true,
    keypointMap: {
      left_shoulder: { name: 'left_shoulder', x: 0.43, y: 0.3, confidence: 0.8 },
      right_shoulder: { name: 'right_shoulder', x: 0.58, y: 0.31, confidence: 0.8 }
    } as KeypointMap
  })
  assertEqual(upperBodyRejected.accepted, false, 'dribble ball filter should reject confident upper-body false positives')

  const closeLowBallAccepted = filterBallCandidate({
    box: { x: 0.08, y: 0.34, w: 0.36, h: 0.5 },
    point: { x: 0.26, y: 0.59 },
    confidence: 0.82,
    minConfidence: 0.6,
    rejectUpperBody: true,
    keypointMap: {
      left_shoulder: { name: 'left_shoulder', x: 0.43, y: 0.3, confidence: 0.8 },
      right_shoulder: { name: 'right_shoulder', x: 0.58, y: 0.31, confidence: 0.8 }
    } as KeypointMap
  })
  assertEqual(closeLowBallAccepted.accepted, true, 'dribble ball filter should still accept close low basketball boxes')

  console.log('Live training dribble touch behavior tests passed.')
}

run()
