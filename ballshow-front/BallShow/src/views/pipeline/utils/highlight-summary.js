import { matchesSelectedPlayer, resolvePlayerIdentity } from './player-identity'

export function normalizePlayerSegments(timeline, selectedPlayer) {
  const segments = Array.isArray(timeline?.segments) ? timeline.segments : []

  return segments
    .filter((segment) => matchesSelectedPlayer(segment, selectedPlayer))
    .map((segment, index) => {
      const startSec = Number(segment.startSec ?? segment.start_sec ?? 0) || 0
      const endSec = Number(segment.endSec ?? segment.end_sec ?? startSec) || startSec
      const identity = resolvePlayerIdentity(segment)
      return {
        uid: `${segment.startSec || segment.start_sec || index}-${segment.endSec || segment.end_sec || index}`,
        startSec,
        endSec,
        personId: identity.personId || null,
        playerId: identity.playerId || null,
        imgId: identity.imgId || '',
        durationSec: Math.max(0, endSec - startSec),
        frameCount: Number(segment.frameCount || segment.frame_count || 0) || 0,
        avgScore: Number(segment.avgScore || segment.avg_score || segment.score || 0) || 0
      }
    })
    .sort((a, b) => a.startSec - b.startSec)
}

export function buildHighlightReferenceSegments(segments, limit = 24) {
  const normalized = Array.isArray(segments)
    ? segments
      .map((segment) => {
        const startSec = Number(segment?.startSec)
        const endSec = Number(segment?.endSec)
        if (!Number.isFinite(startSec) || !Number.isFinite(endSec) || endSec <= startSec) {
          return null
        }
        return {
          start_sec: Number(startSec.toFixed(3)),
          end_sec: Number(endSec.toFixed(3)),
          person_id: Number(segment?.personId) || null,
          player_id: Number(segment?.playerId) || null,
          img_id: segment?.imgId || ''
        }
      })
      .filter(Boolean)
      .sort((left, right) => left.start_sec - right.start_sec)
    : []

  return limit > 0 ? normalized.slice(0, limit) : normalized
}

export function formatPipelineDuration(second) {
  const value = Math.max(0, Math.floor(Number(second) || 0))
  const min = Math.floor(value / 60)
  const sec = value % 60
  return `${min}分${String(sec).padStart(2, '0')}秒`
}
