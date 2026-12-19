import { resolveRuntimePlatform } from '../platform'
import { writeDiagnosticLog } from './diagnosticLog'

interface BootProbeState {
  startedAt: number
  stages: string[]
}

type BootProbeRuntime = typeof globalThis & {
  __ballshowBootProbeState__?: BootProbeState
}

const BOOT_PROBE_MAX_LINES = 12
const SHOULD_LOG_BOOT_STAGE = resolveRuntimePlatform() !== 'mp-weixin'
const BOOT_PROBE_LOG_PREFIX = '[ballshow-mobile][boot-probe]'
const BOOT_PROBE_FLUSH_LOG_PREFIX = '[ballshow-mobile][boot-probe:flush]'

const getRuntimeScope = (): BootProbeRuntime => globalThis as BootProbeRuntime

const getState = () => {
  const runtimeScope = getRuntimeScope()

  if (!runtimeScope.__ballshowBootProbeState__) {
    runtimeScope.__ballshowBootProbeState__ = {
      startedAt: Date.now(),
      stages: []
    }
  }

  return runtimeScope.__ballshowBootProbeState__
}

const buildSummary = (state: BootProbeState) =>
  state.stages.slice(-BOOT_PROBE_MAX_LINES).join('\n').slice(0, 900)

export const markServiceBootStage = (stage: string) => {
  const state = getState()
  const elapsed = Date.now() - state.startedAt
  const normalizedStage = `[${elapsed}ms] ${stage}`
  state.stages.push(normalizedStage)
  if (state.stages.length > BOOT_PROBE_MAX_LINES * 3) {
    state.stages.splice(0, state.stages.length - BOOT_PROBE_MAX_LINES * 2)
  }
  if (SHOULD_LOG_BOOT_STAGE) {
    writeDiagnosticLog(BOOT_PROBE_LOG_PREFIX, normalizedStage)
  }
}

export const flushServiceBootProbeNow = () => {
  const summary = buildSummary(getState())
  if (!summary || !SHOULD_LOG_BOOT_STAGE) {
    return
  }

  writeDiagnosticLog(BOOT_PROBE_FLUSH_LOG_PREFIX, summary)
}
