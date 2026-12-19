import type { ReidMatchItem, ReidResultPayload, ReidTask } from '../../api/ai/reid.js'
import type { ScoutReport, ScoutStarMatch } from '../../api/ai/scout.js'
import { formatDateTime } from '../format.js'
import { resolveAiMediaUrl } from './media.js'

export interface NormalizedReidMatchItem {
  key: string
  rankLabel: string
  playerId: string
  playerName: string
  imgId: string
  similarityValue: number | null
  similarityText: string
  imageUrl: string
}

export interface NormalizedReidTask {
  taskId: string
  status: string
  statusLabel: string
  queryImgUrl: string
  topKText: string
  matchedPlayerId: string
  costText: string
  errorMessage: string
  displayTime: string
  resultCountText: string
  results: NormalizedReidMatchItem[]
}

export interface NormalizedScoutReport {
  reportId: string
  status: string
  statusLabel: string
  imageUrl: string
  bodyScore: string
  techScore: string
  styleScore: string
  courtScore: string
  finalScore: string
  profileLine: string
  styleTags: string[]
  abilityTags: string[]
  llmEvaluation: string
  llmModel: string
  reportUrl: string
  costText: string
  errorMessage: string
  displayTime: string
  topStars: Array<{
    key: string
    rankLabel: string
    starName: string
    metaLine: string
    similarityText: string
    avatarUrl: string
  }>
}

const reidStatusLabelMap: Record<string, string> = {
  '0': '检索中',
  '1': '已完成',
  '2': '检索失败'
}

const scoutStatusLabelMap: Record<string, string> = {
  '0': '分析中',
  '1': '已完成',
  '2': '分析失败'
}

const bodyTypeLabelMap: Record<string, string> = {
  athletic: '运动型',
  balanced: '均衡型',
  power: '力量型',
  slim: '灵活型'
}

const formatScore = (value?: number | string) => {
  if (value === null || value === undefined || value === '') {
    return '--'
  }

  return String(value)
}

const formatScoutMeasure = (label: string, value?: number | string) => {
  const formatted = formatScore(value)
  return formatted === '--' ? `${label}待识别` : `${label} ${formatted} cm`
}

const parseJson = <T>(value: string | undefined, fallback: T): T => {
  if (!value) {
    return fallback
  }

  try {
    return JSON.parse(value) as T
  } catch {
    return fallback
  }
}

const normalizeStringList = (value: string | undefined) => {
  const parsed = parseJson<unknown>(value, [])
  if (!Array.isArray(parsed)) {
    return []
  }

  return parsed.map((item) => String(item)).filter((item) => item.length > 0)
}

const normalizeReidMatchItem = (item: ReidMatchItem, index: number): NormalizedReidMatchItem => {
  const similarity = typeof item.score === 'number' ? item.score : item.similarity
  const resolvedImgId = item.imgId || item.img_id || ''
  const imageSource =
    item.imgUrl ||
    item.img_url ||
    item.imageUrl ||
    item.image_url ||
    (item.filename ? `/reid-gallery/${item.filename}` : '')

  return {
    key: `${item.playerId || resolvedImgId || 'result'}-${index}`,
    rankLabel: `TOP ${index + 1}`,
    playerId: String(item.playerId ?? ''),
    playerName: item.playerName || '未知球员',
    imgId: resolvedImgId,
    similarityValue: typeof similarity === 'number' ? similarity : null,
    similarityText: typeof similarity === 'number' ? `${(similarity * 100).toFixed(1)}%` : '--',
    imageUrl: resolveAiMediaUrl(imageSource)
  }
}

const parseReidResultPayload = (resultJson?: string): ReidResultPayload => {
  const payload = parseJson<ReidResultPayload>(resultJson, {})
  return {
    results: Array.isArray(payload.results) ? payload.results : [],
    costMs: payload.costMs,
    cost_ms: payload.cost_ms,
    mock: payload.mock
  }
}

const normalizeScoutStar = (item: ScoutStarMatch, index: number) => {
  const similarityValue = Number(item.overallSimilarity ?? '')
  const starName = item.starNameZh || item.starName || '未知球星'
  const metaParts = [item.position, item.team].filter((part) => Boolean(part))

  return {
    key: `${starName}-${index}`,
    rankLabel: `TOP ${item.rank || index + 1}`,
    starName,
    metaLine: metaParts.join(' / ') || '暂无位置与球队信息',
    similarityText: Number.isFinite(similarityValue) ? `${(similarityValue * 100).toFixed(1)}%` : '--',
    avatarUrl: resolveAiMediaUrl(item.avatarUrl)
  }
}

export const normalizeReidTask = (task?: ReidTask): NormalizedReidTask => {
  const resultPayload = parseReidResultPayload(task?.resultJson)
  const results = (resultPayload.results || []).map(normalizeReidMatchItem)
  const costMs = task?.costMs ?? resultPayload.costMs ?? resultPayload.cost_ms

  return {
    taskId: String(task?.taskId ?? ''),
    status: task?.status || '0',
    statusLabel: reidStatusLabelMap[task?.status || '0'] || '未知状态',
    queryImgUrl: resolveAiMediaUrl(task?.queryImgUrl),
    topKText: formatScore(task?.topK),
    matchedPlayerId: String(task?.matchedPlayerId ?? results[0]?.playerId ?? ''),
    costText: typeof costMs === 'number' ? `${costMs} ms` : '--',
    errorMessage: task?.errorMsg || '',
    displayTime: formatDateTime(task?.createTime),
    resultCountText: String(results.length),
    results
  }
}

export const normalizeScoutReport = (report?: ScoutReport): NormalizedScoutReport => {
  const topStars = parseJson<ScoutStarMatch[]>(report?.topStarsJson, []).map(normalizeScoutStar)
  const bodyType = report?.bodyType || ''
  const bodyLabel = bodyTypeLabelMap[bodyType] || (bodyType ? bodyType : '体型待识别')

  return {
    reportId: String(report?.reportId ?? ''),
    status: report?.status || '0',
    statusLabel: scoutStatusLabelMap[report?.status || '0'] || '未知状态',
    imageUrl: resolveAiMediaUrl(report?.imageUrl),
    bodyScore: formatScore(report?.bodyScore),
    techScore: formatScore(report?.techScore),
    styleScore: formatScore(report?.styleScore),
    courtScore: formatScore(report?.courtScore),
    finalScore: formatScore(report?.finalScore),
    profileLine: `${bodyLabel} / ${formatScoutMeasure('身高', report?.estHeightCm)} / ${formatScoutMeasure('臂展', report?.estWingspanCm)}`,
    styleTags: normalizeStringList(report?.styleTags),
    abilityTags: normalizeStringList(report?.abilityTags),
    llmEvaluation: report?.llmEvaluation || '',
    llmModel: report?.llmModel || '未返回模型信息',
    reportUrl: report?.reportUrl || '',
    costText: report?.costMs ? `${report.costMs} ms` : '--',
    errorMessage: report?.errorMsg || '',
    displayTime: formatDateTime(report?.createTime),
    topStars
  }
}
