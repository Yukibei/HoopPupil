const TERMINAL_ACTIONS = ['layup', 'shoot', 'dunk']
const LAYUP_KEYWORDS = ['layup', '上篮', '挑篮', '抛投']
const SHOOT_KEYWORDS = ['shoot', '投篮', '出手', '跳投', '中投', '三分']
const DUNK_KEYWORDS = ['dunk', '扣篮', '暴扣']
const FINISH_KEYWORDS = ['终结', '收球', '攻框', '近筐', '篮下', 'finish', 'release']

function toText(value) {
  return String(value || '').trim().toLowerCase()
}

function containsAny(source, keywords) {
  return keywords.some((keyword) => source.includes(keyword))
}

function firstText(...values) {
  return values.find((value) => String(value || '').trim()) || ''
}

function defaultLabel(actionType) {
  const labels = {
    shoot: '投篮',
    dribble: '运球',
    pass: '传球',
    defend: '防守',
    layup: '上篮',
    dunk: '扣篮'
  }
  return labels[actionType] || actionType || '--'
}

function compareScore(left, right) {
  return Number(left || 0) - Number(right || 0)
}

export function normalizeVideoActionType(typeLike, labelLike = '') {
  const raw = toText(firstText(typeLike, labelLike))
  if (!raw) return ''
  if (raw.includes('dribble') || raw.includes('运球')) return 'dribble'
  if (raw.includes('pass') || raw.includes('传球')) return 'pass'
  if (raw.includes('defend') || raw.includes('防守')) return 'defend'
  if (containsAny(raw, DUNK_KEYWORDS)) return 'dunk'
  if (containsAny(raw, LAYUP_KEYWORDS)) return 'layup'
  if (containsAny(raw, SHOOT_KEYWORDS)) return 'shoot'
  return raw
}

function findStageAction(stageAnalyses = []) {
  const recentStages = stageAnalyses.slice(-2).reverse()

  for (const stage of recentStages) {
    const text = toText(stage?.stageName || stage?.stage_name || stage?.name)
    if (containsAny(text, LAYUP_KEYWORDS)) return 'layup'
    if (containsAny(text, DUNK_KEYWORDS)) return 'dunk'
    if (containsAny(text, SHOOT_KEYWORDS)) return 'shoot'
  }

  return ''
}

function hasFinishSignal(stageAnalyses = []) {
  return stageAnalyses
    .slice(-2)
    .some((stage) => containsAny(toText(stage?.stageName || stage?.stage_name || stage?.name), FINISH_KEYWORDS))
}

function findCandidateForAction(actionCandidates = [], expectedAction) {
  return actionCandidates.find((candidate) => (
    normalizeVideoActionType(candidate?.actionType || candidate?.action_type, candidate?.actionLabel || candidate?.action_label) === expectedAction
  )) || null
}

function findBestTerminalCandidate(actionCandidates = []) {
  let best = null

  for (const candidate of actionCandidates) {
    const actionType = normalizeVideoActionType(candidate?.actionType || candidate?.action_type, candidate?.actionLabel || candidate?.action_label)
    if (!TERMINAL_ACTIONS.includes(actionType)) {
      continue
    }
    if (!best || compareScore(candidate?.score, best?.score) > 0) {
      best = candidate
    }
  }

  return best
}

export function resolveVideoPrimaryAction({
  actionType,
  actionLabel,
  jointEvidence,
  actionCandidates = [],
  stageAnalyses = []
} = {}) {
  const resolvedCurrentType = normalizeVideoActionType(actionType, actionLabel)
  const resolvedCurrentLabel = firstText(actionLabel, defaultLabel(resolvedCurrentType))
  const jointType = normalizeVideoActionType(
    jointEvidence?.finalAction || jointEvidence?.final_action,
    jointEvidence?.finalLabel || jointEvidence?.final_label
  )

  if (jointType) {
    return {
      actionType: jointType,
      actionLabel: firstText(jointEvidence?.finalLabel, jointEvidence?.final_label, defaultLabel(jointType))
    }
  }

  if (TERMINAL_ACTIONS.includes(resolvedCurrentType)) {
    return {
      actionType: resolvedCurrentType,
      actionLabel: resolvedCurrentLabel
    }
  }

  const stageAction = findStageAction(stageAnalyses)
  if (stageAction) {
    const candidate = findCandidateForAction(actionCandidates, stageAction)
    return {
      actionType: stageAction,
      actionLabel: firstText(candidate?.actionLabel, candidate?.action_label, defaultLabel(stageAction))
    }
  }

  if (hasFinishSignal(stageAnalyses)) {
    const candidate = findBestTerminalCandidate(actionCandidates)
    if (candidate) {
      const candidateAction = normalizeVideoActionType(candidate?.actionType || candidate?.action_type, candidate?.actionLabel || candidate?.action_label)
      return {
        actionType: candidateAction,
        actionLabel: firstText(candidate?.actionLabel, candidate?.action_label, defaultLabel(candidateAction))
      }
    }
  }

  return {
    actionType: resolvedCurrentType || 'shoot',
    actionLabel: resolvedCurrentLabel || defaultLabel(resolvedCurrentType || 'shoot')
  }
}
