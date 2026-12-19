import { readFileSync } from 'node:fs'

const assertEqual = (actual: unknown, expected: unknown, message: string) => {
  if (actual !== expected) {
    throw new Error(`${message}: expected ${String(expected)}, received ${String(actual)}`)
  }
}

const run = () => {
  const shellContent = readFileSync(
    new URL('../../src/pages/ai/pose/live-training-shell/index.nvue', import.meta.url),
    'utf8'
  )
  const shellStyle = readFileSync(
    new URL('../../src/pages/ai/pose/live-training-shell/index.css', import.meta.url),
    'utf8'
  )
  const shellSupport = readFileSync(
    new URL('../../src/pages/ai/pose/live-training-shell/trainingShellSupport.ts', import.meta.url),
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
  const hostContent = readFileSync(
    new URL('../../src/pages/ai/pose/live-training/index.vue', import.meta.url),
    'utf8'
  )
  const renderBridgeContent = readFileSync(
    new URL('../../src/pages/ai/pose/live-training/_components/AppPoseRenderBridge.vue', import.meta.url),
    'utf8'
  )

  assertEqual(
    shellContent.includes("this.openerEventChannel.on('probe:overlay'"),
    true,
    'training shell should listen for overlay updates from the host page'
  )
  assertEqual(
    shellContent.includes('handleHostOverlay(payload)'),
    true,
    'training shell should centralize overlay handling for eventChannel and global bus payloads'
  )
  assertEqual(
    shellContent.includes('if (!this.isCurrentSessionPayload(payload)) return'),
    true,
    'training shell should ignore overlay payloads from stale shell sessions'
  )
  assertEqual(
    shellContent.includes('training-shell__skeleton-line'),
    true,
    'training shell should render skeleton lines over the live preview'
  )
  assertEqual(
    shellContent.includes('training-shell__ball-box'),
    true,
    'training shell should render the basketball box over the live preview'
  )
  assertEqual(
    shellContent.includes('training-shell__hand-box'),
    true,
    'training shell should render the control hand box over the live preview'
  )
  assertEqual(
    shellContent.includes('training-shell__tracking-point'),
    true,
    'training shell should render the basketball tracking point over the live preview'
  )
  assertEqual(
    shellContent.includes('const SNAPSHOT_LOOP_INTERVAL_MS = 90'),
    true,
    'training shell should keep the snapshot cadence aligned with the tuned baseline interval'
  )
  assertEqual(
    shellContent.includes('const SNAPSHOT_WAIT_FOR_OVERLAY_ACK = false'),
    true,
    'training shell should run latest-only snapshots instead of waiting for overlay ack on every frame'
  )
  assertEqual(
    shellContent.includes('const SNAPSHOT_BUSY_RETRY_MS = 34'),
    true,
    'training shell should retry soon while a previous latency frame is waiting for t5'
  )
  assertEqual(
    shellContent.includes('const SNAPSHOT_WATCHDOG_TIMEOUT_MS = 900'),
    true,
    'training shell should release a hung snapshot quickly enough for realtime recovery'
  )
  assertEqual(
    shellContent.includes('const LATENCY_FRAME_T5_TIMEOUT_MS = 1200'),
    true,
    'training shell should release a frame when the t5 ack is lost instead of locking snapshot forever'
  )
  assertEqual(
    shellContent.includes('previous-frame-t5-timeout-release'),
    true,
    'training shell should log t5 timeout releases for latency debugging'
  )
  assertEqual(
    shellContent.includes('previous-frame-superseded-by-new-snapshot'),
    false,
    'training shell should not supersede active frames before the overlay ack because that causes jitter and cold-start churn'
  )
  assertEqual(
    shellContent.includes('previous-frame-not-t5'),
    false,
    'training shell should not skip a capture tick just because the previous overlay ack is late'
  )
  assertEqual(
    shellContent.includes('normalizedFrameId !== activeFrameId'),
    true,
    'training shell should ignore stale t5 ack messages from older completed frames'
  )
  assertEqual(
    hostContent.includes('latencyCompletedFrameId'),
    true,
    'host page should notify the training shell when a latency frame is completed or dropped'
  )
  assertEqual(
    renderBridgeContent.includes('const DETECTOR_PRIMARY_CREATE_TIMEOUT_MS'),
    false,
    'render bridge should remove the App-Plus primary detector path because it only adds cold-start waste'
  )
  assertEqual(
    renderBridgeContent.includes('const DETECTOR_CREATE_TIMEOUT_MS = 2500'),
    true,
    'render bridge should hard-cap total detector create time to 2500ms'
  )
  assertEqual(
    renderBridgeContent.includes('const DETECTOR_CREATE_FALLBACK_TIMEOUT_MS = 1200'),
    true,
    'render bridge should cap each fallback delegate attempt near the observed 1s success time'
  )
  assertEqual(
    renderBridgeContent.includes('const DETECTOR_CREATE_MAX_RETRIES'),
    false,
    'render bridge should not keep a retry loop that can burn startup time'
  )
  assertEqual(
    renderBridgeContent.includes("stage: 'primary'"),
    false,
    'render bridge should skip primary create in the App-Plus fallback path'
  )
  assertEqual(
    renderBridgeContent.includes('detector:create:primary-failed'),
    false,
    'render bridge should not log primary failures after removing the primary path'
  )
  assertEqual(
    renderBridgeContent.includes('hasRuntimeCacheHit = cachedMode === DETECTOR_RUNTIME_FALLBACK && cachedDelegateValid'),
    true,
    'render bridge should require both cached runtime mode and cached delegate before taking the cache hit path'
  )
  assertEqual(
    renderBridgeContent.includes("log('detector:create:fallback-attempt-failed'"),
    true,
    'render bridge should log the single bounded fallback attempt failure for diagnostics'
  )
  assertEqual(
    renderBridgeContent.includes('detectorTerminalFailed'),
    true,
    'render bridge should latch a terminal detector failure instead of starting another create round'
  )
  assertEqual(
    renderBridgeContent.includes("log('detector:terminal-failed'"),
    true,
    'render bridge should expose the terminal detector failure in apk logs'
  )
  assertEqual(
    renderBridgeContent.includes("log('detector:terminal-skip'"),
    true,
    'render bridge should log later create attempts skipped by the terminal latch'
  )
  assertEqual(
    renderBridgeContent.includes('detector-terminal-failed'),
    true,
    'render bridge should mark dropped frames after terminal failure with a distinct reason'
  )
  assertEqual(
    renderBridgeContent.includes('const DETECTOR_DELEGATE_CACHE_KEY = \'ballshow:live-training:detector-delegate:v1\''),
    true,
    'render bridge should persist delegate runtime cache to avoid repeated GPU/CPU probing'
  )
  assertEqual(
    renderBridgeContent.includes('const attemptDelegates = [firstDelegate, secondDelegate]'),
    true,
    'render bridge should allow at most one cached/CPU fallback attempt and one alternate delegate attempt'
  )
  assertEqual(
    renderBridgeContent.includes('const delegateOrder = cachedDelegate === DETECTOR_RUNTIME_CPU'),
    false,
    'render bridge should not restore the old delegate-order probing loop'
  )
  assertEqual(
    renderBridgeContent.includes('writeDetectorDelegateCache(delegate)'),
    true,
    'render bridge should cache the exact delegate that succeeded'
  )
  assertEqual(
    shellContent.includes('this.snapshotOnce(\'loop\', true)'),
    true,
    'training shell should use a completion-driven snapshot loop instead of a fixed interval that skips pending frames'
  )
  assertEqual(
    shellContent.includes('this.scheduleNextSnapshotLoop(0, true)'),
    true,
    'training shell should pull the next snapshot immediately after the active overlay frame commits'
  )
  assertEqual(
    shellContent.includes('this.scheduleNextSnapshotLoop(SNAPSHOT_BUSY_RETRY_MS, true)'),
    true,
    'training shell should poll briefly while waiting for t5 instead of releasing the active frame'
  )
  assertEqual(
    shellContent.includes('const OVERLAY_TWEEN_TICK_MS = 16'),
    true,
    'training shell should use short visual pose tween ticks between low-fps detection results'
  )
  assertEqual(
    shellContent.includes('const OVERLAY_TWEEN_ENABLED = true'),
    true,
    'training shell should enable pose tweening to smooth low-fps detection results'
  )
  assertEqual(
    shellContent.includes('displayPosePayload'),
    true,
    'training shell should render from a display pose payload so visual tweening does not change raw pose state'
  )
  assertEqual(
    shellContent.includes('applyPosePayload(payload?.posePayload || null)'),
    true,
    'training shell should route host pose updates through the visual tween helper'
  )
  assertEqual(
    shellContent.includes("this.emitStatus('snapshot:watchdog-release'"),
    true,
    'training shell should recover when a real-device snapshot callback is dropped'
  )
  assertEqual(
    shellContent.includes('const scale = Math.max(stageWidth / normalizedSourceWidth, stageHeight / normalizedSourceHeight)'),
    true,
    'training shell should project skeletons with cover scaling to match the full live-pusher preview'
  )
  assertEqual(
    shellStyle.includes('.training-shell__ball-box'),
    true,
    'training shell should define explicit basketball box styles'
  )
  assertEqual(
    shellStyle.includes('.training-shell__hand-box'),
    true,
    'training shell should define explicit control hand box styles'
  )
  assertEqual(
    shellStyle.includes('.training-shell__skeleton-line'),
    true,
    'training shell should define explicit skeleton line styles'
  )
  assertEqual(
    shellStyle.includes('height: 8px;')
      && shellStyle.includes('background-color: rgba(80, 220, 255, 0.9);'),
    true,
    'training shell should render skeleton lines visibly but lightly for real-device training feedback'
  )
  assertEqual(
    shellStyle.includes('border-width: 4px;') && shellStyle.includes('border-color: rgba(249, 115, 22, 0.92);'),
    true,
    'training shell should render basketball boxes with a visible but lightweight orange stroke'
  )
  assertEqual(
    shellStyle.includes('background-color: rgba(249, 115, 22, 0.12);'),
    true,
    'training shell basketball boxes should have a subtle orange fill'
  )
  assertEqual(
    shellContent.includes('const BALL_BOX_VISUAL_PADDING = 0.02')
      && shellContent.includes('const BALL_BOX_MAX_SIZE = 0.38')
      && shellContent.includes('const BALL_BOX_MIN_DIAMETER_PX = 58')
      && shellContent.includes('Math.min(this.projection.drawWidth, this.projection.drawHeight)'),
    true,
    'training shell should draw basketball boxes as pixel circles so landscape projection cannot stretch them into ellipses'
  )
  assertEqual(
    shellContent.includes('* 0.55'),
    false,
    'training shell should not keep the old ball box shrink ratio'
  )
  assertEqual(
    shellStyle.includes('.training-shell__target {\n  position: absolute;\n  z-index: 13;\n  width: 70px;')
      && shellStyle.includes('.training-shell__target--active {\n  z-index: 15;\n  width: 82px;')
      && shellStyle.includes('background-color: rgba(250, 204, 21, 0.74);')
      && shellStyle.includes('background-color: rgba(249, 115, 22, 0.96);'),
    false,
    'training shell should no longer render oversized dribble markers that obscure the ball and hands'
  )
  assertEqual(
    shellStyle.includes('.training-shell__target {\n  position: absolute;\n  z-index: 13;\n  width: 60px;')
      && shellStyle.includes('.training-shell__target--active {\n  z-index: 15;\n  width: 70px;'),
    true,
    'training shell dribble targets should stay clear but lighter than the previous oversized version'
  )
  assertEqual(
    shellContent.includes('this.overlayState?.handBox'),
    true,
    'training shell should project handBox from the host overlay state'
  )
  assertEqual(
    shellContent.includes('v-if="handBoxStyle && !ballBoxStyle"')
      && shellContent.includes('v-if="trackingPointStyle && !ballBoxStyle"'),
    true,
    'training shell should hide hand and tracking helpers once the real basketball box is visible'
  )
  assertEqual(
    shellContent.includes('overlayMirrorX: false'),
    true,
    'training shell should default to no overlay mirror when preview and snapshot are both front-camera mirrored'
  )
  assertEqual(
    shellContent.includes("if (typeof payload?.overlayMirrorX === 'boolean')"),
    true,
    'training shell should receive overlay mirror projection state from the host page'
  )
  assertEqual(
    shellContent.includes('projectBoxLeft(box)'),
    true,
    'training shell should mirror detection box left positions instead of only mirroring points'
  )
  assertEqual(
    shellContent.includes('const MIN_POINT_CONFIDENCE = 0.12'),
    true,
    'training shell should use a relaxed point confidence threshold so partial app pose results still render'
  )
  assertEqual(
    shellStyle.includes('box-sizing:'),
    false,
    'training shell nvue styles should avoid unsupported box-sizing so detection boxes render consistently'
  )
  assertEqual(
    shellStyle.includes('background:'),
    false,
    'training shell nvue overlay styles should use explicit background-color properties'
  )
  assertEqual(
    shellStyle.includes('max-width:'),
    false,
    'training shell nvue styles should avoid unsupported max-width'
  )
  assertEqual(
    shellStyle.includes('min-width:'),
    false,
    'training shell nvue styles should avoid unsupported min-width'
  )
  assertEqual(
    shellStyle.includes('letter-spacing:'),
    false,
    'training shell nvue styles should avoid unsupported letter-spacing'
  )
  assertEqual(
    shellSupport.includes('const PREVIEW_READY_STATE_CODES = new Set([1007, 1008])'),
    true,
    'training shell should only treat first-frame live-pusher states as frame-ready for snapshot'
  )
  assertEqual(
    shellSupport.includes('Number(value)'),
    true,
    'training shell should normalize string state codes before ready-state comparison'
  )
  assertEqual(
    shellContent.includes('this.emitStatus(\'snapshot:blocked\''),
    true,
    'training shell should emit visible diagnostics when snapshot is blocked before preview is ready'
  )
  assertEqual(
    (shellContent.match(/modeKey: this\.modeKey/g) || []).length >= 4,
    true,
    'training shell host payloads should carry modeKey so a recreated host page can recover the selected mode'
  )
  assertEqual(
    (shellContent.match(/modeLabel: this\.modeLabel/g) || []).length >= 4,
    true,
    'training shell host payloads should carry modeLabel so recovery diagnostics keep the training context'
  )
  assertEqual(
    shellContent.includes("this.emitStatus('snapshot:watchdog-release'"),
    true,
    'training shell should emit visible diagnostics and continue when snapshot callbacks hang'
  )
  assertEqual(
    shellContent.includes("this.lastError = 'snapshot 未返回图片路径'"),
    true,
    'training shell should emit visible diagnostics when snapshot succeeds without a path'
  )
  assertEqual(
    shellContent.includes('nestedMessage.tempImagePath'),
    true,
    'training shell should parse app snapshot paths nested under result.message.tempImagePath'
  )
  assertEqual(
    shellContent.includes('parsedMessage.tempImagePath'),
    true,
    'training shell should parse app snapshot paths when result.message is a JSON string'
  )
  assertEqual(
    shellContent.includes('this.schedulePreviewAssumeReady(source)'),
    true,
    'training shell should continue after startPreview is invoked even when native ready events are missing'
  )
  assertEqual(
    shellContent.includes("this.emitStatus('preview:wait-frame'"),
    true,
    'training shell should wait for first-frame state instead of snapshotting after assume-ready'
  )
  assertEqual(
    shellContent.includes('errorPayloadPreview: previewPayload(error)'),
    true,
    'training shell should include raw error previews for real-device snapshot diagnostics'
  )
  assertEqual(
    shellContent.includes('transform:rotate(${angleDeg}deg);'),
    true,
    'training shell should rotate skeleton lines with deg units for nvue compatibility'
  )
  assertEqual(
    shellSupport.includes('const BOTTOM_ACTION_WIDTH_PX'),
    true,
    'training shell target layout should reserve the bottom action area'
  )
  assertEqual(
    shellSupport.includes('TARGET_MIN_GAP_PX'),
    true,
    'training shell target layout should keep target points from overlapping each other'
  )
  assertEqual(
    shellSupport.includes('normalizeTrainingShellTargets')
      && shellSupport.includes("index === safeActiveIndex")
      && shellSupport.includes("? 'active'")
      && shellSupport.includes("status === 'active' || status === 'pending'"),
    true,
    'training shell should restore active style and hide completed targets when refreshed overlay payloads omit active status'
  )
  assertEqual(
    shellSupport.split(/\r?\n/).length <= 300,
    true,
    'training shell support should stay below the project 300-line dynamic-file limit'
  )
  assertEqual(
    relayContent.split(/\r?\n/).length <= 300,
    true,
    'training shell relay should stay below the project 300-line dynamic-file limit'
  )
  assertEqual(
    overlayContent.split(/\r?\n/).length <= 300,
    true,
    'training shell overlay contract should stay below the project 300-line dynamic-file limit'
  )
  assertEqual(
    overlayContent.includes('parseNativeCoverOverlayState')
      && overlayContent.includes('clampTrainingUnit'),
    true,
    'training shell overlay contract should also own shared overlay parsing and unit clamping helpers'
  )

  console.log('Live training shell overlay tests passed.')
}

run()
