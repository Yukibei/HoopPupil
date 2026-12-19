import test from 'node:test'
import assert from 'node:assert/strict'

import {
  buildCallRecordRequest,
  createCallId,
  shouldIgnoreDuplicateIncomingCall,
  shouldIgnoreMismatchedSignal,
  shouldShowCallNotice
} from '../src/components/community/chatCallCenterSupport.js'

test('createCallId should generate stable call id prefix with unique suffix', () => {
  const callId = createCallId('42')

  assert.equal(callId.startsWith('call-42-'), true)
  assert.equal(callId.length > 'call-42-'.length, true)
})

test('shouldShowCallNotice should suppress the same notice within the dedupe window', () => {
  const lastNotice = { message: '对方已挂断', time: 1000 }

  assert.equal(shouldShowCallNotice(lastNotice, '对方已挂断', 1800), false)
  assert.equal(shouldShowCallNotice(lastNotice, '通话已断开', 1800), true)
  assert.equal(shouldShowCallNotice(lastNotice, '对方已挂断', 2405), true)
})

test('buildCallRecordRequest should disable repeat-submit interception for call summary messages', () => {
  const request = buildCallRecordRequest({
    targetId: 7,
    type: 'voice',
    statusBeforeFinish: 'connected',
    duration: 65,
    formatCallTime: () => '1:05'
  })

  assert.deepEqual(request, {
    data: {
      receiverId: 7,
      content: '[语音通话] 通话时长 1:05',
      msgType: 1
    },
    options: {
      silentError: true,
      headers: {
        repeatSubmit: false,
        silentError: true
      }
    }
  })
})

test('buildCallRecordRequest should create cancel summary for unanswered calls', () => {
  const request = buildCallRecordRequest({
    targetId: 8,
    type: 'video',
    statusBeforeFinish: 'calling',
    duration: 0,
    formatCallTime: () => '0:00'
  })

  assert.equal(request.data.content, '[视频通话] 已取消')
})

test('shouldIgnoreDuplicateIncomingCall should swallow repeated call signal for the same active call', () => {
  assert.equal(shouldIgnoreDuplicateIncomingCall({
    incomingCallId: 'call-1',
    currentCallId: 'call-1',
    fromUserId: 8,
    currentPeerId: 8,
    currentStatus: 'incoming'
  }), true)

  assert.equal(shouldIgnoreDuplicateIncomingCall({
    incomingCallId: 'call-2',
    currentCallId: 'call-1',
    fromUserId: 8,
    currentPeerId: 8,
    currentStatus: 'incoming'
  }), false)
})

test('shouldIgnoreMismatchedSignal should block stale signals from older calls', () => {
  assert.equal(shouldIgnoreMismatchedSignal('call-2', 'call-1'), true)
  assert.equal(shouldIgnoreMismatchedSignal('call-1', 'call-1'), false)
  assert.equal(shouldIgnoreMismatchedSignal('', 'call-1'), false)
})
