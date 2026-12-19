import type { NormalizedBasketballStat } from '../../../../utils/basketball'

const toNumber = (value: unknown) => {
  const next = Number(value ?? 0)
  return Number.isFinite(next) ? next : 0
}

export const resolveLivePerformanceScore = (item: NormalizedBasketballStat) => {
  const score =
    2.8
    + toNumber(item.points) * 0.035
    + toNumber(item.rebounds) * 0.04
    + toNumber(item.assists) * 0.05
    + toNumber(item.steals) * 0.08
    + toNumber(item.blocks) * 0.08

  return Math.max(1, Math.min(5, score))
}

export const formatLivePerformanceScore = (item: NormalizedBasketballStat) =>
  `${resolveLivePerformanceScore(item).toFixed(1)} 分`

export const buildLivePerformanceComment = (item: NormalizedBasketballStat) =>
  `实时 boxscore：${item.points} 分 / ${item.rebounds} 板 / ${item.assists} 助`
