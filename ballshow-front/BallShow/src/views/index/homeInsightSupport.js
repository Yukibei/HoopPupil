import { getNbaTeamBrand, getNbaTeamLogo } from './components/home-insights/nbaTeamBrands'

function formatDecimal(value) {
  return value == null || !Number.isFinite(Number(value)) ? '--' : Number(value).toFixed(1)
}

function statusFields(data, emptyText) {
  const status = data?.status || 'loading'
  const messages = {
    loading: '正在同步 NBA 数据…',
    error: '暂时无法获取 NBA 数据，请稍后重试',
    forbidden: '当前账号暂无赛事数据查看权限'
  }
  const updated = data?.updated_at ? new Date(data.updated_at) : null
  return {
    status,
    emptyText: messages[status] || emptyText,
    updatedText: updated && !Number.isNaN(updated.getTime())
      ? new Intl.DateTimeFormat('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).format(updated)
      : ''
  }
}

function buildConferenceSection(key, title, data) {
  const teams = data?.status === 'ready' && Array.isArray(data[key]) ? [...data[key]] : []
  return {
    key, title, icon: 'standings', variant: key,
    metricLabel: data?.season ? `${data.season} 常规赛` : '常规赛战绩',
    ...statusFields(data, '本赛季暂无战绩数据'),
    items: teams.sort((a, b) => Number(a.rank || 99) - Number(b.rank || 99)).slice(0, 4).map((team, index) => ({
      id: `team-${team.team_id}`,
      team: getNbaTeamBrand(Number(team.team_id)),
      metrics: [
        { label: '近 10 场', value: team.last10 || '--' },
        { label: '胜率', value: team.win_pct == null ? '--' : `${(Number(team.win_pct) * 100).toFixed(1)}%` },
        { label: '走势', value: team.streak || '--' }
      ],
      rank: Number(team.rank) || index + 1,
      imageUrl: team.team_id ? getNbaTeamLogo(Number(team.team_id)) : '',
      imageType: 'team',
      name: [team.team_city, team.team_name].filter(Boolean).join(' '),
      detail: `近10场 ${team.last10 || '--'} | 胜率 ${team.win_pct == null ? '--' : (Number(team.win_pct) * 100).toFixed(1) + '%'}`,
      stat: `${team.wins ?? '--'}-${team.losses ?? '--'}`,
      subStat: `走势 ${team.streak || '--'}`
    }))
  }
}

function buildPlayerSection(key, title, field, metric, data) {
  const players = data?.status === 'ready' && Array.isArray(data[field]) ? data[field] : []
  return {
    key, title, icon: 'player', variant: key,
    metricLabel: [metric, data?.season].filter(Boolean).join(' | '),
    ...statusFields(data, '本赛季暂无符合条件的球员数据'),
    items: players.slice(0, 4).map((player, index) => ({
      id: `player-${player.player_id}`,
      team: getNbaTeamBrand(String(player.team_abbr || '')),
      metrics: [
        { label: 'PTS', value: formatDecimal(player.pts) },
        { label: 'REB', value: formatDecimal(player.reb) },
        { label: 'AST', value: formatDecimal(player.ast) }
      ],
      rank: index + 1,
      imageUrl: player.player_id ? `https://cdn.nba.com/headshots/nba/latest/1040x760/${player.player_id}.png` : '',
      imageType: 'player',
      name: player.player_name,
      detail: `${player.team_abbr || 'NBA'} | ${formatDecimal(player.reb)} REB | ${formatDecimal(player.ast)} AST`,
      stat: `${formatDecimal(player.pts)} PPG`,
      subStat: '赛季场均'
    }))
  }
}

export function buildHomeInsightSections({ standings, spotlights } = {}) {
  return [
    buildConferenceSection('east', '东部战绩榜', standings),
    buildConferenceSection('west', '西部战绩榜', standings),
    buildPlayerSection('hot', '热门球员', 'hot_players', '场均得分 Top 4', spotlights),
    buildPlayerSection('rookie', '最佳新秀', 'top_rookies', '新秀场均得分 Top 4', spotlights)
  ]
}
