const UNAVAILABLE_REASON = '后端未返回该特征'

export const FROZEN_ADVANCED_FEATURE_CASES = [
  {
    key: 'simple-2',
    name: '简单2',
    tone: 'positive',
    role: '清晰正样本',
    expectation: '应体现中高曲率、向筐收束，落点允许居中或轻微偏移。'
  },
  {
    key: 'hard-2',
    name: '困难2',
    tone: 'warning',
    role: '近筐拥挤样本',
    expectation: '允许方向降级，但不能丢失“部分可用”的时序证据。'
  },
  {
    key: 'hard-4',
    name: '困难4',
    tone: 'critical',
    role: '强遮挡降级样本',
    expectation: '至少一个特征必须合理降级，且要明确说明遮挡或干扰原因。'
  },
  {
    key: 'counter-2',
    name: '反例2',
    tone: 'neutral',
    role: '清晰未中反例',
    expectation: '不能包装成稳定向筐收敛或终结良好的正样本。'
  },
  {
    key: 'v2-l01',
    name: 'V2-L01',
    tone: 'warning',
    role: '左偏正式样例',
    expectation: '用于验证终结段左偏样例，展示时按正式样例处理，但不要泛化为全部投篮场景。'
  },
  {
    key: 'v2-r01',
    name: 'V2-R01',
    tone: 'warning',
    role: '右偏正式样例',
    expectation: '用于验证终结段右偏样例，展示时按正式样例处理，但不要泛化为全部投篮场景。'
  }
]

export const REFERENCE_ADVANCED_FEATURE_CASES = [
  {
    key: 'v1-u01',
    name: 'V1-U01',
    tone: 'neutral',
    role: '参考样例',
    expectation: '只作为遮挡未中参考，不纳入当前正式验收与正式展示基线。'
  }
]

const CURVATURE_LABELS = {
  low: '低弯折',
  medium: '中等弯折',
  high: '高弯折',
  unknown: '待判断'
}

const TREND_LABELS = {
  approaching: '向筐收束',
  stable: '关系稳定',
  leaving: '离筐外送',
  mixed: '波动混合',
  unknown: '待判断'
}

const DIRECTION_LABELS = {
  center: '落点居中',
  left: '偏左',
  right: '偏右',
  short: '偏短',
  long: '偏长',
  left_short: '左短',
  left_long: '左长',
  right_short: '右短',
  right_long: '右长',
  unknown: '待判断'
}

function toNumber(value, fallback = 0) {
  const numeric = Number(value)
  return Number.isFinite(numeric) ? numeric : fallback
}

function clamp01(value) {
  return Math.max(0, Math.min(1, toNumber(value, 0)))
}

function pickFirst(source, keys, fallback = undefined) {
  for (const key of keys) {
    const value = source?.[key]
    if (value !== undefined && value !== null && value !== '') {
      return value
    }
  }
  return fallback
}

function createUnavailableFeature(summary) {
  return {
    available: false,
    confidence: 0,
    summary: summary || '当前样本暂未形成稳定高级特征。',
    reason: UNAVAILABLE_REASON
  }
}

function normalizeTrajectoryCurvature(raw) {
  const source = raw || {}
  if (!Object.keys(source).length) {
    return {
      ...createUnavailableFeature('轨迹弯折证据暂未建立。'),
      score: 0,
      level: 'unknown',
      levelLabel: CURVATURE_LABELS.unknown,
      samples: 0,
      peakFrameIndex: -1
    }
  }

  const available = Boolean(source.available)
  const level = available ? String(source.level || 'unknown') : 'unknown'
  return {
    available,
    confidence: available ? clamp01(source.confidence) : 0,
    score: available ? clamp01(source.score) : 0,
    level,
    levelLabel: CURVATURE_LABELS[level] || CURVATURE_LABELS.unknown,
    samples: available ? toNumber(source.samples, 0) : 0,
    peakFrameIndex: available ? toNumber(pickFirst(source, ['peakFrameIndex', 'peak_frame_index'], -1), -1) : -1,
    summary: String(source.summary || (available ? '轨迹弯折已建立。' : '轨迹弯折证据暂不可用。')),
    reason: available ? '' : String(source.reason || UNAVAILABLE_REASON)
  }
}

