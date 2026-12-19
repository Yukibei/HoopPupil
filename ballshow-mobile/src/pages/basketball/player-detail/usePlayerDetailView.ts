import { computed, type Ref } from 'vue'
import type {
  NormalizedBasketballHeatmap,
  NormalizedBasketballPlayer,
  NormalizedBasketballSeasonAverage,
  NormalizedBasketballTeam
} from '../../../utils/basketball'
import { buildBasketballShotChartViewModel } from '../../../utils/basketball'
import { playerDetailPageCopy } from './page-copy'

interface UsePlayerDetailViewOptions {
  currentPlayer: Ref<NormalizedBasketballPlayer | null>
  currentTeam: Ref<NormalizedBasketballTeam | null>
  seasonAverages: Ref<NormalizedBasketballSeasonAverage[]>
  heatmap: Ref<NormalizedBasketballHeatmap>
}

const fallbackValue = '--'

export const usePlayerDetailView = ({
  currentPlayer,
  currentTeam,
  seasonAverages,
  heatmap
}: UsePlayerDetailViewOptions) => {
  const shotViewModel = computed(() =>
    buildBasketballShotChartViewModel({
      player: currentPlayer.value,
      heatmap: heatmap.value
    })
  )

  const heroTitle = computed(
    () => currentPlayer.value?.playerName || playerDetailPageCopy.heroFallbackTitle
  )

  const heroTeam = computed(
    () => currentPlayer.value?.teamName || currentTeam.value?.teamName || playerDetailPageCopy.waitingSample
  )

  const heroIdentity = computed(() =>
    [
      currentPlayer.value?.positionLabel || '',
      currentPlayer.value?.jerseyNumber ? `${currentPlayer.value.jerseyNumber}号` : ''
    ].filter(Boolean)
  )

  const heroMetaItems = computed(() => [
    {
      key: 'height',
      label: playerDetailPageCopy.metaHeightLabel,
      value: currentPlayer.value?.heightLabel || fallbackValue
    },
    {
      key: 'weight',
      label: playerDetailPageCopy.metaWeightLabel,
      value: currentPlayer.value?.weightLabel || fallbackValue
    },
    {
      key: 'status',
      label: playerDetailPageCopy.metaStatusLabel,
      value: currentPlayer.value?.statusLabel || fallbackValue
    }
  ])

  const heroPrimaryStats = computed(() => [
    {
      key: 'season',
      label: playerDetailPageCopy.metricSeasonLabel,
      value: seasonAverages.value[0]?.season || fallbackValue
    },
    {
      key: 'games',
      label: playerDetailPageCopy.metricGamesLabel,
      value: seasonAverages.value[0]?.games ? `${seasonAverages.value[0].games}${playerDetailPageCopy.seasonGamesSuffix}` : fallbackValue
    },
    {
      key: 'heat',
      label: playerDetailPageCopy.metricHeatLabel,
      value: shotViewModel.value.summaryCards[0]?.value || fallbackValue
    }
  ])

  const heroRemark = computed(
    () =>
      currentPlayer.value?.remark ||
      currentTeam.value?.description ||
      shotViewModel.value.coverageText ||
      playerDetailPageCopy.heroFallbackFootnote
  )

  const playerInitial = computed(
    () => currentPlayer.value?.playerName?.slice(0, 1) || playerDetailPageCopy.missingInitial
  )

  const defaultSeasonStats = computed(() => {
    const currentSeason = seasonAverages.value[0]
    if (!currentSeason) {
      return []
    }

    return [
      { key: 'pts', label: '得分', value: currentSeason.avgPoints || fallbackValue },
      { key: 'reb', label: '篮板', value: currentSeason.avgRebounds || fallbackValue },
      { key: 'ast', label: '助攻', value: currentSeason.avgAssists || fallbackValue },
      { key: 'stl', label: '抢断', value: currentSeason.avgSteals || fallbackValue },
      { key: 'blk', label: '盖帽', value: currentSeason.avgBlocks || fallbackValue },
      { key: 'tov', label: '失误', value: currentSeason.avgTurnovers || fallbackValue },
      { key: 'fg', label: '投篮命中率', value: currentSeason.fgPct || fallbackValue },
      { key: 'three', label: '三分命中率', value: currentSeason.threePct || fallbackValue },
      { key: 'ft', label: '罚球命中率', value: currentSeason.ftPct || fallbackValue }
    ]
  })

  const seasonHeadline = computed(() => seasonAverages.value[0]?.season || playerDetailPageCopy.waitingSample)

  const teamSummaryLines = computed(() =>
    [
      currentTeam.value?.teamName || currentPlayer.value?.teamName || '',
      currentTeam.value?.homeVenue || playerDetailPageCopy.noVenue,
      currentTeam.value?.description || currentPlayer.value?.remark || playerDetailPageCopy.teamFallbackDescription
    ].filter(Boolean)
  )

  const profileCards = computed(() => [
    {
      key: 'position',
      label: '位置',
      value: currentPlayer.value?.positionLabel || fallbackValue
    },
    {
      key: 'height',
      label: '身高',
      value: currentPlayer.value?.heightLabel || fallbackValue
    },
    {
      key: 'weight',
      label: '体重',
      value: currentPlayer.value?.weightLabel || fallbackValue
    },
    {
      key: 'status',
      label: '状态',
      value: currentPlayer.value?.statusLabel || fallbackValue
    }
  ])

  const storyParagraphs = computed(() => {
    if (!currentPlayer.value) {
      return [playerDetailPageCopy.heroFallbackFootnote]
    }

    const identityLine = [
      currentPlayer.value.playerName,
      currentPlayer.value.teamName ? `目前效力于${currentPlayer.value.teamName}` : '',
      currentPlayer.value.positionLabel ? `司职${currentPlayer.value.positionLabel}` : '',
      currentPlayer.value.jerseyNumber ? `身披${currentPlayer.value.jerseyNumber}号球衣` : ''
    ]
      .filter(Boolean)
      .join('，')

    return [
      `${identityLine}。`,
      currentPlayer.value.remark || currentTeam.value?.description || '',
      currentTeam.value?.homeVenue ? `主场：${currentTeam.value.homeVenue}。` : '',
      shotViewModel.value.coverageText ? `投篮热区：${shotViewModel.value.coverageText}。` : ''
    ].filter(Boolean)
  })

  return {
    heroTitle,
    heroTeam,
    heroIdentity,
    heroMetaItems,
    heroPrimaryStats,
    heroRemark,
    playerInitial,
    defaultSeasonStats,
    seasonHeadline,
    profileCards,
    teamSummaryLines,
    shotViewModel,
    storyParagraphs
  }
}
