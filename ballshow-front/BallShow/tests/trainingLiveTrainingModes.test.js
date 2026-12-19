import assert from 'node:assert/strict'
import test from 'node:test'

import {
  getDefaultPoseOverlayVisible,
  getModeSequence,
  supportsManualPoseOverlay,
} from '../src/views/ai-pose/training/trainingModeConfig.js'
import {
  pauseTrainingSessionClock,
} from '../src/views/ai-pose/training/trainingSessionState.js'
import {
  createDefenseSessionState,
  resolveDefenseHit,
  tickDefenseSession,
} from '../src/views/ai-pose/training/trainingDefenseRuntime.js'
import {
  createCrossoverSessionState,
  resolveCrossoverHit,
} from '../src/views/ai-pose/training/trainingCrossoverRuntime.js'
import {
  createSpotShootingSessionState,
  tickSpotShootingSession,
} from '../src/views/ai-pose/training/trainingSpotShootingRuntime.js'
import {
  createFreeThrowSessionState,
  processFreeThrowEvent,
} from '../src/views/ai-pose/training/trainingFreeThrowRuntime.js'
import {
  resolveTimerCardModel,
} from '../src/views/ai-pose/components/training/trainingCanvasHud.js'

test('定点投篮、罚球练习、防守脚步应支持右侧手动骨架开关', () => {
  assert.equal(supportsManualPoseOverlay('defense_slide'), true)
  assert.equal(supportsManualPoseOverlay('spot_shooting'), true)
  assert.equal(supportsManualPoseOverlay('free_throw'), true)
  assert.equal(supportsManualPoseOverlay('free_practice'), false)
  assert.equal(getDefaultPoseOverlayVisible('spot_shooting'), true)
})

test('校准阶段应冻结训练时钟并在 HUD 上显示校准中', () => {
  const pausedState = pauseTrainingSessionClock({
    started_at: 1000,
    elapsed_sec: '3.0',
    timer_display_mode: 'elapsed',
  }, 8000, {
    pause_label: '校准中',
  })

  assert.equal(pausedState.started_at, 5000)
  assert.equal(pausedState.session_paused, true)

  const timerModel = resolveTimerCardModel(pausedState)
  assert.equal(timerModel.label, '校准中')
  assert.equal(timerModel.value, '0:03')
  assert.equal(timerModel.urgent, false)
})

test('防守脚步应改为无限训练时长', () => {
  const state = tickDefenseSession(createDefenseSessionState(1000), 75000)

  assert.equal(state.time_up, false)
  assert.equal(state.timer_display_mode, 'elapsed')
  assert.equal(state.show_pose_overlay, true)
  assert.equal(state.elapsed_sec, '74.0')
})

test('防守脚步掉点后应重新累计站稳时长', () => {
  const targets = getModeSequence('defense_slide').map((target, index) => ({ ...target, id: index + 1, radius: 0.09 }))
  const trackingPoint = { x: targets[0].x, y: 0.53 }
  let state = createDefenseSessionState(1000)
  const frame = (now, feetVisible = true) => {
    const result = resolveDefenseHit({ state, trackingPoint, feetVisible, targets, now })
    state = result.nextState
    return result.didHit
  }

  assert.equal(frame(1100), false)
  assert.equal(frame(1250), false)
  assert.equal(frame(1350, false), false)
  assert.equal(frame(1410), false)
  assert.equal(frame(1560), false)
  assert.equal(frame(1710), true)
  assert.equal(state.targets_hit, 1)
  assert.equal(state.targets_total, 2)
})

test('变向运球应在目标手控球后计分，并确认真实的左右换手', () => {
  const targets = getModeSequence('crossover_drill').map((target, index) => ({ ...target, id: index + 1, radius: 0.09 }))
  let state = createCrossoverSessionState(1000)
  const frame = (now, trackingPoint, handSide) => {
    const result = resolveCrossoverHit({ state, trackingPoint, controlSignal: { isControlled: Boolean(handSide), handSide }, targets, now })
    state = result.nextState
    return result.didHit
  }

  assert.equal(frame(1200, targets[0], ''), false)
  assert.equal(frame(1300, targets[0], 'right'), false)
  assert.equal(frame(1500, targets[0], 'left'), true)
  assert.equal(state.crossover_count, 0)
  assert.equal(frame(1800, targets[1], 'right'), true)
  assert.equal(state.crossover_count, 1)
})

test('定点投篮应改为无限训练时长', () => {
  const state = tickSpotShootingSession(createSpotShootingSessionState(1000), 82000)

  assert.equal(state.time_up, false)
  assert.equal(state.timer_display_mode, 'elapsed')
  assert.equal(state.show_pose_overlay, true)
  assert.equal(state.elapsed_sec, '81.0')
})

test('罚球练习达到 10 球后也不应自动结束', () => {
  let state = createFreeThrowSessionState(1000)
  let lastResult = null

  for (let index = 0; index < 12; index += 1) {
    lastResult = processFreeThrowEvent(
      state,
      { result: index % 2 === 0 ? 'make' : 'miss' },
      2000 + index * 100,
    )
    state = lastResult.nextState
  }

  assert.equal(lastResult?.roundComplete, false)
  assert.equal(state.round_complete, false)
  assert.equal(state.round_current, 12)
  assert.equal(state.shots_total, 12)
  assert.equal(state.timer_display_mode, 'elapsed')
  assert.equal(state.show_pose_overlay, true)
})
