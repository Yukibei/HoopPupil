import test from 'node:test'
import assert from 'node:assert/strict'

import {
  buildAttachmentAwarePrompt,
  buildAgentContextAttachments,
  hydrateUploadUserAssetAction,
  normalizeSelectedFiles,
  toMessageAttachments
} from '../src/components/ai-chat/support/userAttachmentSupport.js'

test('normalizeSelectedFiles should keep image metadata and original file handle', () => {
  const file = new File(['demo'], 'player.png', { type: 'image/png', lastModified: 123 })
  const attachments = normalizeSelectedFiles([file])

  assert.equal(attachments.length, 1)
  assert.equal(attachments[0].name, 'player.png')
  assert.equal(attachments[0].kind, 'image')
  assert.equal(attachments[0].file, file)
  assert.equal(typeof attachments[0].attachmentId, 'string')
})

test('normalizeSelectedFiles should keep video attachments as video kind', () => {
  const file = new File(['demo'], 'clip.mp4', { type: 'video/mp4', lastModified: 456 })
  const attachments = normalizeSelectedFiles([file])

  assert.equal(attachments.length, 1)
  assert.equal(attachments[0].name, 'clip.mp4')
  assert.equal(attachments[0].kind, 'video')
  assert.equal(attachments[0].file, file)
})

test('buildAttachmentAwarePrompt should mention attached images and support attachment-only sends', () => {
  const file = new File(['demo'], 'player.png', { type: 'image/png' })
  const attachments = normalizeSelectedFiles([file])

  assert.equal(
    buildAttachmentAwarePrompt('帮我搜这个球员', attachments),
    '帮我搜这个球员\n\n我已附上1张图片。'
  )
  assert.equal(
    buildAttachmentAwarePrompt('', attachments),
    '请结合我上传的图片继续处理\n\n我已附上1张图片。'
  )
})

test('buildAgentContextAttachments and toMessageAttachments should strip raw file objects', () => {
  const file = new File(['demo'], 'player.png', { type: 'image/png' })
  const attachments = normalizeSelectedFiles([file])

  const agentContextAttachments = buildAgentContextAttachments(attachments)
  const messageAttachments = toMessageAttachments(attachments)

  assert.equal('file' in agentContextAttachments[0], false)
  assert.equal('file' in messageAttachments[0], false)
  assert.equal(agentContextAttachments[0].name, 'player.png')
  assert.equal(messageAttachments[0].kind, 'image')
})

test('hydrateUploadUserAssetAction should inject the matching user file into upload actions', () => {
  const file = new File(['demo'], 'player.png', { type: 'image/png' })
  const attachments = normalizeSelectedFiles([file])
  const action = {
    kind: 'upload_user_asset',
    payload: {
      pageKey: 'reid-image-search',
      attachmentId: attachments[0].attachmentId
    }
  }

  const hydrated = hydrateUploadUserAssetAction(action, attachments)

  assert.equal(hydrated.payload.file, file)
  assert.equal(hydrated.summary, 'player.png')
})

test('hydrateUploadUserAssetAction should fallback to the first image when payload is missing', () => {
  const file = new File(['demo'], 'player.png', { type: 'image/png' })
  const attachments = normalizeSelectedFiles([file])
  const action = {
    kind: 'upload_user_asset',
    payload: null
  }

  const hydrated = hydrateUploadUserAssetAction(action, attachments)

  assert.equal(hydrated.payload.file, file)
  assert.equal(hydrated.payload.fileName, 'player.png')
  assert.equal(hydrated.summary, 'player.png')
})
