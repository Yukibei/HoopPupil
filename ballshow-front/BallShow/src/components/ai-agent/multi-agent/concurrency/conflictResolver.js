import { compareRiskLevel, createDecisionCandidate } from '../agentRoleProtocol.js'

function isCandidateLocked(lockManager, ownerId, candidate) {
  if (!lockManager || !candidate?.pageId) return false
  return lockManager.isLocked(candidate.pageId, ownerId)
}

function compareCandidate(left, right, lockManager, ownerId) {
  const leftLocked = isCandidateLocked(lockManager, ownerId, left)
  const rightLocked = isCandidateLocked(lockManager, ownerId, right)
  if (leftLocked !== rightLocked) {
    return leftLocked ? 1 : -1
  }

  const riskCompare = compareRiskLevel(left.riskLevel, right.riskLevel)
  if (riskCompare !== 0) {
    return riskCompare
  }

  if (left.priority !== right.priority) {
    return right.priority - left.priority
  }

  if (left.confidence !== right.confidence) {
    return right.confidence - left.confidence
  }

  return String(left.candidateId).localeCompare(String(right.candidateId))
}

function summarizeLosers(losers = []) {
  return losers
    .map((candidate) => {
      const target = candidate.pageId || candidate.manifestKey || candidate.source
      return `${candidate.source}:${target}`
    })
    .join(', ')
}

export function resolveDecisionConflict(candidates = [], options = {}) {
  const normalized = candidates
    .map(createDecisionCandidate)
    .filter((candidate) => candidate.pageId || candidate.manifestKey || candidate.action.kind)

  if (normalized.length === 0) {
    return {
      winner: null,
      losers: [],
      reason: '未收到有效的路由候选'
    }
  }

  const sorted = [...normalized].sort((left, right) => (
    compareCandidate(left, right, options.lockManager, options.ownerId)
  ))
  const winner = sorted[0]
  const losers = sorted.slice(1)
  const reason = losers.length > 0
    ? `已选择 ${winner.source}，放弃 ${summarizeLosers(losers)}`
    : `已选择 ${winner.source}`

  return {
    winner,
    losers,
    reason
  }
}
