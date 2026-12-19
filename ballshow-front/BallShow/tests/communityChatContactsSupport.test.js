import test from 'node:test'
import assert from 'node:assert/strict'

import {
  buildDraftContact,
  ensureDraftContact,
  mergeIncomingChatMessage
} from '../src/views/community/chat/chatContactsSupport.js'

test('ensureDraftContact should add selected user to the top of contacts', () => {
  const draft = buildDraftContact({ userId: 200, nickName: '互关用户', avatar: '/200.png' })
  const result = ensureDraftContact([
    { contactId: 300, contactNickName: '旧联系人', unreadCount: 0 }
  ], draft)

  assert.equal(result[0].contactId, 200)
  assert.equal(result[0].contactNickName, '互关用户')
  assert.equal(result[1].contactId, 300)
})

test('mergeIncomingChatMessage should insert unknown incoming sender with unread count', () => {
  const result = mergeIncomingChatMessage([], {
    senderId: 200,
    receiverId: 100,
    senderName: '互关用户',
    senderAvatar: '/200.png',
    content: 'hello',
    msgType: 1,
    sendTime: '2026-03-30 10:00:00'
  }, {
    currentUserId: 100,
    activeContactId: 300
  })

  assert.equal(result.length, 1)
  assert.equal(result[0].contactId, 200)
  assert.equal(result[0].unreadCount, 1)
  assert.equal(result[0].content, 'hello')
})

test('mergeIncomingChatMessage should keep active contact unread count at zero', () => {
  const result = mergeIncomingChatMessage([
    { contactId: 200, contactNickName: '互关用户', unreadCount: 3, content: 'old' }
  ], {
    senderId: 200,
    receiverId: 100,
    senderName: '互关用户',
    content: 'latest',
    msgType: 1,
    sendTime: '2026-03-30 10:01:00'
  }, {
    currentUserId: 100,
    activeContactId: 200
  })

  assert.equal(result[0].contactId, 200)
  assert.equal(result[0].unreadCount, 0)
  assert.equal(result[0].content, 'latest')
})
