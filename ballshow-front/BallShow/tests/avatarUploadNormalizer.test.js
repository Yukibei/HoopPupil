import test from 'node:test'
import assert from 'node:assert/strict'

import { constrainAvatarImageSize } from '../src/views/ai-avatar/avatarUploadNormalizer.js'

test('constrainAvatarImageSize should keep compliant images unchanged', () => {
  assert.deepEqual(
    constrainAvatarImageSize(1024, 768),
    { valid: true, width: 1024, height: 768, changed: false },
  )
})

test('constrainAvatarImageSize should upscale small images to provider minimum', () => {
  assert.deepEqual(
    constrainAvatarImageSize(256, 400),
    { valid: true, width: 512, height: 800, changed: true },
  )
})

test('constrainAvatarImageSize should downscale oversized images to provider maximum', () => {
  assert.deepEqual(
    constrainAvatarImageSize(8192, 6144),
    { valid: true, width: 4096, height: 3072, changed: true },
  )
})

test('constrainAvatarImageSize should reject extreme aspect ratios that cannot fit provider limits', () => {
  assert.deepEqual(
    constrainAvatarImageSize(128, 4096),
    { valid: false, width: 128, height: 4096, changed: false },
  )
})
