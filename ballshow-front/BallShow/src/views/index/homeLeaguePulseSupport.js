const DEFAULT_SEASON = '2025-26'

const TEXT = {
  sectionTitle: '\u8054\u76df\u98ce\u5411',
  actionLabel: '\u66f4\u591a NBA \u8d44\u8baf',
  regularSeason: '\u5e38\u89c4\u8d5b',
  noData: '\u6682\u65e0\u6570\u636e',
  teamCardTitle: '\u7403\u961f\u8d70\u52bf',
  teamCardEyebrow: '\u8fd1\u51b5\u51b2\u523a',
  playerCardTitle: '\u7403\u661f\u70ed\u533a',
  playerCardEyebrow: '\u706b\u529b\u6837\u672c',
  eastLeader: '\u4e1c\u90e8\u5934\u540d',
  westLeader: '\u897f\u90e8\u5934\u540d',
  bestLast10: '\u8fd110\u573a\u6700\u4f73',
  scoringLead: '\u5f97\u5206\u9886\u8dd1',
  rookieWatch: '\u65b0\u79c0\u89c2\u5bdf',
  secondScorer: '\u7b2c\u4e8c\u706b\u529b',
  streakPrefix: '\u5f53\u524d',
  winPct: '\u80dc\u7387',
  last10: '\u8fd110\u573a',
  east: '\u4e1c\u90e8',
  west: '\u897f\u90e8'
}

function firstNonBlank(...values) {
  for (const value of values) {
    if (value !== null && value !== undefined && String(value).trim() !== '') {
      return String(value).trim()
    }
  }
  return ''
}

function formatDecimal(value) {
  const numeric = Number(value)
  if (!Number.isFinite(numeric)) {
    return '--'
  }
  return numeric.toFixed(1)
}

function formatWinPct(value) {
  const numeric = Number(value)
  if (!Number.isFinite(numeric)) {
    return '--'
  }
  return `${(numeric * 100).toFixed(1)}%`
}

function buildTeamLogoUrl(teamId) {
  return teamId ? `https://cdn.nba.com/logos/nba/${teamId}/global/L/logo.svg` : ''
}

function buildPlayerHeadshotUrl(playerId) {
  return playerId ? `https://cdn.nba.com/headshots/nba/latest/1040x760/${playerId}.png` : ''
}

function buildStandingName(team) {
  if (!team) {
    return TEXT.noData
  }
  const city = firstNonBlank(team?.team_city)
  const name = firstNonBlank(team?.team_name)
  if (!city && !name) {
    return TEXT.noData
  }
  return city ? `${city} ${name}` : name
}

function parseStreakValue(streak) {
  const text = firstNonBlank(streak).toUpperCase()
  const match = text.match(/^([WL])(\d+)$/)
  if (!match) {
    return Number.NEGATIVE_INFINITY
  }
  const numeric = Number(match[2])
  return match[1] === 'W' ? numeric : -numeric
}

function parseLast10Wins(last10) {
  const text = firstNonBlank(last10)
  const match = text.match(/^(\d+)-(\d+)$/)
  if (!match) {
    return -1
  }
  return Number(match[1])
}

function buildTeamMeta(team) {
  if (!team) {
    return TEXT.noData
  }
  const conference = firstNonBlank(team?.conference) === 'East' ? TEXT.east : TEXT.west
  return `${conference} | ${team?.wins ?? '--'}-${team?.losses ?? '--'} | ${TEXT.last10} ${firstNonBlank(team?.last10, '--')}`
}

function buildPlayerMeta(player) {
  if (!player) {
    return TEXT.noData
  }
  const team = firstNonBlank(player?.team_abbr, 'NBA')
  return `${team} | ${formatDecimal(player?.reb)} REB | ${formatDecimal(player?.ast)} AST`
}

function buildTrendItems(standings) {
  const eastLeader = Array.isArray(standings?.east) ? standings.east[0] : null
  const westLeader = Array.isArray(standings?.west) ? standings.west[0] : null
  const allTeams = [...(standings?.east || []), ...(standings?.west || [])]
  const bestLast10 = [...allTeams].sort((left, right) => {
    const last10Delta = parseLast10Wins(right?.last10) - parseLast10Wins(left?.last10)
    if (last10Delta !== 0) {
      return last10Delta
    }
    return Number(right?.win_pct || 0) - Number(left?.win_pct || 0)
  })[0]

  return [
    {
      key: 'east',
      label: TEXT.eastLeader,
      name: buildStandingName(eastLeader),
      value: `${eastLeader?.wins ?? '--'}-${eastLeader?.losses ?? '--'}`,
      detail: `${TEXT.winPct} ${formatWinPct(eastLeader?.win_pct)}`,
      imageUrl: buildTeamLogoUrl(eastLeader?.team_id)
    },
    {
      key: 'west',
      label: TEXT.westLeader,
      name: buildStandingName(westLeader),
      value: `${westLeader?.wins ?? '--'}-${westLeader?.losses ?? '--'}`,
      detail: `${TEXT.winPct} ${formatWinPct(westLeader?.win_pct)}`,
      imageUrl: buildTeamLogoUrl(westLeader?.team_id)
    },
    {
      key: 'last10',
      label: TEXT.bestLast10,
      name: buildStandingName(bestLast10),
      value: firstNonBlank(bestLast10?.last10, '--'),
      detail: firstNonBlank(bestLast10?.streak, TEXT.noData),
      imageUrl: buildTeamLogoUrl(bestLast10?.team_id)
    }
  ]
}

