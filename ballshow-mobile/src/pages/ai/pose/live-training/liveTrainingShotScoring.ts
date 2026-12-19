const ALL_ZONES = ['restricted', 'paint', 'mid_range', 'three_point', 'corner_three'] as const

const ZONE_WEIGHTS: Record<string, number> = {
  restricted: 0.12,
  paint: 0.18,
  mid_range: 0.25,
  three_point: 0.28,
  corner_three: 0.17
}

export interface MobileCourtShot {
  make: boolean
  zone?: string | null
  arcHeight?: number | null
  releasePointY?: number | null
}

export interface MobileShotScoreBreakdown {
  hitRate?: number
  zoneCompletion?: number
  heatmapCoverage?: number
  zonesAttempted?: number
  zonesMade?: number
  streak?: number
  consistency?: number
  longestStreak?: number
}

const toNumber = (value: unknown) => Number(value || 0)

export const calcSpotShootingScore = (shots: MobileCourtShot[]) => {
  if (!shots.length) {
    return { score: 0, breakdown: { hitRate: 0, zoneCompletion: 0, heatmapCoverage: 0, zonesAttempted: 0, zonesMade: 0 } }
  }

  const shotsMade = shots.filter((item) => item.make).length
  const hitRateScore = Math.round((shotsMade / shots.length) * 100)
  const zoneMadeSet = new Set<string>()
  const zoneAttemptSet = new Set<string>()

  shots.forEach((shot) => {
    if (!shot.zone) {
      return
    }
    zoneAttemptSet.add(shot.zone)
    if (shot.make) {
      zoneMadeSet.add(shot.zone)
    }
  })

  let zoneCompletionScore = 0
  let totalWeight = 0
  ALL_ZONES.forEach((zone) => {
    const weight = ZONE_WEIGHTS[zone] || 0.2
    totalWeight += weight
    if (zoneMadeSet.has(zone)) {
      zoneCompletionScore += weight * 100
    } else if (zoneAttemptSet.has(zone)) {
      zoneCompletionScore += weight * 30
    }
  })
  zoneCompletionScore = totalWeight > 0 ? Math.round(zoneCompletionScore / totalWeight) : 0

  const zoneHitRates: number[] = []
  ALL_ZONES.forEach((zone) => {
    const zoneShots = shots.filter((item) => item.zone === zone)
    if (!zoneShots.length) {
      return
    }
    zoneHitRates.push(zoneShots.filter((item) => item.make).length / zoneShots.length)
  })

  let uniformityScore = 50
  if (zoneHitRates.length >= 2) {
    const mean = zoneHitRates.reduce((sum, item) => sum + item, 0) / zoneHitRates.length
    const variance = zoneHitRates.reduce((sum, item) => sum + (item - mean) ** 2, 0) / zoneHitRates.length
    uniformityScore = Math.round(Math.max(0, (1 - variance / 0.25)) * 100)
  }

  const coverageRatio = zoneAttemptSet.size / ALL_ZONES.length
  const heatmapCoverageScore = Math.round(coverageRatio * 50 + uniformityScore * 0.5)
  const finalScore = Math.round(hitRateScore * 0.4 + zoneCompletionScore * 0.3 + heatmapCoverageScore * 0.3)

  return {
    score: finalScore,
    breakdown: {
      hitRate: hitRateScore,
      zoneCompletion: zoneCompletionScore,
      heatmapCoverage: heatmapCoverageScore,
      zonesAttempted: zoneAttemptSet.size,
      zonesMade: zoneMadeSet.size
    }
  }
}

export const calcFreeThrowScore = (shots: MobileCourtShot[]) => {
  if (!shots.length) {
    return { score: 0, breakdown: { hitRate: 0, streak: 0, consistency: 0, longestStreak: 0 } }
  }

  const shotsMade = shots.filter((item) => item.make).length
  const hitRateScore = Math.round((shotsMade / shots.length) * 100)

  let longestStreak = 0
  let currentStreak = 0
  shots.forEach((shot) => {
    if (shot.make) {
      currentStreak += 1
      longestStreak = Math.max(longestStreak, currentStreak)
      return
    }
    currentStreak = 0
  })

  const streakScore = Math.round(Math.min(1, longestStreak / Math.max(shots.length, 1)) * 100)

  const arcHeights = shots.map((item) => toNumber(item.arcHeight)).filter((item) => item > 0)
  const releaseYs = shots.map((item) => toNumber(item.releasePointY)).filter((item) => item > 0)

  let consistencyScore = 50
  if (arcHeights.length >= 3) {
    const arcMean = arcHeights.reduce((sum, item) => sum + item, 0) / arcHeights.length
    const arcVariance = arcHeights.reduce((sum, item) => sum + (item - arcMean) ** 2, 0) / arcHeights.length
    const arcCV = arcMean > 0 ? Math.sqrt(arcVariance) / arcMean : 1
    const arcConsistency = Math.round(Math.max(0, (1 - arcCV / 0.5)) * 100)

    let releaseConsistency = 50
    if (releaseYs.length >= 3) {
      const releaseMean = releaseYs.reduce((sum, item) => sum + item, 0) / releaseYs.length
      const releaseVariance = releaseYs.reduce((sum, item) => sum + (item - releaseMean) ** 2, 0) / releaseYs.length
      const releaseCV = releaseMean > 0 ? Math.sqrt(releaseVariance) / releaseMean : 1
      releaseConsistency = Math.round(Math.max(0, (1 - releaseCV / 0.5)) * 100)
    }

    consistencyScore = Math.round(arcConsistency * 0.6 + releaseConsistency * 0.4)
  }

  const finalScore = Math.round(hitRateScore * 0.4 + streakScore * 0.3 + consistencyScore * 0.3)

  return {
    score: finalScore,
    breakdown: {
      hitRate: hitRateScore,
      streak: streakScore,
      consistency: consistencyScore,
      longestStreak
    }
  }
}
