const NBA_TEAM_ID_BY_NAME: Record<string, string> = {
  Hawks: '1610612737',
  Atlanta: '1610612737',
  老鹰: '1610612737',
  Celtics: '1610612738',
  Boston: '1610612738',
  凯尔特人: '1610612738',
  Cavaliers: '1610612739',
  Cavs: '1610612739',
  Cleveland: '1610612739',
  骑士: '1610612739',
  Pelicans: '1610612740',
  'New Orleans': '1610612740',
  鹈鹕: '1610612740',
  Bulls: '1610612741',
  Chicago: '1610612741',
  公牛: '1610612741',
  Mavericks: '1610612742',
  Mavs: '1610612742',
  Dallas: '1610612742',
  独行侠: '1610612742',
  Nuggets: '1610612743',
  Denver: '1610612743',
  掘金: '1610612743',
  Warriors: '1610612744',
  'Golden State': '1610612744',
  勇士: '1610612744',
  Rockets: '1610612745',
  Houston: '1610612745',
  火箭: '1610612745',
  Clippers: '1610612746',
  'LA Clippers': '1610612746',
  快船: '1610612746',
  Lakers: '1610612747',
  'LA Lakers': '1610612747',
  湖人: '1610612747',
  Heat: '1610612748',
  Miami: '1610612748',
  热火: '1610612748',
  Bucks: '1610612749',
  Milwaukee: '1610612749',
  雄鹿: '1610612749',
  Timberwolves: '1610612750',
  Wolves: '1610612750',
  Minnesota: '1610612750',
  森林狼: '1610612750',
  Nets: '1610612751',
  Brooklyn: '1610612751',
  篮网: '1610612751',
  Knicks: '1610612752',
  'New York': '1610612752',
  尼克斯: '1610612752',
  Magic: '1610612753',
  Orlando: '1610612753',
  魔术: '1610612753',
  Pacers: '1610612754',
  Indiana: '1610612754',
  步行者: '1610612754',
  '76ers': '1610612755',
  Sixers: '1610612755',
  Philadelphia: '1610612755',
  '76人': '1610612755',
  Suns: '1610612756',
  Phoenix: '1610612756',
  太阳: '1610612756',
  'Trail Blazers': '1610612757',
  Blazers: '1610612757',
  Portland: '1610612757',
  开拓者: '1610612757',
  Kings: '1610612758',
  Sacramento: '1610612758',
  国王: '1610612758',
  Spurs: '1610612759',
  'San Antonio': '1610612759',
  马刺: '1610612759',
  Thunder: '1610612760',
  OKC: '1610612760',
  雷霆: '1610612760',
  Raptors: '1610612761',
  Toronto: '1610612761',
  猛龙: '1610612761',
  Jazz: '1610612762',
  Utah: '1610612762',
  爵士: '1610612762',
  Grizzlies: '1610612763',
  Memphis: '1610612763',
  灰熊: '1610612763',
  Wizards: '1610612764',
  Washington: '1610612764',
  奇才: '1610612764',
  Pistons: '1610612765',
  Detroit: '1610612765',
  活塞: '1610612765',
  Hornets: '1610612766',
  Charlotte: '1610612766',
  黄蜂: '1610612766'
}

const ESPN_TEAM_ABBR_BY_ID: Record<string, string> = {
  '1610612737': 'atl',
  '1610612738': 'bos',
  '1610612739': 'cle',
  '1610612740': 'no',
  '1610612741': 'chi',
  '1610612742': 'dal',
  '1610612743': 'den',
  '1610612744': 'gs',
  '1610612745': 'hou',
  '1610612746': 'lac',
  '1610612747': 'lal',
  '1610612748': 'mia',
  '1610612749': 'mil',
  '1610612750': 'min',
  '1610612751': 'bkn',
  '1610612752': 'ny',
  '1610612753': 'orl',
  '1610612754': 'ind',
  '1610612755': 'phi',
  '1610612756': 'phx',
  '1610612757': 'por',
  '1610612758': 'sac',
  '1610612759': 'sa',
  '1610612760': 'okc',
  '1610612761': 'tor',
  '1610612762': 'utah',
  '1610612763': 'mem',
  '1610612764': 'wsh',
  '1610612765': 'det',
  '1610612766': 'cha'
}

const buildNbaTeamLogoUrl = (teamId: string) => {
  const espnAbbr = ESPN_TEAM_ABBR_BY_ID[teamId]
  if (espnAbbr) {
    return `https://a.espncdn.com/i/teamlogos/nba/500/${espnAbbr}.png`
  }
  return ''
}

const normalizeTeamAlias = (teamName: string) => teamName.trim().toLowerCase()

export const resolveNbaTeamId = (teamName: string) => {
  const normalized = normalizeTeamAlias(teamName)
  const aliases = Object.entries(NBA_TEAM_ID_BY_NAME)
  const exactTeamId = aliases.find(([alias]) => normalizeTeamAlias(alias) === normalized)?.[1]

  if (exactTeamId) {
    return exactTeamId
  }

  return (
    aliases.find(([alias]) => {
      const normalizedAlias = normalizeTeamAlias(alias)
      return normalized.includes(normalizedAlias) || normalizedAlias.includes(normalized)
    })?.[1] || ''
  )
}

export const resolveNbaTeamLogoUrl = (teamName: string) => {
  const teamId = resolveNbaTeamId(teamName)
  return teamId ? buildNbaTeamLogoUrl(teamId) : ''
}
