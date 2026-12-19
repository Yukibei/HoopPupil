/**
 * 能力目录 v1
 *
 * 声明项目内所有已接入页面的 Agent 能力。
 * LLM 可通过 intentTags 匹配用户意图，找到应该去哪个页面执行什么操作。
 * 通过 getCapabilitySummaryForPrompt() 注入 system prompt。
 */

import { createCapability } from '../contracts/agentCapabilitySchema.js'
import { findManifestsByIntent, getManifestCapabilitySummary } from '../manifest/manifestRegistry.js'

export const CAPABILITY_DIRECTORY = [
  createCapability({
    capabilityKey: 'reid-image-search',
    pageKey: 'reid-image-search',
    route: '/reid/smart-search',
    intentTags: ['图搜', '球员检索', '上传图片搜索', '找球员', '识别球员', '图片搜索', '这是谁', '认球员', '搜一下这个人', '帮我认一下'],
    description: '通过上传球员图片，使用 ReID 技术检索匹配球员',
    inputSchema: { required: ['image'], optional: ['topK', 'matchId'] },
    outputSchema: { fields: ['playerId', 'playerName', 'score', 'matchCount'] },
    riskLevel: 'low',
    requiresConfirm: false
  }),

  createCapability({
    capabilityKey: 'reid-video-search',
    pageKey: 'reid-video-search',
    route: '/reid/smart-search',
    intentTags: ['视频检索', '视频搜索', '视频中找球员', '时间线检索', '视频分析', '在视频里找', '出场时间', '上传视频搜索'],
    description: '通过上传比赛视频，检测球员出场时间段',
    inputSchema: { required: ['video'], optional: ['frameInterval'] },
    outputSchema: { fields: ['segmentCount', 'topConfidence', 'topTimeRange'] },
    riskLevel: 'low',
    requiresConfirm: false
  }),

  createCapability({
    capabilityKey: 'shot-chart-view',
    pageKey: 'shot-chart',
    route: '/basketball/shot-chart',
    intentTags: ['投篮热图', '热图', '命中率', '投篮分布', '出手区域', '热区', '投篮热力图', '哪里投得准', '投篮位置'],
    description: '查看球员投篮热图，包含分区命中率和出手分布',
    inputSchema: { required: [], optional: ['season', 'teamId', 'playerId', 'matchId'] },
    outputSchema: { fields: ['zones', 'totalPct', 'bestZone', 'volumeZone'] },
    riskLevel: 'low',
    requiresConfirm: false
  }),


  createCapability({
    capabilityKey: 'shooting-lab',
    pageKey: 'shooting-lab',
    route: '/ai-pose/stgcn',
    intentTags: ['投篮实验室', 'STGCN', '骨骼分析', '投篮动作分析', '技术分析', 'ST-GCN', '分析我的投篮'],
    description: '上传投篮视频，通过 ST-GCN 骨骼分析技术评估投篮动作质量',
    inputSchema: { required: ['video'], optional: [] },
    outputSchema: { fields: ['score', 'feedback', 'keyframes'] },
    riskLevel: 'low',
    requiresConfirm: false
  }),

  createCapability({
    capabilityKey: 'pose-match',
    pageKey: 'pose-match',
    route: '/ai-pose/match',
    intentTags: ['动作匹配', '姿态匹配', '投篮姿势', '动作对比', '姿态分析', '我的动作像谁', '模仿动作', '像谁的姿势', '我像谁'],
    description: '上传动作图片或视频，匹配相似球星动作',
    inputSchema: { required: ['image_or_video'], optional: [] },
    outputSchema: { fields: ['actionType', 'topMatchName', 'similarity'] },
    riskLevel: 'low',
    requiresConfirm: false
  }),

  createCapability({
    capabilityKey: 'market-virtual-store',
    pageKey: 'browser-page',
    route: '/market/virtual',
    intentTags: ['虚拟商城', '虚拟商店', '虚拟试衣', '逛虚拟商城', '在商城买', '商城下单', '帮我买运动鞋', '买训练鞋'],
    description: '进入三维虚拟商城，浏览服饰、鞋帽和运动包，选择商品后填写尺码、数量和收货信息。创建订单前由用户确认，完成后可查看待支付订单。',
    inputSchema: { required: [], optional: ['product', 'size', 'quantity', 'shippingAddress'] },
    outputSchema: { fields: ['productName', 'size', 'quantity', 'amount', 'orderStatus'] },
    riskLevel: 'medium',
    requiresConfirm: true
  }),

  createCapability({
    capabilityKey: 'market-browse',
    pageKey: 'market',
    route: '/market',
    intentTags: ['球鞋', '球鞋市场', '买鞋', '卖鞋', '发布球鞋', '球鞋交易', '价格走势', '鞋子', '逛球鞋', '球鞋价格', '淘双鞋', '穿搭灵感', '球鞋搭配', '穿搭推荐'],
    description: '浏览球鞋市场，发布/交易球鞋，查看价格走势和AI鉴定',
    inputSchema: { required: [], optional: ['tab', 'brand', 'keyword'] },
    outputSchema: { fields: ['activeTab', 'shoeList'] },
    riskLevel: 'low',
    requiresConfirm: false
  }),

  createCapability({
    capabilityKey: 'community-post-browse',
    pageKey: 'community-post',
    route: '/community/post',
    intentTags: ['社区', '帖子', '动态', '热帖', '讨论', '社区帖子', '最新动态', '逛逛社区', '看看大家在聊什么', '有什么帖子'],
    description: '浏览社区帖子动态，筛选分类和类型，查看热搜和深度专栏',
    inputSchema: { required: [], optional: ['postType', 'postCategory', 'keyword'] },
    outputSchema: { fields: ['postCount', 'currentPage', 'feedTitle'] },
    riskLevel: 'low',
    requiresConfirm: false
  }),

  createCapability({
    capabilityKey: 'community-post-publish',
    pageKey: 'community-post-edit',
    route: '/community/post/edit',
    intentTags: ['发帖', '发个帖子', '写帖子', '发布帖子', '发条动态', '吐槽', '发布'],
    description: '跳转到发帖页面，填写内容并发布新帖子',
    inputSchema: { required: ['content'], optional: ['postType', 'postCategory'] },
    outputSchema: { fields: ['hasContent', 'postType', 'postCategory'] },
    riskLevel: 'medium',
    requiresConfirm: true
  }),

  createCapability({
    capabilityKey: 'pose-training',
    pageKey: 'pose-training',
    route: '/ai-pose/training',
    intentTags: ['互动训练', '实时训练', '摄像头训练', '运球训练', '投篮训练', '防守训练', '开始训练', '我要练习', '练一下', '陪我练', '来训练'],
    description: '通过摄像头进行实时骨架识别互动训练，支持运球/投篮/防守/自由模式',
    inputSchema: { required: [], optional: ['mode'] },
    outputSchema: { fields: ['score', 'accuracy', 'maxCombo', 'durationSec'] },
    riskLevel: 'low',
    requiresConfirm: false
  }),

  createCapability({
    capabilityKey: 'pose-analyze',
    pageKey: 'pose-analyze',
    route: '/ai-pose/analyze',
    intentTags: ['动作分析', '动作拆解', '分析动作', '上传分析', '视频分析动作', '动作评分', '帮我分析动作', '分析一下动作'],
    description: '上传图片或视频进行篮球动作分析，获取评分、阶段拆解和训练建议',
    inputSchema: { required: ['image_or_video'], optional: ['analyzeMode'] },
    outputSchema: { fields: ['actionType', 'actionLabel', 'score', 'actionSteps'] },
    riskLevel: 'low',
    requiresConfirm: false
  }),

  // reid-explain 已迁移至 reidExplainManifest.js，由 manifest 动态注册
]

