import { listBasketballMatches, listBasketballTeams } from '../../../../api/basketball.js'
import { createTodayMatchDate, buildTeamMap, normalizeBasketballMatch } from '../../../basketball/index.js'
import { BASKETBALL_PAGE_ROUTES } from '../../../pageRoutes.js'
import { resolveErrorMessage } from '../../../format.js'
import type { MobileAgentAction, MobileAgentExecutionResult } from '../actionTypes.js'
import type { MobileAgentSnapshot, MobilePageResult } from '../observer/mobilePageSnapshotTypes.js'
import type { MobilePageAgentAdapter } from '../registry/mobilePageAdapterTypes.js'

const TARGETS = [
  {
    targetKey: 'today-matches',
    label: '今日比赛',
    kind: 'result' as const,
    enabled: true,
    visible: true,
    hint: '读取今日赛程数量、状态和前几场对阵'
  },
  {
    targetKey: 'match-list',
    label: '赛程列表',
    kind: 'section' as const,
    enabled: true,
    visible: true,
    hint: '定位到篮球首页赛程列表'
  }
]

const buildSnapshot = async (): Promise<MobileAgentSnapshot> => {
  const today = createTodayMatchDate()

  try {
    const [teamResponse, matchResponse] = await Promise.all([
      listBasketballTeams({ pageNum: 1, pageSize: 60, status: '0' }),
      listBasketballMatches({ pageNum: 1, pageSize: 6, matchDateStr: today })
    ])
    const teamMap = buildTeamMap(teamResponse.rows || [])
    const matches = (matchResponse.rows || []).map((match) => normalizeBasketballMatch(match, teamMap))
    const liveCount = matches.filter((item) => item.status === '1').length
    const doneCount = matches.filter((item) => item.status === '2').length
    const matchLine = matches
      .slice(0, 3)
      .map((item) => `${item.homeTeamName} ${item.homeScore}:${item.awayScore} ${item.awayTeamName}（${item.statusLabel}）`)
      .join('；')
    const result: MobilePageResult = {
      resultKey: 'today-basketball-matches',
      title: '今日比赛',
      summary: matches.length
        ? `今日 ${matches.length} 场比赛，进行中 ${liveCount} 场，已结束 ${doneCount} 场。${matchLine}`
        : '今日暂未读取到比赛数据，可进入篮球首页查看近期赛程。',
      detail: `日期：${today}`
    }

    return {
      route: BASKETBALL_PAGE_ROUTES.center,
      pageKey: 'basketball-center',
      title: '篮球首页',
      ready: true,
      summary: '可查看今日比赛、实时比分、球员、球队和赛程入口。',
      capabilities: [
        {
          key: 'read-today-matches',
          label: '读取今日比赛',
          description: '读取今日比赛数量、状态和前几场对阵。',
          actionKinds: ['read_result_summary'],
          riskLevel: 'low'
        }
      ],
      targets: TARGETS,
      result
    }
  } catch (error) {
    return {
      route: BASKETBALL_PAGE_ROUTES.center,
      pageKey: 'basketball-center',
      title: '篮球首页',
      ready: true,
      summary: resolveErrorMessage(error, '今日比赛摘要暂时读取失败，可先进入篮球首页查看赛程。'),
      capabilities: [],
      targets: TARGETS
    }
  }
}

const ok = (
  action: MobileAgentAction,
  message: string,
  snapshot: MobileAgentSnapshot
): MobileAgentExecutionResult => ({
  actionId: action.actionId,
  status: 'ok',
  message,
  resultSummary: snapshot.result?.summary || snapshot.summary,
  snapshotSummary: snapshot.summary
})

export const basketballTodayAdapter: MobilePageAgentAdapter = {
  pageKey: 'basketball-center',
  routes: [BASKETBALL_PAGE_ROUTES.center],
  observe: buildSnapshot,
  execute: async (action) => {
    const snapshot = await buildSnapshot()
    if (action.kind === 'read_result_summary') {
      return ok(action, '已读取今日比赛摘要', snapshot)
    }
    if (action.kind === 'focus_section') {
      return ok(action, '已定位到赛程列表', snapshot)
    }
    return {
      actionId: action.actionId,
      status: 'blocked',
      message: '篮球首页暂不支持这个自动动作'
    }
  }
}
