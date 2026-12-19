import { getCapabilitySummaryForPrompt, findCapabilitiesByIntent } from '../knowledge/capabilityDirectory.js'
import {
  getScriptSummaryForPrompt,
  matchScenarioScript
} from '../knowledge/scenarioScripts.js'
import { taskMemoryState } from '../support/agentTaskMemory.js'
import { findManifestsByIntent } from '../manifest/manifestRegistry.js'
import {
  buildShareContent,
  extractStyleFromMessage,
  extractUserContentForPrompt,
  isAutoShareMessage
} from './shareIntentSupport.js'
import { safeRecordIntentMatch } from '../meta-learning/support/metaLearningRuntime.js'
import {
  buildPageControlScript,
  hasBusinessCommitIntent,
  hasPageControlIntent
} from './pageControlPlanner.js'
import {
  AGENT_FIELD_CONTROL_TYPES,
  findAgentRouteIntent,
  getAgentPageControls,
  getAgentRouteDirectory,
  matchesAgentRouteIntent
} from '../knowledge/agentRouteDirectory.js'
import {
  resolveAttachmentIntent,
  resolveMissingAssetTarget
} from './attachmentIntentPlanner.js'

function getNowMs() {
  return typeof globalThis !== 'undefined' && globalThis.performance?.now
    ? globalThis.performance.now()
    : Date.now()
}

function hydrateScriptSteps(steps, userMessage, attachments = []) {
  if (!steps || !steps.length) return steps
  const userContent = extractUserContentForPrompt(userMessage)
  const userStyle = extractStyleFromMessage(userMessage)
  const wantsAutoShare = isAutoShareMessage(userMessage)

  return steps.map(step => {
    const pageKey = step.payload?.pageKey
    const missingAssetTarget = pageKey
      ? resolveMissingAssetTarget(pageKey, attachments)
      : null
    if (missingAssetTarget && step.action === 'trigger_button') {
      return {
        ...step,
        action: 'highlight',
        payload: { pageKey, targetKey: missingAssetTarget },
        summary: '请先上传所需素材，再继续执行此操作'
      }
    }
    if (missingAssetTarget && step.action === 'upload_user_asset') {
      return {
        ...step,
        action: 'highlight',
        payload: { pageKey, targetKey: missingAssetTarget },
        summary: '请上传所需素材'
      }
    }
    // 将 navigate 步骤的 query 编码进 route 字符串，防止 LLM 丢失 query 字段
    if (step.action === 'navigate' && step.payload?.query && step.payload?.route) {
      const qs = new URLSearchParams(step.payload.query).toString()
      const fullRoute = `${step.payload.route}?${qs}`
      return { ...step, payload: { ...step.payload, route: fullRoute } }
    }
    if (step.payload?.value === '__USER_INPUT__') {
      if (!userContent) return step
      return { ...step, payload: { ...step.payload, value: userContent } }
    }
    if (step.payload?.value === '__USER_STYLE__') {
      if (!userStyle) return step
      return { ...step, payload: { ...step.payload, value: userStyle } }
    }
    // 分享内容：用户明确要求自动发布时填充默认文案，否则保留占位符让 LLM 决定
    if (step.payload?.value === '__SHARE_CONTENT__') {
      if (wantsAutoShare) {
        return { ...step, payload: { ...step.payload, value: buildShareContent(userMessage) } }
      }
      // 未明确要求自动发：将 set_form_value + trigger_button 替换为 highlight，让用户自行编辑
      return {
        ...step,
        action: 'highlight',
        payload: { pageKey: step.payload.pageKey, targetKey: 'post-edit-form' },
        summary: '已打开发帖页，你可以编辑内容后发布，或告诉我"帮我发"'
      }
    }
    return step
  }).filter(step => {
    // 如果未自动分享，移除社区 trigger_button 步骤
    if (!wantsAutoShare && step.action === 'trigger_button' && step.payload?.pageKey === 'community-post-edit') {
      return false
    }
    return true
  })
}

