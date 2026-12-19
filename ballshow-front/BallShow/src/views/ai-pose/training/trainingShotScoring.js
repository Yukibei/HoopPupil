/**
 * 投篮模式差异化评分
 *
 * spot_shooting: 命中率 40% + 区域完成度 30% + 热区覆盖 30%
 * free_throw:    命中率 40% + 连续命中 30% + 出手一致性 30%
 *
 * 每项指标归一化到 0-100，加权求和后作为最终评分。
 * 原始 combo 分值仍保留用于 combo 显示，但最终 score 由新公式覆盖。
 */

// ── 区域配置 ────────────────────────────────────────────────

const ALL_ZONES = ['restricted', 'paint', 'mid_range', 'three_point', 'corner_three']

const ZONE_WEIGHTS = {
  restricted: 0.12,
  paint: 0.18,
  mid_range: 0.25,
  three_point: 0.28,
  corner_three: 0.17,
}

// ── spot_shooting 评分 ──────────────────────────────────────

/**
 * 计算定点投篮最终评分
 *
 * @param {Object} params
 * @param {number} params.shotsMade - 命中数
 * @param {number} params.shotsTotal - 总投篮数
 * @param {Array}  params.courtShots - 每球明细 [{ make, zone, ... }]
 * @param {number} params.maxCombo - 最高连击（保留展示用）
 * @returns {{ score: number, breakdown: Object }}
 */
export function calcSpotShootingScore({ shotsMade, shotsTotal, courtShots = [], maxCombo = 0 }) {
  const shots = Array.isArray(courtShots) ? courtShots : []

  if (shotsTotal <= 0) {
    return { score: 0, breakdown: { hitRate: 0, zoneCompletion: 0, heatmapCoverage: 0, zonesAttempted: 0, zonesMade: 0 } }
  }
  // 1. 命中率得分 (0-100)
  const hitRate = shotsTotal > 0 ? shotsMade / shotsTotal : 0
  const hitRateScore = Math.round(hitRate * 100)

  // 2. 区域完成度：覆盖了多少个不同区域且命中 (0-100)
  const zoneMadeSet = new Set()
  const zoneAttemptSet = new Set()
  for (const shot of shots) {
    if (shot.zone) {
      zoneAttemptSet.add(shot.zone)
      if (shot.make) zoneMadeSet.add(shot.zone)
    }
  }
  // 加权：不同区域权重不同
  let zoneCompletionScore = 0
  let totalWeight = 0
  for (const zone of ALL_ZONES) {
    const w = ZONE_WEIGHTS[zone] || 0.2
    totalWeight += w
    if (zoneMadeSet.has(zone)) {
      zoneCompletionScore += w * 100
    } else if (zoneAttemptSet.has(zone)) {
      zoneCompletionScore += w * 30 // 尝试过但没命中也有少量分
    }
  }
  zoneCompletionScore = totalWeight > 0 ? Math.round(zoneCompletionScore / totalWeight) : 0

  // 3. 热区覆盖：在各区域都有出手 (0-100)
  const coverageRatio = zoneAttemptSet.size / ALL_ZONES.length
  // 加上各区域命中率的均匀性（方差越小越好）
  const zoneHitRates = []
  for (const zone of ALL_ZONES) {
    const zoneShots = shots.filter((s) => s.zone === zone)
    if (zoneShots.length > 0) {
      zoneHitRates.push(zoneShots.filter((s) => s.make).length / zoneShots.length)
    }
  }
  let uniformityScore = 50 // 默认
  if (zoneHitRates.length >= 2) {
    const mean = zoneHitRates.reduce((a, b) => a + b, 0) / zoneHitRates.length
    const variance = zoneHitRates.reduce((sum, v) => sum + (v - mean) ** 2, 0) / zoneHitRates.length
    // 方差越小越好，variance=0 → 100, variance=0.25 → 0
    uniformityScore = Math.round(Math.max(0, (1 - variance / 0.25)) * 100)
  }
  const heatmapCoverageScore = Math.round(coverageRatio * 50 + uniformityScore * 0.5)

  // 加权求和
  const finalScore = Math.round(
    hitRateScore * 0.4 +
    zoneCompletionScore * 0.3 +
    heatmapCoverageScore * 0.3,
  )

  return {
    score: finalScore,
    breakdown: {
      hitRate: hitRateScore,
      zoneCompletion: zoneCompletionScore,
      heatmapCoverage: heatmapCoverageScore,
      zonesAttempted: zoneAttemptSet.size,
      zonesMade: zoneMadeSet.size,
    },
  }
}

