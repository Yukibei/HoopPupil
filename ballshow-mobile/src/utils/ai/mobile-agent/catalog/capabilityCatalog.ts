import type { MobileAgentAction, MobileAgentRiskLevel } from '../actionTypes.js'
import { buildPageUrl } from '../../../auth.js'
import { resolveMarketPublishAgentDraftParams } from '../../../market/agentDraft.js'
import { mobileCapabilityModuleMap } from './moduleCapabilityMap.js'
import { mobileRiskKeywordMap } from './riskCapabilityMap.js'
import {
  mobileRouteCapabilityMap,
  type MobileRouteCapabilityDefinition
} from './routeCapabilityMap.js'
import { buildLobsterAttachmentRouteParams } from '../assets/lobsterAgentAttachments.js'

interface ResolveCatalogActionOptions {
  attachmentBundleId?: string
  attachmentCount?: number
}

const ATTACHMENT_CAPABILITY_KEYS = new Set([
  'avatar-generate',
  'scout-match',
  'pose-analysis-workbench',
  'reid-index',
  'market-publish',
  'market-verify'
])

const normalizeGoal = (goal: string) => String(goal || '').trim().toLowerCase()

const countKeywordScore = (goal: string, keywords: string[]) =>
  keywords.reduce((score, keyword) => (goal.includes(keyword.toLowerCase()) ? score + keyword.length : score), 0)

const createAction = (
  index: number,
  kind: MobileAgentAction['kind'],
  summary: string,
  payload: MobileAgentAction['payload'] = {}
): MobileAgentAction => ({
  actionId: `catalog-mobile-action-${Date.now()}-${index}`,
  kind,
  summary,
  payload
})

const extractCommunityPostDraft = (goal: string) =>
  String(goal || '')
    .trim()
    .replace(/^(请|麻烦)?(帮我|我要|我想)?(发帖|发布帖子|发动态|写帖子|投稿)[，,。:：\s]*/u, '')
    .trim()

const resolveCapabilityRoute = (
  capability: MobileRouteCapabilityDefinition,
  goal: string,
  options: ResolveCatalogActionOptions = {}
) => {
  const attachmentParams = ATTACHMENT_CAPABILITY_KEYS.has(capability.key)
    ? buildLobsterAttachmentRouteParams(options.attachmentBundleId, options.attachmentCount || 0)
    : {}

  if (capability.key === 'community-create') {
    const draftContent = extractCommunityPostDraft(goal)
    return buildPageUrl(capability.route, {
      draftType: 'agent',
      content: draftContent,
      ...attachmentParams
    })
  }

  if (capability.key === 'market-publish') {
    return buildPageUrl(capability.route, {
      ...resolveMarketPublishAgentDraftParams(goal),
      ...attachmentParams
    })
  }

  return Object.keys(attachmentParams).length > 0
    ? buildPageUrl(capability.route, { ...attachmentParams })
    : capability.route
}

const resolveAttachmentCompletionText = (
  capability: MobileRouteCapabilityDefinition,
  options: ResolveCatalogActionOptions
) => {
  const count = options.attachmentCount || 0
  if (count <= 0) {
    return ''
  }

  if (capability.key === 'market-publish') {
    return `已打开球鞋发布草稿并带入 ${count} 张图片。图片会先上传到草稿，最终上架仍由你确认。`
  }

  if (capability.key === 'reid-index') {
    return `已打开 ReID 图片检索并带入 ${count} 张图片。系统会优先使用第一张开始识别。`
  }

  if (capability.key === 'pose-analysis-workbench') {
    return `已打开姿态分析工作台并带入 ${count} 张图片。系统会优先使用第一张开始动作分析。`
  }

  if (capability.key === 'avatar-generate') {
    return `已打开 AI 头像工作台并带入 ${count} 张图片。系统会优先使用第一张生成头像。`
  }

  if (capability.key === 'scout-match') {
    return `已打开 AI 球探对标并带入 ${count} 张图片。系统会优先使用第一张生成球探报告。`
  }

  return ''
}

