import assert from 'node:assert/strict'

import { resolveMatchSubmitResponse } from './match-response.js'

const payload = {
  taskId: 101,
  actionType: 'shoot',
  topMatches: [
    { rank: 1, starName: 'Stephen Curry', similarity: 0.91 }
  ]
}

const directResolved = resolveMatchSubmitResponse(payload)

assert.deepEqual(directResolved, {
  mode: 'direct',
  result: payload
})

assert.deepEqual(resolveMatchSubmitResponse(12), {
  mode: 'async',
  taskId: 12
})

assert.deepEqual(resolveMatchSubmitResponse({ taskId: 34 }), {
  mode: 'async',
  taskId: 34
})

assert.throws(
  () => resolveMatchSubmitResponse({ actionType: 'shoot' }),
  /姿态匹配提交返回格式不正确/
)

console.log('match-response tests passed')
