import {
  buildPlayerSelectionKey,
  formatPlayerName,
  matchesSelectedPlayer,
  resolvePlayerIdentity
} from './player-identity'

function asArray(value) {
  return Array.isArray(value) ? value : []
}

function readTimestamp(value) {
  if (value == null || value === '') return null
  const timestamp = Number(value)
  return Number.isFinite(timestamp) && timestamp >= 0 ? timestamp : null
}

function pickTimelinePayload(raw) {
  if (raw && typeof raw === 'object' && raw.data && typeof raw.data === 'object') {
    return raw.data
  }
  return raw && typeof raw === 'object' ? raw : {}
}

export function normalizeVideoTimeline(raw) {
  const payload = pickTimelinePayload(raw)
  return {
    allResults: asArray(payload.allResults || payload.results || payload.all_results),
    segments: asArray(payload.segments || payload.segmentResults || payload.segment_results)
  }
}

export function extractDetectedPlayers(allResults, segments) {
  const map = new Map()
  const frameList = asArray(allResults)

  for (const item of frameList) {
    const identity = resolvePlayerIdentity(item)
    const key = buildPlayerSelectionKey(identity)
    if (!key) continue
    const timestamp = readTimestamp(item.timestampSec ?? item.timestamp_sec)
    if (!map.has(key)) {
      map.set(key, {
        selectionKey: key,
        personId: identity.personId || null,
        playerId: identity.playerId || null,
        imgId: identity.imgId || '',
        playerName: item.playerName || item.player_name || formatPlayerName(identity.playerId),
        avatarUrl: item.avatarUrl || item.avatar_url || '',
        appearances: 0,
        previewTime: timestamp,
        previewScore: null,
        thumbnailUrl: item.thumbnailUrl || item.thumbnail_url || item.frameImgUrl || '',
        bestScore: 0
      })
    }

    const target = map.get(key)
    target.appearances += 1
    const score = Number(item.score || 0) || 0
    if (timestamp !== null && (target.previewScore === null || score > target.previewScore)) {
      target.previewTime = timestamp
      target.previewScore = score
    }
    if (score >= target.bestScore) {
      target.bestScore = score
      target.playerName = item.playerName || item.player_name || target.playerName
      target.avatarUrl = item.avatarUrl || item.avatar_url || target.avatarUrl
      target.thumbnailUrl = item.thumbnailUrl || item.thumbnail_url || item.frameImgUrl || target.thumbnailUrl
      target.imgId = identity.imgId || target.imgId
      target.playerId = identity.playerId || target.playerId
    }
    if (identity.personId) {
      if (!target.personId) {
        target.personId = identity.personId
      } else if (target.personId !== identity.personId) {
        target.personId = null
      }
    }
  }

  if (map.size === 0) {
    for (const segment of asArray(segments)) {
      const identity = resolvePlayerIdentity(segment)
      const key = buildPlayerSelectionKey(identity)
      if (!key) continue
      if (!map.has(key)) {
        map.set(key, {
          selectionKey: key,
          personId: identity.personId || null,
          playerId: identity.playerId || null,
          imgId: identity.imgId || '',
          playerName: segment.playerName || segment.player_name || formatPlayerName(identity.playerId),
          avatarUrl: '',
          appearances: 0,
          previewTime: null,
          previewScore: null,
          thumbnailUrl: '',
          bestScore: Number(segment.avgScore || segment.avg_score || segment.score || 0) || 0
        })
      }

      const target = map.get(key)
      const frameCount = Number(segment.frameCount || segment.frame_count) || 1
      const timestamp = readTimestamp(segment.startSec ?? segment.start_sec)
      target.appearances += frameCount
      if (timestamp !== null && (target.previewScore === null || frameCount > target.previewScore)) {
        target.previewTime = timestamp
        target.previewScore = frameCount
      }
      target.imgId = identity.imgId || target.imgId
      target.playerId = identity.playerId || target.playerId
      if (identity.personId) {
        if (!target.personId) {
          target.personId = identity.personId
        } else if (target.personId !== identity.personId) {
          target.personId = null
        }
      }
    }
  }

  const players = [...map.values()].sort((a, b) => b.appearances - a.appearances)
  if (players.length <= 1) return players
  const filtered = players.filter((item, index) => item.appearances >= 2 || index === 0)
  return filtered.length > 0 ? filtered : players
}

export function findDetectedPlayer(players, selectedPlayer) {
  const list = asArray(players)
  if (!selectedPlayer) return null
  return list.find((player) => matchesSelectedPlayer(player, selectedPlayer)) || null
}
