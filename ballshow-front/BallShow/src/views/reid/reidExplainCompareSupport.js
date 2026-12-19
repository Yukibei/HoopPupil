const reidInsightsCopy = {
  title: '检索洞察',
  desc: '把任务记录、纠偏样本和可解释热区放在同一工作页，便于联调与验收。',
  tasksTab: '任务记录',
  feedbackTab: '纠偏样本',
  explainTab: '可解释性',
  compareTab: '热区对比',
  imageTasks: '图片任务',
  videoTasks: '视频任务',
  detailTasksTitle: '任务记录',
  detailFeedbackTitle: '纠偏样本',
  detailExplainTitle: 'Explain',
  detailCompareTitle: '可解释对照',
  detailTasksEyebrow: '明细视图',
  detailFeedbackEyebrow: '质量闭环',
  detailExplainEyebrow: '单图解释',
  detailCompareEyebrow: '可解释对照',
  detailTasksDesc: '图片与视频任务统一沉淀在一个工作页内，便于横向对照。',
  detailFeedbackDesc: '人工纠偏作为模型质量闭环的一部分展示，不再割裂成独立后台。',
  detailExplainDesc: '上传单张球员图片，展示原图、热区图和高关注区域，帮助你理解模型为何关注这些细节。',
  detailCompareDesc: '上传两张样本图，对比模型关注区域的重合、偏移与证据强度。'
}

const detailCopyMap = {
  tasks: { eyebrow: reidInsightsCopy.detailTasksEyebrow, title: reidInsightsCopy.detailTasksTitle, desc: reidInsightsCopy.detailTasksDesc },
  feedback: { eyebrow: reidInsightsCopy.detailFeedbackEyebrow, title: reidInsightsCopy.detailFeedbackTitle, desc: reidInsightsCopy.detailFeedbackDesc },
  explain: { eyebrow: reidInsightsCopy.detailExplainEyebrow, title: reidInsightsCopy.detailExplainTitle, desc: reidInsightsCopy.detailExplainDesc },
  compare: { eyebrow: reidInsightsCopy.detailCompareEyebrow, title: reidInsightsCopy.detailCompareTitle, desc: reidInsightsCopy.detailCompareDesc }
}

export { reidInsightsCopy }

export const reidInsightsTabOptions = [{ key: 'tasks', label: reidInsightsCopy.tasksTab }, { key: 'feedback', label: reidInsightsCopy.feedbackTab }, { key: 'explain', label: reidInsightsCopy.explainTab }, { key: 'compare', label: reidInsightsCopy.compareTab }]
export const reidInsightsTaskModes = [{ key: 'image', label: reidInsightsCopy.imageTasks }, { key: 'video', label: reidInsightsCopy.videoTasks }]

export function resolveReidInsightsRouteState(query = {}) {
  const activeTab = query.tab === 'feedback' || query.tab === 'compare' || query.tab === 'explain' ? query.tab : 'tasks'
  const taskMode = query.mode === 'video' ? 'video' : 'image'
  return { activeTab, taskMode }
}

export function getReidInsightsDetail(tab = 'tasks') {
  return detailCopyMap[tab] || detailCopyMap.tasks
}

export function formatReidInsightsNumber(value) {
  return new Intl.NumberFormat('zh-CN').format(Number(value || 0))
}

export function parseReidTaskResults(resultJson) {
  try {
    const parsed = typeof resultJson === 'string' ? JSON.parse(resultJson) : resultJson
    return parsed?.results || parsed?.topK || parsed?.Results || []
  } catch {
    return []
  }
}

function normalizeScore(value) {
  const numeric = Number(value)
  if (Number.isNaN(numeric)) return 0
  return Math.max(0, Math.min(1, numeric))
}

function normalizeRegion(item, index) {
  const label = item?.name || item?.label || `区域 ${index + 1}`
  const score = normalizeScore(item?.attention_score ?? item?.attentionScore)
  return { label, score, scoreText: `${Math.round(score * 100)}%` }
}