const resolveDetailEntryCompletionText = (
  capability: MobileRouteCapabilityDefinition,
  options: ResolveCatalogActionOptions = {}
) => {
  const attachmentText = resolveAttachmentCompletionText(capability, options)
  if (attachmentText) {
    return attachmentText
  }

  if (capability.key === 'player-detail') {
    return '已打开篮球首页。球员详情需要从球员列表中选择进入，我会把上下文带到训练管家。'
  }

  if (capability.key === 'team-detail') {
    return '已打开篮球首页。球队详情需要从球队列表中选择进入，我会把上下文带到训练管家。'
  }

  if (capability.key === 'match-detail') {
    return '已打开篮球首页。比赛详情需要从赛程列表中选择进入，我会把上下文带到训练管家。'
  }

  return `已定位到${capability.title}`
}

export const getMobileCapabilityCatalogSummaries = () =>
  mobileCapabilityModuleMap.map((item) => ({
    key: item.key,
    title: item.title,
    description: item.description
  }))

export const resolveCatalogRiskLevel = (goal: string): MobileAgentRiskLevel | null => {
  const normalizedGoal = normalizeGoal(goal)
  for (const rule of mobileRiskKeywordMap) {
    if (rule.riskLevel === 'high' && rule.keywords.some((keyword) => normalizedGoal.includes(keyword.toLowerCase()))) {
      return 'high'
    }
  }

  const capability = matchMobileRouteCapability(goal)
  if (capability) {
    return capability.riskLevel === 'low' ? null : capability.riskLevel
  }

  for (const rule of mobileRiskKeywordMap) {
    if (rule.keywords.some((keyword) => normalizedGoal.includes(keyword.toLowerCase()))) {
      return rule.riskLevel
    }
  }
  return null
}

export const matchMobileRouteCapability = (goal: string): MobileRouteCapabilityDefinition | null => {
  const normalizedGoal = normalizeGoal(goal)
  let bestMatch: MobileRouteCapabilityDefinition | null = null
  let bestScore = 0

  for (const capability of mobileRouteCapabilityMap) {
    const score = countKeywordScore(normalizedGoal, capability.keywords)
    if (score > bestScore) {
      bestMatch = capability
      bestScore = score
    }
  }

  return bestScore > 0 ? bestMatch : null
}

export const resolveCatalogIntentKind = (goal: string) => {
  const capability = matchMobileRouteCapability(goal)
  if (capability) {
    return capability.intentKinds[0] || 'task'
  }

  const riskLevel = resolveCatalogRiskLevel(goal)
  if (riskLevel === 'medium') {
    return 'create'
  }

  return null
}

export const resolveCatalogActions = (
  goal: string,
  options: ResolveCatalogActionOptions = {}
): MobileAgentAction[] => {
  const capability = matchMobileRouteCapability(goal)
  if (!capability) {
    return []
  }

  const actions: MobileAgentAction[] = [
    createAction(0, 'navigate', `打开${capability.title}`, {
      route: resolveCapabilityRoute(capability, goal, options),
      pageKey: capability.pageKey,
      contextKey: capability.key,
      attachmentBundleId: options.attachmentBundleId,
      attachmentCount: options.attachmentCount ? String(options.attachmentCount) : undefined,
      autoRun: options.attachmentBundleId ? '1' : undefined,
      riskLevel: capability.riskLevel,
      confirmTitle: capability.riskLevel === 'medium' ? `确认打开${capability.title}` : undefined,
      confirmDescription: capability.riskLevel === 'medium'
        ? '小龙虾会打开准备页并带上可预填内容，最终提交仍需要你手动确认。'
        : undefined
    })
  ]

  if (capability.summaryTargetKey && capability.pageKey && capability.summaryText) {
    actions.push(
      createAction(1, 'read_result_summary', capability.summaryText, {
        pageKey: capability.pageKey,
        targetKey: capability.summaryTargetKey,
        riskLevel: 'low'
      })
    )
  }

  actions.push(
    createAction(actions.length, 'complete_task', resolveDetailEntryCompletionText(capability, options), {
      pageKey: capability.pageKey,
      contextKey: capability.key,
      attachmentBundleId: options.attachmentBundleId,
      attachmentCount: options.attachmentCount ? String(options.attachmentCount) : undefined,
      riskLevel: capability.riskLevel === 'high' ? 'high' : 'low'
    })
  )

  return actions
}
