import test from 'node:test'
import assert from 'node:assert/strict'

import { createAssistantStreamRequester } from '../src/api/ai/assistantStreamRequest.js'

function createNdjsonResponse(lines, init = {}) {
  const encoder = new TextEncoder()
  const stream = new ReadableStream({
    start(controller) {
      controller.enqueue(encoder.encode(`${lines.join('\n')}\n`))
      controller.close()
    }
  })
  return new Response(stream, {
    status: 200,
    headers: { 'Content-Type': 'application/x-ndjson' },
    ...init
  })
}

test('createAssistantStreamRequester should refresh token and retry stream on 401', async () => {
  const authHeaders = []
  const events = []
  const requester = createAssistantStreamRequester({
    baseUrl: 'https://ballshow.test',
    getToken: () => 'stale-token',
    refreshToken: async () => 'fresh-token',
    onAuthExpired: () => {
      throw new Error('should not expire auth session in retry path')
    },
    fetchImpl: async (_url, init) => {
      authHeaders.push(init.headers.Authorization)
      if (authHeaders.length === 1) {
        return new Response(null, { status: 401 })
      }
      return createNdjsonResponse([
        '{"type":"delta","content":"hello"}',
        '{"type":"done"}'
      ])
    }
  })

  await requester({ content: 'hello' }, {
    onEvent(event) {
      events.push(event)
    }
  })

  assert.deepEqual(authHeaders, ['Bearer stale-token', 'Bearer fresh-token'])
  assert.deepEqual(events, [
    { type: 'delta', content: 'hello' },
    { type: 'done' }
  ])
})

test('createAssistantStreamRequester should await async onEvent handlers in order', async () => {
  const sequence = []
  const requester = createAssistantStreamRequester({
    baseUrl: 'https://ballshow.test',
    getToken: () => 'token',
    refreshToken: async () => '',
    onAuthExpired: () => {},
    fetchImpl: async () => createNdjsonResponse([
      '{"type":"plan","summary":"先打开页面"}',
      '{"type":"action","actionId":"a1","kind":"navigate","payload":{"route":"/reid/video-search"}}',
      '{"type":"done"}'
    ])
  })

  await requester({ content: '带我体验视频检索' }, {
    async onEvent(event) {
      sequence.push(`start:${event.type}`)
      await Promise.resolve()
      sequence.push(`end:${event.type}`)
    }
  })

  assert.deepEqual(sequence, [
    'start:plan',
    'end:plan',
    'start:action',
    'end:action',
    'start:done',
    'end:done'
  ])
})