function normalizeRimDistanceSeries(raw) {
  const source = raw || {}
  if (!Object.keys(source).length) {
    return {
      ...createUnavailableFeature('球路与篮筐的时序距离暂未建立。'),
      trend: 'unknown',
      trendLabel: TREND_LABELS.unknown,
      minDistance: 0,
      approachRatio: 0,
      samples: []
    }
  }

  const available = Boolean(source.available)
  const trend = available ? String(source.trend || 'unknown') : 'unknown'
  const rawSamples = Array.isArray(source.samples) ? source.samples : []
  return {
    available,
    confidence: available ? clamp01(source.confidence) : 0,
    trend,
    trendLabel: TREND_LABELS[trend] || TREND_LABELS.unknown,
    minDistance: available ? clamp01(pickFirst(source, ['minDistance', 'min_distance'], 0)) : 0,
    approachRatio: available ? clamp01(pickFirst(source, ['approachRatio', 'approach_ratio'], 0)) : 0,
    samples: rawSamples.slice(0, 12).map((item, index) => ({
      frameIndex: toNumber(pickFirst(item, ['frameIndex', 'frame_index'], index), index),
      timestampSec: toNumber(pickFirst(item, ['timestampSec', 'timestamp_sec'], index * 0.12), index * 0.12),
      distance: clamp01(item?.distance),
      visible: Boolean(item?.visible)
    })),
    summary: String(source.summary || (available ? '球路与篮筐关系已建立。' : '球路与篮筐时序证据暂不可用。')),
    reason: available ? '' : String(source.reason || UNAVAILABLE_REASON)
  }
}

function normalizeLandingDirection(raw) {
  const source = raw || {}
  if (!Object.keys(source).length) {
    return {
      ...createUnavailableFeature('终结落点暂未形成稳定判断。'),
      direction: 'unknown',
      directionLabel: DIRECTION_LABELS.unknown,
      horizontalOffset: 0,
      verticalOffset: 0,
      zone: 'center'
    }
  }

  const available = Boolean(source.available)
  const direction = available ? String(source.direction || 'unknown') : 'unknown'
  return {
    available,
    confidence: available ? clamp01(source.confidence) : 0,
    direction,
    directionLabel: DIRECTION_LABELS[direction] || DIRECTION_LABELS.unknown,
    horizontalOffset: available ? toNumber(pickFirst(source, ['horizontalOffset', 'horizontal_offset'], 0), 0) : 0,
    verticalOffset: available ? toNumber(pickFirst(source, ['verticalOffset', 'vertical_offset'], 0), 0) : 0,
    zone: String(source.zone || 'center'),
    summary: String(source.summary || (available ? '落点方向已建立。' : '终结段落点证据暂不可用。')),
    reason: available ? '' : String(source.reason || UNAVAILABLE_REASON)
  }
}

export function findFrozenAdvancedFeatureCase(sourceName = '') {
  const raw = String(sourceName || '')
  if (!raw) return null
  return FROZEN_ADVANCED_FEATURE_CASES.find((item) => raw.includes(item.name)) || null
}

export function findReferenceAdvancedFeatureCase(sourceName = '') {
  const raw = String(sourceName || '')
  if (!raw) return null
  return REFERENCE_ADVANCED_FEATURE_CASES.find((item) => raw.includes(item.name)) || null
}