function normalizeExplainSide(source, title) {
  const topRegions = Array.isArray(source?.top_regions)
    ? source.top_regions
    : Array.isArray(source?.topRegions)
      ? source.topRegions
      : []

  return {
    title,
    sourceUrl: source?.source_url || source?.sourceUrl || '',
    heatmapUrl: source?.image_url || source?.imageUrl || '',
    method: source?.method || 'rollout',
    patchRows: source?.patch_rows ?? source?.patchRows ?? '--',
    patchCols: source?.patch_cols ?? source?.patchCols ?? '--',
    topRegions: topRegions.slice(0, 4).map(normalizeRegion)
  }
}

function getRegionNames(regions) {
  return regions.map((item) => item.label).filter(Boolean)
}

function normalizeNameList(list = []) {
  return Array.isArray(list) ? list.map((item) => `${item || ''}`.trim()).filter(Boolean) : []
}

function buildHighlightItem(label, value, tone = 'neutral') {
  return { label, value: value || '等待 compare 输出', tone }
}

function buildMetricItem(label, value, helper, tone = 'neutral') {
  return { label, value, helper, tone }
}

function formatPercent(value) {
  return `${Math.round(normalizeScore(value) * 100)}%`
}

function formatScore(value) {
  const numeric = Number(value)
  if (Number.isNaN(numeric)) return '--'
  return numeric.toFixed(2)
}

function resolveDiffRegions(rawDiff, leftRegions, rightRegions) {
  const sharedRegions = normalizeNameList(rawDiff?.shared_regions ?? rawDiff?.sharedRegions)
  const leftOnlyRegions = normalizeNameList(rawDiff?.left_only_regions ?? rawDiff?.leftOnlyRegions)
  const rightOnlyRegions = normalizeNameList(rawDiff?.right_only_regions ?? rawDiff?.rightOnlyRegions)
  if (sharedRegions.length || leftOnlyRegions.length || rightOnlyRegions.length) {
    return { sharedRegions, leftOnlyRegions, rightOnlyRegions }
  }
  return {
    sharedRegions: leftRegions.filter((name) => rightRegions.includes(name)),
    leftOnlyRegions: leftRegions.filter((name) => !rightRegions.includes(name)),
    rightOnlyRegions: rightRegions.filter((name) => !leftRegions.includes(name))
  }
}

function buildDiffState(rawDiff, left, right) {
  const leftRegions = getRegionNames(left.topRegions)
  const rightRegions = getRegionNames(right.topRegions)
  const { sharedRegions, leftOnlyRegions, rightOnlyRegions } = resolveDiffRegions(rawDiff, leftRegions, rightRegions)
  const metrics = rawDiff?.metrics || {}
  const overlapRatio = normalizeScore(
    metrics.overlap_ratio ?? metrics.overlapRatio ??
    (sharedRegions.length / Math.max(leftRegions.length, rightRegions.length, 1))
  )
  const attentionGap = normalizeScore(
    metrics.attention_gap ?? metrics.attentionGap ??
    Math.abs((left.topRegions[0]?.score || 0) - (right.topRegions[0]?.score || 0))
  )
  const evidenceScore = normalizeScore(
    metrics.evidence_score ?? metrics.evidenceScore ??
    ((overlapRatio + (1 - attentionGap)) / 2)
  )
  const supportsMatch = typeof rawDiff?.supports_match === 'boolean'
    ? rawDiff.supports_match
    : typeof rawDiff?.supportsMatch === 'boolean'
      ? rawDiff.supportsMatch
      : evidenceScore >= 0.55

  const focusShift = rawDiff?.focus_shift || rawDiff?.focusShift ||
    `左图更关注 ${leftOnlyRegions[0] || leftRegions[0] || '上半身'}，右图更关注 ${rightOnlyRegions[0] || rightRegions[0] || '号码区'}。`
  const summary = rawDiff?.summary ||
    `${focusShift}${supportsMatch ? ' 当前热区差异仍支持同人匹配判断。' : ' 当前热区差异提示需要谨慎复核。'}`

  return {
    summary,
    focusShift,
    supportsMatch,
    sharedRegions,
    leftOnlyRegions,
    rightOnlyRegions,
    highlights: [
      buildHighlightItem('共同关注', sharedRegions.join(' / ')),
      buildHighlightItem('左图偏重', leftOnlyRegions.join(' / ') || leftRegions[0], 'info'),
      buildHighlightItem('右图偏重', rightOnlyRegions.join(' / ') || rightRegions[0], 'warning')
    ],
    metrics: [
      buildMetricItem('关注重叠', formatPercent(overlapRatio), '共同关注区域占比', supportsMatch ? 'positive' : 'warning'),
      buildMetricItem('证据强度', formatPercent(evidenceScore), '热区差异是否支持最终判断', supportsMatch ? 'positive' : 'neutral'),
      buildMetricItem('注意力差值', formatScore(attentionGap), '左右主热区得分差距', 'neutral')
    ]
  }
}

