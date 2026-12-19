import { readFileSync } from 'node:fs'

const assertEqual = (actual: unknown, expected: unknown, message: string) => {
  if (actual !== expected) {
    throw new Error(`${message}: expected ${String(expected)}, received ${String(actual)}`)
  }
}

const run = () => {
  const pageContent = readFileSync(
    new URL('../../src/pages/ai/pose/live-training/index.vue', import.meta.url),
    'utf8'
  )
  const shellContent = readFileSync(
    new URL('../../src/pages/ai/pose/live-training-shell/index.nvue', import.meta.url),
    'utf8'
  )
  const pageLogicContent = readFileSync(
    new URL('../../src/pages/ai/pose/live-training/useLivePoseTrainingPage.ts', import.meta.url),
    'utf8'
  )
  const relayContent = readFileSync(
    new URL('../../src/pages/ai/pose/live-training-shell/trainingShellRelay.ts', import.meta.url),
    'utf8'
  )
  const overlayContent = readFileSync(
    new URL('../../src/pages/ai/pose/live-training-shell/trainingShellOverlay.ts', import.meta.url),
    'utf8'
  )

  assertEqual(
    pageContent.includes('const startTrainingViaShell = async () => {'),
    true,
    'live training page should route app nvue start requests through the dedicated training shell launcher'
  )
  assertEqual(
    pageContent.includes('await startTrainingShellSession()'),
    true,
    'live training page should enter host-side running state before opening the dedicated training shell'
  )
  assertEqual(
    pageContent.includes('const bindTrainingShellEventChannel = (channel: TrainingShellEventChannel) => {')
      && pageContent.includes("'probe:snapshot-ready'"),
    true,
    'host page should listen for snapshot-ready events from the dedicated training shell'
  )
  assertEqual(
    pageContent.includes('bindTrainingShellEventChannel(channel)')
      && pageContent.includes("'probe:native-pose-result'"),
    true,
    'host page should listen for native pose results from the dedicated training shell'
  )
  assertEqual(
    pageContent.includes('bindTrainingShellEventChannel(channel)')
      && pageContent.includes("'probe:native-pose-fallback'"),
    true,
    'host page should listen for native pose fallback events from the dedicated training shell'
  )
  assertEqual(
    pageContent.includes('const handler = (payload: Record<string, unknown> | null | undefined) => {')
      && pageContent.includes('handleTrainingShellHostEvent({ eventName, payload })'),
    true,
    'host page should route eventChannel shell snapshots through the deduped host event handler'
  )
  assertEqual(
    pageContent.includes('const unbindTrainingShellEventChannel = () => {')
      && pageContent.includes('channel.off(item.eventName, item.handler)'),
    true,
    'host page should unbind old training shell eventChannel handlers before rebinding a new page instance'
  )
  assertEqual(
    pageContent.includes('const closeTrainingShellHostSession = (')
      && pageContent.includes('stopTrainingShellRelayPoll()')
      && pageContent.includes('endAppNvueTrainingShellSession(detail, errorMessage)'),
    true,
    'host page should centralize training shell cleanup when nativePoseOnly falls back'
  )
  assertEqual(
    pageContent.includes('closeTrainingShellHostSession(detail, message)')
      && pageContent.includes('stopTraining({ silent: true })'),
    true,
    'nativePoseOnly fallback should clear fixed shell state before returning to the host page'
  )
  assertEqual(
    pageContent.includes("currentSnapshotLatency.value = frameId > 0 && t0 > 0"),
    true,
    'host page should preserve shell frameId latency metadata before publishing bridge commands'
  )
  assertEqual(
    pageContent.includes("{ frameId, t0, t1, source: 'training-shell' }"),
    true,
    'host page should mark dedicated-shell snapshots with their original latency source'
  )
  assertEqual(
    pageContent.includes('frameId: snapshotLatency?.frameId || 0'),
    true,
    'stage bridge commands should use the original shell frameId instead of snapshotVersion'
  )
  assertEqual(
    pageContent.includes("const TRAINING_SHELL_HOST_EVENT = 'live-training-shell:host-event'"),
    true,
    'host page should define a global fallback event for training shell host messages'
  )
  assertEqual(
    pageContent.includes("const TRAINING_SHELL_OVERLAY_EVENT = 'live-training-shell:overlay'"),
    true,
    'host page should define a global fallback event for overlay pushes'
  )
  assertEqual(
    pageContent.includes('uni.$emit(TRAINING_SHELL_OVERLAY_EVENT, payload)'),
    true,
    'host page should push overlay state through the global fallback bus'
  )
  assertEqual(
    pageContent.includes('createTrainingShellOverlayPayload({')
      && pageContent.includes('buildTrainingShellOverlayDedupKey(payload)'),
    true,
    'host page should build and dedupe shell overlay payloads through the shared overlay contract'
  )
  assertEqual(
    pageContent.includes('uni.$on(TRAINING_SHELL_HOST_EVENT, handleTrainingShellHostEvent)'),
    true,
    'host page should listen to training shell host messages from the global fallback bus'
  )
  assertEqual(
    pageContent.includes('startTrainingShellRelayPoll(shellSessionId)'),
    true,
    'host page should poll the storage relay for training shell messages when native events are lost'
  )
  assertEqual(
    pageContent.includes("readTrainingShellRelayMessage(sessionId, 'host-event')"),
    true,
    'host page should consume host-event relay messages from the dedicated training shell'
  )
  assertEqual(
    pageContent.includes("writeTrainingShellRelayMessage(activeTrainingShellSessionId, 'overlay'"),
    true,
    'host page should mirror overlay payloads through the storage relay'
  )
  assertEqual(
    pageContent.includes('mirrored: overlayMirrorX.value'),
    true,
    'host page should pass the overlay mirror state into the dedicated training shell'
  )
  assertEqual(
    pageContent.includes('previewMirrored: previewMirrored.value')
      && pageContent.includes('snapshotMirrored: snapshotMirrored.value')
      && pageContent.includes('overlayMirrorX: overlayMirrorX.value'),
    true,
    'host page should pass split mirror states into the dedicated training shell'
  )
  assertEqual(
    pageContent.includes("writeTrainingShellRelayMessage(shellSessionId, 'command'"),
    true,
    'host page should mirror command payloads through the storage relay'
  )
  assertEqual(
    pageContent.includes("console.log(`${LIVE_TRAIN_LOG_PREFIX} shell:${eventName}`"),
    true,
    'host page should log training shell status and snapshot events for real-device debugging'
  )
  assertEqual(
    pageContent.includes('beginAppNvueTrainingShellSession(shellSessionId'),
    true,
    'host page should mark the dedicated training shell session active before navigateTo hides the host page'
  )
  assertEqual(
    pageContent.includes("emitTrainingShellOverlay('host:overlay-state-change')"),
    true,
    'host page should push overlay updates as soon as pose or scoring state changes'
  )
  assertEqual(
    shellContent.includes('normalizeTrainingShellConfig(query || {})'),
    true,
    'dedicated training shell should normalize route query payload into usable training config on load'
  )
  assertEqual(
    shellContent.includes("this.emitChannel('probe:snapshot-ready'"),
    true,
    'dedicated training shell should send snapshot-ready events back to the host page'
  )
  assertEqual(
    shellContent.includes("this.emitChannel('probe:native-pose-result'"),
    true,
    'dedicated training shell should send native pose results back to the host page'
  )
  assertEqual(
    shellContent.includes("this.emitChannel('probe:native-pose-fallback'"),
    true,
    'dedicated training shell should send native pose fallback events back to the host page'
  )
  assertEqual(
    shellContent.includes("void this.finishTraining(`nativePoseOnly:fallback:${reason}`)"),
    true,
    'dedicated training shell should exit after nativePoseOnly fallback so the transparent shell cannot overlap the host page'
  )
  assertEqual(
    shellContent.includes('uni.$emit(TRAINING_SHELL_HOST_EVENT, { eventName, payload })'),
    true,
    'dedicated training shell should mirror host-bound messages through the global fallback bus'
  )
  assertEqual(
    shellContent.includes('uni.$on(TRAINING_SHELL_OVERLAY_EVENT, this.handleHostOverlay)'),
    true,
    'dedicated training shell should listen for overlay updates from the global fallback bus'
  )
  assertEqual(
    shellContent.includes('this.unbindEventChannel()')
      && shellContent.includes("this.openerEventChannel.off('probe:command', this.handleHostCommand)")
      && shellContent.includes("this.openerEventChannel.off('probe:overlay', this.handleHostOverlay)"),
    true,
    'dedicated training shell should unbind opener eventChannel listeners across page relaunches'
  )
  assertEqual(
    shellContent.includes("if (typeof payload?.overlayMirrorX === 'boolean')"),
    true,
    'dedicated training shell should apply overlay mirror state from overlay payloads'
  )
  assertEqual(
    shellContent.includes('previewMirrored: this.previewMirrored')
      && shellContent.includes('snapshotMirrored: this.snapshotMirrored')
      && shellContent.includes('overlayMirrorX: this.overlayMirrorX'),
    true,
    'dedicated training shell should report split mirror states in host-bound messages'
  )
  assertEqual(
    shellContent.includes('setInterval(() => this.pollRelayMessages(), 180)')
      || shellContent.includes('safeSetInterval(() => this.pollRelayMessages(), 180)'),
    true,
    'dedicated training shell should poll the storage relay for host commands and overlays'
  )
  assertEqual(
    shellContent.includes("readTrainingShellRelayMessage(this.shellSessionId, 'command')"),
    true,
    'dedicated training shell should consume command relay messages'
  )
  assertEqual(
    shellContent.includes("readTrainingShellRelayMessage(this.shellSessionId, 'overlay')"),
    true,
    'dedicated training shell should consume overlay relay messages'
  )
  assertEqual(
    shellContent.includes("writeTrainingShellRelayMessage(this.shellSessionId, 'host-event'"),
    true,
    'dedicated training shell should mirror host-bound messages through the storage relay'
  )
  assertEqual(
    pageLogicContent.includes('const startTrainingShellSession = async () => {'),
    true,
    'live training page logic should expose a dedicated shell-session starter for app training'
  )
  assertEqual(
    relayContent.includes("export type TrainingShellRelayChannel = 'host-event' | 'command' | 'overlay'"),
    true,
    'training shell relay should define all storage relay channels'
  )
  assertEqual(
    relayContent.includes('uni.setStorageSync'),
    true,
    'training shell relay should persist cross-context messages into storage'
  )
  assertEqual(
    overlayContent.includes('export interface TrainingShellOverlayPayload')
      && overlayContent.includes('buildTrainingShellOverlayPayload')
      && overlayContent.includes('buildTrainingShellOverlayDedupKey'),
    true,
    'training shell overlay module should own the shared payload contract and dedupe key'
  )

  console.log('Live training shell route tests passed.')
}

run()
