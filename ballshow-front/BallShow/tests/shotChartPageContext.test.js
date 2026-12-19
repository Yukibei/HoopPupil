import test from 'node:test'
import assert from 'node:assert/strict'

import { createShotChartPageContext } from '../src/components/ai-agent/page-contexts/shotChartPageContext.js'

test('shot chart page context should auto select the first available player before loading heatmap', async () => {
  const queryParams = {
    playerId: undefined,
    season: undefined,
    matchId: undefined,
    teamId: undefined
  }
  let loadCount = 0

  const pageContext = createShotChartPageContext({
    rootRef: { value: { querySelector() { return null } } },
    queryParams,
    loading: { value: false },
    hasHeatmap: { value: false },
    heatmapData: { value: { zones: [], summary: {} } },
    playerOptions: {
      value: [
        { playerId: 1, playerName: 'Demo Player 1' },
        { playerId: 7, playerName: 'Demo Player 7' }
      ]
    },
    seasonOptions: { value: [] },
    teamOptions: { value: [] },
    matchOptions: { value: [] },
    async loadHeatmap() {
      loadCount += 1
      assert.equal(queryParams.playerId, 1)
    },
    resetFilters() {}
  })

  await pageContext.triggerButton('load-heatmap-btn')

  assert.equal(queryParams.playerId, 1)
  assert.equal(loadCount, 1)
})
