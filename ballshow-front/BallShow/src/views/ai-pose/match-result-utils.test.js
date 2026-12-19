import assert from 'node:assert/strict'

import {
  buildDisplayMatches,
  extractTopMatchSummary,
  formatSimilarityPercent
} from './match-result-utils.js'

const listFilledFromTopLevel = buildDisplayMatches(
  {
    topMatchName: 'Stephen Curry',
    similarity: 92.1,
    topMatches: [{ rank: 1, starName: 'Stephen Curry' }, { rank: 2, starName: 'Kyrie Irving', similarity: 0.81 }]
  }
)

assert.equal(listFilledFromTopLevel[0].starName, 'Stephen Curry')
assert.equal(formatSimilarityPercent(listFilledFromTopLevel[0].similarity), 92.1)
assert.equal(listFilledFromTopLevel[1].similarity, 0.81)

const fallbackOnlyTopLevel = buildDisplayMatches({
  topMatchName: 'LeBron James',
  similarity: 0.88
})

assert.deepEqual(fallbackOnlyTopLevel, [
  {
    rank: 1,
    starName: 'LeBron James',
    similarity: 0.88
  }
])

const summaryFromSerializedPayload = extractTopMatchSummary(JSON.stringify({
  topMatchName: 'Kevin Durant',
  similarity: 87.5,
  topMatches: [{ rank: 1, starName: 'Kevin Durant' }]
}))

assert.equal(summaryFromSerializedPayload.topMatchName, 'Kevin Durant')
assert.equal(formatSimilarityPercent(summaryFromSerializedPayload.topSimilarity), 87.5)
assert.equal(formatSimilarityPercent(summaryFromSerializedPayload.topSimilarity), 87.5)

console.log('match-result-utils tests passed')
