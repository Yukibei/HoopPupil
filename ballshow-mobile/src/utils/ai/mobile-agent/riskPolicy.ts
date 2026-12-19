import type {
  MobileAgentAction,
  MobileAgentConfirmRequest,
  MobileAgentRiskLevel
} from './actionTypes.js'
import { resolveCatalogRiskLevel } from './catalog/capabilityCatalog.js'
import {
  AI_PAGE_ROUTES,
  BASKETBALL_PAGE_ROUTES,
  COMMUNITY_PAGE_ROUTES,
  MARKET_PAGE_ROUTES
} from '../../pageRoutes.js'

const LOW_RISK_ACTIONS = new Set<MobileAgentAction['kind']>([
  'observe_page',
  'navigate',
  'focus_section',
  'read_result_summary',
  'handoff_context',
  'complete_task'
])

const MEDIUM_RISK_ACTIONS = new Set<MobileAgentAction['kind']>([
  'set_field',
  'trigger_button',
  'load_builtin_asset',
  'upload_user_asset',
  'wait_for_result'
])

export const resolveActionRiskLevel = (action: MobileAgentAction): MobileAgentRiskLevel => {
  if (action.payload.riskLevel) {
    return action.payload.riskLevel
  }

  const summaryRiskLevel = resolveCatalogRiskLevel(action.summary)
  if (summaryRiskLevel) {
    return summaryRiskLevel
  }

  if (LOW_RISK_ACTIONS.has(action.kind)) {
    return 'low'
  }

  if (MEDIUM_RISK_ACTIONS.has(action.kind)) {
    return 'medium'
  }

  return 'high'
}

const resolveConfirmText = (action: MobileAgentAction) => {
  if (action.kind === 'upload_user_asset') {
    return '上传并识别'
  }
  if (action.kind === 'trigger_button') {
    return '确认执行'
  }
  return '继续'
}

const trimPlanValue = (value?: string) => {
  const normalized = String(value || '').trim().replace(/\s+/g, ' ')
  return normalized.length > 26 ? `${normalized.slice(0, 26)}...` : normalized
}

const resolveRoutePath = (route?: string) => String(route || '').split('?')[0]

const readRouteParam = (route: string | undefined, key: string) => {
  const query = String(route || '').split('?')[1] || ''
  const pair = query
    .split('&')
    .map((item) => item.split('='))
    .find(([name]) => decodeURIComponent(name || '') === key)
  if (!pair) {
    return ''
  }

  try {
    return decodeURIComponent(pair[1] || '')
  } catch {
    return pair[1] || ''
  }
}

const buildNavigatePlanSteps = (action: MobileAgentAction) => {
  const route = action.payload.route
  const routePath = resolveRoutePath(route)

  if (routePath === COMMUNITY_PAGE_ROUTES.create) {
    const content = trimPlanValue(readRouteParam(route, 'content'))
    return [
      '识别意图：社区发帖',
      '打开发帖准备页',
      content ? `预填正文：${content}` : '创建可编辑草稿',
      '最终发布由你手动确认'
    ]
  }

  if (routePath === MARKET_PAGE_ROUTES.publish) {
    const fields = [
      readRouteParam(route, 'shoeName') ? '商品标题' : '',
      readRouteParam(route, 'size') ? '尺码' : '',
      readRouteParam(route, 'price') ? '售价' : '',
      readRouteParam(route, 'description') ? '描述' : ''
    ].filter(Boolean)
    return [
      '识别意图：发布球鞋',
      '打开球鞋出售页',
      fields.length ? `预填${fields.join('、')}` : '创建可编辑出售草稿',
      '图片上传和最终上架由你确认'
    ]
  }

  if (routePath === MARKET_PAGE_ROUTES.center) {
    return ['打开球鞋市集', '读取在售球鞋摘要', '购买、下单和支付保持手动确认']
  }

  if (routePath === BASKETBALL_PAGE_ROUTES.center) {
    return ['打开篮球首页', '定位今日比赛模块', '读取今日赛程摘要']
  }

  if (routePath === AI_PAGE_ROUTES.reid) {
    return ['打开图片检索页', '等待你上传图片', '检索提交由你手动确认']
  }

  if (routePath === AI_PAGE_ROUTES.poseTraining || routePath === AI_PAGE_ROUTES.poseTrainingReview) {
    return ['打开互动训练入口', '保留摄像头/素材授权确认', '训练开始由你手动确认']
  }

  return [action.summary || '准备执行动作', '确认后开始执行', '敏感提交仍由你手动完成']
}

const buildConfirmSteps = (action: MobileAgentAction) => {
  if (action.kind === 'navigate') {
    return buildNavigatePlanSteps(action)
  }

  if (action.kind === 'upload_user_asset') {
    return ['读取你选择的素材', '用于本次 AI 分析', '不会自动发布到社区或市集']
  }

  return [action.summary || '准备执行动作', '确认后改变当前页面状态', '保留最终提交给你手动确认']
}

export const buildConfirmRequest = (action: MobileAgentAction): MobileAgentConfirmRequest => ({
  action,
  title: action.payload.confirmTitle || action.summary || '需要你确认',
  description:
    action.payload.confirmDescription ||
    (action.kind === 'upload_user_asset'
      ? '素材会用于本次 AI 分析，不会自动发布到社区。'
      : '这个动作会改变当前页面状态，确认后小龙虾再继续执行。'),
  steps: buildConfirmSteps(action),
  confirmText: resolveConfirmText(action),
  cancelText: '取消'
})