/**
 * 根据意图文本搜索匹配的能力
 * 同时检索静态目录和 manifest 动态注册的能力
 * @param {string} intentText - 用户输入文本
 * @returns {Array} 匹配的能力列表
 */
export function findCapabilitiesByIntent(intentText) {
  if (!intentText || typeof intentText !== 'string') return []
  const text = intentText.toLowerCase()
  const staticMatches = CAPABILITY_DIRECTORY.filter(cap =>
    cap.intentTags.some(tag => text.includes(tag.toLowerCase()))
  )
  // 动态 manifest 能力
  const dynamicMatches = findManifestsByIntent(intentText)
  // 去重: 静态优先，manifest 补充
  const existingKeys = new Set(staticMatches.map(c => c.capabilityKey))
  return [...staticMatches, ...dynamicMatches.filter(c => !existingKeys.has(c.capabilityKey))]
}

/**
 * 根据 capabilityKey 获取能力
 */
export function getCapabilityByKey(capabilityKey) {
  return CAPABILITY_DIRECTORY.find(cap => cap.capabilityKey === capabilityKey) || null
}

/**
 * 根据 pageKey 获取能力
 */
export function getCapabilityByPageKey(pageKey) {
  return CAPABILITY_DIRECTORY.find(cap => cap.pageKey === pageKey) || null
}

/**
 * 获取所有能力的摘要（供 LLM prompt 使用）
 * 包含静态目录 + manifest 动态注册的能力
 * @returns {Array<Object>} 精简的能力描述数组
 */
export function getCapabilitySummaryForPrompt() {
  const staticSummary = CAPABILITY_DIRECTORY.map(cap => ({
    key: cap.capabilityKey,
    pageKey: cap.pageKey,
    description: cap.description,
    tags: cap.intentTags.join(', '),
    route: cap.route,
    input: cap.inputSchema.required.join(', ') || '无必填',
    output: cap.outputSchema.fields.join(', '),
    riskLevel: cap.riskLevel,
    requiresConfirm: cap.requiresConfirm,
    safeButtons: []
  }))
  const dynamicSummary = getManifestCapabilitySummary()
  const existingKeys = new Set(staticSummary.map(s => s.key))
  return [...staticSummary, ...dynamicSummary.filter(s => !existingKeys.has(s.key))]
}
