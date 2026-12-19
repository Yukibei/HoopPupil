import test from 'node:test'
import assert from 'node:assert/strict'

import { buildTrainingWebSocketCandidates, resolveTrainingWebSocketUrl } from '../src/views/ai-pose/training/trainingWebSocket.js'

test('resolveTrainingWebSocketUrl should convert relative paths to same-origin ws urls', () => {
  const locationLike = {
    protocol: 'http:',
    origin: 'http://localhost:80',
    host: 'localhost:80',
    hostname: 'localhost',
  }

  assert.equal(
    resolveTrainingWebSocketUrl('/training/ws', locationLike),
    'ws://localhost/training/ws',
  )
})

test('buildTrainingWebSocketCandidates should include same-origin and local port fallbacks for http pages', () => {
  const locationLike = {
    protocol: 'http:',
    origin: 'http://127.0.0.1:5173',
    host: '127.0.0.1:5173',
    hostname: '127.0.0.1',
  }

  assert.deepEqual(
    buildTrainingWebSocketCandidates(locationLike, {}),
    [
      'ws://127.0.0.1:5173/training/ws',
      'ws://127.0.0.1:8000/training/ws',
    ],
  )
})

test('buildTrainingWebSocketCandidates should prefer env override and avoid insecure fallback on https pages', () => {
  const locationLike = {
    protocol: 'https:',
    origin: 'https://ballshow.example.com',
    host: 'ballshow.example.com',
    hostname: 'ballshow.example.com',
  }

  assert.deepEqual(
    buildTrainingWebSocketCandidates(locationLike, {
      VITE_APP_TRAINING_WS_URL: "'wss://train.ballshow.example.com/ws'",
    }),
    [
      'wss://train.ballshow.example.com/ws',
      'wss://ballshow.example.com/training/ws',
    ],
  )
})
