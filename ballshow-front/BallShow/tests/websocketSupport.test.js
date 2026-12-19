import test from 'node:test'
import assert from 'node:assert/strict'

import { isStompClientReady } from '../src/utils/websocketSupport.js'

test('isStompClientReady should require both active and connected flags', () => {
  assert.equal(isStompClientReady(null), false)
  assert.equal(isStompClientReady({ active: false, connected: false }), false)
  assert.equal(isStompClientReady({ active: true, connected: false }), false)
  assert.equal(isStompClientReady({ active: false, connected: true }), false)
  assert.equal(isStompClientReady({ active: true, connected: true }), true)
})