// ── free_throw 评分 ──────────────────────────────────────────

/**
 * 计算罚球最终评分
 *
 * @param {Object} params
 * @param {number} params.shotsMade - 命中数
 * @param {number} params.shotsTotal - 总投篮数
 * @param {Array}  params.courtShots - 每球明细 [{ make, arcHeight, releasePointX, releasePointY, ... }]
 * @param {number} params.maxCombo - 最高连续命中
 * @returns {{ score: number, breakdown: Object }}
 */
export function calcFreeThrowScore({ shotsMade, shotsTotal, courtShots = [], maxCombo = 0 }) {
  const shots = Array.isArray(courtShots) ? courtShots : []

  if (shotsTotal <= 0) {
    return { score: 0, breakdown: { hitRate: 0, streak: 0, consistency: 0, longestStreak: 0 } }
  }
  // 1. 命中率得分 (0-100)
  const hitRate = shotsTotal > 0 ? shotsMade / shotsTotal : 0
  const hitRateScore = Math.round(hitRate * 100)

  // 2. 连续命中稳定性 (0-100)
  // 计算最长连续命中
  let longestStreak = 0
  let currentStreak = 0
  for (const shot of shots) {
    if (shot.make) {
      currentStreak++
      longestStreak = Math.max(longestStreak, currentStreak)
    } else {
      currentStreak = 0
    }
  }
  // 连续命中越多越好，10球全中=100
  const streakScore = shotsTotal > 0
    ? Math.round(Math.min(1, longestStreak / Math.max(shotsTotal, 1)) * 100)
    : 0

  // 3. 出手一致性 (0-100)
  // 基于弧线高度和出手点的方差
  const arcHeights = shots
    .map((s) => Number(s.arcHeight || 0))
    .filter((v) => v > 0)
  const releaseYs = shots
    .map((s) => Number(s.releasePointY || 0))
    .filter((v) => v > 0)

  let consistencyScore = 50 // 默认中等
  if (arcHeights.length >= 3) {
    const arcMean = arcHeights.reduce((a, b) => a + b, 0) / arcHeights.length
    const arcVariance = arcHeights.reduce((s, v) => s + (v - arcMean) ** 2, 0) / arcHeights.length
    const arcCV = arcMean > 0 ? Math.sqrt(arcVariance) / arcMean : 1
    // CV(变异系数) 越小越一致，CV=0 → 100, CV>=0.5 → 0
    const arcConsistency = Math.round(Math.max(0, (1 - arcCV / 0.5)) * 100)

    let releaseConsistency = 50
    if (releaseYs.length >= 3) {
      const relMean = releaseYs.reduce((a, b) => a + b, 0) / releaseYs.length
      const relVariance = releaseYs.reduce((s, v) => s + (v - relMean) ** 2, 0) / releaseYs.length
      const relCV = relMean > 0 ? Math.sqrt(relVariance) / relMean : 1
      releaseConsistency = Math.round(Math.max(0, (1 - relCV / 0.5)) * 100)
    }

    consistencyScore = Math.round(arcConsistency * 0.6 + releaseConsistency * 0.4)
  }

  // 加权求和
  const finalScore = Math.round(
    hitRateScore * 0.4 +
    streakScore * 0.3 +
    consistencyScore * 0.3,
  )

  return {
    score: finalScore,
    breakdown: {
      hitRate: hitRateScore,
      streak: streakScore,
      consistency: consistencyScore,
      longestStreak,
    },
  }
}
