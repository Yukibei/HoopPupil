import type {
  BasketballPkCompareBundle,
  BasketballPkComparePlayer,
  BasketballPkTrendBundle,
  BasketballPkTrendPoint
} from '../../api/basketball.js'
import type { NormalizedBasketballPlayer } from './types.js'

export type BasketballPkMetricKey =
  | 'avgPoints'
  | 'avgRebounds'
  | 'avgAssists'
  | 'avgSteals'
  | 'avgBlocks'
  | 'fgPct'
  | 'threePct'
  | 'ftPct'

export type BasketballPkTrendMetricKey = 'points' | 'rebounds' | 'assists' | 'steals' | 'blocks'
type BasketballPkWinner = 'playerA' | 'playerB' | 'tie'

interface BasketballPkMetricMeta {
  key: BasketballPkMetricKey
  label: string
  isPercent?: boolean
}

interface BasketballPkTrendMetricMeta {
  key: BasketballPkTrendMetricKey
  label: string
}

export interface BasketballPkPlayerCard {
  key: 'playerA' | 'playerB'
  playerId: string
  playerName: string
  teamName: string
  avatarUrl: string
  positionLabel: string
  headlineText: string
  metaText: string
}

export interface BasketballPkSummaryCard {
  key: string
  label: string
  value: string
  detail: string
}

export interface BasketballPkMetricRow {
  key: BasketballPkMetricKey
  label: string
  aText: string
  bText: string
  diffText: string
  winner: BasketballPkWinner
}

export interface BasketballPkTrendColumn {
  matchId: string
  label: string
  value: number
  valueText: string
  heightRatio: number
}

export interface BasketballPkViewModel {
  heroTitle: string
  heroDescription: string
  summaryCards: BasketballPkSummaryCard[]
  playerCards: [BasketballPkPlayerCard, BasketballPkPlayerCard]
  metricRows: BasketballPkMetricRow[]
  trendTitle: string
  trendColumns: {
    playerA: BasketballPkTrendColumn[]
    playerB: BasketballPkTrendColumn[]
  }
  coverageNotes: string[]
}

interface BuildBasketballPkViewModelOptions {
  playerA: NormalizedBasketballPlayer | null
  playerB: NormalizedBasketballPlayer | null
  compareData: BasketballPkCompareBundle
  trendData: BasketballPkTrendBundle
  trendMetric: BasketballPkTrendMetricKey
}

const PK_METRICS: BasketballPkMetricMeta[] = [
  { key: 'avgPoints', label: '\u573a\u5747\u5f97\u5206' },
  { key: 'avgRebounds', label: '\u573a\u5747\u7bee\u677f' },
  { key: 'avgAssists', label: '\u573a\u5747\u52a9\u653b' },
  { key: 'avgSteals', label: '\u573a\u5747\u62a2\u65ad' },
  { key: 'avgBlocks', label: '\u573a\u5747\u76d6\u5e3d' },
  { key: 'fgPct', label: '\u6295\u7bee\u547d\u4e2d\u7387', isPercent: true },
  { key: 'threePct', label: '\u4e09\u5206\u547d\u4e2d\u7387', isPercent: true },
  { key: 'ftPct', label: '\u7f5a\u7403\u547d\u4e2d\u7387', isPercent: true }
]

const PK_TREND_METRICS: BasketballPkTrendMetricMeta[] = [
  { key: 'points', label: '\u5f97\u5206' },
  { key: 'rebounds', label: '\u7bee\u677f' },
  { key: 'assists', label: '\u52a9\u653b' },
  { key: 'steals', label: '\u62a2\u65ad' },
  { key: 'blocks', label: '\u76d6\u5e3d' }
]

const toNumber = (value: unknown) => {
  const numericValue = Number(value)
  return Number.isFinite(numericValue) ? numericValue : 0
}

const formatValue = (value: number, isPercent = false) => (isPercent ? `${(value * 100).toFixed(1)}%` : value.toFixed(1))

const resolveWinner = (aValue: number, bValue: number): BasketballPkWinner => {
  if (Math.abs(aValue - bValue) < 0.0001) {
    return 'tie'
  }

  return aValue > bValue ? 'playerA' : 'playerB'
}

const formatDiff = (aValue: number, bValue: number, isPercent = false) => {
  const diffValue = Math.abs(aValue - bValue)
  return `+${isPercent ? (diffValue * 100).toFixed(1) : diffValue.toFixed(1)}`
}

const formatTrendDate = (value: string) => (value ? value.slice(5) : '--')

const isValidPlayerId = (value: unknown) => /^\d+$/.test(String(value ?? '').trim())

const buildPlayerCard = (
  key: 'playerA' | 'playerB',
  basePlayer: NormalizedBasketballPlayer | null,
  comparePlayer: BasketballPkComparePlayer
): BasketballPkPlayerCard => ({
  key,
  playerId: isValidPlayerId(comparePlayer.playerId) ? String(comparePlayer.playerId) : String(basePlayer?.playerId ?? ''),
  playerName: comparePlayer.playerName || basePlayer?.playerName || '\u672a\u547d\u540d\u7403\u5458',
  teamName: comparePlayer.teamName || basePlayer?.teamName || '\u672a\u77e5\u7403\u961f',
  avatarUrl: basePlayer?.avatarUrl || '',
  positionLabel: basePlayer?.positionLabel || '\u4f4d\u7f6e\u5f85\u8865\u5145',
  headlineText: `${toNumber(comparePlayer.avgPoints).toFixed(1)} PTS`,
  metaText: `${comparePlayer.teamName || basePlayer?.teamName || '\u672a\u77e5\u7403\u961f'} / ${basePlayer?.positionLabel || '\u4f4d\u7f6e\u5f85\u8865\u5145'} / ${toNumber(comparePlayer.gamesPlayed)} \u573a`
})

