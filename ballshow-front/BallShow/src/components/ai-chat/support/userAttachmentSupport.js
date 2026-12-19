import { AGENT_ACTION_TYPES } from '../../ai-agent/support/agentActionTypes.js'

function inferAttachmentKind(file) {
  const mimeType = String(file?.type || '').toLowerCase()
  if (mimeType.startsWith('image/')) return 'image'
  if (mimeType.startsWith('video/')) return 'video'
  return 'file'
}

function buildAttachmentId(file, index) {
  return [
    file?.name || `attachment-${index + 1}`,
    file?.size || 0,
    file?.type || '',
    file?.lastModified || 0,
    index
  ].join(':')
}

function buildAttachmentNotice(attachments) {
  const total = attachments.length
  const imageCount = attachments.filter((item) => item.kind === 'image').length
  if (imageCount === total) {
    return `我已附上${total}张图片。`
  }
  if (imageCount > 0) {
    return `我已附上${total}个附件，其中包含${imageCount}张图片。`
  }
  return `我已附上${total}个附件。`
}

function pickPreferredAttachment(attachments, payload = {}) {
  const normalizedPayload = payload || {}
  if (!attachments.length) return null
  const byId = attachments.find((item) => item.attachmentId === normalizedPayload.attachmentId)
  if (byId) return byId
  const byName = attachments.find((item) => item.name === normalizedPayload.fileName)
  if (byName) return byName
  return attachments.find((item) => item.kind === 'image') || attachments[0]
}

export function normalizeSelectedFiles(fileList = []) {
  return Array.from(fileList || [])
    .filter(Boolean)
    .map((file, index) => ({
      attachmentId: buildAttachmentId(file, index),
      name: file.name || `附件${index + 1}`,
      kind: inferAttachmentKind(file),
      mimeType: file.type || 'application/octet-stream',
      size: Number(file.size) || 0,
      lastModified: Number(file.lastModified) || 0,
      file
    }))
}

export function buildAttachmentAwarePrompt(content, attachments = []) {
  const text = String(content || '').trim()
  if (!attachments.length) {
    return text
  }
  const base = text || (
    attachments.some((item) => item.kind === 'image')
      ? '请结合我上传的图片继续处理'
      : '请结合我上传的附件继续处理'
  )
  return `${base}\n\n${buildAttachmentNotice(attachments)}`
}

export function buildAgentContextAttachments(attachments = []) {
  return attachments.map(({ attachmentId, name, kind, mimeType, size }) => ({
    attachmentId,
    name,
    kind,
    mimeType,
    size
  }))
}

export function toMessageAttachments(attachments = []) {
  return attachments.map(({ attachmentId, name, kind, mimeType, size }) => ({
    attachmentId,
    name,
    kind,
    mimeType,
    size
  }))
}

export function hydrateUploadUserAssetAction(action, attachments = []) {
  if (!attachments.length) return action

  // 用户有附件时，将 load_builtin_asset 升级为 upload_user_asset
  if (action?.kind === AGENT_ACTION_TYPES.LOAD_BUILTIN_ASSET && !action?.payload?.file) {
    const matchedAttachment = pickPreferredAttachment(attachments, action.payload)
    if (matchedAttachment?.file) {
      const allImageFiles = attachments
        .filter((item) => item.kind === 'image' && item.file)
        .map((item) => item.file)
      return {
        ...action,
        kind: AGENT_ACTION_TYPES.UPLOAD_USER_ASSET,
        summary: action.summary || matchedAttachment.name,
        payload: {
          ...action.payload,
          attachmentId: matchedAttachment.attachmentId,
          fileName: matchedAttachment.name,
          file: matchedAttachment.file,
          files: allImageFiles.length > 1 ? allImageFiles : undefined
        }
      }
    }
  }

  if (action?.kind !== AGENT_ACTION_TYPES.UPLOAD_USER_ASSET || action?.payload?.file) {
    return action
  }
  const matchedAttachment = pickPreferredAttachment(attachments, action.payload)
  if (!matchedAttachment?.file) {
    return action
  }
  // 收集所有图片附件（多图上传场景如球鞋鉴定）
  const allImageFiles = attachments
    .filter((item) => item.kind === 'image' && item.file)
    .map((item) => item.file)
  return {
    ...action,
    summary: action.summary || matchedAttachment.name,
    payload: {
      ...action.payload,
      attachmentId: matchedAttachment.attachmentId,
      fileName: matchedAttachment.name,
      file: matchedAttachment.file,
      files: allImageFiles.length > 1 ? allImageFiles : undefined
    }
  }
}
