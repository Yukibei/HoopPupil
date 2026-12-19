const jointLabelMap = {
  left_ankle: '左脚踝',
  right_ankle: '右脚踝',
  left_knee: '左膝',
  right_knee: '右膝',
  left_hip: '左髋',
  right_hip: '右髋',
  left_shoulder: '左肩',
  right_shoulder: '右肩',
  left_elbow: '左肘',
  right_elbow: '右肘',
  left_wrist: '左腕',
  right_wrist: '右腕'
}

export const shootingTemplateOptions = [
  { value: 'standard_jump_shot', label: '标准跳投' },
  { value: 'standard_free_throw', label: '标准罚球' },
  { value: 'standard_three_pointer', label: '标准三分' }
]

export function pickResultField(source, ...keys) {
  for (const key of keys) {
    const value = source?.[key]
    if (value !== undefined && value !== null) return value
  }
  return undefined
}

export function normalizeShootingAnalyzeResult(source = {}, fallbackTemplateName = 'standard_jump_shot') {
  return {
    template_name: pickResultField(source, 'template_name', 'templateName') ?? fallbackTemplateName,
    overall_similarity: pickResultField(source, 'overall_similarity', 'overallSimilarity'),
    joint_similarities: pickResultField(source, 'joint_similarities', 'jointSimilarities') || {},
    joint_deviations: pickResultField(source, 'joint_deviations', 'jointDeviations') || {},
    key_frames: pickResultField(source, 'key_frames', 'keyFrames') || [],
    feedback: pickResultField(source, 'feedback') || []
  }
}

export function normalizeDynamicsResult(source = {}) {
  const dynamics = source?.dynamics || {}
  const velocity = source?.velocity || {}
  return {
    dynamics: {
      ...dynamics,
      joint_angles: pickResultField(dynamics, 'joint_angles', 'jointAngles') || {},
      timestamps: pickResultField(dynamics, 'timestamps') || []
    },
    velocity: {
      ...velocity,
      peak_velocity_value: pickResultField(velocity, 'peak_velocity_value', 'peakVelocityValue'),
      peak_acceleration_value: pickResultField(velocity, 'peak_acceleration_value', 'peakAccelerationValue')
    }
  }
}

export function normalizeShootingProfileResult(source = {}) {
  return {
    avg_similarity: pickResultField(source, 'avg_similarity', 'avgSimilarity'),
    consistency_score: pickResultField(source, 'consistency_score', 'consistencyScore'),
    strongest_joint: pickResultField(source, 'strongest_joint', 'strongestJoint'),
    weakest_joint: pickResultField(source, 'weakest_joint', 'weakestJoint'),
    suggestions: pickResultField(source, 'suggestions') || []
  }
}

export function buildCurvePath(values = [], sampleSize = 1) {
  const safeValues = Array.isArray(values) ? values.map((value) => Number(value || 0)) : []
  const maxValue = Math.max(...safeValues, 1)
  const minValue = Math.min(...safeValues, 0)
  const range = Math.max(1, maxValue - minValue)
  return safeValues.map((value, index) => {
    const x = 18 + (340 * index / Math.max(1, sampleSize - 1))
    const y = 164 - (((value - minValue) / range) * 112 + 8)
    return `${index === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`
  }).join(' ')
}

export function formatMetric(value, suffix = '') {
  const numeric = Number(value || 0)
  return numeric > 0 ? `${numeric.toFixed(2)}${suffix}` : '--'
}

export function formatJointLabel(name = '') {
  return jointLabelMap[name] || name.replaceAll('_', ' ').replace(/\b\w/g, (char) => char.toUpperCase())
}

export function buildDtwTableRows(result) {
  const similarities = result?.joint_similarities || {}
  const deviations = result?.joint_deviations || {}
  const keys = Array.from(new Set([...Object.keys(similarities), ...Object.keys(deviations)]))
  return keys.map((name) => {
    const score = Number(similarities[name] || 0)
    const deviation = Number(deviations[name] || 0)
    const tone = score >= 85 ? 'is-strong' : score >= 70 ? 'is-balanced' : 'is-alert'
    const status = score >= 85 ? '稳定' : score >= 70 ? '可优化' : '待强化'
    return {
      name,
      label: formatJointLabel(name),
      percentage: Math.max(0, Math.min(100, Math.round(score))),
      scoreText: `${score.toFixed(1)}%`,
      deviationText: deviation > 0 ? `${deviation.toFixed(1)}°` : '--',
      status,
      tone
    }
  })
}
