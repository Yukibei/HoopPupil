import test from 'node:test'
import assert from 'node:assert/strict'

import { createAiStream } from '../src/components/ai-chat/createAiStream.js'

test('createAiStream should await async onFinally before resolving', async () => {
  const steps = []
  const stream = createAiStream(async () => {
    steps.push('stream')
  })

  await stream.startStream({}, {
    async onFinally() {
      await Promise.resolve()
      steps.push('finally')
    }
  })

  assert.deepEqual(steps, ['stream', 'finally'])
  assert.equal(stream.streaming.value, false)
})

test('createAiStream should route onFinally errors to onError without rejecting', async () => {
  const errors = []
  const stream = createAiStream(async () => {})

  await stream.startStream({}, {
    onError(error) {
      errors.push(error.message)
    },
    async onFinally() {
      throw new Error('cleanup failed')
    }
  })

  assert.deepEqual(errors, ['cleanup failed'])
  assert.equal(stream.streaming.value, false)
})
