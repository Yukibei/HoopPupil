import {
  listBasketballPlayerStats,
  listBasketballPlayers,
  listBasketballTeams,
  type BasketballPlayerQuery,
  type BasketballPlayerStatsQuery
} from '../../api/basketball.js'
import { buildTeamMap, normalizeBasketballPlayer, normalizeBasketballTeam } from './index.js'
import { collectPagedSample, mergeUniqueItemsByKey } from './paged.js'
import type { BasketballPlayerStat } from '../../api/basketball.js'
import type { NormalizedBasketballPlayer, NormalizedBasketballTeam } from './types.js'

interface LoadBasketballPlayerPageOptions {
  pageNum: number
  pageSize: number
  teamMap: Record<string, string>
  query?: Omit<BasketballPlayerQuery, 'pageNum' | 'pageSize'>
}

interface LoadBasketballPlayerSampleOptions {
  pageSize: number
  pageLimit: number
  teamMap: Record<string, string>
  query?: Omit<BasketballPlayerQuery, 'pageNum' | 'pageSize'>
}

interface LoadBasketballPlayerStatSampleOptions {
  pageSize: number
  pageLimit: number
  query?: Omit<BasketballPlayerStatsQuery, 'pageNum' | 'pageSize'>
}

export const mergeNormalizedBasketballPlayers = (
  currentPlayers: NormalizedBasketballPlayer[],
  nextPlayers: NormalizedBasketballPlayer[]
) => mergeUniqueItemsByKey(currentPlayers, nextPlayers, (player) => player.playerId)

export const loadBasketballTeamDirectory = async (pageSize: number) => {
  const response = await listBasketballTeams({
    pageNum: 1,
    pageSize
  })

  const rows = response.rows || []

  return {
    teams: rows.map(normalizeBasketballTeam),
    teamMap: buildTeamMap(rows),
    total: Number(response.total || rows.length)
  }
}

export const loadBasketballPlayerPage = async ({
  pageNum,
  pageSize,
  teamMap,
  query
}: LoadBasketballPlayerPageOptions) => {
  const response = await listBasketballPlayers({
    pageNum,
    pageSize,
    ...query
  })

  const rows = response.rows || []

  return {
    players: rows.map((player) => normalizeBasketballPlayer(player, teamMap)),
    total: Number(response.total || rows.length)
  }
}

export const loadSampledBasketballPlayers = async ({
  pageSize,
  pageLimit,
  teamMap,
  query
}: LoadBasketballPlayerSampleOptions) => {
  const result = await collectPagedSample({
    pageSize,
    pageLimit,
    fetchPage: ({ pageNum, pageSize: currentPageSize }) =>
      listBasketballPlayers({
        pageNum,
        pageSize: currentPageSize,
        ...query
      }),
    mapRows: (rows) => rows.map((player) => normalizeBasketballPlayer(player, teamMap)),
    mergeItems: mergeNormalizedBasketballPlayers
  })

  return {
    players: result.items,
    total: result.total
  }
}

export const loadSampledBasketballStats = async ({
  pageSize,
  pageLimit,
  query
}: LoadBasketballPlayerStatSampleOptions) => {
  const result = await collectPagedSample({
    pageSize,
    pageLimit,
    fetchPage: ({ pageNum, pageSize: currentPageSize }) =>
      listBasketballPlayerStats({
        pageNum,
        pageSize: currentPageSize,
        ...query
      })
  })

  return {
    stats: result.items as BasketballPlayerStat[],
    total: result.total
  }
}

export type { NormalizedBasketballPlayer, NormalizedBasketballTeam, BasketballPlayerStat }
