import { readFileSync } from 'node:fs'

const assertEqual = (actual: unknown, expected: unknown, message: string) => {
  if (actual !== expected) {
    throw new Error(`${message}: expected ${String(expected)}, received ${String(actual)}`)
  }
}

const run = () => {
  const bridgeContent = readFileSync(
    new URL('../../src/pages/ai/pose/live-training/_components/AppPoseRenderBridge.vue', import.meta.url),
    'utf8'
  )
  const nvueFrameSourceContent = readFileSync(
    new URL('../../src/pages/ai/pose/live-training/createAppNvueTrainingFrameSource.ts', import.meta.url),
    'utf8'
  )
  const nvuePreviewContent = readFileSync(
    new URL('../../src/pages/ai/pose/live-training/preview-sub.nvue', import.meta.url),
    'utf8'
  )
  const pageLogicContent = readFileSync(
    new URL('../../src/pages/ai/pose/live-training/useLivePoseTrainingPage.ts', import.meta.url),
    'utf8'
  )
  const pageContent = readFileSync(
    new URL('../../src/pages/ai/pose/live-training/index.vue', import.meta.url),
    'utf8'
  )

  assertEqual(
    bridgeContent.includes("const fetchedModelAsset = await fetchModelAssetBuffer(preferredModelAssets)"),
    true,
    'app bridge should fetch model asset buffer before creating pose detector'
  )
  assertEqual(
    bridgeContent.includes("modelAssetBuffer: fetchedModelAsset.buffer"),
    true,
    'app bridge should create pose detector from fetched model buffer'
  )
  assertEqual(
    bridgeContent.includes("log('detector:model:fetch-ok'"),
    true,
    'app bridge should emit model fetch success log for apk validation'
  )
  assertEqual(
    bridgeContent.includes('pose-render-bridge__command-text'),
    true,
    'app bridge should expose commandJson through a hidden text node for renderjs fallback consumption'
  )
  assertEqual(
    bridgeContent.includes("this.consumeCurrentCommand('bootstrap', this.$ownerInstance)"),
    true,
    'app bridge should consume the current command immediately after renderjs bootstrap'
  )
  assertEqual(
    bridgeContent.includes('bootstrap:consume-current-command'),
    true,
    'app bridge should log bootstrap command consumption for apk diagnostics'
  )
  assertEqual(
    bridgeContent.includes('bootstrap:current-command-empty'),
    true,
    'app bridge should log empty bootstrap command state when renderjs cannot read the current command'
  )
  assertEqual(
    bridgeContent.includes('bootstrap:current-command-error'),
    true,
    'app bridge should log bootstrap command consumption errors'
  )
  assertEqual(
    bridgeContent.includes('this.bindCommandSource()'),
    true,
    'app bridge should keep a commandSource fallback when renderjs prop change is missed'
  )
  assertEqual(
    bridgeContent.includes('bridgeOwnerId: { type: String, default: \'\'}') ||
      bridgeContent.includes("bridgeOwnerId: { type: String, default: '' }"),
    true,
    'app bridge should receive an owner id for stale renderjs instance isolation'
  )
  assertEqual(
    bridgeContent.includes('isOwnedBridgeCommand(command)'),
    true,
    'app bridge should reject commands published for a different page bridge instance'
  )
  assertEqual(
    bridgeContent.includes('onCommandChange:skip-foreign-owner'),
    true,
    'app bridge should log skipped foreign-owner commands for real-device diagnosis'
  )
  assertEqual(
    bridgeContent.includes('queuedSnapshotPath'),
    false,
    'app bridge should not keep a pending snapshot queue in latest-only mode'
  )
  assertEqual(
    bridgeContent.includes('onSnapshotPathChange:cancel-inflight-latest-only'),
    true,
    'app bridge should cancel an inflight frame when a newer latest-only frame arrives'
  )
  assertEqual(
    bridgeContent.includes('stale-detect-result'),
    true,
    'app bridge should ignore MediaPipe results that belong to an older frame'
  )
  assertEqual(
    bridgeContent.includes('createPoseLandmarkerWithRuntimeFallback'),
    true,
    'app bridge should create pose detector through the bounded App-Plus runtime fallback path'
  )
  assertEqual(
    bridgeContent.includes('const DETECTOR_CREATE_TIMEOUT_MS = 2500'),
    true,
    'app bridge should hard-cap total detector create time during real-device validation'
  )
  assertEqual(
    bridgeContent.includes('const DETECTOR_CREATE_HEARTBEAT_MS = 1500'),
    true,
    'app bridge should emit detector creation heartbeat logs frequently during real-device validation'
  )
  assertEqual(
    bridgeContent.includes('detector:create:begin'),
    true,
    'app bridge should log detector creation start so apk diagnostics can confirm entry into the creation branch'
  )
  assertEqual(
    bridgeContent.includes('detector:create:fallback-begin'),
    true,
    'app bridge should log the direct fallback detector creation attempt'
  )
  assertEqual(
    bridgeContent.includes('detectorTerminalFailed'),
    true,
    'app bridge should latch detector terminal failure so later frames cannot restart creation'
  )
  assertEqual(
    bridgeContent.includes("log('detector:terminal-failed'"),
    true,
    'app bridge should log terminal detector failure for real-device diagnostics'
  )
  assertEqual(
    bridgeContent.includes("log('detector:terminal-skip'"),
    true,
    'app bridge should log skipped detector creation after terminal failure'
  )
  assertEqual(
    bridgeContent.includes('detector-terminal-failed'),
    true,
    'app bridge should drop frames with detector-terminal-failed after the latch trips'
  )
  assertEqual(
    bridgeContent.includes('maskOffscreenCanvasApis()'),
    true,
    'app bridge should be able to mask OffscreenCanvas APIs before retrying detector creation on real devices'
  )
  assertEqual(
    bridgeContent.includes('this.detectorEnabled && !this.detectorReady && !this.detectorLoading'),
    true,
    'app bridge should prewarm the pose detector as soon as the training command becomes active'
  )
  assertEqual(
    bridgeContent.includes('command.prewarmDetector === true && this.detectorEnabled'),
    true,
    'app bridge should support detector prewarm before the first snapshot arrives'
  )
  assertEqual(
    pageContent.includes('const stageBridgePrewarmDetector = computed(() => (') &&
      pageContent.includes("activeFrameSourceKind === 'app-live-pusher-nvue'") &&
      pageContent.includes('prewarmDetector: stageBridgePrewarmDetector.value'),
    true,
    'app live training should publish detector prewarm commands for the nvue shell path'
  )
  assertEqual(
    pageLogicContent.includes('const APP_BRIDGE_OVERLAY_PREDICT_BASE_MS = 60'),
    true,
    'app live training should keep a small baseline display-only prediction'
  )
  assertEqual(
    pageLogicContent.includes('const APP_BRIDGE_OVERLAY_PREDICT_AGE_WEIGHT = 0.45'),
    true,
    'app live training should scale prediction with measured frame age without over-shooting'
  )
  assertEqual(
    pageLogicContent.includes('const APP_BRIDGE_OVERLAY_MAX_PREDICT_MS = 220'),
    true,
    'app live training should cap display-only prediction tightly enough to reduce skeleton drift'
  )
  assertEqual(
    pageLogicContent.includes('const APP_BRIDGE_OVERLAY_MIN_MOVE_DISTANCE = 0.006'),
    true,
    'app live training should start prediction on smaller real motion in the low-fps snapshot path'
  )
  assertEqual(
    pageLogicContent.includes('APP_BRIDGE_OVERLAY_SYNTHETIC'),
    false,
    'app live training should not synthesize extra overlay frames when real detections are sparse'
  )
  assertEqual(
    pageLogicContent.includes('scheduleBridgeOverlaySyntheticFrames'),
    false,
    'app live training should avoid between-detection synthetic motion that can drift away from the player'
  )
  assertEqual(
    pageLogicContent.includes('const APP_BRIDGE_OVERLAY_FAST_MAX_STEP = 0.13'),
    true,
    'app live training keeps fast-movement display compensation bounded; tighter values like 0.10 caused jelly-feel lag, real fix is native camera path'
  )
  assertEqual(
    pageLogicContent.includes('const predictBridgeOverlayKeypoints = ('),
    true,
    'app live training should keep overlay-only prediction in a named helper'
  )
  assertEqual(
    pageLogicContent.includes("console.log('[LATENCY] overlay-predict'"),
    true,
    'app live training should log overlay prediction compensation for real-device tuning'
  )
  assertEqual(
    pageLogicContent.includes('publishBridgeOverlayPose(overlayKeypoints'),
    true,
    'app live training stage overlay should draw predicted keypoints'
  )
  assertEqual(
    pageLogicContent.includes('const APP_BRIDGE_FLICKER_HOLD_MS = 180'),
    true,
    'app live training should hold the previous bridge overlay pose briefly without adding visible lag'
  )
  assertEqual(
    pageLogicContent.includes('const APP_BRIDGE_FLICKER_REUSE_MAX_DISTANCE = 0.028'),
    true,
    'app live training should avoid pinning low-confidence joints to old positions during visible movement'
  )
  assertEqual(
    pageLogicContent.includes("console.log('[FLICKER] reuse-last-keypoints'"),
    true,
    'app live training should log each bridge overlay pose reuse for flicker diagnosis'
  )
  assertEqual(
    pageLogicContent.includes('resolveBridgeFlickerSafeKeypoints(rawStageKeypoints, serviceT4)'),
    true,
    'app live training should guard the displayed stage pose before overlay prediction'
  )
  assertEqual(
    pageLogicContent.includes("applyDetectedPoseFrame(flickerSafeStageKeypoints, payload.ts || Date.now(), 'bridge')"),
    true,
    'app live training decisions should consume the flicker-safe stage keypoints used by the overlay'
  )
  assertEqual(
    bridgeContent.includes('KEYPOINT_FAST_SMOOTHING_WEIGHT'),
    true,
    'app bridge should use faster pose smoothing for responsive mobile tracking'
  )
  assertEqual(
    bridgeContent.includes('const DETECT_INPUT_MAX_EDGE = 384'),
    true,
    'app bridge should use a lower realtime pose input size to reduce CPU latency on mobile'
  )
  assertEqual(
    bridgeContent.includes('const KEYPOINT_STILL_SMOOTHING_WEIGHT = 0.62'),
    true,
    'app bridge keeps still-player smoothing at 0.62 (new 62% / old 38%); lower values like 0.45 caused jelly-feel lag in real-device tests, real fix is native camera path'
  )
  assertEqual(
    bridgeContent.includes('const KEYPOINT_FAST_SMOOTHING_WEIGHT = 1'),
    true,
    'app bridge should snap to large player movement without adding smoothing lag'
  )
  assertEqual(
    bridgeContent.includes('const FLICKER_HOLD_MS = 250'),
    true,
    'app bridge should keep the last reliable keypoints for a short flicker guard window'
  )
  assertEqual(
    bridgeContent.includes('const FLICKER_REUSE_MAX_DISTANCE = 0.028'),
    true,
    'app bridge should trust moving low-confidence joints enough to reduce skeleton lag'
  )
  assertEqual(
    bridgeContent.includes("console.log('[FLICKER] reuse-last-keypoints'"),
    true,
    'app bridge should log every reused pose frame for real-device flicker validation'
  )
  assertEqual(
    bridgeContent.includes('mergeLowConfidenceKeypoints(raw)'),
    true,
    'app bridge should reuse individual previous keypoints instead of dropping a whole pose frame'
  )
  assertEqual(
    bridgeContent.includes('const LOCAL_BALL_DETECT_DISABLED = true'),
    true,
    'app bridge should temporarily disable local ball pixel scans while skeleton latency is the priority'
  )
  assertEqual(
    bridgeContent.includes('const BALL_TRACK_SMOOTHING_WEIGHT = 0.72'),
    true,
    'app bridge should reduce basketball tracker lag while preserving short-term stability'
  )
  assertEqual(
    bridgeContent.includes('const BALL_DETECT_MAX_EDGE = 320'),
    true,
    'app bridge should use a smaller local ball scan to keep skeleton tracking responsive'
  )
  assertEqual(
    bridgeContent.includes('DETECTOR_RUNTIME_MODE_CACHE_KEY'),
    true,
    'app bridge should cache the detector runtime mode after fallback succeeds'
  )
  assertEqual(
    bridgeContent.includes('detector:runtime-mode'),
    true,
    'app bridge should log the selected detector runtime mode'
  )
  assertEqual(
    bridgeContent.includes('resolveTrackedBallCandidate'),
    true,
    'app bridge should stabilize basketball boxes with a local track instead of single-frame jumps'
  )
  assertEqual(
    bridgeContent.includes('fitVisualBallBox')
      && bridgeContent.includes('const BALL_BOX_MAX_SIZE = 0.34')
      && bridgeContent.includes('this.latestOverlayState?.showSkeleton !== false'),
    true,
    'app bridge should draw basketball boxes with shared geometry and respect the skeleton toggle'
  )
  assertEqual(
    bridgeContent.includes('* 0.55'),
    false,
    'app bridge should not use the old ball box shrink ratio'
  )
  assertEqual(
    bridgeContent.includes('const directionToCenter = pointX < projection.offsetX + projection.drawWidth / 2 ? 1 : -1')
      || bridgeContent.includes('const badgeX = Math.max(minX, Math.min(maxX'),
    false,
    'app bridge dribble target ids should stay on the target point instead of using offset badges'
  )
  assertEqual(
    bridgeContent.includes("ctx.setFillStyle(isActive ? 'rgba(249, 115, 22, 0.96)' : 'rgba(250, 204, 21, 0.74)'")
      && bridgeContent.includes('ctx.fillText(String(target.id), x, y + (isActive ? 6 : 5))'),
    true,
    'app bridge dribble targets should render bright numbered circles without the previous oversized weight'
  )
  assertEqual(
    bridgeContent.includes('this.drawHandBox(ctx, projection, this.latestOverlayState.ballBox ? null : this.latestOverlayState.handBox)')
      && bridgeContent.includes('this.drawTrackingPoint(ctx, projection, this.latestOverlayState.ballBox ? null : this.latestOverlayState.trackingPoint)'),
    true,
    'app bridge should hide hand and tracking helper overlays when the basketball is visible'
  )
  assertEqual(
    bridgeContent.includes('BALL_MIN_LOCK_CONFIDENCE'),
    true,
    'app bridge should gate basketball boxes by confidence before reporting them'
  )
  assertEqual(
    bridgeContent.includes('resolveLocalBallCandidate'),
    true,
    'app bridge should run a local basketball candidate detector from snapshot pixels'
  )
  assertEqual(
    bridgeContent.includes('ballBox: ballCandidate ? ballCandidate.box : null'),
    true,
    'app bridge pose results should carry local basketball boxes back to the service layer'
  )
  assertEqual(
    pageLogicContent.includes("logLiveTrain('bridge:ballResult#' + bridgeBallResultCount"),
    true,
    'app live training should consume local bridge basketball results'
  )
  assertEqual(
    pageLogicContent.includes('box: null'),
    true,
    'dribble fallback should not draw a fake green basketball box when only the hand proxy is available'
  )
  assertEqual(
    pageLogicContent.includes('point: null'),
    true,
    'dribble fallback should not advance targets from a fake hand-proxy basketball point'
  )
  assertEqual(
    pageLogicContent.includes('APP_BRIDGE_BALL_MIN_CONFIDENCE'),
    true,
    'app live training should reject low-confidence bridge basketball boxes'
  )
  assertEqual(
    pageLogicContent.includes('filterBallCandidate') && pageLogicContent.includes("logLiveTrain('bridge:ballRejected#' + bridgeBallRejectedCount"),
    true,
    'app live training should reject oversized, top-region, and face-region basketball candidates before scoring'
  )
  assertEqual(
    pageLogicContent.includes("ballSnapshotSource = 'bridge'"),
    true,
    'app live training should track bridge-owned basketball snapshots separately for loss clearing'
  )
  assertEqual(
    bridgeContent.includes('static/models/pose_landmarker_lite.task') &&
      !bridgeContent.includes('static/models/pose_landmarker_lite.bin'),
    true,
    'app bridge should use the packaged .task pose model without the duplicate .bin fallback'
  )
  assertEqual(
    bridgeContent.includes('const selectPathBasedModelAsset = (preferredAssets) => preferredAssets[0] || null'),
    true,
    'path-based fallback should follow the same packaged model priority order as model fetching'
  )
  assertEqual(
    nvueFrameSourceContent.includes("eventName === 'probe:snapshot' || eventName === 'probe:snapshot-ready'"),
    true,
    'nvue frame source should accept dedicated snapshot events from preview shell'
  )
  assertEqual(
    nvueFrameSourceContent.includes('options.onSnapshotPath?.('),
    true,
    'nvue frame source should forward preview snapshot path back into the shared page state'
  )
  assertEqual(
    nvuePreviewContent.includes("this.emitEvent('probe:snapshot'"),
    true,
    'preview subnvue should report snapshot frames back to host bridge'
  )
  assertEqual(
    nvuePreviewContent.includes('snapshotOnce('),
    true,
    'preview subnvue should issue low-frequency snapshot requests after first frame ready'
  )
  assertEqual(
    nvuePreviewContent.includes('this.loopTimer = setInterval(() => this.snapshotOnce(\'loop\')'),
    true,
    'preview subnvue should keep a low-frequency snapshot loop alive while training runs'
  )
  assertEqual(
    nvuePreviewContent.includes('const LATENCY_FRAME_T5_TIMEOUT_MS = 1200'),
    true,
    'preview subnvue should release a latest-only frame when t5 ack is lost'
  )
  assertEqual(
    nvuePreviewContent.includes('previous-frame-t5-timeout-release'),
    true,
    'preview subnvue should log t5 timeout releases for real-device latency diagnosis'
  )
  assertEqual(
    pageLogicContent.includes('const bridgeInternalDetectorEnabled = true'),
    true,
    'app live training should enable local bridge detector once nvue snapshots are available'
  )
  assertEqual(
    pageContent.includes("import.meta.env.VITE_LIVE_TRAIN_DEBUG_EXPERIMENTS === '1'"),
    true,
    'app live training debug experiments should require an explicit development flag'
  )
  assertEqual(
    pageContent.includes('const showDebugExperiments = import.meta.env.DEV || isAppPlusRuntime'),
    false,
    'app live training should not expose debug experiment panels automatically on App-Plus'
  )
  assertEqual(
    pageContent.includes('if (showDebugExperiments) {\n    debugNvueSnapshotPath.value = path'),
    true,
    'normal training shell snapshots should not populate the nvue debug preview unless debug experiments are enabled'
  )
  assertEqual(
    pageContent.includes("uni.showToast({ title: '调试入口未开启', icon: 'none' })"),
    true,
    'debug probe navigation should be guarded when the explicit debug flag is disabled'
  )
  assertEqual(
    pageLogicContent.includes("const resumeTrainingShellSession = (reason = 'shell:resume')"),
    true,
    'app live training should expose a resume path when the nvue shell keeps running after page recreation'
  )
  assertEqual(
    pageLogicContent.includes("logLiveTrain('trainingShell:resume'"),
    true,
    'app live training should log nvue shell session recovery for real-device diagnostics'
  )
  assertEqual(
    pageContent.includes('const recoverTrainingShellSessionFromPayload = ('),
    true,
    'app live training page should recover the active nvue shell session from host event payloads'
  )
  assertEqual(
    pageContent.includes('recoverTrainingShellSessionFromPayload(eventName, payload)'),
    true,
    'training shell host events should restore the running session before dispatching snapshot/status payloads'
  )
  assertEqual(
    pageContent.includes("resumeTrainingShellSession(`host-event:${eventName}`)"),
    true,
    'training shell recovery should turn the page back into running mode after a host event'
  )
  assertEqual(
    pageContent.includes("&& ['closed', 'error'].includes(appNvueTrainingShellSessionState.phase)"),
    true,
    'training shell recovery should not revive a session that was already explicitly closed or errored'
  )
  assertEqual(
    pageContent.includes('const stageBridgeOwnerId = `stage-${bridgeOwnerSeed}`'),
    true,
    'app live training should scope stage bridge commands to the current page instance'
  )
  assertEqual(
    pageContent.includes('bridgeOwnerId: stageBridgeOwnerId'),
    true,
    'stage bridge commands should carry the current page bridge owner id'
  )
  assertEqual(
    pageContent.includes(':bridge-owner-id="stageBridgeOwnerId"'),
    true,
    'stage bridge components should receive the same owner id as stage commands'
  )
  assertEqual(
    pageContent.includes('&& !!currentSnapshotPath.value'),
    false,
    'stage bridge should mount before the first snapshot so the detector can prewarm'
  )

  console.log('Live training app bridge tests passed.')
}

run()