function mergeCapabilityKeys(preferredKeys = [], matchedCapabilities = [], blockedKeys = []) {
  const blocked = new Set(blockedKeys)
  const ordered = []

  for (const capabilityKey of preferredKeys) {
    if (!capabilityKey || blocked.has(capabilityKey) || ordered.includes(capabilityKey)) {
      continue
    }
    ordered.push(capabilityKey)
  }

  for (const capability of matchedCapabilities) {
    const capabilityKey = capability?.capabilityKey
    if (!capabilityKey || blocked.has(capabilityKey) || ordered.includes(capabilityKey)) {
      continue
    }
    ordered.push(capabilityKey)
  }

  return ordered
}

export function buildAgentContext(userMessage, extra = {}) {
  const startedAt = getNowMs()
  const attachments = Array.isArray(extra.attachments) ? extra.attachments : []
  const attachmentIntent = resolveAttachmentIntent(userMessage, attachments)
  const pageControls = getAgentPageControls(extra.router, globalThis.document, userMessage)
  const currentRoute = extra.router?.currentRoute?.value
  const pageCapability = pageControls.length > 0 ? [{
    key: 'browser-page',
    pageKey: 'browser-page',
    description: '操作当前页面控件，目标和字段选项见页面控件目录。',
    tags: '当前页面，按钮，表单，标签',
    route: currentRoute?.path || '',
    input: `${pageControls.filter(control => AGENT_FIELD_CONTROL_TYPES.includes(control.controlType)).length} 个当前页字段`,
    output: '页面可见文本摘要',
    riskLevel: 'medium',
    requiresConfirm: true
  }] : []
  const context = {
    capabilities: [...pageCapability, ...getCapabilitySummaryForPrompt()],
    pages: getAgentRouteDirectory(extra.router),
    scripts: getScriptSummaryForPrompt(),
    currentPage: currentRoute?.path || taskMemoryState.currentPageKey || null,
    currentPageTitle: currentRoute?.meta?.title || '',
    pageElements: pageControls,
    lastResult: taskMemoryState.lastResultSummary || null,
    taskTarget: taskMemoryState.taskTarget || null
  }

  if (attachments.length > 0) {
    context.userAttachments = attachments
  }

  const attachmentHasOwnIntent = attachmentIntent && !attachmentIntent.suggestedScript
  const routeIntent = findAgentRouteIntent(userMessage, extra.router)
  const businessCommitIntent = hasBusinessCommitIntent(userMessage)
  const scenarioScript = matchScenarioScript(userMessage)
  const attachedShoeVerification = scenarioScript?.scriptKey === 'shoe-verify-run'
    && attachments.some(attachment => attachment?.kind === 'image')
  const pageControlScript = buildPageControlScript(userMessage, pageControls)
  const navigationScript = routeIntent && {
    scriptKey: `navigate-${routeIntent.route.replace(/[^a-z0-9]+/gi, '-')}`,
    goal: `打开${routeIntent.title}`,
    steps: [{ action: 'navigate', payload: { route: routeIntent.route }, summary: routeIntent.title }]
  }
  const matchedScript = attachmentIntent?.suggestedScript || (attachmentHasOwnIntent
    ? null
    : businessCommitIntent && !attachedShoeVerification
      ? null
      : navigationScript || scenarioScript || pageControlScript)
  if (matchedScript) {
    context.suggestedScript = {
      scriptKey: matchedScript.scriptKey,
      goal: matchedScript.goal,
      steps: hydrateScriptSteps(matchedScript.steps, userMessage, attachments)
    }
    // 强制信号: 前端已明确匹配到脚本，后端应优先采纳而非自行规划
    context.forceScript = true
  }

  const matchedCapabilities = findCapabilitiesByIntent(userMessage)
  const capabilityKeys = mergeCapabilityKeys(
    attachmentIntent?.preferredCapabilities,
    matchedCapabilities,
    attachmentIntent?.blockedCapabilities
  )
  if (capabilityKeys.length > 0) {
    context.matchedCapabilities = capabilityKeys
  }

  if (attachmentIntent) {
    context.attachmentIntent = {
      mode: attachmentIntent.mode,
      reason: attachmentIntent.reason,
      guidance: attachmentIntent.guidance
    }
  }

  if (extra.metaLearningEnabled !== false) {
    const capabilityPageIds = capabilityKeys.map((capabilityKey) =>
      matchedCapabilities.find((item) => item?.capabilityKey === capabilityKey)?.pageKey || capabilityKey
    )
    const scriptPageIds = (context.suggestedScript?.steps || [])
      .map((step) => step?.payload?.pageKey)
      .filter(Boolean)
    const matchedPageIds = [...new Set([...capabilityPageIds, ...scriptPageIds])]
    safeRecordIntentMatch({
      userPrompt: userMessage,
      matchedPageIds,
      chosenPageId: matchedPageIds[0] || null,
      intentTags: matchedCapabilities.flatMap((item) => item?.intentTags || []),
      success: matchedPageIds.length > 0 || Boolean(context.suggestedScript),
      latencyMs: Math.round(Math.max(0, getNowMs() - startedAt))
    })
  }

  return context
}

