import { nextTick, reactive, ref } from 'vue'
import { ElMessage } from '@/utils/element-message'
import {
  createDribbleSessionState,
  decorateDribbleTargets,
  tickDribbleSession,
} from './trainingDribbleRuntime.js'
import {
  createDefenseSessionState,
  decorateDefenseTargets,
} from './trainingDefenseRuntime.js'
import {
  createBaseTrainingSessionState,
  buildTrainingSummary,
  pauseTrainingSessionClock,
  tickBaseTrainingSessionState,
} from './trainingSessionState.js'
import { supportsManualPoseOverlay } from './trainingModeConfig.js'
import { getPoseLandmarker, resetPoseLandmarker, resetPoseSmoothing } from './trainingPoseDetection.js'
import { buildTrainingFrameSnapshot } from './frame/trainingFrameSnapshot.js'
import { createTrainingCameraDetectionLoop } from './frame/trainingCameraDetectionLoop.js'

import {
  createShootingSessionState,
  decorateShootingTargets,
} from './trainingShootingRuntime.js'
import {
  createSpotShootingSessionState,
  decorateSpotShootingTargets,
  tickSpotShootingSession,
} from './trainingSpotShootingRuntime.js'
import {
  createFreeThrowSessionState,
  decorateFreeThrowTargets,
  tickFreeThrowSession,
} from './trainingFreeThrowRuntime.js'
import {
  createCrossoverSessionState,
  decorateCrossoverTargets,
  tickCrossoverSession,
} from './trainingCrossoverRuntime.js'
import {
  processDribbleModeFrame,
  processShootingModeFrame,
  processStandardModeHit,
  processDefenseModeFrame,
  processSpotShootingModeEvent,
  processFreeThrowModeEvent,
  processCrossoverModeFrame,
} from './trainingModeFrameProcessors.js'
import {
  applyBallTrackingResult,
  clearBallTrackingState,
  getBallTrackingStatus,
} from './trainingBallTrackingState.js'
import { createRemoteBallTracking } from './useRemoteBallTracking.js'
import { createBallPointRuntime } from './ballPointRuntime.js'
import { createModeTarget, resolveModeTargets } from './trainingTargetResolver.js'
import { extractRealtimeBiomechanics } from './trainingBiomechanicsCalc.js'
import { createShotReleaseDetector } from './shotReleaseDetector.js'
import { createParabolicTrajectory } from './parabolicTrajectory.js'
import { pushShotArc } from '../components/training/trainingCanvasSpotShooting.js'
import { createRemoteShotTraining } from './shot/useRemoteShotTraining.js'
import {
  buildShotModeTargets,
  resolveShotHoopPosition,
  normalizeHoopBox,
} from './shot/shotHoopResolver.js'
import {
  appendCourtShot,
  buildShotMapEntry,
  buildShotModeStatePatch,
  summarizeCourtShots,
} from './shot/shotRuntimeSupport.js'
import { createConditionChecker } from './trainingConditionChecker.js'
import { calcSpotShootingScore, calcFreeThrowScore } from './trainingShotScoring.js'
import {
  createCalibrationState,
  startCalibration,
  tickCalibration,
  manualSetHoop,
  enterManualMode,
  isCalibrated,
  clearCalibration,
} from './trainingCalibration.js'

