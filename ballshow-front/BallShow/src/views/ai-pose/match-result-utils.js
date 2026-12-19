function normalizeSimilarity(similarityLike) {
  const raw = Number(similarityLike)
  if (!Number.isFinite(raw) || raw <= 0) return 0
  if (raw <= 1) return raw
  if (raw <= 100) return raw / 100
  return 1
}

function resolveTopLevelName(payload) {
  return payload?.topMatchName || payload?.top_match_name || payload?.playerName || payload?.starName || ''
}

function resolveTopLevelSimilarity(payload) {
  return normalizeSimilarity(
    payload?.similarity ?? payload?.score ?? payload?.overallSimilarity ?? payload?.overall_similarity
  )
}

export function buildDisplayMatches(payload, matchesLike) {
  const sourcePayload = payload && typeof payload === 'object' ? payload : {}
  const sourceMatches = Array.isArray(matchesLike)
    ? matchesLike
    : Array.isArray(sourcePayload.topMatches)
      ? sourcePayload.topMatches
      : []

  const topLevelName = resolveTopLevelName(sourcePayload)
  const topLevelSimilarity = resolveTopLevelSimilarity(sourcePayload)
  const hasExplicitTop1 = sourceMatches.some((match) => Number(match?.rank) === 1)

  const normalized = sourceMatches.map((match, index) => {
    const rank = Number.isFinite(Number(match?.rank)) ? Number(match.rank) : index + 1
    const isTop1 = hasExplicitTop1 ? rank === 1 : index === 0
    const similarity = normalizeSimilarity(
      match?.similarity ??
      match?.score ??
      match?.overallSimilarity ??
      match?.overall_similarity ??
      (isTop1 ? sourcePayload?.similarity ?? sourcePayload?.score ?? sourcePayload?.overallSimilarity ?? sourcePayload?.overall_similarity : undefined)
    )

    return {
      ...match,
      rank,
      starName: match?.starName || match?.playerName || (isTop1 ? topLevelName : ''),
      similarity
    }
  })

  if (normalized.length) {
    return normalized
  }

  if (topLevelName || topLevelSimilarity > 0) {
    return [
      {
        rank: 1,
        starName: topLevelName || 'Top 1',
        similarity: topLevelSimilarity
      }
    ]
  }

  return []
}

export function extractTopMatchSummary(payloadLike) {
  const payload = typeof payloadLike === 'string' ? JSON.parse(payloadLike) : payloadLike
  const matches = buildDisplayMatches(payload, Array.isArray(payload) ? payload : payload?.topMatches)
  const topMatch = matches.find((match) => match.rank === 1) || matches[0] || null

  return {
    matches,
    topMatchName: topMatch?.starName || resolveTopLevelName(payload) || '',
    topSimilarity: topMatch ? topMatch.similarity : resolveTopLevelSimilarity(payload)
  }
}

export function formatSimilarityPercent(similarityLike) {
  return Number((normalizeSimilarity(similarityLike) * 100).toFixed(1))
}
