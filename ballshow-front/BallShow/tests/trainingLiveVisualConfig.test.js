import assert from 'node:assert/strict'
import test from 'node:test'

import {
  getTrainingCanvasSize,
  getTrainingPanelTheme,
  getTrainingSkeletonTheme,
  isWideTrainingMode,
} from '../src/views/ai-pose/training/trainingLiveVisualConfig.js'

test('四种训练模式都应使用统一的宽屏训练画布', () => {
  ;['dribble_touch', 'shooting_form', 'defense_slide', 'free_practice'].forEach((mode) => {
    assert.equal(isWideTrainingMode(mode), true)
    assert.deepEqual(getTrainingCanvasSize(mode), { width: 1110, height: 660 })
  })
})

test('投篮、防守和自由练习右侧面板在白天主题下都应沿用蓝白体系', () => {
  ;['shooting_form', 'defense_slide', 'free_practice'].forEach((mode) => {
    const theme = getTrainingPanelTheme(mode, false)
    assert.equal(theme.accent, '#2563eb')
    assert.equal(theme.secondary, '#ef4444')
  })
})

test('暗色模式下四种训练模式都应使用统一的红色骨架高亮', () => {
  const expectedModes = ['dribble_touch', 'shooting_form', 'defense_slide', 'free_practice']
  expectedModes.forEach((mode) => {
    const skeletonTheme = getTrainingSkeletonTheme(mode, true)
    assert.equal(skeletonTheme.boneColor, '#ef4444')
    assert.match(skeletonTheme.wristRingColor, /248,\s*113,\s*113/)
  })
})
