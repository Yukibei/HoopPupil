import { buildPageUrl } from '../../../../utils/auth.js'
import { AI_PAGE_ROUTES } from '../../../../utils/pageRoutes.js'
import type { NormalizedScoutReport } from '../../../../utils/ai/insights.js'

interface ReportMetricItem {
  label: string
  value: string
  hint?: string
}

export interface ScoutReportModel {
  heroTitle: string
  heroDescription: string
  taskLine: string
  shareLine: string
  finalScore: string
  heroMetrics: ReportMetricItem[]
  summaryCards: ReportMetricItem[]
  primaryTags: string[]
  secondaryTags: string[]
  topStars: NormalizedScoutReport['topStars']
  imageUrl: string
  profileLine: string
  llmEvaluation: string
  llmModel: string
  reportUrl: string
}

const createTaskLine = (report: Partial<NormalizedScoutReport>) =>
  [
    report.reportId ? `报告 #${report.reportId}` : '',
    report.statusLabel || '',
    report.displayTime || '',
    report.costText || ''
  ]
    .filter(Boolean)
    .join(' / ') || '当前还没有可展示的球探报告'

export const buildScoutReportUrl = (reportId?: number | string) =>
  buildPageUrl(AI_PAGE_ROUTES.scoutReport, {
    reportId
  })

export const buildScoutReportModel = (report: Partial<NormalizedScoutReport> = {}): ScoutReportModel => ({
  heroTitle: report.reportId ? `AI 球探报告 #${report.reportId}` : 'AI 球探报告',
  heroDescription:
    '把身体条件、技术动作、球风表达和比赛感觉整理成一份更适合移动端回看的球探档案。',
  taskLine: createTaskLine(report),
  shareLine: buildScoutReportUrl(report.reportId),
  finalScore: report.finalScore || '--',
  heroMetrics: [
    { label: '综合评级', value: report.finalScore || '--', hint: '本次样本总评' },
    { label: '风格标签', value: String(report.styleTags?.length || 0), hint: '识别到的球风关键词' },
    { label: '参考球星', value: String(report.topStars?.length || 0), hint: '可用于对标的模板' }
  ],
  summaryCards: [
    { label: '身体条件', value: report.bodyScore || '--' },
    { label: '技术动作', value: report.techScore || '--' },
    { label: '球风表达', value: report.styleScore || '--' },
    { label: '比赛感觉', value: report.courtScore || '--' },
    { label: '综合评级', value: report.finalScore || '--' }
  ],
  primaryTags: report.styleTags || [],
  secondaryTags: report.abilityTags || [],
  topStars: report.topStars || [],
  imageUrl: report.imageUrl || '',
  profileLine: report.profileLine || '暂未生成球员画像',
  llmEvaluation: report.llmEvaluation || '当前还没有可展示的球探分析内容。',
  llmModel: report.llmModel || '未返回模型信息',
  reportUrl: report.reportUrl || ''
})
