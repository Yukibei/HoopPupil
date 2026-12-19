import { buildBasketballPkViewModel, getBasketballPkTrendMetricMeta } from '../../src/utils/basketball/pk.js'
import type { NormalizedBasketballPlayer } from '../../src/utils/basketball/types.js'

const assertEqual = (actual: unknown, expected: unknown, message: string) => {
  if (actual !== expected) {
    throw new Error(`${message}: expected ${String(expected)}, received ${String(actual)}`)
  }
}

const playerA: NormalizedBasketballPlayer = {
  playerId: '23',
  externalPlayerId: '893',
  playerName: 'Jordan',
  teamId: '1',
  teamName: 'Lions',
  jerseyNumber: '23',
  positionLabel: '得分后卫',
  heightLabel: '198 cm',
  weightLabel: '98 kg',
  avatarUrl: '/jordan.png',
  statusLabel: '现役',
  remark: 'alpha scorer'
}

const playerB: NormalizedBasketballPlayer = {
  playerId: '30',
  externalPlayerId: '201939',
  playerName: 'Curry',
  teamId: '1',
  teamName: 'Lions',
  jerseyNumber: '30',
  positionLabel: '控球后卫',
  heightLabel: '188 cm',
  weightLabel: '84 kg',
  avatarUrl: '/curry.png',
  statusLabel: '现役',
  remark: 'elite shooter'
}

const run = () => {
  const viewModel = buildBasketballPkViewModel({
    playerA,
    playerB,
    compareData: {
      playerA: {
        playerId: 23,
        playerName: 'Jordan',
        teamName: 'Lions',
        avgPoints: 31.2,
        avgRebounds: 6.5,
        avgAssists: 5.7,
        avgSteals: 2.1,
        avgBlocks: 0.8,
        fgPct: 0.503,
        threePct: 0.332,
        ftPct: 0.845,
        gamesPlayed: 82
      },
      playerB: {
        playerId: 30,
        playerName: 'Curry',
        teamName: 'Lions',
        avgPoints: 29.4,
        avgRebounds: 5.2,
        avgAssists: 6.8,
        avgSteals: 1.7,
        avgBlocks: 0.4,
        fgPct: 0.491,
        threePct: 0.427,
        ftPct: 0.912,
        gamesPlayed: 74
      }
    },
    trendData: {
      playerA: [
        { matchId: 1, matchDate: '2026-03-20', value: 33 },
        { matchId: 2, matchDate: '2026-03-18', value: 28 },
        { matchId: 3, matchDate: '2026-03-16', value: 35 }
      ],
      playerB: [
        { matchId: 4, matchDate: '2026-03-21', value: 29 },
        { matchId: 5, matchDate: '2026-03-18', value: 31 },
        { matchId: 6, matchDate: '2026-03-15', value: 27 }
      ]
    },
    trendMetric: 'points'
  })

  assertEqual(viewModel.heroTitle, 'Jordan vs Curry', 'hero title should join player names')
  assertEqual(viewModel.summaryCards[0]?.value, '5', 'lead summary should count player A wins')
  assertEqual(viewModel.summaryCards[1]?.label, '走势维度', 'middle summary card should describe trend metric')
  assertEqual(viewModel.summaryCards[1]?.value, '得分', 'trend summary card should use selected metric label')
  assertEqual(viewModel.summaryCards[2]?.value, '3', 'lead summary should count player B wins')

  assertEqual(viewModel.metricRows[0]?.label, '场均得分', 'metric rows should keep expected ordering')
  assertEqual(viewModel.metricRows[0]?.winner, 'playerA', 'points row should mark higher player')
  assertEqual(viewModel.metricRows[0]?.diffText, '+1.8', 'points diff should keep one decimal')
  assertEqual(viewModel.metricRows[5]?.aText, '50.3%', 'fgPct should format ratio as percent')
  assertEqual(viewModel.metricRows[5]?.winner, 'playerA', 'fgPct row should compare percentages')
  assertEqual(viewModel.metricRows[6]?.winner, 'playerB', 'threePct row should mark Curry as winner')

  assertEqual(viewModel.playerCards[0]?.headlineText, '31.2 PTS', 'player card should expose headline stat')
  assertEqual(
    viewModel.playerCards[1]?.metaText,
    'Lions / 控球后卫 / 74 场',
    'player card should merge team position and sample size'
  )

  assertEqual(viewModel.trendColumns.playerA[0]?.label, '03-20', 'trend columns should shorten date')
  assertEqual(viewModel.trendColumns.playerA[0]?.heightRatio, 0.94, 'trend ratio should normalize against max value')
  assertEqual(viewModel.trendColumns.playerA[2]?.heightRatio, 1, 'max trend point should be full height')
  assertEqual(
    viewModel.coverageNotes[0],
    '对比样本基于两名球员的全部历史统计平均值。',
    'coverage notes should explain compare scope'
  )

  const metricMeta = getBasketballPkTrendMetricMeta('assists')
  assertEqual(metricMeta.label, '助攻', 'trend metric meta should expose label')

  console.log('Basketball PK tests passed.')
}

run()
