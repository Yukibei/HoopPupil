const GENERIC_PROMPT_PREFIXES = [
  '帮我生成一个', '帮我做一个', '帮我来一个', '给我生成一个', '给我做一个',
  '帮我生成', '帮我做', '给我生成', '给我做',
  '生成一个', '做一个', '来一个',
  '生成', '做个', '来个', '做', '来'
]

const GENERIC_PROMPT_SUFFIXES = ['的视频', '的头像', '的报告', '视频', '头像', '报告']

export const AUTO_SHARE_TERMS = [
  '帮我发', '自动发', '一键发', '直接发', '你来发', '你帮我发',
  '帮我分享', '自动分享', '直接分享', '你来分享',
  '帮我发布', '自动发布', '直接发布', '你来发布',
  '分享到社区', '发到社区', '发布到社区',
  '发帖说', '发个帖子说', '发条动态说', '帮我发帖', '帮我发个帖子',
  '发帖', '发个帖子', '写帖子', '发条动态'
]

const POST_COMMAND_PREFIXES = [
  '帮我发个帖子', '帮我发条动态', '帮我发布帖子', '帮我发帖', '帮我发布',
  '发个帖子', '发条动态', '发布帖子', '写帖子', '发帖', '发布'
]

const POST_CONTENT_LEADERS = [
  '内容是', '内容为', '内容：', '内容:',
  '正文是', '正文为', '正文：', '正文:',
  '文案是', '文案为', '文案：', '文案:',
  '说', '写'
]

const STYLE_KEYWORD_MAP = [
  { value: 'kuroko', keywords: ['黑子', 'kuroko', '黑篮'] },
  { value: 'slam_dunk', keywords: ['灌篮高手', '灌篮', '井上', '湘北', '流川'] },
  { value: 'nba_2k', keywords: ['2k', 'nba2k', 'nba 2k', '游戏'] },
  { value: 'youth', keywords: ['青春', '热血', '校园', '阳光'] },
  { value: 'chibi', keywords: ['q版', 'Q版', '可爱', '卡通', '萌'] }
]

function trimLeadingSeparators(text) {
  return String(text || '').replace(/^[\s:：,，;；-]+/, '').trim()
}

function normalizePostContent(text) {
  return trimLeadingSeparators(text)
    .replace(/^[“"'`]+/, '')
    .replace(/[”"'`]+$/, '')
    .trim()
}

function stripKnownLeader(text) {
  let remaining = trimLeadingSeparators(text)
  for (const leader of POST_CONTENT_LEADERS) {
    if (remaining.startsWith(leader)) {
      remaining = remaining.slice(leader.length)
      return trimLeadingSeparators(remaining)
    }
  }
  return remaining
}

function extractAfterPostPrefix(text) {
  for (const prefix of POST_COMMAND_PREFIXES) {
    if (!text.startsWith(prefix)) {
      continue
    }
    const candidate = normalizePostContent(stripKnownLeader(text.slice(prefix.length)))
    return candidate.length >= 2 ? candidate : ''
  }
  return ''
}

/**
 * 清除消息中由 buildAttachmentAwarePrompt 追加的附件提示
 * 例如: "帮我发帖今天的新球鞋\n\n我已附上3张图片。" → "帮我发帖今天的新球鞋"
 */
export function stripAttachmentNotice(text) {
  return String(text || '').replace(/\n\n我已附上\d+[张个].*$/, '').trim()
}

/**
 * 从用户消息中提取实际内容描述（去除触发词和目标名词）
 * 例如: "帮我生成小狗打篮球的视频" → "小狗打篮球"
 */
export function extractUserContentForPrompt(userMessage) {
  let text = String(userMessage || '').trim()
  if (!text) return ''

  for (const prefix of GENERIC_PROMPT_PREFIXES) {
    if (text.startsWith(prefix)) {
      text = text.slice(prefix.length).trim()
      break
    }
  }

  for (const suffix of GENERIC_PROMPT_SUFFIXES) {
    if (text.endsWith(suffix)) {
      text = text.slice(0, -suffix.length).trim()
      break
    }
  }

  text = text.replace(/[？?。！!，,]+$/, '').trim()
  return text || String(userMessage || '').trim()
}

/**
 * 从用户消息中提取头像风格关键词，匹配已知风格模板
 * 例如: "黑子的篮球风格" → "kuroko"
 */
export function extractStyleFromMessage(userMessage) {
  if (!userMessage) return null
  const text = String(userMessage).toLowerCase()
  for (const entry of STYLE_KEYWORD_MAP) {
    if (entry.keywords.some(kw => text.includes(kw.toLowerCase()))) {
      return entry.value
    }
  }
  return null
}

export function isAutoShareMessage(userMessage) {
  const text = String(userMessage || '').toLowerCase()
  return AUTO_SHARE_TERMS.some(term => text.includes(term))
}

/**
 * 从用户消息中提取帖子内容
 * 例如: "帮我发个帖子说今天打球真开心" → "今天打球真开心"
 */
export function extractPostContent(userMessage) {
  const text = stripAttachmentNotice(userMessage)
  if (!text) return ''

  const explicitContentMatch = text.match(
    /(?:内容是|内容为|内容：|内容:|正文是|正文为|正文：|正文:|文案是|文案为|文案：|文案:|说|写)\s*[“"'`]?(.+?)[”"'`]?\s*$/
  )
  if (explicitContentMatch?.[1]) {
    return normalizePostContent(explicitContentMatch[1])
  }

  const quotedContentMatch = text.match(
    /(?:帮我发个帖子|帮我发条动态|帮我发布帖子|帮我发帖|帮我发布|发个帖子|发条动态|发布帖子|写帖子|发帖|发布)\s*[：:，,\s]*[“"'`](.+?)[”"'`]\s*$/
  )
  if (quotedContentMatch?.[1]) {
    return normalizePostContent(quotedContentMatch[1])
  }

  return extractAfterPostPrefix(text)
}

/** 生成分享文案 — 优先使用用户指定内容，其次生成默认模板 */
export function buildShareContent(userMessage) {
  const cleanMessage = stripAttachmentNotice(userMessage)
  const userPostContent = extractPostContent(cleanMessage)
  if (userPostContent) return userPostContent

  const userContent = extractUserContentForPrompt(cleanMessage)
  if (userContent && userContent.length >= 4) return userContent

  return ''
}
