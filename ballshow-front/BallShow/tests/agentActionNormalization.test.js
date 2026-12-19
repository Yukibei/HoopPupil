import test from 'node:test'
import assert from 'node:assert/strict'

import { normalizeAgentAction } from '../src/components/ai-agent/support/normalizeAgentAction.js'

test('normalizeAgentAction should normalize common target aliases', () => {
  const homeAction = normalizeAgentAction({
    kind: 'highlight',
    payload: { pageKey: 'home-index', targetKey: 'function-nav' }
  })
  const heatmapAction = normalizeAgentAction({
    kind: 'highlight',
    payload: { pageKey: 'shot-chart', targetKey: 'heatmap-area' }
  })

  assert.equal(homeAction.payload.targetKey, 'home-quick-keys')
  assert.equal(heatmapAction.payload.targetKey, 'heatmap-stage')
})

test('normalizeAgentAction should normalize button and asset aliases used by demo planner', () => {
  const matchAction = normalizeAgentAction({
    kind: 'trigger_button',
    payload: { pageKey: 'pose-match', buttonKey: 'match-button' }
  })
  const assetAction = normalizeAgentAction({
    kind: 'load_builtin_asset',
    payload: { pageKey: 'reid-image-search', assetKey: 'demo-player-1' }
  })

  assert.equal(matchAction.payload.buttonKey, 'submit-button')
  assert.equal(assetAction.payload.assetKey, 'reid-demo-image')
})