export function useLocalPoseTraining() {
  const selectedMode = ref('dribble_touch')
  const difficulty = ref(1)
  const isRunning = ref(false)
  const connecting = ref(false)
  const showSummary = ref(false)
  const summary = ref(null)
  const videoRef = ref(null)

  const frameData = reactive({
    keypoints: [],
    targets: [],
    tracking_point: null,
    tracking_source: '',
    ball_point: null,
    ball_box: null,
    display_ball_box: null,
    ball_point_ts: 0,
    rim_box: null,
    tracking_connection_lost: false,
    hand_boxes: [],
    hit_target_id: null,
    state: {},
    fps: 0,
    source_ts: 0,
    condition_warnings: [],
    calibration: createCalibrationState(),
  })

  let stream = null
  let trainingGeneration = 0
  let landmarker = null
  let lastFrameAt = 0
  let targetCursor = 0
  let lastHitAt = 0
  let lastScoredBallAt = 0
  let lastTrajectoryBallAt = 0
  let activeTargetId = null
  const ballPointRuntime = createBallPointRuntime()
  const conditionChecker = createConditionChecker()

  const shotReleaseDetector = createShotReleaseDetector()
  const parabolicTrajectory = createParabolicTrajectory()
  let lastReleasePoint = null
  const remoteShotState = {
    hoopPosition: null,
    courtCalibrated: false,
    pendingResults: [],
  }

  function normalizeShotHoopPosition(hoopPosition) {
    if (!hoopPosition) {
      return null
    }
    return buildShotModeTargets(hoopPosition)[0]?.displayBox || null
  }

  function clearShotHoopPosition() {
    remoteShotState.hoopPosition = null
    frameData.rim_box = null
  }

  function syncShotHoopPosition(hoopPosition, { syncRemote = false } = {}) {
    const normalizedHoopPosition = normalizeShotHoopPosition(hoopPosition)
    if (!normalizedHoopPosition) {
      return false
    }
    remoteShotState.hoopPosition = normalizedHoopPosition
    frameData.rim_box = normalizedHoopPosition
    if (syncRemote) {
      remoteShotTraining.setHoopPosition(normalizedHoopPosition)
    }
    return true
  }

  const remoteBallTracking = createRemoteBallTracking({
    onBallResult(message) {
      applyBallTrackingResult(frameData, message, performance.now())
      if (message?.rim_bbox && !isCalibrated(frameData.calibration)) {
        frameData.rim_box = {
          ...message.rim_bbox,
          source: 'rim_detection',
        }
      }
      frameData.tracking_connection_lost = false
      const center = message?.ball_center
      if (center) {
        ballPointRuntime.push(center, Number(message?.client_ts || 0), performance.now())
      }
    },
    onError() {
      clearBallTrackingState(frameData)
      frameData.hand_boxes = []
    },
    onConnected() {
      frameData.tracking_connection_lost = false
    },
    onReconnected() {
      frameData.tracking_connection_lost = false
    },
    onTrackingLost() {
      frameData.tracking_connection_lost = true
    },
  })

  const remoteShotTraining = createRemoteShotTraining({
    onFrameResult(message) {
      const receivedAt = performance.now()
      applyBallTrackingResult(frameData, message, receivedAt)

      const remoteHoop = message?.hoop_position || message?.state?.hoop_position || null
      if (remoteHoop && !isCalibrated(frameData.calibration)) {
        syncShotHoopPosition({
          ...remoteHoop,
          source: remoteHoop.source || 'training_ws',
        })
      }

      remoteShotState.courtCalibrated = Boolean(
        remoteShotState.courtCalibrated
        || message?.state?.court_calibrated
        || message?.court_position,
      )
      frameData.tracking_connection_lost = false
    },
    onShotResult(message) {
      frameData.tracking_connection_lost = false
      if (isCalibrated(frameData.calibration) && !frameData.calibration.fromCache) {
        remoteShotState.pendingResults.push(message)
      }
    },
    onError() {
      clearBallTrackingState(frameData)
      frameData.tracking_connection_lost = true
    },
    onConnected() {
      frameData.tracking_connection_lost = false
    },
    onReconnected() {
      frameData.tracking_connection_lost = false
      parabolicTrajectory.reset()
      lastReleasePoint = null
    },
    onTrackingLost() {
      clearBallTrackingState(frameData)
      frameData.tracking_connection_lost = true
    },
  })

  // 是否开启实时生物力学面板（默认开启，可由外部切换）
  let biomechanicsEnabled = true

  function syncState(nextState) {
    frameData.state = {
      ...nextState,
      mode: selectedMode.value,
      difficulty: difficulty.value,
      is_running: isRunning.value,
      // 实时生物力学数据挂载（如果已计算）
      biomechanics: biomechanicsEnabled ? frameData._biomechanics : undefined,
    }
  }

  function syncStatePatch(patch = {}) {
    syncState({
      ...frameData.state,
      ...patch,
    })
  }

  function setPoseOverlayVisible(visible) {
    if (!supportsManualPoseOverlay(selectedMode.value)) {
      return
    }
    syncStatePatch({
      show_pose_overlay: Boolean(visible),
    })
  }

  function resetFrameData() {
    targetCursor = 0
    lastHitAt = 0
    lastScoredBallAt = 0
    lastTrajectoryBallAt = 0
    activeTargetId = null
    resetPoseSmoothing()
    ballPointRuntime.reset()
    shotReleaseDetector.reset()
    parabolicTrajectory.reset()
    remoteShotState.hoopPosition = null
    remoteShotState.courtCalibrated = false
    remoteShotState.pendingResults = []
    frameData.keypoints = []
    frameData.targets = []
    frameData.tracking_point = null
    frameData.tracking_source = ''
    clearBallTrackingState(frameData)
    frameData.display_ball_box = null
    frameData.rim_box = null
    frameData.tracking_connection_lost = false
    frameData.hand_boxes = []
    frameData.hit_target_id = null
    frameData.state = {}
    frameData.fps = 0
    frameData.source_ts = 0
    frameData._biomechanics = null
    frameData.condition_warnings = []
    frameData.calibration = createCalibrationState()
    conditionChecker.reset()
    lastReleasePoint = null
  }

  function resolveShotModeHoopPosition(keypointMap = {}, fallbackPoint = null) {
    // 校准完成后直接使用校准位置，不走体态估算
    if (isCalibrated(frameData.calibration) && frameData.calibration.hoopPosition) {
      return normalizeHoopBox(frameData.calibration.hoopPosition, frameData.calibration.hoopPosition.source || 'calibrated')
    }
    return resolveShotHoopPosition({
      currentHoopPosition: remoteShotState.hoopPosition || frameData.rim_box || frameData.state.hoop_position || null,
      previousHoopPosition: frameData.state.hoop_position || remoteShotState.hoopPosition || null,
      keypointMap,
      fallbackPoint,
      mode: selectedMode.value,
    })
  }

  function consumeAuthoritativeShotResult() {
    if (!remoteShotState.pendingResults.length) {
      return null
    }
    return remoteShotState.pendingResults.shift()
  }

  function buildTargets(keypointMap = {}, fallbackPoint = null) {
    if (selectedMode.value === 'dribble_touch') {
      const currentTargetId = Number(frameData.state.current_target_id || 1)
      const rawTargets = resolveModeTargets(selectedMode.value, difficulty.value, currentTargetId, keypointMap)
      frameData.targets = decorateDribbleTargets(rawTargets, frameData.state)
      return
    }

    if (selectedMode.value === 'shooting_form') {
      const currentTargetId = Number(frameData.state.current_target_id || 1)
      const prevTargets = frameData.targets.length ? frameData.targets : undefined
      const rawTargets = resolveModeTargets(selectedMode.value, difficulty.value, currentTargetId, keypointMap, {
        shootingSide: frameData.state.shooting_side_locked || '',
        prevTargets,
      })
      frameData.targets = decorateShootingTargets(rawTargets, frameData.state)
      return
    }

    if (selectedMode.value === 'defense_slide') {
      const currentTargetId = Number(frameData.state.current_target_id || 1)
      const rawTargets = resolveModeTargets(selectedMode.value, difficulty.value, currentTargetId, keypointMap)
      frameData.targets = decorateDefenseTargets(rawTargets, frameData.state)
      return
    }

    if (selectedMode.value === 'spot_shooting') {
      const rawTargets = buildShotModeTargets(resolveShotModeHoopPosition(keypointMap, fallbackPoint))
      frameData.targets = decorateSpotShootingTargets(rawTargets, frameData.state)
      return
    }

    if (selectedMode.value === 'free_throw') {
      const rawTargets = buildShotModeTargets(resolveShotModeHoopPosition(keypointMap, fallbackPoint))
      frameData.targets = decorateFreeThrowTargets(rawTargets, frameData.state)
      return
    }

    if (selectedMode.value === 'crossover_drill') {
      const currentTargetId = Number(frameData.state.current_target_id || 1)
      const rawTargets = resolveModeTargets(selectedMode.value, difficulty.value, currentTargetId, keypointMap)
      frameData.targets = decorateCrossoverTargets(rawTargets, frameData.state)
      return
    }

    frameData.targets = activeTargetId
      ? resolveModeTargets(selectedMode.value, difficulty.value, activeTargetId, keypointMap)
      : []
  }

  function issueNextTarget(keypointMap = {}) {
    const nextTarget = createModeTarget(selectedMode.value, targetCursor, difficulty.value)
    activeTargetId = nextTarget?.id ?? null
    if (nextTarget) {
      targetCursor += 1
    }
    buildTargets(keypointMap)
    syncStatePatch({
      current_target_label: nextTarget?.label || '',
      targets_total: nextTarget ? Number(frameData.state.targets_total || 0) + 1 : Number(frameData.state.targets_total || 0),
    })
  }

  function processStandardHit(trackingPoint) {
    if (selectedMode.value === 'free_practice') {
      frameData.hit_target_id = null
      return
    }
    const result = processStandardModeHit({
      state: frameData.state,
      trackingPoint,
      targets: frameData.targets,
      now: performance.now(),
      lastHitAt,
    })
    lastHitAt = result.nextLastHitAt
    frameData.hit_target_id = result.hitTargetId
    if (!result.didHit) {
      return
    }
    syncState(result.nextState)
    issueNextTarget()
  }

  function processShootingFrame(shootingSignal, keypointMap, now) {
    const result = processShootingModeFrame({
      state: frameData.state,
      signal: shootingSignal,
      now,
    })

    syncState(result.nextState)
    frameData.hit_target_id = result.hitTargetId
    buildTargets(keypointMap)
  }

  function applyShotModeResult({
    isSpot,
    shotResult,
    now,
    keypointMap,
    trackingPoint,
    hoopPosition,
    courtPosition = null,
    arcHeight = null,
    releasePoint = null,
  }) {
    const runtimeResult = isSpot
      ? processSpotShootingModeEvent({ state: frameData.state, shotResult, now })
      : processFreeThrowModeEvent({ state: frameData.state, shotResult, now })
    const shotEntry = buildShotMapEntry({
      keypointMap,
      hoopPosition,
      fallbackPoint: trackingPoint,
      result: shotResult.result,
      fitResult: parabolicTrajectory.fitResult,
      courtPosition,
      arcHeight,
      releasePoint,
      timestamp: Date.now(),
    })
    const courtShots = appendCourtShot(frameData.state.court_shots, shotEntry)

    syncState({
      ...runtimeResult.nextState,
      hoop_position: hoopPosition,
      court_calibrated: Boolean(frameData.state.court_calibrated) || Boolean(courtPosition),
      court_shots: courtShots,
      shot_map_summary: summarizeCourtShots(courtShots),
    })
  }

  function updateFromLandmarks(landmarks, now) {
    const {
      keypoints,
      keypointMap,
      poseMetrics,
      poseTrackingPoint,
      shootingSignal,
      needsBallTracking,
      needsShotTracking,
      handBoxes,
      freshBallTracking,
      controlSignal,
      trackingPoint,
      trackingSource,
    } = buildTrainingFrameSnapshot({
      landmarks,
      mode: selectedMode.value,
      frameData,
      ballPointRuntime,
      now,
    })

    frameData.keypoints = keypoints
    frameData.tracking_point = trackingPoint
    frameData.tracking_source = trackingSource
    frameData.display_ball_box = controlSignal?.box || freshBallTracking.box
    frameData.hand_boxes = handBoxes
    frameData.source_ts = now
    frameData.fps = lastFrameAt ? Math.round(1000 / Math.max(16, now - lastFrameAt)) : 0
    lastFrameAt = now

    // 实时生物力学计算（纯数学运算，< 1ms）
    frameData._biomechanics = biomechanicsEnabled
      ? extractRealtimeBiomechanics(
          keypoints,
          frameData.state.shooting_side_locked || '',
        )
      : null

    // 实时拍摄条件检测（纯计算，< 0.5ms）
    frameData.condition_warnings = conditionChecker.update(keypointMap, {
      mode: selectedMode.value,
      hoopPosition: remoteShotState.hoopPosition || frameData.rim_box || frameData.state.hoop_position || null,
    })

    if (needsBallTracking) {
      const isCrossover = selectedMode.value === 'crossover_drill'
      syncState(isCrossover ? tickCrossoverSession(frameData.state, now) : tickDribbleSession(frameData.state, now))
      syncStatePatch({
        ball_in_control: Boolean(controlSignal?.isControlled),
        control_hand_side: controlSignal?.handSide || '',
        control_seen_at: controlSignal?.isControlled ? freshBallTracking.seenAt : Number(frameData.state.control_seen_at || 0),
        control_score: Number(controlSignal?.overlapRatio || 0).toFixed(2),
        ball_ever_seen: Boolean(frameData.state.ball_ever_seen || freshBallTracking.point),
        ball_tracking_status: getBallTrackingStatus(frameData, now),
      })
      buildTargets(keypointMap)
      const processFrame = isCrossover ? processCrossoverModeFrame : processDribbleModeFrame
      const result = processFrame({
        state: frameData.state,
        trackingPoint: freshBallTracking.seenAt > lastScoredBallAt ? freshBallTracking.point : null,
        controlSignal,
        targets: frameData.targets,
        now,
      })
      syncState(result.nextState)
      frameData.hit_target_id = result.hitTargetId
      if (result.didHit) {
        lastScoredBallAt = freshBallTracking.seenAt
        buildTargets(keypointMap)
      }

      if (frameData.state.time_up) {
        stopTraining()
      }
      return
    }

    if (selectedMode.value === 'shooting_form') {
      buildTargets(keypointMap)
      processShootingFrame(shootingSignal, keypointMap, now)
      return
    }

    if (selectedMode.value === 'defense_slide') {
      buildTargets(keypointMap)

      const result = processDefenseModeFrame({
        state: frameData.state,
        trackingPoint: poseMetrics.hipCenter,
        feetVisible: Boolean(keypointMap.left_ankle && keypointMap.right_ankle),
        targets: frameData.targets,
        now,
      })
      syncState(result.nextState)
      frameData.hit_target_id = result.hitTargetId
      frameData.targets = decorateDefenseTargets(frameData.targets, frameData.state)
      return
    }

    if (needsShotTracking) {
      // 校准 tick（每帧驱动，直到校准完成）
      if (!isCalibrated(frameData.calibration)) {
        const detectedHoop = remoteShotState.hoopPosition || frameData.rim_box || null
        tickCalibration(frameData.calibration, detectedHoop, now)
        // 校准成功时，把篮筐位置注入
        if (isCalibrated(frameData.calibration) && frameData.calibration.hoopPosition) {
          syncShotHoopPosition(frameData.calibration.hoopPosition)
        }
      }

      const isSpot = selectedMode.value === 'spot_shooting'
      const isCalibrationBlocking = !isCalibrated(frameData.calibration) || Boolean(frameData.calibration.fromCache)
      const trackingUnavailable = frameData.tracking_connection_lost || !remoteShotTraining.isOpen
      syncState(
        isCalibrationBlocking || trackingUnavailable
          ? pauseTrainingSessionClock(frameData.state, now, { pause_label: isCalibrationBlocking ? '校准中' : '等待识别' })
          : (isSpot
              ? tickSpotShootingSession(frameData.state, now)
              : tickFreeThrowSession(frameData.state, now)),
      )
      buildTargets(keypointMap, trackingPoint || poseTrackingPoint)
      const ballStatus = getBallTrackingStatus(frameData, now)
      const hoopPosition = frameData.targets[0]?.displayBox || resolveShotModeHoopPosition(keypointMap, trackingPoint)
      syncStatePatch(buildShotModeStatePatch({
        state: frameData.state,
        now,
        hasBallThisFrame: Boolean(freshBallTracking.point),
        ballTrackingStatus: ballStatus,
        hoopPosition,
        courtCalibrated: remoteShotState.courtCalibrated,
        droppedFrames: remoteShotTraining.droppedFrames,
        trackingConnectionLost: frameData.tracking_connection_lost,
      }))
      syncStatePatch({ shot_tracking_unavailable: trackingUnavailable })
      if (isCalibrationBlocking) {
        remoteShotState.pendingResults.length = 0
        return
      }

      const authoritativeShotResult = consumeAuthoritativeShotResult()
      if (authoritativeShotResult) {
        const trajectoryPoints = authoritativeShotResult.trajectory?.length
          ? authoritativeShotResult.trajectory
          : parabolicTrajectory.getTrajectoryPoints()
        pushShotArc(
          parabolicTrajectory.getArcPoints(),
          trajectoryPoints,
          authoritativeShotResult.result,
          Date.now(),
        )
        applyShotModeResult({
          isSpot,
          shotResult: authoritativeShotResult,
          now,
          keypointMap,
          trackingPoint,
          hoopPosition,
          courtPosition: authoritativeShotResult.court_position || null,
          arcHeight: authoritativeShotResult.arc_height ?? null,
          releasePoint: lastReleasePoint || keypointMap?.right_wrist || keypointMap?.left_wrist || null,
        })
        parabolicTrajectory.reset()
        lastReleasePoint = null
        return
      }

      if (shootingSignal) {
        const { released, event } = shotReleaseDetector.update(shootingSignal, now)
        if (released && event) {
          lastReleasePoint = event.releasePoint || null
          parabolicTrajectory.startCollection(now)
          lastTrajectoryBallAt = now
        }
      }

      if (parabolicTrajectory.isCollecting) {
        if (freshBallTracking.seenAt > lastTrajectoryBallAt) {
          parabolicTrajectory.addPoint(freshBallTracking.point, freshBallTracking.seenAt)
          lastTrajectoryBallAt = freshBallTracking.seenAt
          parabolicTrajectory.tryFit()
        }
        if (parabolicTrajectory.finishIfExpired(now)) {
          pushShotArc(parabolicTrajectory.getArcPoints(), parabolicTrajectory.getTrajectoryPoints(), 'pending', Date.now())
          parabolicTrajectory.reset()
        }
      }
      return
    }

    syncState(tickBaseTrainingSessionState(frameData.state, now))
    buildTargets(keypointMap)
    processStandardHit(trackingPoint)
  }

  const detectionLoop = createTrainingCameraDetectionLoop({
    videoRef,
    isActive: () => isRunning.value,
    getGeneration: () => trainingGeneration,
    getLandmarker: () => landmarker,
    onVideoFrame(video, timestamp) {
      if (selectedMode.value === 'spot_shooting' || selectedMode.value === 'free_throw') {
        remoteShotTraining.sendFrame(video, timestamp)
      } else {
        remoteBallTracking.sendFrame(video, timestamp)
      }
    },
    onFrame: updateFromLandmarks,
    onFailure(error) {
      resetPoseLandmarker()
      landmarker = null
      const message = error instanceof Error ? error.message : String(error)
      ElMessage.error(`训练识别中断：${message}`)
      cleanup(true)
    },
  })

  async function startTraining() {
    const generation = ++trainingGeneration
    connecting.value = true
    showSummary.value = false
    summary.value = null
    lastFrameAt = 0
    resetFrameData()

    try {
      const cameraRequest = navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 640, max: 1280 },
          height: { ideal: 480, max: 720 },
          frameRate: { ideal: 30, max: 30 },
          facingMode: 'user',
        },
      }).then((cameraStream) => {
        if (generation !== trainingGeneration) {
          cameraStream.getTracks().forEach((track) => track.stop())
          return null
        }
        stream = cameraStream
        return cameraStream
      })
      const [loadedLandmarker, cameraStream] = await Promise.all([
        getPoseLandmarker(),
        cameraRequest,
      ])
      if (generation !== trainingGeneration || !cameraStream) return
      landmarker = loadedLandmarker

      isRunning.value = true
      await nextTick()
      if (generation !== trainingGeneration) return
      const video = videoRef.value
      video.srcObject = stream
      await video.play()
      if (generation !== trainingGeneration) return

      const mode = selectedMode.value
      if (mode === 'dribble_touch') {
        syncState(createDribbleSessionState(performance.now()))
        buildTargets()
      } else if (mode === 'shooting_form') {
        syncState(createShootingSessionState(performance.now()))
        buildTargets()
      } else if (mode === 'defense_slide') {
        syncState(createDefenseSessionState(performance.now()))
        buildTargets()
      } else if (mode === 'spot_shooting' || mode === 'free_throw') {
        syncState(mode === 'spot_shooting'
          ? createSpotShootingSessionState(performance.now())
          : createFreeThrowSessionState(performance.now()))
        buildTargets()
      } else if (mode === 'crossover_drill') {
        syncState(createCrossoverSessionState(performance.now()))
        buildTargets()
      } else {
        syncState(createBaseTrainingSessionState(performance.now(), {
          levelLabel: 'LIVE',
          recognitionOverlaySeconds: mode === 'free_practice' ? 0 : 20,
        }))
        issueNextTarget()
      }

      if (mode === 'spot_shooting' || mode === 'free_throw') {
        void remoteShotTraining.start({ mode, difficulty: difficulty.value }).then((connected) => {
          if (generation !== trainingGeneration || !isRunning.value) return
          if (!connected) {
            frameData.tracking_connection_lost = true
            frameData.calibration.phase = 'failed'
            frameData.calibration.message = '投篮识别连接失败，请检查网络后重试。连接恢复后才能计分。'
            frameData.calibration.fromCache = false
            return
          }
          startCalibration(frameData.calibration)
          if (isCalibrated(frameData.calibration) && frameData.calibration.hoopPosition) {
            syncShotHoopPosition(frameData.calibration.hoopPosition)
          }
        }).catch((error) => {
          if (generation !== trainingGeneration || !isRunning.value) return
          frameData.tracking_connection_lost = true
          frameData.calibration.phase = 'failed'
          frameData.calibration.message = error instanceof Error ? error.message : String(error)
          frameData.calibration.fromCache = false
        })
      } else {
        void remoteBallTracking.start()
      }

      detectionLoop.start()
    } catch (error) {
      if (generation !== trainingGeneration) return
      ElMessage.error(`本地姿态加载失败：${error instanceof Error ? error.message : String(error)}`)
      cleanup(true)
    } finally {
      if (generation === trainingGeneration) connecting.value = false
    }
  }

  function stopTraining() {
    const courtShotSummary = summarizeCourtShots(frameData.state.court_shots)
    const baseSummary = buildTrainingSummary(frameData.state)
    const mode = selectedMode.value

    // 差异化评分：投篮模式使用新评分公式
    let shotScoreResult = null
    if (mode === 'spot_shooting') {
      shotScoreResult = calcSpotShootingScore({
        shotsMade: courtShotSummary.made_count,
        shotsTotal: courtShotSummary.shot_count,
        courtShots: courtShotSummary.shots || [],
        maxCombo: baseSummary.max_combo,
      })
    } else if (mode === 'free_throw') {
      shotScoreResult = calcFreeThrowScore({
        shotsMade: courtShotSummary.made_count,
        shotsTotal: courtShotSummary.shot_count,
        courtShots: courtShotSummary.shots || [],
        maxCombo: baseSummary.max_combo,
      })
    }

    summary.value = {
      ...baseSummary,
      shot_count: courtShotSummary.shot_count,
      made_count: courtShotSummary.made_count,
      shot_pct: Number(frameData.state.shot_pct || courtShotSummary.shot_pct || 0),
      court_shots: courtShotSummary.shots || [],
      // 投篮模式覆盖 score + 附带评分明细
      ...(shotScoreResult ? {
        score: shotScoreResult.score,
        score_breakdown: shotScoreResult.breakdown,
      } : {}),
    }
    showSummary.value = true
    cleanup(false)
  }

  function cleanup(resetSummary = true) {
    trainingGeneration += 1
    isRunning.value = false
    connecting.value = false
    lastFrameAt = 0

    detectionLoop.stop()
    if (stream) {
      stream.getTracks().forEach((track) => track.stop())
      stream = null
    }

    remoteBallTracking.stop()
    remoteShotTraining.stop()

    if (videoRef.value) {
      videoRef.value.pause?.()
      videoRef.value.srcObject = null
    }
    if (resetSummary) {
      summary.value = null
      showSummary.value = false
    }

    resetFrameData()
  }

  return {
    selectedMode,
    difficulty,
    isRunning,
    connecting,
    showSummary,
    summary,
    videoRef,
    frameData,
    startTraining,
    stopTraining,
    setPoseOverlayVisible,
    cleanup,
    // 校准操作
    confirmCalibration() {
      if (frameData.calibration.fromCache && frameData.calibration.hoopPosition) {
        syncShotHoopPosition(frameData.calibration.hoopPosition, { syncRemote: true })
      }
      frameData.calibration.fromCache = false
    },
    manualCalibration() {
      enterManualMode(frameData.calibration)
    },
    setManualHoop(hoopPosition) {
      manualSetHoop(frameData.calibration, hoopPosition)
      syncShotHoopPosition(hoopPosition, { syncRemote: true })
    },
    recalibrate() {
      clearCalibration()
      clearShotHoopPosition()
      startCalibration(frameData.calibration)
      frameData.calibration.fromCache = false
    },
    skipCalibration() {
      clearShotHoopPosition()
      frameData.calibration.phase = 'calibrated'
      frameData.calibration.message = '已跳过校准，使用默认篮筐位置'
      frameData.calibration.fromCache = false
    },
  }
}
