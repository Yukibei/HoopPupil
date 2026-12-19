import {
  AI_PAGE_ROUTES,
  BASKETBALL_PAGE_ROUTES,
  COMMUNITY_PAGE_ROUTES,
  MARKET_PAGE_ROUTES
} from '../../../utils/pageRoutes.js'
import type {
  MobileAgentAction,
  MobileAgentExecutionResult
} from '../../../utils/ai/mobile-agent/actionTypes.js'
import {
  hasBlockingTraceResult,
  type MobileAgentTraceItem
} from '../../../utils/ai/mobile-agent/runner/mobileAgentTrace.js'
import { resolveMobileAgentRoute } from '../../../utils/ai/mobile-agent/routePolicy.js'

const trimReceiptValue = (value?: string, maxLength = 42) => {
  const normalized = String(value || '').trim().replace(/\s+/g, ' ')
  return normalized.length > maxLength ? `${normalized.slice(0, maxLength)}...` : normalized
}

const isSuccessfulResult = (result: MobileAgentExecutionResult) =>
  result.status === 'ok' || result.status === 'done'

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

const buildNavigateReceipt = (action: MobileAgentAction) => {
  const route = resolveMobileAgentRoute(action.payload.route)
  const routePath = resolveRoutePath(route)
  const attachmentCount = Number(action.payload.attachmentCount || readRouteParam(route, 'lobsterAttachmentCount') || 0)

  if (routePath === COMMUNITY_PAGE_ROUTES.create) {
    const content = trimReceiptValue(readRouteParam(route, 'content'))
    return content
      ? `已进入发帖准备页，并预填正文：“${content}”。发布前你可以继续修改。`
      : '已进入发帖准备页，最终发布仍由你手动确认。'
  }

  if (routePath === MARKET_PAGE_ROUTES.publish) {
    if (attachmentCount > 0) {
      return `已打开球鞋发布页，并带入 ${attachmentCount} 张图片。图片会先进入草稿，最终上架仍由你确认。`
    }

    const fields = [
      readRouteParam(route, 'shoeName') ? '标题' : '',
      readRouteParam(route, 'size') ? '尺码' : '',
      readRouteParam(route, 'price') ? '售价' : '',
      readRouteParam(route, 'condition') ? '成色' : ''
    ].filter(Boolean)
    return fields.length
      ? `已打开球鞋发布页，并带入${fields.join('、')}。图片和最终上架仍由你确认。`
      : '已打开球鞋发布页，图片、价格核对和最终上架仍由你确认。'
  }

  if (routePath === MARKET_PAGE_ROUTES.center) {
    return '已打开球鞋市集。购买、下单和支付仍由你手动确认。'
  }

  if (routePath === BASKETBALL_PAGE_ROUTES.center) {
    if (action.payload.contextKey === 'player-detail') {
      return '已打开篮球首页。球员详情需要从球员列表中选择进入，我会把上下文带到训练管家。'
    }

    if (action.payload.contextKey === 'team-detail') {
      return '已打开篮球首页。球队详情需要从球队列表中选择进入，我会把上下文带到训练管家。'
    }

    if (action.payload.contextKey === 'match-detail') {
      return '已打开篮球首页。比赛详情需要从赛程列表中选择进入，我会把上下文带到训练管家。'
    }

    return '已打开篮球首页，并准备读取今日比赛摘要。'
  }

  if (routePath === AI_PAGE_ROUTES.reid) {
    if (attachmentCount > 0) {
      return `已打开图片检索页，并带入 ${attachmentCount} 张图片开始识别。`
    }

    return '已打开图片检索页。你可以上传图片开始球员检索。'
  }

  if (routePath === AI_PAGE_ROUTES.pose) {
    if (attachmentCount > 0) {
      return `已打开姿态分析工作台，并带入 ${attachmentCount} 张图片开始动作分析。`
    }

    return '已打开姿态分析工作台。你可以上传动作截图或视频，再开始姿态分析。'
  }

  if (routePath === AI_PAGE_ROUTES.avatar) {
    return attachmentCount > 0
      ? `已打开 AI 头像工作台，并带入 ${attachmentCount} 张图片开始生成。`
      : '已打开 AI 头像工作台。你可以上传照片生成篮球头像。'
  }

  if (routePath === AI_PAGE_ROUTES.scout) {
    return attachmentCount > 0
      ? `已打开 AI 球探对标，并带入 ${attachmentCount} 张图片开始分析。`
      : '已打开 AI 球探对标。你可以上传样本生成球探报告。'
  }

  if (routePath === AI_PAGE_ROUTES.poseTraining || routePath === AI_PAGE_ROUTES.poseTrainingReview) {
    return '已打开互动训练入口。摄像头授权和正式开始由你确认。'
  }

  return action.summary || '已打开目标页面'
}

export const buildLobsterActionReceipt = (
  action: MobileAgentAction,
  result: MobileAgentExecutionResult
) => {
  if (!isSuccessfulResult(result)) {
    return result.message
  }

  if (action.kind === 'navigate') {
    return buildNavigateReceipt(action)
  }

  return result.resultSummary || result.snapshotSummary || result.message
}

export const buildLobsterTraceReceipt = (trace: MobileAgentTraceItem[]) => {
  if (hasBlockingTraceResult(trace)) {
    const latestIssue = [...trace].reverse().find((item) =>
      item.result.status === 'failed' ||
      item.result.status === 'blocked' ||
      item.result.status === 'confirming'
    )
    return latestIssue?.result.message || '本次操作未完成'
  }

  const successfulSummary = [...trace].reverse().find((item) =>
    item.action.kind === 'read_result_summary' && isSuccessfulResult(item.result)
  )
  if (successfulSummary) {
    return buildLobsterActionReceipt(successfulSummary.action, successfulSummary.result)
  }

  const successfulCompletion = [...trace].reverse().find((item) =>
    item.action.kind === 'complete_task' && isSuccessfulResult(item.result)
  )
  if (successfulCompletion) {
    return buildLobsterActionReceipt(successfulCompletion.action, successfulCompletion.result)
  }

  const successfulNavigate = [...trace].reverse().find((item) =>
    item.action.kind === 'navigate' && isSuccessfulResult(item.result)
  )
  if (successfulNavigate) {
    return buildLobsterActionReceipt(successfulNavigate.action, successfulNavigate.result)
  }

  const latestSuccess = [...trace].reverse().find((item) => isSuccessfulResult(item.result))
  return latestSuccess ? buildLobsterActionReceipt(latestSuccess.action, latestSuccess.result) : ''
}

export const isLobsterTraceBlocked = hasBlockingTraceResult
