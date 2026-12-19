import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'

import {
  buildChatRouteLocation,
  isIncomingUnreadChatMessage,
  pickLatestUnreadContact
} from '../src/layout/components/navbarChatSupport.js'

const navbarSource = fs.readFileSync(path.resolve('src/layout/components/Navbar.vue'), 'utf8')

test('pickLatestUnreadContact should return the newest unread contact', () => {
  const contact = pickLatestUnreadContact([
    { contactId: 101, unreadCount: 0, sendTime: '2026-03-24 20:00:00' },
    { contactId: 102, unreadCount: 2, sendTime: '2026-03-24 20:01:00' },
    { contactId: 103, unreadCount: 1, lastTime: '2026-03-24 20:05:00' }
  ])

  assert.equal(contact?.contactId, 103)
})

test('pickLatestUnreadContact should return null when there is no unread contact', () => {
  const contact = pickLatestUnreadContact([
    { contactId: 101, unreadCount: 0 },
    { contactId: 102, unreadCount: '0' }
  ])

  assert.equal(contact, null)
})

test('buildChatRouteLocation should include target user and nonce for unread contact', () => {
  const location = buildChatRouteLocation({ contactId: 88 }, 123456)

  assert.deepEqual(location, {
    name: 'CommunityChat',
    query: {
      userId: '88',
      chatNonce: '123456',
      focus: 'latestUnread'
    }
  })
})

test('buildChatRouteLocation should still generate a refreshable route without a contact', () => {
  const location = buildChatRouteLocation(null, 123456)

  assert.deepEqual(location, {
    name: 'CommunityChat',
    query: {
      chatNonce: '123456'
    }
  })
})

test('isIncomingUnreadChatMessage should only accept unread messages from other users', () => {
  assert.equal(
    isIncomingUnreadChatMessage({ type: 'read', senderId: 2, receiverId: 1 }, 1),
    false
  )
  assert.equal(
    isIncomingUnreadChatMessage({ senderId: 1, receiverId: 9, content: 'self' }, 1),
    false
  )
  assert.equal(
    isIncomingUnreadChatMessage({ senderId: 2, receiverId: 9, content: 'other room' }, 1),
    false
  )
  assert.equal(
    isIncomingUnreadChatMessage({ senderId: 2, receiverId: 1, content: 'hello' }, 1),
    true
  )
})

test('navbar should subscribe to chat channel on mount for realtime unread updates', () => {
  assert.match(
    navbarSource,
    /onMounted\(\(\) => \{[\s\S]*?fetchUnread\(\)[\s\S]*?ensureChatSocket\(\)[\s\S]*?subscribeChatChannel\(\)[\s\S]*?unreadTimer = setInterval/
  )
})