export function getAdvancedFeatureAvailabilityMeta(feature) {
  if (!feature?.available) {
    return { label: '参考性有限', tone: 'critical' }
  }
  if (feature.confidence >= 0.68) {
    return { label: '信号稳定', tone: 'positive' }
  }
  if (feature.confidence >= 0.4) {
    return { label: '低置信可参考', tone: 'warning' }
  }
  return { label: '仅作提示', tone: 'neutral' }
}

export function formatAdvancedFeaturePercent(value) {
  return `${Math.round(clamp01(value) * 100)}%`
}

export function normalizeAdvancedFeatures(raw, sourceName = '') {
  if (!raw || typeof raw !== 'object') return null

  const trajectoryCurvature = normalizeTrajectoryCurvature(
    pickFirst(raw, ['trajectoryCurvature', 'trajectory_curvature'], {})
  )
  const rimDistanceSeries = normalizeRimDistanceSeries(
    pickFirst(raw, ['rimDistanceSeries', 'rim_distance_series'], {})
  )
  const landingDirection = normalizeLandingDirection(
    pickFirst(raw, ['landingDirection', 'landing_direction'], {})
  )

  const features = [trajectoryCurvature, rimDistanceSeries, landingDirection]
  return {
    sampleCase: findFrozenAdvancedFeatureCase(
      sourceName ||
      pickFirst(raw, ['sampleName', 'sample_name', 'sourceFileName', 'source_file_name'], '')
    ),
    referenceCase: findReferenceAdvancedFeatureCase(
      sourceName ||
      pickFirst(raw, ['sampleName', 'sample_name', 'sourceFileName', 'source_file_name'], '')
    ),
    availableCount: features.filter((item) => item.available).length,
    trajectoryCurvature,
    rimDistanceSeries,
    landingDirection
  }
}

export function buildAdvancedFeatureCards(advancedFeatures) {
  if (!advancedFeatures) return []

  return [
    {
      key: 'trajectory',
      title: '轨迹弯折',
      subtitle: '更像完整终结还是平直外送',
      feature: advancedFeatures.trajectoryCurvature,
      metrics: [
        { label: '弯折等级', value: advancedFeatures.trajectoryCurvature.levelLabel },
        { label: '置信度', value: formatAdvancedFeaturePercent(advancedFeatures.trajectoryCurvature.confidence) },
        { label: '采样点', value: String(advancedFeatures.trajectoryCurvature.samples || 0) },
        { label: '峰值帧', value: advancedFeatures.trajectoryCurvature.peakFrameIndex >= 0 ? `#${advancedFeatures.trajectoryCurvature.peakFrameIndex}` : '--' }
      ]
    },
    {
      key: 'rim',
      title: '向筐距离序列',
      subtitle: '球路是否真的在向筐收束',
      feature: advancedFeatures.rimDistanceSeries,
      metrics: [
        { label: '趋势', value: advancedFeatures.rimDistanceSeries.trendLabel },
        { label: '收束占比', value: formatAdvancedFeaturePercent(advancedFeatures.rimDistanceSeries.approachRatio) },
        { label: '最小距离', value: advancedFeatures.rimDistanceSeries.available ? advancedFeatures.rimDistanceSeries.minDistance.toFixed(2) : '--' },
        { label: '样本点', value: String(advancedFeatures.rimDistanceSeries.samples.length) }
      ]
    },
    {
      key: 'landing',
      title: '终结落点',
      subtitle: '落点是否居中或存在偏移',
      feature: advancedFeatures.landingDirection,
      metrics: [
        { label: '方向', value: advancedFeatures.landingDirection.directionLabel },
        { label: '横向偏移', value: advancedFeatures.landingDirection.available ? advancedFeatures.landingDirection.horizontalOffset.toFixed(2) : '--' },
        { label: '纵向偏移', value: advancedFeatures.landingDirection.available ? advancedFeatures.landingDirection.verticalOffset.toFixed(2) : '--' },
        { label: '区域', value: advancedFeatures.landingDirection.zone || '--' }
      ]
    }
  ]
}
