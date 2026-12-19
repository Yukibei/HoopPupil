import { SCENARIO_SCRIPTS } from '../knowledge/scenarioScripts.js'
import { getManifestByKey } from '../manifest/manifestRegistry.js'

const VIDEO_INTENT_TERMS = [
  '视频', '比赛视频', '视频里', '视频中', '时间线', '片段', '抽帧', '出场时间'
]
const REPORT_INTENT_TERMS = ['报告', '球探报告', '分析报告']
const PLAYER_SEARCH_TERMS = [
  '图搜', '搜这个球员', '搜索这个球员', '查这个球员', '找这个球员',
  '识别这个球员', '认出这个球员', '认一下这个球员'
]
const SEARCH_VERBS = ['搜', '搜索', '检索', '查', '找', '识别', '认出']
const PLAYER_REFERENCES = ['球员', '这个人', '这名球员', '这位球员']
const POSE_ANALYZE_TERMS = ['动作分析', '分析动作', '动作拆解', '分析这个', '帮我分析', '分析一个']
const POSE_MATCH_TERMS = ['动作匹配', '姿态匹配', '像谁的动作', '匹配动作', '匹配一个']
const SHOOTING_LAB_TERMS = ['投篮实验室', '骨骼分析', 'stgcn', 'st-gcn']

function includesAny(text, keywords) {
  return keywords.some(keyword => text.includes(keyword))
}

function isDirectPlayerSearch(text) {
  return includesAny(text, PLAYER_SEARCH_TERMS)
    || (includesAny(text, SEARCH_VERBS) && includesAny(text, PLAYER_REFERENCES))
}

export function hasAttachmentKind(attachments, kind) {
  return attachments.some(item => item?.kind === kind)
}

export function resolveAttachmentIntent(userMessage, attachments = []) {
  const text = String(userMessage || '').trim().toLowerCase()
  if (!text) return null

  const hasImage = hasAttachmentKind(attachments, 'image')
  const hasVideo = hasAttachmentKind(attachments, 'video')
  if (!hasImage && !hasVideo) return null

  if (hasVideo && includesAny(text, SHOOTING_LAB_TERMS)) {
    return {
      mode: 'shooting-lab',
      reason: '已收到视频附件，且用户意图是投篮分析',
      guidance: '使用当前视频执行 ST-GCN 投篮动作分析。'
    }
  }
  if (includesAny(text, POSE_ANALYZE_TERMS)) {
    return {
      mode: 'pose-analyze',
      reason: hasVideo ? '已收到视频附件，用户意图是动作分析' : '已收到图片附件，用户意图是动作分析',
      guidance: '使用当前素材进行动作分析，给出评分和改进建议。',
      preferredCapabilities: ['pose-analyze'],
      blockedCapabilities: ['reid-image-search', 'reid-video-search']
    }
  }
  if (hasImage && !hasVideo && includesAny(text, POSE_MATCH_TERMS)) {
    return {
      mode: 'pose-match',
      reason: '已收到图片附件，且用户意图是姿态匹配',
      guidance: '使用当前图片进行球星动作匹配。',
      preferredCapabilities: ['pose-match'],
      blockedCapabilities: ['reid-image-search']
    }
  }
  if (hasImage && !hasVideo && !includesAny(text, VIDEO_INTENT_TERMS)
      && !includesAny(text, REPORT_INTENT_TERMS) && isDirectPlayerSearch(text)) {
    const script = SCENARIO_SCRIPTS['image-search-user']
    if (!script) return null
    return {
      mode: 'image-player-search',
      reason: '已收到图片附件，且用户意图是直接搜索或识别球员',
      guidance: '优先使用当前图片执行图搜球员，不要要求用户继续上传比赛视频。',
      suggestedScript: { scriptKey: 'image-search-user', goal: script.goal, steps: script.steps },
      preferredCapabilities: ['reid-image-search'],
      blockedCapabilities: ['reid-video-search']
    }
  }
  return null
}

export function resolveMissingAssetTarget(pageKey, attachments) {
  const manifest = getManifestByKey(pageKey)
  const requiredInputs = manifest?.inputSchema?.required || []
  const hasImage = hasAttachmentKind(attachments, 'image')
  const hasVideo = hasAttachmentKind(attachments, 'video')
  const missingImage = requiredInputs.some(input => ['image', 'images'].includes(input)) && !hasImage
  const missingVideo = requiredInputs.includes('video') && !hasVideo
  const missingImageOrVideo = requiredInputs.includes('image_or_video') && !hasImage && !hasVideo
  if (!missingImage && !missingVideo && !missingImageOrVideo) return null

  const uploadElement = Object.entries(manifest?.elements || {})
    .find(([, element]) => element?.role === 'upload')?.[0]
  return uploadElement || 'upload-area'
}
