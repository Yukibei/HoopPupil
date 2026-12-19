import { resolveCatalogIntentKind } from '../catalog/capabilityCatalog.js'

export type MobileAgentIntentKind = 'chat' | 'task' | 'search' | 'create' | 'unsupported'

export interface MobileAgentIntentResult {
  kind: MobileAgentIntentKind
  confidence: number
}

const normalizeIntentText = (content: string) =>
  String(content || '')
    .trim()
    .toLowerCase()

const createPatterns = [
  /发帖/,
  /发布/,
  /写帖子/,
  /发动态/,
  /上传/,
  /投稿/
] as const

const searchPatterns = [
  /搜/,
  /搜索/,
  /检索/,
  /查找/,
  /找.*球员/,
  /reid/,
  /以图搜人/
] as const

const taskPatterns = [
  /打开/,
  /进入/,
  /跳转/,
  /定位/,
  /带我去/,
  /帮我看.*报告/,
  /查看.*报告/,
  /姿态报告/,
  /投篮热区/,
  /训练记录/,
  /训练计划/,
  /球员详情/,
  /球队详情/,
  /比赛详情/
] as const

const chatPatterns = [
  /^你?好[啊呀]?[，。!！\s]*$/,
  /怎么/,
  /如何/,
  /为什么/,
  /是什么/,
  /能不能/,
  /可以吗/,
  /建议/,
  /解释/,
  /讲讲/,
  /区别/,
  /规则/,
  /意思/
] as const

const matchesAny = (text: string, patterns: readonly RegExp[]) => patterns.some((pattern) => pattern.test(text))

export const classifyMobileAgentIntent = (content: string): MobileAgentIntentResult => {
  const text = normalizeIntentText(content)
  if (!text) {
    return { kind: 'unsupported', confidence: 0 }
  }

  const catalogKind = resolveCatalogIntentKind(text)
  if (catalogKind) {
    return { kind: catalogKind, confidence: 0.9 }
  }

  if (matchesAny(text, createPatterns)) {
    return { kind: 'create', confidence: 0.88 }
  }

  if (matchesAny(text, searchPatterns)) {
    return { kind: 'search', confidence: 0.84 }
  }

  if (matchesAny(text, taskPatterns)) {
    return { kind: 'task', confidence: 0.86 }
  }

  if (text.length <= 8 || matchesAny(text, chatPatterns)) {
    return { kind: 'chat', confidence: 0.78 }
  }

  return { kind: 'chat', confidence: 0.56 }
}
