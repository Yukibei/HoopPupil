import { buildBasketballShotChartViewModel } from '../../src/utils/basketball/shot-chart.js'
import type {
  NormalizedBasketballHeatmap,
  NormalizedBasketballPlayer
} from '../../src/utils/basketball/types.js'

const assertEqual = (actual: unknown, expected: unknown, message: string) => {
  if (actual !== expected) {
    throw new Error(`${message}: expected ${String(expected)}, received ${String(actual)}`)
  }
}

const player: NormalizedBasketballPlayer = {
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

const heatmap: NormalizedBasketballHeatmap = {
  zones: [
    {
      zoneCode: 'paint',
      zoneName: '篮下',
      fgMade: '20',
      fgAttempted: '32',
      fgPct: '62.5%'
    },
    {
      zoneCode: 'mid',
      zoneName: '中距离',
      fgMade: '9',
      fgAttempted: '26',
      fgPct: '34.6%'
    },
    {
      zoneCode: 'three',
      zoneName: '三分线外',
      fgMade: '28',
      fgAttempted: '60',
      fgPct: '46.7%'
    }
  ],
  summary: {
    totalMade: '57',
    totalAttempted: '118',
    totalPct: '48.3%',
    paintPct: '62.5%',
    midPct: '34.6%',
    threePct: '46.7%'
  }
}

const run = () => {
  const viewModel = buildBasketballShotChartViewModel({
    player,
    heatmap
  })

  assertEqual(viewModel.heroTitle, 'Curry 投篮热图', 'hero title should include player name')
  assertEqual(viewModel.summaryCards[0]?.value, '48.3%', 'summary cards should expose total pct')
  assertEqual(viewModel.summaryCards[2]?.label, '三分', 'summary cards should keep expected ordering')
  assertEqual(viewModel.hottestZone?.zoneName, '篮下', 'hottest zone should use highest pct')
  assertEqual(viewModel.volumeZone?.zoneName, '三分线外', 'volume zone should use most attempts')
  assertEqual(viewModel.zoneRows[0]?.zoneName, '三分线外', 'zone rows should sort by attempts desc')
  assertEqual(viewModel.zoneRows[0]?.tone, 'hot', 'high efficiency perimeter zone should be hot')
  assertEqual(viewModel.zoneRows[2]?.zoneName, '中距离', 'lowest efficiency zone should remain in the list')
  assertEqual(viewModel.zoneRows[2]?.tone, 'cold', 'low efficiency zone should be cold')
  assertEqual(viewModel.coverageText, '总出手 118 次，命中 57 球，适合先看出手分布再看命中率。', 'coverage text should summarize attempts and makes')

  console.log('Basketball shot chart tests passed.')
}

run()
