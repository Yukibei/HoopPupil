import assert from 'node:assert/strict'
import test from 'node:test'

import { resolveLevelBarLayout } from '../src/views/ai-pose/components/training/trainingCanvasHud.js'

test('长等级标签应为进度条动态让位，避免文字被遮盖', () => {
  const layout = resolveLevelBarLayout({
    width: 1110,
    labelWidth: 118,
  })

  assert.equal(layout.boxWidth, 420)
  assert.ok(layout.barX >= layout.labelX + 118 + 18, `进度条仍然压住等级文本: ${JSON.stringify(layout)}`)
  assert.ok(layout.barWidth >= 160, `进度条可视宽度过窄: ${JSON.stringify(layout)}`)
})

test('短等级标签仍应保持紧凑布局', () => {
  const layout = resolveLevelBarLayout({
    width: 1110,
    labelWidth: 34,
  })

  assert.ok(layout.barX < 440, `短标签布局被拉得过宽: ${JSON.stringify(layout)}`)
  assert.ok(layout.barWidth > 250, `短标签下进度条宽度异常: ${JSON.stringify(layout)}`)
})
