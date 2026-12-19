import test from 'node:test'
import assert from 'node:assert/strict'

import {
  getEmojiFallbackText,
  normalizeEmojiUrl,
  resolveEmojiUrl
} from '../src/utils/community/emojiSupport.js'

const BROKEN_KISS_URL = 'https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@latest/assets/Face blowing a kiss/Default/3D/face_blowing_a_kiss_3d_default.png'
const BROKEN_HANDSHAKE_URL = 'https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@latest/assets/Handshake/Default/3D/handshake_3d_default.png'
const BROKEN_HEART_URL = 'https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@latest/assets/Red heart/Default/3D/red_heart_3d_default.png'

test('normalizeEmojiUrl should rewrite known broken fluent emoji CDN urls', () => {
  assert.equal(
    normalizeEmojiUrl(BROKEN_KISS_URL),
    'https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@latest/assets/Face blowing a kiss/3D/face_blowing_a_kiss_3d.png'
  )
  assert.equal(
    normalizeEmojiUrl(BROKEN_HANDSHAKE_URL),
    'https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@latest/assets/Handshake/3D/handshake_3d.png'
  )
  assert.equal(
    normalizeEmojiUrl(BROKEN_HEART_URL),
    'https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@latest/assets/Red heart/3D/red_heart_3d.png'
  )
})

test('normalizeEmojiUrl should keep working urls unchanged', () => {
  const validUrl = 'https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@latest/assets/Thumbs up/Default/3D/thumbs_up_3d_default.png'
  assert.equal(normalizeEmojiUrl(validUrl), validUrl)
})

test('resolveEmojiUrl should preserve corrected external urls', () => {
  assert.equal(
    resolveEmojiUrl(BROKEN_HANDSHAKE_URL),
    'https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@latest/assets/Handshake/3D/handshake_3d.png'
  )
})

test('getEmojiFallbackText should map known chat emoji names to glyphs', () => {
  assert.equal(getEmojiFallbackText('花痴'), '😘')
  assert.equal(getEmojiFallbackText('握手'), '🤝')
  assert.equal(getEmojiFallbackText('比心'), '❤️')
})

test('getEmojiFallbackText should fallback to the first visible character for unknown names', () => {
  assert.equal(getEmojiFallbackText('  测试'), '测')
  assert.equal(getEmojiFallbackText(''), '?')
})
