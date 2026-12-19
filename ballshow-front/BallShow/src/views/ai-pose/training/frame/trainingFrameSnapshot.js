import {
  buildKeypointMap,
  buildKeypoints,
  resolveTrackedPoint,
  resolveTrackingPoint,
} from '../trainingPoseDetection.js'
import {
  buildDribbleHandBoxes,
  buildPoseMetrics,
  resolveBallControlSignal,
} from '../trainingDribbleGeometry.js'
import { resolveShootingSignal } from '../trainingShootingGeometry.js'
import { getFreshBallTracking } from '../trainingModeFrameProcessors.js'
import { resolveShotTrackingPoint } from '../shot/shotRuntimeSupport.js'
import { BALL_TRACKING_STALE_MS } from '../trainingBallTrackingState.js'

function isBallTrackingMode(mode) {
  return mode === 'dribble_touch' || mode === 'crossover_drill'
}

function isShotTrackingMode(mode) {
  return mode === 'spot_shooting' || mode === 'free_throw'
}

function resolveModeTracking({ mode, poseTrackingPoint, shootingSignal, freshBallTracking, controlSignal, smoothedBallPoint }) {
  if (isBallTrackingMode(mode)) {
    const effectiveBallPoint = smoothedBallPoint || freshBallTracking.point
    return {
      point: effectiveBallPoint || poseTrackingPoint,
      source: controlSignal?.isControlled
        ? 'ball_controlled'
        : (effectiveBallPoint ? 'ball' : (poseTrackingPoint ? 'pose' : '')),
    }
  }

  if (mode === 'shooting_form') {
    return {
      point: shootingSignal?.point || poseTrackingPoint,
      source: shootingSignal?.point ? 'shooting_pose' : (poseTrackingPoint ? 'pose' : ''),
    }
  }

  if (isShotTrackingMode(mode)) {
    return resolveShotTrackingPoint({
      ballPoint: freshBallTracking.point,
      shootingPoint: shootingSignal?.point,
      posePoint: poseTrackingPoint,
    })
  }

  return resolveTrackedPoint(mode, poseTrackingPoint, freshBallTracking.point)
}

export function buildTrainingFrameSnapshot({ landmarks, mode, frameData, ballPointRuntime, now }) {
  const keypoints = buildKeypoints(landmarks, now)
  const keypointMap = buildKeypointMap(keypoints)
  const poseMetrics = buildPoseMetrics(keypointMap)
  const poseTrackingPoint = resolveTrackingPoint(mode, keypointMap)
  const shootingSignal = ['shooting_form', 'spot_shooting', 'free_throw'].includes(mode)
    ? resolveShootingSignal(keypointMap, frameData.state.shooting_side_locked || '')
    : null
  const needsBallTracking = isBallTrackingMode(mode)
  const handBoxes = needsBallTracking ? buildDribbleHandBoxes(poseMetrics) : []
  const freshBallTracking = getFreshBallTracking(frameData, now, BALL_TRACKING_STALE_MS)
  const smoothedBallPoint = needsBallTracking ? ballPointRuntime.get(now) : null
  const controlPoint = smoothedBallPoint || freshBallTracking.point
  const controlSignal = needsBallTracking && freshBallTracking.point
    ? resolveBallControlSignal(freshBallTracking.box, handBoxes, controlPoint)
    : null
  const { point: trackingPoint, source: trackingSource } = resolveModeTracking({
    mode,
    poseTrackingPoint,
    shootingSignal,
    freshBallTracking,
    controlSignal,
    smoothedBallPoint,
  })

  return {
    keypoints,
    keypointMap,
    poseMetrics,
    poseTrackingPoint,
    shootingSignal,
    needsBallTracking,
    needsShotTracking: isShotTrackingMode(mode),
    handBoxes,
    freshBallTracking,
    controlSignal,
    trackingPoint,
    trackingSource,
  }
}
