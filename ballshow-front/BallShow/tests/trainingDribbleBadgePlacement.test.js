import assert from 'node:assert/strict'
import test from 'node:test'

import { resolveDribbleBadgeCenter } from '../src/views/ai-pose/components/training/trainingCanvasDribble.js'

test('运球目标徽章始终向屏幕外侧展开，避免被拉回中间', () => {
  const width = 1110
  const height = 660

  const leftScreenBadge = resolveDribbleBadgeCenter({
    point: { x: 300, y: 502 },
    width,
    height,
    target: { height: 'low' },
  })
  const rightScreenBadge = resolveDribbleBadgeCenter({
    point: { x: 810, y: 502 },
    width,
    height,
    target: { height: 'low' },
  })

  assert.ok(leftScreenBadge.x < 300, `左侧徽章仍然被拉回中间: ${leftScreenBadge.x}`)
  assert.ok(rightScreenBadge.x > 810, `右侧徽章仍然被拉回中间: ${rightScreenBadge.x}`)
})