function createExplainCompareState(status, left, right, diff) {
  return {
    status,
    summary: diff.summary,
    left,
    right,
    diff,
    highlights: diff.highlights,
    metrics: diff.metrics
  }
}

export function createEmptyExplainCompareState() {
  const left = normalizeExplainSide({}, '左侧样本')
  const right = normalizeExplainSide({}, '右侧样本')
  const diff = {
    summary: '上传两张球员图片后，这里会展示模型关注区域的差异摘要。',
    focusShift: '等待 compare 输出',
    supportsMatch: false,
    sharedRegions: [],
    leftOnlyRegions: [],
    rightOnlyRegions: [],
    highlights: [buildHighlightItem('共同关注', ''), buildHighlightItem('左图偏重', '', 'info'), buildHighlightItem('右图偏重', '', 'warning')],
    metrics: [buildMetricItem('关注重叠', '--', '共同关注区域占比'), buildMetricItem('证据强度', '--', '热区差异是否支持最终判断'), buildMetricItem('注意力差值', '--', '左右主热区得分差距')]
  }
  return createExplainCompareState('idle', left, right, diff)
}

export function createLoadingExplainCompareState(previousState = createEmptyExplainCompareState()) {
  const left = previousState.left || normalizeExplainSide({}, '左侧样本')
  const right = previousState.right || normalizeExplainSide({}, '右侧样本')
  const diff = {
    ...(previousState.diff || {}),
    summary: '对比中，正在等待 compare 返回左右热区与 diff 摘要。',
    focusShift: '对比中',
    supportsMatch: false,
    highlights: previousState.highlights || createEmptyExplainCompareState().highlights,
    metrics: previousState.metrics || createEmptyExplainCompareState().metrics
  }
  return createExplainCompareState('loading', left, right, diff)
}

export function createErrorExplainCompareState(message, previousState = createEmptyExplainCompareState()) {
  const left = previousState.left || normalizeExplainSide({}, '左侧样本')
  const right = previousState.right || normalizeExplainSide({}, '右侧样本')
  const diff = {
    ...(previousState.diff || {}),
    summary: message || 'compare 接口暂不可用，请稍后联调。',
    focusShift: '本次 compare 未返回可用 diff。',
    supportsMatch: false,
    highlights: previousState.highlights || createEmptyExplainCompareState().highlights,
    metrics: previousState.metrics || createEmptyExplainCompareState().metrics
  }
  return createExplainCompareState('error', left, right, diff)
}

export function normalizeExplainCompareResponse(payload = {}, options = {}) {
  const left = normalizeExplainSide(payload.left || {}, '左侧样本')
  const right = normalizeExplainSide(payload.right || {}, '右侧样本')
  const diff = buildDiffState(payload.diff || {}, left, right)
  return createExplainCompareState(options.status || 'ready', left, right, diff)
}
