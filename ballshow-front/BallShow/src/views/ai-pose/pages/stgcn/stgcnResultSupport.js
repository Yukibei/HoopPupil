const ACTION_LABEL_MAP = {
  shoot: '投篮',
  jump_shot: '跳投',
  layup: '上篮',
  dribble: '运球',
  pass: '传球',
  defend: '防守',
  defense: '防守',
  dunk: '扣篮'
}

function pickFirst(source, keys, fallback = undefined) {
  for (const key of keys) {
    const value = source?.[key]
    if (value !== undefined && value !== null && value !== '') {
      return value
    }
  }
  return fallback
}

function resolveActionCandidates(payload) {
  const list = pickFirst(payload, ['actionCandidates', 'action_candidates'], [])
  if (!Array.isArray(list)) return []

  return list.map((item) => ({
    actionType: pickFirst(item, ['actionType', 'action_type'], ''),
    actionLabel: pickFirst(item, ['actionLabel', 'action_label'], ''),
    score: Number(pickFirst(item, ['score'], 0) || 0)
  }))
}

function findCandidate(candidates, actionType, actionLabel) {
  if (!Array.isArray(candidates) || !candidates.length) return null

  if (actionType) {
    const typed = candidates.find((item) => item.actionType === actionType)
    if (typed) return typed
  }

  if (actionLabel) {
    const labeled = candidates.find((item) => item.actionLabel === actionLabel)
    if (labeled) return labeled
  }

  return candidates[0] || null
}

function toActionLabel(actionType) {
  return ACTION_LABEL_MAP[String(actionType || '').trim().toLowerCase()] || ''
}

export function resolveStgcnPrimaryResult(payload = {}) {
  const candidates = resolveActionCandidates(payload)
  const jointEvidence = pickFirst(payload, ['jointEvidence', 'joint_evidence'], null)
  const finalAction = pickFirst(jointEvidence, ['finalAction', 'final_action'], '')
  const finalLabel = pickFirst(jointEvidence, ['finalLabel', 'final_label'], '')
  const primaryCandidate = findCandidate(candidates, finalAction, finalLabel)
  const actionType = finalAction || primaryCandidate?.actionType || pickFirst(payload, ['actionType', 'action_type'], '')
  const actionLabel = (
    finalLabel ||
    primaryCandidate?.actionLabel ||
    toActionLabel(actionType) ||
    pickFirst(payload, ['actionLabel', 'action_label'], '') ||
    pickFirst(payload, ['ntuClassName', 'ntu_class_name'], '--')
  )
  const confidence = (
    primaryCandidate?.score ??
    pickFirst(jointEvidence, ['poseScore', 'pose_score'], undefined) ??
    pickFirst(payload, ['confidence', 'ntuConfidence', 'ntu_confidence'], 0)
  )

  return {
    actionLabel: actionLabel || '--',
    actionType: actionType || '',
    confidence,
    source: finalAction || finalLabel ? 'joint_evidence' : (primaryCandidate ? 'action_candidates' : 'stgcn')
  }
}
