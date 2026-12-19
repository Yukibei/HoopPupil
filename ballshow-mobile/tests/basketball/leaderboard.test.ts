import {
  buildBasketballLeaderboardSnapshot,
  getBasketballLeaderboardMetricMeta
} from '../../src/utils/basketball/leaderboard.js'
import type { NormalizedBasketballPlayer } from '../../src/utils/basketball/types.js'

const assertEqual = (actual: unknown, expected: unknown, message: string) => {
  if (actual !== expected) {
    throw new Error(`${message}: expected ${String(expected)}, received ${String(actual)}`)
  }
}

const createPlayer = (payload: {
  playerId: string
  playerName: string
  teamId: string
  jerseyNumber: string
  position: string
  avatarUrl?: string
}) =>
  ({
    playerId: payload.playerId,
    externalPlayerId: payload.playerId,
    playerName: payload.playerName,
    teamId: payload.teamId,
    teamName: payload.teamId === '1' ? 'Lions' : 'Sharks',
    jerseyNumber: payload.jerseyNumber,
    positionLabel: payload.position === 'PG' ? '控球后卫' : payload.position === 'SG' ? '得分后卫' : '大前锋',
    heightLabel: '198 cm',
    weightLabel: '98 kg',
    avatarUrl: payload.avatarUrl || '',
    statusLabel: '现役',
    remark: 'test player'
  }) satisfies NormalizedBasketballPlayer

const createStat = (payload: {
  statId: string
  playerId: string
  matchId: string
  season: string
  points: number
  rebounds: number
  assists: number
  steals: number
  blocks: number
}) =>
  ({
    statId: payload.statId,
    playerId: payload.playerId,
    matchId: payload.matchId,
    season: payload.season,
    points: payload.points,
    rebounds: payload.rebounds,
    assists: payload.assists,
    steals: payload.steals,
    blocks: payload.blocks,
    minutesPlayed: 32,
    fgMade: 10,
    fgAttempted: 18,
    threeMade: 4,
    threeAttempted: 8,
    ftMade: 6,
    ftAttempted: 7,
    plusMinus: 12
  })

