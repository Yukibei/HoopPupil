import {
  pickNbaScheduleWindow,
  type NbaScheduleWindowCollection
} from '../../src/pages/basketball/nba-schedule-fallback.js'

const assertEqual = (actual: unknown, expected: unknown, message: string) => {
  if (actual !== expected) {
    throw new Error(`${message}: expected ${String(expected)}, received ${String(actual)}`)
  }
}

const run = () => {
  const emptyTodaySchedule: NbaScheduleWindowCollection = {
    '2026-04-12': [],
    '2026-04-13': [
      {
        gameId: '0022600001',
        homeTeamName: '湖人',
        awayTeamName: '勇士',
        status: 'scheduled',
        gameTime: '10:00'
      }
    ]
  }

  const nextGameDay = pickNbaScheduleWindow({
    today: '2026-04-12',
    scheduleByDate: emptyTodaySchedule,
    searchDays: 3
  })

  assertEqual(nextGameDay.mode, 'next', 'should mark next game day mode when today is empty')
  assertEqual(nextGameDay.scheduleDate, '2026-04-13', 'should select the next date with schedule')
  assertEqual(nextGameDay.matches.length, 1, 'should return next game day matches')

  const todaySchedule = pickNbaScheduleWindow({
    today: '2026-04-12',
    scheduleByDate: {
      '2026-04-12': [
        {
          gameId: '0022600002',
          homeTeamName: '凯尔特人',
          awayTeamName: '尼克斯',
          status: 'live',
          gameTime: 'Q3 05:21'
        }
      ],
      '2026-04-13': [
        {
          gameId: '0022600003',
          homeTeamName: '掘金',
          awayTeamName: '快船',
          status: 'scheduled',
          gameTime: '08:30'
        }
      ]
    },
    searchDays: 3
  })

  assertEqual(todaySchedule.mode, 'today', 'should prefer today schedule when today has matches')
  assertEqual(todaySchedule.scheduleDate, '2026-04-12', 'today schedule date should stay today')
  assertEqual(todaySchedule.matches.length, 1, 'today schedule should not be replaced by next date')

  const noSchedule = pickNbaScheduleWindow({
    today: '2026-04-12',
    scheduleByDate: {
      '2026-04-12': [],
      '2026-04-13': [],
      '2026-04-14': []
    },
    searchDays: 3
  })

  assertEqual(noSchedule.mode, 'none', 'should return none when no schedule exists')
  assertEqual(noSchedule.scheduleDate, '', 'empty result should not expose schedule date')
  assertEqual(noSchedule.matches.length, 0, 'empty result should not expose matches')

  console.log('NBA schedule fallback tests passed.')
}

run()