export function isAgentRelevantMessage(userMessage, router) {
  if (!userMessage || typeof userMessage !== 'string') return false
  const text = userMessage.toLowerCase()
  if (hasBusinessCommitIntent(text)) return true
  if (matchesAgentRouteIntent(userMessage, router)) return true
  if (getAgentPageControls(router).length > 0 && hasPageControlIntent(text)) {
    return true
  }

  // 高置信触发词 — 单独出现即触发
  const strongTriggers = [
    '帮我',
    '帮忙',
    '搜索',
    '检索',
    '生成',
    '报告',
    '投篮热图',
    '识别',
    '演示',
    '导航',
    // manifest 页面专属高频意图词
    '头像',
    '球探',
    '对标',
    '鉴定',
    '可解释',
    '集锦',
    '球鞋市场', '穿搭灵感', '球鞋搭配', '穿搭推荐',
    '球员对比',
    '数据PK',
    // Pipeline / 答辩演示
    '答辩',
    '全流程',
    '完整演示',
    '一键演示',
    '系统演示'
  ]

  if (strongTriggers.some((trigger) => text.includes(trigger))) return true

  // 弱触发词 — 需要与上下文词搭配才触发（避免 "去吃饭"、"分析天气" 误触发）
  const weakTriggers = {
    '去': ['页面', '看看', '球鞋', '社区', '热图', '训练', '市场'],
    '分析': ['球员', '动作', '投篮', '视频', '骨骼', '热区'],
    '训练': ['开始', '互动', '摄像头', '运球', '防守', '练'],
    '视频': ['生成', '做', '剪辑', '创意', '球员', '上传'],
    '热区': ['投篮', '对比', '分析', '模型'],
    '匹配': ['动作', '姿态', '球星'],
    '球鞋': ['买', '卖', '看', '鉴定', '市场']
  }

  for (const [weak, companions] of Object.entries(weakTriggers)) {
    if (text.includes(weak) && companions.some(c => text.includes(c))) return true
  }

  // 其他中等置信的触发词
  const mediumTriggers = [
    '看看', '查看', '上传', '热图', '球员', '试试', '打开', '跳转',
    '做个', '来个', '来一个', '找到', '分享', '然后', '接着', '再帮我',
    '社区', '帖子', '新闻', '资讯', '球星', '发帖'
  ]

  if (mediumTriggers.some((trigger) => text.includes(trigger))) return true

  // 动态匹配: 检查 manifest 注册表中的 intentTags
  // 容错：脏 manifest 数据（如 intentTags 含非字符串元素）已在 manifestRegistry
  // 内部加防御过滤；此处再套一层 try/catch 是为了未来出现新形态的脏数据时
  // 也不会让 sendContent 整条同步链路中断、UI 卡死在"正在组织回复"。
  try {
    if (findManifestsByIntent(userMessage).length > 0) return true
  } catch (error) {
    // 静默降级：意图识别失败不阻塞消息发送
    console.warn('[isAgentRelevantMessage] manifest 意图匹配失败:', error)
  }

  return false
}