const run = () => {
  const players = [
    createPlayer({
      playerId: '23',
      playerName: 'Jordan',
      teamId: '1',
      jerseyNumber: '23',
      position: 'SG',
      avatarUrl: '/jordan.png'
    }),
    createPlayer({
      playerId: '30',
      playerName: 'Curry',
      teamId: '1',
      jerseyNumber: '30',
      position: 'PG',
      avatarUrl: '/curry.png'
    }),
    createPlayer({
      playerId: '34',
      playerName: 'Giannis',
      teamId: '2',
      jerseyNumber: '34',
      position: 'PF'
    })
  ]

  const stats = [
    createStat({ statId: '1', playerId: '23', matchId: '100', season: '2025', points: 34, rebounds: 8, assists: 7, steals: 2, blocks: 1 }),
    createStat({ statId: '2', playerId: '23', matchId: '101', season: '2025', points: 28, rebounds: 6, assists: 5, steals: 3, blocks: 0 }),
    createStat({ statId: '3', playerId: '30', matchId: '102', season: '2025', points: 36, rebounds: 5, assists: 11, steals: 1, blocks: 0 }),
    createStat({ statId: '4', playerId: '30', matchId: '103', season: '2025', points: 24, rebounds: 4, assists: 9, steals: 2, blocks: 0 }),
    createStat({ statId: '5', playerId: '34', matchId: '104', season: '2025', points: 30, rebounds: 14, assists: 6, steals: 1, blocks: 3 }),
    createStat({ statId: '6', playerId: '23', matchId: '98', season: '2024', points: 18, rebounds: 5, assists: 4, steals: 1, blocks: 0 })
  ]

  const snapshot = buildBasketballLeaderboardSnapshot({
    players,
    stats,
    topLimit: 3
  })

  assertEqual(snapshot.latestSeason, '2025', 'should prefer latest season from sample')
  assertEqual(snapshot.playerCount, 3, 'playerCount should reflect unique players')
  assertEqual(snapshot.statCount, 6, 'statCount should reflect stat sample size')

  const pointsSeasonEntries = snapshot.leaderboards.seasonAverage.points
  assertEqual(pointsSeasonEntries[0].playerName, 'Jordan', 'season average points should rank highest average first')
  assertEqual(pointsSeasonEntries[0].valueText, '31.0', 'season average should keep one decimal precision')
  assertEqual(pointsSeasonEntries[0].contextText, '2025 赛季场均', 'season average context should describe season')
  assertEqual(pointsSeasonEntries[1].playerName, 'Curry', 'second season average scorer should follow')

  const assistsSingleEntries = snapshot.leaderboards.singleGame.assists
  assertEqual(assistsSingleEntries[0].playerName, 'Curry', 'single game assists should use highest raw record')
  assertEqual(assistsSingleEntries[0].valueText, '11', 'single game stat should keep integer formatting')
  assertEqual(assistsSingleEntries[0].contextText, '比赛 #102', 'single game context should show match id')
  assertEqual(assistsSingleEntries[1].playerName, 'Curry', 'single game leaderboard should allow repeated explosive games')

  const reboundsSeasonEntries = snapshot.leaderboards.seasonAverage.rebounds
  assertEqual(reboundsSeasonEntries[0].playerName, 'Giannis', 'season rebound leader should be Giannis')
  assertEqual(reboundsSeasonEntries[0].supportingText, 'Sharks · 大前锋', 'entry supporting text should keep team and position')
  assertEqual(
    reboundsSeasonEntries[0].avatarUrl,
    'https://cdn.nba.com/headshots/nba/latest/1040x760/203507.png',
    'known NBA players should fall back to official headshots by player name'
  )

  const avatarSnapshot = buildBasketballLeaderboardSnapshot({
    players: [
      createPlayer({ playerId: '200', playerName: '贾马尔·穆雷', teamId: '2', jerseyNumber: '27', position: 'PG' }),
      createPlayer({ playerId: '201', playerName: '德文·布克', teamId: '2', jerseyNumber: '1', position: 'SG' }),
      createPlayer({ playerId: '1629029', playerName: '卢卡-东契奇', teamId: '2', jerseyNumber: '77', position: 'PG' }),
      createPlayer({ playerId: '300', playerName: '米卡尔布里奇斯', teamId: '2', jerseyNumber: '25', position: 'SG' }),
      createPlayer({ playerId: '301', playerName: '扬尼斯阿德托昆博', teamId: '2', jerseyNumber: '34', position: 'PF' })
    ],
    stats: [
      createStat({ statId: '8', playerId: '200', matchId: '201', season: '2025', points: 22, rebounds: 4, assists: 8, steals: 1, blocks: 0 }),
      createStat({ statId: '9', playerId: '201', matchId: '202', season: '2025', points: 28, rebounds: 5, assists: 6, steals: 1, blocks: 0 }),
      createStat({ statId: '10', playerId: '1629029', matchId: '203', season: '2025', points: 31, rebounds: 9, assists: 11, steals: 2, blocks: 1 }),
      createStat({ statId: '11', playerId: '300', matchId: '204', season: '2025', points: 19, rebounds: 5, assists: 4, steals: 2, blocks: 1 }),
      createStat({ statId: '12', playerId: '301', matchId: '205', season: '2025', points: 29, rebounds: 12, assists: 7, steals: 1, blocks: 2 })
    ],
    topLimit: 5
  })

  const murrayEntry = avatarSnapshot.leaderboards.seasonAverage.points.find((entry) => entry.playerName === '贾马尔·穆雷')
  const bookerEntry = avatarSnapshot.leaderboards.seasonAverage.points.find((entry) => entry.playerName === '德文·布克')
  const lukaEntry = avatarSnapshot.leaderboards.seasonAverage.points.find((entry) => entry.playerName === '卢卡-东契奇')
  const bridgesEntry = avatarSnapshot.leaderboards.seasonAverage.points.find((entry) => entry.playerName === '米卡尔布里奇斯')
  const giannisChineseAliasEntry = avatarSnapshot.leaderboards.seasonAverage.points.find((entry) => entry.playerName === '扬尼斯阿德托昆博')

  assertEqual(murrayEntry?.avatarUrl, 'https://cdn.nba.com/headshots/nba/latest/1040x760/1627750.png', 'Jamal Murray should resolve to the official NBA headshot')
  assertEqual(bookerEntry?.avatarUrl, 'https://cdn.nba.com/headshots/nba/latest/1040x760/1626164.png', 'Devin Booker should resolve to the official NBA headshot')
  assertEqual(lukaEntry?.avatarUrl, 'https://cdn.nba.com/headshots/nba/latest/1040x760/1629029.png', 'NBA player ids should resolve to official headshots even when name mapping misses')
  assertEqual(bridgesEntry?.avatarUrl, 'https://cdn.nba.com/headshots/nba/latest/1040x760/1628969.png', 'Mikal Bridges should resolve through known name aliases')
  assertEqual(giannisChineseAliasEntry?.avatarUrl, 'https://cdn.nba.com/headshots/nba/latest/1040x760/203507.png', 'Giannis Chinese aliases should resolve to the official NBA headshot')

  const malformedSeasonSnapshot = buildBasketballLeaderboardSnapshot({
    players: [players[0]],
    stats: [
      createStat({
        statId: '7',
        playerId: '23',
        matchId: '200',
        season: '2025-225',
        points: 21,
        rebounds: 7,
        assists: 4,
        steals: 1,
        blocks: 0
      })
    ],
    topLimit: 1
  })

  assertEqual(malformedSeasonSnapshot.latestSeason, '2025-225', 'raw latest season should still track source value')
  assertEqual(malformedSeasonSnapshot.coverageText, '基于 2025 赛季 1 场样本，覆盖 1 名球员', 'malformed season labels should be compacted for display')
  assertEqual(malformedSeasonSnapshot.leaderboards.seasonAverage.points[0].contextText, '2025 赛季场均', 'malformed season context should not leak raw season text')

  const metricMeta = getBasketballLeaderboardMetricMeta('blocks')
  assertEqual(metricMeta.label, '盖帽', 'metric meta should expose label')
  assertEqual(metricMeta.seasonUnitLabel, '场均', 'metric meta should expose season unit label')

  console.log('Basketball leaderboard tests passed.')
}

run()
