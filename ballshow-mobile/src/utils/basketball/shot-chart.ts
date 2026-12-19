import type { NormalizedBasketballHeatmap, NormalizedBasketballPlayer } from './types.js'

export type BasketballShotZoneTone = 'hot' | 'warm' | 'cold'
export type BasketballShotChartZoneTone = BasketballShotZoneTone

export interface BasketballShotChartSummaryCard {
  key: string
  label: string
  value: string
  detail: string
}

export interface BasketballShotChartZoneRow {
  zoneCode: string
  zoneName: string
  fgMade: string
  fgAttempted: string
  fgPct: string
  attemptsValue: number
  pctValue: number
  tone: BasketballShotZoneTone
}

export interface BasketballShotChartViewModel {
  heroTitle: string
  heroDescription: string
  summaryCards: BasketballShotChartSummaryCard[]
  hottestZone: BasketballShotChartZoneRow | null
  volumeZone: BasketballShotChartZoneRow | null
  zoneRows: BasketballShotChartZoneRow[]
  coverageText: string
}

interface BuildBasketballShotChartViewModelOptions {
  player: NormalizedBasketballPlayer | null
  heatmap: NormalizedBasketballHeatmap
}

const parsePercentText = (value: string) => {
  const numericValue = Number(String(value).replace('%', ''))
  return Number.isFinite(numericValue) ? numericValue : 0
}

const parseCountText = (value: string) => {
  const numericValue = Number(value)
  return Number.isFinite(numericValue) ? numericValue : 0
}

const resolveZoneTone = (pctValue: number): BasketballShotZoneTone => {
  if (pctValue >= 45) {
    return 'hot'
  }

  if (pctValue < 35) {
    return 'cold'
  }

  return 'warm'
}

export const buildBasketballShotChartViewModel = ({
  player,
  heatmap
}: BuildBasketballShotChartViewModelOptions): BasketballShotChartViewModel => {
  const zoneRows = heatmap.zones
    .map((zone) => {
      const pctValue = parsePercentText(zone.fgPct)

      return {
        zoneCode: zone.zoneCode,
        zoneName: zone.zoneName,
        fgMade: zone.fgMade,
        fgAttempted: zone.fgAttempted,
        fgPct: zone.fgPct,
        attemptsValue: parseCountText(zone.fgAttempted),
        pctValue,
        tone: resolveZoneTone(pctValue)
      } satisfies BasketballShotChartZoneRow
    })
    .sort((left, right) => {
      if (right.attemptsValue !== left.attemptsValue) {
        return right.attemptsValue - left.attemptsValue
      }

      return right.pctValue - left.pctValue
    })

  const hottestZone = zoneRows
    .filter((zone) => zone.attemptsValue > 0)
    .sort((left, right) => right.pctValue - left.pctValue)[0] || null

  const volumeZone = zoneRows
    .filter((zone) => zone.attemptsValue > 0)
    .sort((left, right) => right.attemptsValue - left.attemptsValue)[0] || null

  const totalAttempted = heatmap.summary.totalAttempted
  const totalMade = heatmap.summary.totalMade

  return {
    heroTitle: `${player?.playerName || '\u7403\u5458'} \u6295\u7bee\u70ed\u56fe`,
    heroDescription: `${player?.teamName || '\u7403\u961f\u5f85\u8865\u5168'} / ${player?.positionLabel || '\u4f4d\u7f6e\u5f85\u8865\u5168'}\uff0c\u5148\u770b\u70ed\u533a\u5206\u5e03\uff0c\u518d\u770b\u547d\u4e2d\u7387\u51b7\u70ed\u533a\u3002`,
    summaryCards: [
      {
        key: 'total',
        label: '\u603b\u547d\u4e2d\u7387',
        value: heatmap.summary.totalPct,
        detail: `${totalMade}/${totalAttempted}`
      },
      {
        key: 'paint',
        label: '\u7bee\u4e0b',
        value: heatmap.summary.paintPct,
        detail: '\u8fd1\u6846\u7ec8\u7ed3'
      },
      {
        key: 'three',
        label: '\u4e09\u5206',
        value: heatmap.summary.threePct,
        detail: '\u5916\u7ebf\u5a01\u80c1'
      },
      {
        key: 'mid',
        label: '\u4e2d\u8ddd\u79bb',
        value: heatmap.summary.midPct,
        detail: '\u4e2d\u6bb5\u628a\u63e1'
      }
    ],
    hottestZone,
    volumeZone,
    zoneRows,
    coverageText: `\u603b\u51fa\u624b ${totalAttempted} \u6b21\uff0c\u547d\u4e2d ${totalMade} \u7403\uff0c\u9002\u5408\u5148\u770b\u51fa\u624b\u5206\u5e03\u518d\u770b\u547d\u4e2d\u7387\u3002`
  }
}
