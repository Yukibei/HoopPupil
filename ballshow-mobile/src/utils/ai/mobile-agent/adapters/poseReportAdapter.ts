import { getPoseReportCache } from '../../pose-report-cache.js'
import {
  normalizeEnhancedPoseAnalysis,
  normalizePoseMatchResult
} from '../../pose.js'
import { AI_PAGE_ROUTES } from '../../../pageRoutes.js'
import type { MobileAgentAction, MobileAgentExecutionResult } from '../actionTypes.js'
import type { MobileAgentSnapshot, MobilePageResult } from '../observer/mobilePageSnapshotTypes.js'
import type { MobilePageAgentAdapter } from '../registry/mobilePageAdapterTypes.js'

const POSE_REPORT_TARGETS = [
  {
    targetKey: 'latest-report',
    label: '最近姿态报告',
    kind: 'result' as const,
    enabled: true,
    visible: true,
    hint: '读取当前缓存或页面上的姿态报告摘要'
  },
  {
    targetKey: 'training-suggestion',
    label: '训练建议',
    kind: 'section' as const,
    enabled: true,
    visible: true,
    hint: '定位到本轮报告的训练建议'
  },
  {
    targetKey: 'issue-summary',
    label: '动作问题',
    kind: 'section' as const,
    enabled: true,
    visible: true,
    hint: '定位到阶段偏差和风险提示'
  }
]

const hasReportCache = () => {
  const cache = getPoseReportCache()
  return Boolean(cache.analysis || cache.videoAnalysis || cache.match || cache.analysisTaskId || cache.videoTaskId || cache.matchTaskId)
}

const buildPoseReportResult = (): MobilePageResult => {
  const cache = getPoseReportCache()
  const analysis = normalizeEnhancedPoseAnalysis(cache.mediaType === 'video' ? cache.videoAnalysis : cache.analysis)
  const match = normalizePoseMatchResult(cache.match)
  const topMatch = match.topMatches[0]
  const stageLead = analysis.stages[0]
  const diagnosisLead = analysis.diagnoses[0]
  const leadAdvice = analysis.coachTips[0] || analysis.llmAdvice || stageLead?.suggestion || ''
  const actionLabel = analysis.actionLabel || match.actionLabel || '当前动作'
  const scoreText = analysis.finalScore !== '--' ? `综合评分 ${analysis.finalScore}` : '暂无综合评分'
  const templateText = topMatch?.starName ? `主参考模板 ${topMatch.starName}` : '暂无稳定主参考模板'
  const issueText = stageLead
    ? `主要问题集中在${stageLead.title}，${stageLead.deviation}`
    : diagnosisLead
      ? `${diagnosisLead.title}存在${diagnosisLead.riskLabel}提示`
      : '暂未读取到明确阶段偏差'
  const adviceText = leadAdvice || diagnosisLead?.suggestion || '建议先完成一次姿态分析或重新同步报告。'

  return {
    resultKey: 'latest-pose-report',
    title: '最近姿态报告',
    summary: `${actionLabel}：${scoreText}，${templateText}。${issueText}。建议：${adviceText}`,
    detail: [
      analysis.videoSummary?.durationText ? `视频时长：${analysis.videoSummary.durationText}` : '',
      analysis.costText !== '--' ? `分析耗时：${analysis.costText}` : '',
      match.costText !== '--' ? `匹配耗时：${match.costText}` : ''
    ].filter(Boolean).join('；'),
    updatedAt: cache.updatedAt || undefined
  }
}

const createPoseReportSnapshot = (): MobileAgentSnapshot => {
  const hasReport = hasReportCache()
  const result = hasReport ? buildPoseReportResult() : undefined

  return {
    route: AI_PAGE_ROUTES.poseReport,
    pageKey: 'pose-report',
    title: 'AI 姿态报告',
    ready: true,
    summary: hasReport
      ? '可读取最近一次姿态报告摘要、动作问题和训练建议。'
      : '当前没有可读取的姿态报告，用户需要先完成姿态分析或模板匹配。',
    capabilities: [
      {
        key: 'read-latest-pose-report',
        label: '读取最近姿态报告',
        description: '读取最近一次姿态报告的评分、主问题和训练建议。',
        actionKinds: ['read_result_summary'],
        riskLevel: 'low'
      },
      {
        key: 'focus-training-suggestion',
        label: '定位训练建议',
        description: '定位到报告中的训练建议区域。',
        actionKinds: ['focus_section'],
        riskLevel: 'low'
      }
    ],
    targets: POSE_REPORT_TARGETS,
    result
  }
}

const ok = (
  action: MobileAgentAction,
  message: string,
  resultSummary?: string
): MobileAgentExecutionResult => ({
  actionId: action.actionId,
  status: 'ok',
  message,
  resultSummary,
  snapshotSummary: createPoseReportSnapshot().summary
})

export const poseReportAdapter: MobilePageAgentAdapter = {
  pageKey: 'pose-report',
  routes: [AI_PAGE_ROUTES.poseReport],
  observe: createPoseReportSnapshot,
  execute: async (action) => {
    if (action.kind === 'read_result_summary') {
      const snapshot = createPoseReportSnapshot()
      return ok(
        action,
        snapshot.result ? '已读取姿态报告摘要' : '当前还没有可读取的姿态报告',
        snapshot.result?.summary || snapshot.summary
      )
    }

    if (action.kind === 'focus_section') {
      return ok(action, '已定位到姿态报告相关区域')
    }

    return {
      actionId: action.actionId,
      status: 'blocked',
      message: '姿态报告页暂不支持这个自动动作'
    }
  }
}
