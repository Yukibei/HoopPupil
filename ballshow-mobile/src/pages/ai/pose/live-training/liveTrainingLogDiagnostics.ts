export interface LiveTrainingLogTargetSummary {
  id: number
  status: string
}

export interface LiveTrainingLogProgressEvent {
  targetId: number
  previousCursor: number
  nextCursor: number
  reason: string
}

export interface LiveTrainingLogTargetSnapshot {
  source: 'host' | 'shell'
  activeTargetIndex: number
  activeId: number | null
  targets: LiveTrainingLogTargetSummary[]
}

export interface LiveTrainingLogDiagnosticIssue {
  code:
    | 'missing-expected-rev'
    | 'stale-rev'
    | 'dribble-timeout-progress'
    | 'target-id-above-visible-slots'
    | 'active-target-mismatch'
    | 'missing-shell-target-views'
  message: string
}

export interface LiveTrainingLogDiagnostics {
  revisions: string[]
  progressEvents: LiveTrainingLogProgressEvent[]
  targetSnapshots: LiveTrainingLogTargetSnapshot[]
  maxTargetId: number
  timeoutProgressCount: number
  hasShellTargetViews: boolean
  issues: LiveTrainingLogDiagnosticIssue[]
}

const parseJsonObject = (line: string): Record<string, unknown> | null => {
  const start = line.indexOf('{')
  if (start < 0) return null

  for (let end = line.lastIndexOf('}'); end > start; end = line.lastIndexOf('}', end - 1)) {
    try {
      return JSON.parse(line.slice(start, end + 1)) as Record<string, unknown>
    } catch {}
  }

  return null
}

const collectRevision = (line: string): string | null => {
  const json = parseJsonObject(line)
  const jsonRev = typeof json?.rev === 'string' ? json.rev.trim() : ''
  if (jsonRev) return jsonRev

  const summaryMatch = line.match(/\brev=([^\s,]+)/)
  if (summaryMatch?.[1]) return summaryMatch[1].trim()

  const shellMatch = line.match(/\[LIVE-TRAIN-SHELL]\s+rev,?\s+([^\s]+)/)
  return shellMatch?.[1]?.trim() || null
}

const toFiniteNumber = (value: unknown, fallback = 0) => {
  const numeric = Number(value)
  return Number.isFinite(numeric) ? numeric : fallback
}

const parseProgressEvent = (line: string): LiveTrainingLogProgressEvent | null => {
  if (!line.includes('score:target-progress')) return null
  const json = parseJsonObject(line)
  if (!json || json.mode !== 'dribble_touch') return null
  return {
    targetId: toFiniteNumber(json.targetId),
    previousCursor: toFiniteNumber(json.previousCursor),
    nextCursor: toFiniteNumber(json.nextCursor),
    reason: String(json.reason || '')
  }
}

const parseTargets = (value: unknown): LiveTrainingLogTargetSummary[] => {
  if (!Array.isArray(value)) return []
  return value
    .map((item) => {
      const target = item as { id?: unknown; status?: unknown }
      return {
        id: toFiniteNumber(target.id, Number.NaN),
        status: String(target.status || 'pending')
      }
    })
    .filter((item) => Number.isFinite(item.id))
}

const parseTargetSnapshot = (line: string): LiveTrainingLogTargetSnapshot | null => {
  const isHost = line.includes('overlay:targets')
  const isShell = line.includes('[LIVE-TRAIN-SHELL] target-views')
  if (!isHost && !isShell) return null

  const json = parseJsonObject(line)
  const targets = parseTargets(json?.targets)
  if (!targets.length) return null

  return {
    source: isHost ? 'host' : 'shell',
    activeTargetIndex: toFiniteNumber(json?.activeTargetIndex),
    activeId: targets.find((target) => target.status === 'active')?.id || null,
    targets
  }
}

const pushIssue = (
  issues: LiveTrainingLogDiagnosticIssue[],
  code: LiveTrainingLogDiagnosticIssue['code'],
  message: string
) => {
  if (issues.some((issue) => issue.code === code && issue.message === message)) return
  issues.push({ code, message })
}

const findActiveMismatches = (snapshots: LiveTrainingLogTargetSnapshot[]) => {
  const mismatches: string[] = []
  for (let index = 0; index < snapshots.length - 1; index += 1) {
    const host = snapshots[index]
    const shell = snapshots[index + 1]
    if (host.source !== 'host' || shell.source !== 'shell') continue
    if (host.activeId !== null && shell.activeId !== null && host.activeId !== shell.activeId) {
      mismatches.push(`host=${host.activeId}, shell=${shell.activeId}`)
    }
  }
  return mismatches
}

export const analyzeLiveTrainingLog = (
  content: string,
  expectedRevision: string,
  visibleSlotCount = 4
): LiveTrainingLogDiagnostics => {
  const revisions = new Set<string>()
  const progressEvents: LiveTrainingLogProgressEvent[] = []
  const targetSnapshots: LiveTrainingLogTargetSnapshot[] = []

  content.split(/\r?\n/).forEach((line) => {
    const revision = collectRevision(line)
    if (revision) revisions.add(revision)

    const progress = parseProgressEvent(line)
    if (progress) progressEvents.push(progress)

    const snapshot = parseTargetSnapshot(line)
    if (snapshot) targetSnapshots.push(snapshot)
  })

  const targetIds = [
    ...progressEvents.map((item) => item.targetId),
    ...targetSnapshots.flatMap((snapshot) => snapshot.targets.map((target) => target.id))
  ].filter(Number.isFinite)
  const maxTargetId = targetIds.length ? Math.max(...targetIds) : 0
  const timeoutProgressCount = progressEvents.filter((item) => item.reason === 'timeout').length
  const revisionList = [...revisions]
  const hasShellTargetViews = targetSnapshots.some((snapshot) => snapshot.source === 'shell')
  const issues: LiveTrainingLogDiagnosticIssue[] = []

  if (!revisionList.includes(expectedRevision)) {
    pushIssue(issues, 'missing-expected-rev', `真机日志未出现当前版本 ${expectedRevision}`)
  }
  revisionList
    .filter((revision) => revision !== expectedRevision)
    .forEach((revision) => pushIssue(issues, 'stale-rev', `真机日志出现非当前版本 ${revision}`))
  if (timeoutProgressCount > 0) {
    pushIssue(issues, 'dribble-timeout-progress', `dribble_touch 仍有 ${timeoutProgressCount} 次 timeout 推进`)
  }
  if (maxTargetId > visibleSlotCount) {
    pushIssue(issues, 'target-id-above-visible-slots', `目标编号最大为 ${maxTargetId}，超过固定 ${visibleSlotCount} 槽`)
  }
  if (!hasShellTargetViews) {
    pushIssue(issues, 'missing-shell-target-views', '日志缺少壳层 target-views，无法确认 nvue 最终 active 状态')
  }
  findActiveMismatches(targetSnapshots).forEach((detail) => {
    pushIssue(issues, 'active-target-mismatch', `host overlay 与 shell active 不一致：${detail}`)
  })

  return {
    revisions: revisionList,
    progressEvents,
    targetSnapshots,
    maxTargetId,
    timeoutProgressCount,
    hasShellTargetViews,
    issues
  }
}