function buildTeamPulseCard(standings = {}) {
  const season = firstNonBlank(standings?.season, DEFAULT_SEASON)
  const allTeams = [...(standings?.east || []), ...(standings?.west || [])]
  const featured = [...allTeams].sort((left, right) => {
    const streakDelta = parseStreakValue(right?.streak) - parseStreakValue(left?.streak)
    if (streakDelta !== 0) {
      return streakDelta
    }
    const last10Delta = parseLast10Wins(right?.last10) - parseLast10Wins(left?.last10)
    if (last10Delta !== 0) {
      return last10Delta
    }
    return Number(right?.win_pct || 0) - Number(left?.win_pct || 0)
  })[0]

  return {
    key: 'team-pulse',
    variant: 'team',
    title: TEXT.teamCardTitle,
    eyebrow: `${season} ${TEXT.regularSeason}`,
    headline: buildStandingName(featured) || TEXT.noData,
    meta: featured ? buildTeamMeta(featured) : TEXT.noData,
    badge: firstNonBlank(featured?.streak, `${TEXT.winPct} ${formatWinPct(featured?.win_pct)}`),
    heroImageUrl: buildTeamLogoUrl(featured?.team_id),
    routePath: '/lifestyle/news',
    items: buildTrendItems(standings)
  }
}

function buildPlayerItems(spotlights) {
  const hotPlayers = Array.isArray(spotlights?.hotPlayers) ? spotlights.hotPlayers : []
  const topRookies = Array.isArray(spotlights?.topRookies) ? spotlights.topRookies : []
  const secondHot = hotPlayers[1] || topRookies[1] || hotPlayers[0] || topRookies[0] || null

  return [
    {
      key: 'scoring',
      label: TEXT.scoringLead,
      name: firstNonBlank(hotPlayers[0]?.player_name, TEXT.noData),
      value: `${formatDecimal(hotPlayers[0]?.pts)} PPG`,
      detail: buildPlayerMeta(hotPlayers[0]),
      imageUrl: buildPlayerHeadshotUrl(hotPlayers[0]?.player_id)
    },
    {
      key: 'rookie',
      label: TEXT.rookieWatch,
      name: firstNonBlank(topRookies[0]?.player_name, TEXT.noData),
      value: `${formatDecimal(topRookies[0]?.pts)} PPG`,
      detail: buildPlayerMeta(topRookies[0]),
      imageUrl: buildPlayerHeadshotUrl(topRookies[0]?.player_id)
    },
    {
      key: 'second',
      label: TEXT.secondScorer,
      name: firstNonBlank(secondHot?.player_name, TEXT.noData),
      value: `${formatDecimal(secondHot?.pts)} PPG`,
      detail: buildPlayerMeta(secondHot),
      imageUrl: buildPlayerHeadshotUrl(secondHot?.player_id)
    }
  ]
}

function buildPlayerPulseCard(spotlights = {}, season = DEFAULT_SEASON) {
  const hero = (spotlights?.hotPlayers || [])[0] || (spotlights?.topRookies || [])[0] || null
  return {
    key: 'player-pulse',
    variant: 'player',
    title: TEXT.playerCardTitle,
    eyebrow: `${season} ${TEXT.playerCardEyebrow}`,
    headline: firstNonBlank(hero?.player_name, TEXT.noData),
    meta: hero ? buildPlayerMeta(hero) : TEXT.noData,
    badge: hero ? `${formatDecimal(hero?.pts)} PPG` : '--',
    heroImageUrl: buildPlayerHeadshotUrl(hero?.player_id),
    routePath: '/lifestyle/news',
    items: buildPlayerItems(spotlights)
  }
}

export function buildLeaguePulseSection({ standings, spotlights } = {}) {
  const season = firstNonBlank(standings?.season, spotlights?.season, DEFAULT_SEASON)
  return {
    title: TEXT.sectionTitle,
    actionLabel: TEXT.actionLabel,
    actionPath: '/lifestyle/news',
    cards: [
      buildTeamPulseCard({ ...standings, season }),
      buildPlayerPulseCard(spotlights, season)
    ]
  }
}
