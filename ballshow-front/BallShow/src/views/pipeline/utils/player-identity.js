export function extractPidFromImgId(imgId) {
  if (!imgId) return ''
  const match = String(imgId).match(/^(\d+)_/)
  return match ? match[1] : ''
}

export function normalizeIdentityValue(value) {
  if (value === undefined || value === null) return ''
  return String(value).replace(/^#/, '').trim()
}

export function resolvePlayerIdentity(source = {}) {
  const rawImgId = source.imgId ?? source.img_id ?? ''
  const imgId = normalizeIdentityValue(rawImgId)
  const rawPlayerId = source.playerId ?? source.player_id ?? extractPidFromImgId(imgId)
  const playerId = normalizeIdentityValue(rawPlayerId)
  const personId = normalizeIdentityValue(source.personId ?? source.person_id ?? '')
  return {
    playerId,
    imgId,
    personId
  }
}

export function buildPlayerSelectionKey(source = {}) {
  const identity = resolvePlayerIdentity(source)
  if (identity.personId) return `person:${identity.personId}`
  if (identity.playerId) return `player:${identity.playerId}`
  if (identity.imgId) return `img:${identity.imgId}`
  return ''
}

export function formatPlayerName(playerId) {
  if (!playerId) return '未知球员'
  return /^\d+$/.test(String(playerId)) ? `编号 ${playerId}` : `球员 ${playerId}`
}

export function matchesSelectedPlayer(segment = {}, selectedPlayer = {}) {
  const segmentIdentity = resolvePlayerIdentity(segment)
  const selectedIdentity = resolvePlayerIdentity(selectedPlayer)
  if (selectedIdentity.personId) return segmentIdentity.personId === selectedIdentity.personId
  if (selectedIdentity.playerId) return segmentIdentity.playerId === selectedIdentity.playerId
  if (selectedIdentity.imgId) return segmentIdentity.imgId === selectedIdentity.imgId

  const selectedName = String(selectedPlayer.playerName || selectedPlayer.player_name || '').trim()
  const segmentName = String(segment.playerName || segment.player_name || '').trim()
  return Boolean(selectedName && segmentName && segmentName.includes(selectedName))
}
