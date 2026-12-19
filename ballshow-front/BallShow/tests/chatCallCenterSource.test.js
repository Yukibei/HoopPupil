import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'

const chatCallCenterSource = fs.readFileSync(
  path.resolve('src/components/community/chatCallCenter.js'),
  'utf8'
)

test('chat call center should guard finishCall against duplicate endings', () => {
  assert.match(
    chatCallCenterSource,
    /function finishCall\(\{ message = '', remote = false, record = false \} = \{\}\) \{[\s\S]*?if \(isEndingCall \|\| callStatus\.value === 'ended' \|\| callStatus\.value === 'idle'\) \{[\s\S]*?return/
  )
})

test('chat call center should ignore duplicate hangup signals after ending', () => {
  assert.match(
    chatCallCenterSource,
    /case 'hangup':[\s\S]*?if \(isEndingCall \|\| callStatus\.value === 'ended' \|\| callStatus\.value === 'idle'\) \{[\s\S]*?return[\s\S]*?\}[\s\S]*?finishCall\(\{ message: '对方已挂断', remote: true \}\)/
  )
})

test('chat call center should end local calls without an extra ended toast', () => {
  assert.match(
    chatCallCenterSource,
    /function endCall\(\) \{[\s\S]*?finishCall\(\{ record: true \}\)/
  )
})

test('chat call center should ignore duplicated incoming call signals for the same call id', () => {
  assert.match(
    chatCallCenterSource,
    /case 'call':[\s\S]*?shouldIgnoreDuplicateIncomingCall\([\s\S]*?\)\) \{[\s\S]*?return/
  )
})

test('chat call center should ignore mismatched signal call ids from stale calls', () => {
  assert.match(
    chatCallCenterSource,
    /case 'answer':[\s\S]*?shouldIgnoreMismatchedSignal\(data\.callId, currentCallId\)/
  )
})

test('chat call center should bind signal senders to the session call id instead of the mutable global id', () => {
  assert.match(
    chatCallCenterSource,
    /function buildSignalSender\(targetId, callId\) \{[\s\S]*?wsSend\('\/app\/signal\.call', \{[\s\S]*?callId,[\s\S]*?\}\)[\s\S]*?wsSend\('\/app\/signal\.answer', \{[\s\S]*?callId,[\s\S]*?\}\)[\s\S]*?wsSend\('\/app\/signal\.ice', \{ toUserId: targetId, callId, candidate: signal\.candidate \}\)/
  )
})
