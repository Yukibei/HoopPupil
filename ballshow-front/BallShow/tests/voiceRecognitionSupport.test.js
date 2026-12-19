import test from 'node:test'
import assert from 'node:assert/strict'

import {
  buildVoiceRecognitionErrorMessage,
  buildVoiceRecognitionTitle,
  resolveVoiceRecognitionSupport
} from '../src/components/ai-chat/support/voiceRecognitionSupport.js'

test('resolveVoiceRecognitionSupport should mark localhost http as usable', () => {
  const FakeRecognition = function FakeRecognition() {}
  const support = resolveVoiceRecognitionSupport({
    SpeechRecognition: FakeRecognition,
    isSecureContext: false,
    location: { hostname: 'localhost' }
  })

  assert.equal(support.apiSupported, true)
  assert.equal(support.usable, true)
  assert.equal(support.ctor, FakeRecognition)
})

test('resolveVoiceRecognitionSupport should reject insecure non-local origins', () => {
  const support = resolveVoiceRecognitionSupport({
    webkitSpeechRecognition: function FakeRecognition() {},
    isSecureContext: false,
    location: { hostname: '192.168.1.20' }
  })

  assert.equal(support.apiSupported, true)
  assert.equal(support.usable, false)
  assert.match(support.unavailableReason, /localhost|HTTPS/)
})

test('buildVoiceRecognitionErrorMessage should map common browser failures', () => {
  assert.match(buildVoiceRecognitionErrorMessage('not-allowed'), /麦克风权限/)
  assert.match(buildVoiceRecognitionErrorMessage('audio-capture'), /麦克风/)
  assert.match(buildVoiceRecognitionErrorMessage('no-speech'), /没有识别到语音/)
  assert.equal(buildVoiceRecognitionErrorMessage('aborted'), '')
})

test('buildVoiceRecognitionErrorMessage should explain insecure network errors', () => {
  const message = buildVoiceRecognitionErrorMessage('network', {
    secureContext: false,
    localOrigin: false
  })

  assert.match(message, /localhost|HTTPS/)
})

test('buildVoiceRecognitionTitle should prefer runtime guidance over generic text', () => {
  assert.equal(
    buildVoiceRecognitionTitle({
      usable: false,
      unavailableReason: '当前页面不是安全上下文，语音输入需要通过 localhost 或 HTTPS 打开。'
    }, false),
    '当前页面不是安全上下文，语音输入需要通过 localhost 或 HTTPS 打开。'
  )

  assert.equal(
    buildVoiceRecognitionTitle({ usable: true, unavailableReason: '' }, true),
    '点击停止录音'
  )
})