const buildTrendColumns = (trendPoints: BasketballPkTrendPoint[], maxValue: number) =>
  trendPoints.map((item) => {
    const numericValue = toNumber(item.value)
    const heightRatio = maxValue > 0 ? Number((numericValue / maxValue).toFixed(2)) : 0

    return {
      matchId: String(item.matchId ?? ''),
      label: formatTrendDate(item.matchDate || ''),
      value: numericValue,
      valueText: String(numericValue),
      heightRatio
    } satisfies BasketballPkTrendColumn
  })

export const getBasketballPkTrendMetricMeta = (metricKey: BasketballPkTrendMetricKey) =>
  PK_TREND_METRICS.find((item) => item.key === metricKey) || PK_TREND_METRICS[0]

export const buildBasketballPkViewModel = ({
  playerA,
  playerB,
  compareData,
  trendData,
  trendMetric
}: BuildBasketballPkViewModelOptions): BasketballPkViewModel => {
  const aLeadCount = PK_METRICS.reduce((count, metric) => {
    const winner = resolveWinner(toNumber(compareData.playerA?.[metric.key]), toNumber(compareData.playerB?.[metric.key]))
    return winner === 'playerA' ? count + 1 : count
  }, 0)

  const bLeadCount = PK_METRICS.reduce((count, metric) => {
    const winner = resolveWinner(toNumber(compareData.playerA?.[metric.key]), toNumber(compareData.playerB?.[metric.key]))
    return winner === 'playerB' ? count + 1 : count
  }, 0)

  const trendMeta = getBasketballPkTrendMetricMeta(trendMetric)
  const maxTrendValue = Math.max(0, ...trendData.playerA.map((item) => toNumber(item.value)), ...trendData.playerB.map((item) => toNumber(item.value)))

  return {
    heroTitle: `${compareData.playerA.playerName} vs ${compareData.playerB.playerName}`,
    heroDescription:
      '\u79fb\u52a8\u7aef\u7b2c\u4e00\u7248\u5148\u805a\u7126\u6838\u5fc3\u6307\u6807\u5bf9\u6bd4\u548c\u6700\u8fd1\u51e0\u573a\u8d70\u52bf\uff0c\u4e0d\u628a PK \u903b\u8f91\u7ee7\u7eed\u585e\u56de\u7bee\u7403\u9996\u9875\u3002',
    summaryCards: [
      {
        key: 'playerA',
        label: `${compareData.playerA.playerName} \u9886\u5148`,
        value: String(aLeadCount),
        detail: '\u6838\u5fc3\u6307\u6807'
      },
      {
        key: 'trend',
        label: '\u8d70\u52bf\u7ef4\u5ea6',
        value: trendMeta.label,
        detail: `\u6700\u8fd1 ${Math.max(trendData.playerA.length, trendData.playerB.length)} \u573a`
      },
      {
        key: 'playerB',
        label: `${compareData.playerB.playerName} \u9886\u5148`,
        value: String(bLeadCount),
        detail: '\u6838\u5fc3\u6307\u6807'
      }
    ],
    playerCards: [buildPlayerCard('playerA', playerA, compareData.playerA), buildPlayerCard('playerB', playerB, compareData.playerB)],
    metricRows: PK_METRICS.map((metric) => {
      const aValue = toNumber(compareData.playerA?.[metric.key])
      const bValue = toNumber(compareData.playerB?.[metric.key])

      return {
        key: metric.key,
        label: metric.label,
        aText: formatValue(aValue, metric.isPercent),
        bText: formatValue(bValue, metric.isPercent),
        diffText: formatDiff(aValue, bValue, metric.isPercent),
        winner: resolveWinner(aValue, bValue)
      } satisfies BasketballPkMetricRow
    }),
    trendTitle: `${trendMeta.label} \u6700\u8fd1\u8d70\u52bf`,
    trendColumns: {
      playerA: buildTrendColumns(trendData.playerA, maxTrendValue),
      playerB: buildTrendColumns(trendData.playerB, maxTrendValue)
    },
    coverageNotes: [
      '\u5bf9\u6bd4\u6837\u672c\u57fa\u4e8e\u4e24\u540d\u7403\u5458\u7684\u5168\u90e8\u5386\u53f2\u7edf\u8ba1\u5e73\u5747\u503c\u3002',
      '\u8d70\u52bf\u533a\u5c55\u793a\u6700\u8fd1\u51e0\u573a\u6307\u5b9a\u6307\u6807\uff0c\u7528\u6765\u8865\u5145\u201c\u5e73\u5747\u503c\u4e4b\u5916\u201d\u7684\u77ed\u671f\u72b6\u6001\u6ce2\u52a8\u3002',
      '\u82e5\u540e\u7eed\u9700\u8981\u66f4\u5f3a\u53ef\u89c6\u5316\uff0c\u53ef\u518d\u8865\u96f7\u8fbe\u56fe\u6216\u53cc\u6298\u7ebf\u56fe\uff0c\u5f53\u524d\u7248\u672c\u5148\u4fdd\u8bc1\u79fb\u52a8\u7aef\u9605\u8bfb\u6e05\u6670\u3002'
    ]
  }
}
