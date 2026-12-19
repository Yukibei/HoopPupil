import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'

import { resolveUnreadCountAfterSync } from '../src/utils/communityChatUnreadSync.js'

const navbarSource = fs.readFileSync(path.resolve('src/layout/components/Navbar.vue'), 'utf8')
const chatPageSource = fs.readFileSync(path.resolve('src/views/community/chat/index.vue'), 'utf8')

test('resolveUnreadCountAfterSync should subtract read delta without going below zero', () => {
  assert.equal(resolveUnreadCountAfterSync(6, { readDelta: 2 }), 4)
  assert.equal(resolveUnreadCountAfterSync(1, { readDelta: 5 }), 0)
})

test('resolveUnreadCountAfterSync should prefer exact count when provided', () => {
  assert.equal(resolveUnreadCountAfterSync(8, { exactCount: 3, readDelta: 2 }), 3)
})

test('navbar should subscribe to chat unread sync events', () => {
  assert.match(navbarSource, /subscribeChatUnreadSync\(handleUnreadSync\)/)
})

test('community chat page should sync navbar unread state after marking messages as read', () => {
  assert.match(chatPageSource, /markConversationRead\(contact\.contactId,\s*contact\.unreadCount\)/)
  assert.match(chatPageSource, /syncNavbarUnreadAfterRead\(1\)/)
})
