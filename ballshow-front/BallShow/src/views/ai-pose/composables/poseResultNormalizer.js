const COCO_NAMES = [
  'nose', 'left_eye', 'right_eye', 'left_ear', 'right_ear',
  'left_shoulder', 'right_shoulder', 'left_elbow', 'right_elbow',
  'left_wrist', 'right_wrist', 'left_hip', 'right_hip',
  'left_knee', 'right_knee', 'left_ankle', 'right_ankle'
]

function toNum(value, fallback = 0) {
  const num = Number(value)
  return Number.isFinite(num) ? num : fallback
}

const MOJIBAKE_MARKERS = ['锛', '鏈', '鍔', '鐞', '浼', '鎶', '闃', '瑙', '璺', '绔', '鏍', '鍏', '鍙', '鍑', '鍘', '楂', '浣', '鏃', '鍓', '鏉', '鑲', '鑶', '鑵', '鈥', '�']

function mojibakeScore(text) {
  return MOJIBAKE_MARKERS.reduce((sum, marker) => sum + (String(text || '').split(marker).length - 1), 0)
}

function decodeMojibakeText(text) {
  const source = String(text || '')
  if (!source || mojibakeScore(source) <= 0) return source
  try {
    const bytes = new Uint8Array(Array.from(source).map((char) => char.charCodeAt(0) & 0xff))
    const decoded = new TextDecoder('utf-8', { fatal: false }).decode(bytes)
    return mojibakeScore(decoded) < mojibakeScore(source) ? decoded : source
  } catch {
    return source
  }
}

function deepDecodePayload(value) {
  if (typeof value === 'string') return decodeMojibakeText(value)
  if (Array.isArray(value)) return value.map((item) => deepDecodePayload(item))
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, deepDecodePayload(item)]))
  }
  return value
}

function canonicalKeypointName(nameLike, idx = -1) {
  const raw = String(nameLike || '').trim()
  const key = raw.toLowerCase().replace(/[\s-]/g, '_')

  const alias = {
    leftshoulder: 'left_shoulder',
    rightshoulder: 'right_shoulder',
    leftelbow: 'left_elbow',
    rightelbow: 'right_elbow',
    leftwrist: 'left_wrist',
    rightwrist: 'right_wrist',
    lefthip: 'left_hip',
    righthip: 'right_hip',
    leftknee: 'left_knee',
    rightknee: 'right_knee',
    leftankle: 'left_ankle',
    rightankle: 'right_ankle',
    l_shoulder: 'left_shoulder',
    r_shoulder: 'right_shoulder',
    l_elbow: 'left_elbow',
    r_elbow: 'right_elbow',
    l_wrist: 'left_wrist',
    r_wrist: 'right_wrist',
    l_hip: 'left_hip',
    r_hip: 'right_hip',
    l_knee: 'left_knee',
    r_knee: 'right_knee',
    l_ankle: 'left_ankle',
    r_ankle: 'right_ankle'
  }

  return alias[key] || COCO_NAMES[idx] || raw || `kp_${idx}`
}

export function normalizeActionType(typeLike, labelLike = '') {
  return normalizeVideoActionType(typeLike, labelLike) || 'shoot'
}

export function normalizeKeypoints(raw, ctx = {}) {
  if (!raw) return []

  let list = []

  if (Array.isArray(raw)) {
    if (raw.length && Array.isArray(raw[0])) {
      list = raw.map((value, idx) => ({
        name: canonicalKeypointName(COCO_NAMES[idx], idx),
        x: toNum(value[0]),
        y: toNum(value[1]),
        confidence: toNum(value[2], 1),
        z: toNum(value[3], 0)
      }))
    } else {
      list = raw.map((kp, idx) => ({
        name: canonicalKeypointName(kp?.name || kp?.jointName || kp?.joint || COCO_NAMES[idx], idx),
        x: toNum(kp?.x ?? kp?.px ?? kp?.X),
        y: toNum(kp?.y ?? kp?.py ?? kp?.Y),
        confidence: toNum(kp?.confidence ?? kp?.score ?? kp?.prob ?? kp?.c, 1),
        z: toNum(kp?.z ?? kp?.depth, 0)
      }))
    }
  } else if (typeof raw === 'object') {
    list = Object.keys(raw).map((name) => {
      const kp = raw[name] || {}
      return {
        name: canonicalKeypointName(name),
        x: toNum(kp.x ?? kp.px ?? kp.X),
        y: toNum(kp.y ?? kp.py ?? kp.Y),
        confidence: toNum(kp.confidence ?? kp.score ?? kp.prob ?? kp.c, 1),
        z: toNum(kp.z ?? kp.depth, 0)
      }
    })
  }

  if (!list.length) return []

  const maxX = Math.max(...list.map((kp) => toNum(kp.x, 0)), 0)
  const maxY = Math.max(...list.map((kp) => toNum(kp.y, 0)), 0)
  const needNormalize = maxX > 1.01 || maxY > 1.01
  const width = toNum(ctx.width || ctx.imageWidth || ctx.videoWidth || ctx.frameWidth, maxX || 1)
  const height = toNum(ctx.height || ctx.imageHeight || ctx.videoHeight || ctx.frameHeight, maxY || 1)

  return list.map((kp) => {
    let x = toNum(kp.x, 0)
    let y = toNum(kp.y, 0)
    if (needNormalize) {
      x = width > 0 ? x / width : x
      y = height > 0 ? y / height : y
    }

    return {
      name: kp.name,
      x: Math.max(0, Math.min(1, x)),
      y: Math.max(0, Math.min(1, y)),
      confidence: Math.max(0, Math.min(1, toNum(kp.confidence, 1))),
      z: toNum(kp.z, 0)
    }
  })
}

export function parseKeypointsFromJson(keypointsJson) {
  if (!keypointsJson) return []
  try {
    const parsed = typeof keypointsJson === 'string' ? JSON.parse(keypointsJson) : keypointsJson
    return normalizeKeypoints(parsed)
  } catch {
    return []
  }
}

function pickFirst(obj, keys, fallback = undefined) {
  for (const key of keys) {
    const value = obj?.[key]
    if (value !== undefined && value !== null && value !== '') {
      return value
    }
  }
  return fallback
}

function firstFrameWithKeypoints(frames) {
  return frames.find((frame) => Array.isArray(frame?.keypoints) && frame.keypoints.length) || frames[0]
}

function normalizeStageAnalysis(stage, idx = 0) {
  const source = stage || {}
  const stageIndex = toNum(pickFirst(source, ['stageIndex', 'stage_index', 'index'], idx + 1), idx + 1)
  const stageName = pickFirst(source, ['stageName', 'stage_name', 'name'], `阶段 ${stageIndex}`)
  const userScore = toNum(pickFirst(source, ['userScore', 'user_score', 'score'], 0), 0)
  const standardScore = toNum(pickFirst(source, ['standardScore', 'standard_score'], 100), 100)

  return {
    ...source,
    stageIndex,
    stage_index: stageIndex,
    stageName,
    stage_name: stageName,
    userScore,
    user_score: userScore,
    standardScore,
    standard_score: standardScore,
    deviation: pickFirst(source, ['deviation', 'diff', 'difference'], ''),
    suggestion: pickFirst(source, ['suggestion', 'advice', 'tip'], '')
  }
}

function normalizeSafetyDiagnosis(diagnosis) {
  const source = diagnosis || {}
  const jointName = pickFirst(source, ['jointName', 'joint_name', 'joint'], '')
  const currentAngle = toNum(pickFirst(source, ['currentAngle', 'current_angle', 'angle'], 0), 0)
  const safeRangeRaw = pickFirst(source, ['safeRange', 'safe_range'], [])
  const safeRange = Array.isArray(safeRangeRaw) ? safeRangeRaw : []
  const safeRangeMin = toNum(pickFirst(source, ['safeRangeMin', 'safe_range_min'], safeRange[0] ?? 0), 0)
  const safeRangeMax = toNum(pickFirst(source, ['safeRangeMax', 'safe_range_max'], safeRange[1] ?? 0), 0)
  const riskLevel = pickFirst(source, ['riskLevel', 'risk_level'], 'low')
  const injuryType = pickFirst(source, ['injuryType', 'injury_type'], '')

  return {
    ...source,
    jointName,
    joint_name: jointName,
    currentAngle,
    current_angle: currentAngle,
    safeRange: [safeRangeMin, safeRangeMax],
    safe_range: [safeRangeMin, safeRangeMax],
    safeRangeMin,
    safe_range_min: safeRangeMin,
    safeRangeMax,
    safe_range_max: safeRangeMax,
    riskLevel,
    risk_level: riskLevel,
    injuryType,
    injury_type: injuryType,
    suggestion: pickFirst(source, ['suggestion', 'advice', 'tip'], '')
  }
}

function normalizeActionCandidates(list = []) {
  if (!Array.isArray(list)) return []
  return list.map((item) => ({
    ...item,
    actionType: pickFirst(item, ['actionType', 'action_type'], ''),
    actionLabel: pickFirst(item, ['actionLabel', 'action_label'], ''),
    score: toNum(pickFirst(item, ['score'], 0), 0),
    source: pickFirst(item, ['source'], ''),
    reasons: Array.isArray(item?.reasons) ? item.reasons : []
  }))
}

function normalizeSpeedHeatmap(raw) {
  const source = raw || null
  if (!source || typeof source !== 'object') return null

  const bodyHeatmap = pickFirst(source, ['bodyHeatmap', 'body_heatmap'], null)
  const quadrantIntensity = pickFirst(source, ['quadrantIntensity', 'quadrant_intensity'], null)
  const timeline = pickFirst(source, ['timeline'], []) || []

  return {
    ...source,
    layout: pickFirst(source, ['layout'], ''),
    bodyHeatmap,
    body_heatmap: bodyHeatmap,
    quadrantIntensity,
    quadrant_intensity: quadrantIntensity,
    timeline,
    avgSpeed: toNum(pickFirst(source, ['avgSpeed', 'avg_speed'], 0), 0),
    avg_speed: toNum(pickFirst(source, ['avgSpeed', 'avg_speed'], 0), 0),
    maxSpeed: toNum(pickFirst(source, ['maxSpeed', 'max_speed'], 0), 0),
    max_speed: toNum(pickFirst(source, ['maxSpeed', 'max_speed'], 0), 0),
    totalFrames: toNum(pickFirst(source, ['totalFrames', 'total_frames'], 0), 0),
    total_frames: toNum(pickFirst(source, ['totalFrames', 'total_frames'], 0), 0),
    note: pickFirst(source, ['note'], '')
  }
}

import { normalizeAdvancedFeatures } from './poseAdvancedFeaturesSupport.js'
import {
  normalizeBiomechanicsPayload,
  buildSingleFrameBiomechanicsPayload,
  buildSequenceBiomechanicsPayload
} from './poseBiomechanicsSupport.js'
import { inflateSerializedTaskPayload } from './support/serializedTaskResult.js'
import { normalizeVideoActionType, resolveVideoPrimaryAction } from './support/videoActionResolver.js'

export function normalizeVideoResultPayload(payload) {
  const data = deepDecodePayload(inflateSerializedTaskPayload(payload || {}))
  const rawActionLabel = pickFirst(data, ['actionLabel', 'action_label', 'label', 'actionName', 'action_name', 'predictedLabel', 'predicted_label', 'className', 'class_name'], '--')
  const actionTypeRaw = pickFirst(data, ['actionType', 'action_type', 'type', 'predictedClass', 'predicted_class', 'action'])
  const actionSteps = pickFirst(data, ['actionSteps', 'action_steps'], []) || []
  const techScore = toNum(pickFirst(data, ['techScore', 'tech_score'], 0), 0)
  const safetyScore = toNum(pickFirst(data, ['safetyScore', 'safety_score'], 0), 0)
  const finalScore = toNum(pickFirst(data, ['finalScore', 'final_score'], 0), 0)
  const actionScore = toNum(pickFirst(data, ['actionScore', 'action_score', 'finalScore', 'final_score', 'score', 'confidence', 'probability'], finalScore), finalScore)
  const costMs = toNum(pickFirst(data, ['costMs', 'cost_ms', 'cost', 'elapsedMs', 'elapsed_ms', 'latencyMs', 'latency_ms'], 0), 0)
  const llmAdvice = pickFirst(data, ['llmAdvice', 'llm_advice'], '')
  const llmModel = pickFirst(data, ['llmModel', 'llm_model'], '')
  const rawStageAnalyses = pickFirst(data, ['stageAnalyses', 'stage_analyses'], []) || []
  const rawSafetyDiagnoses = pickFirst(data, ['safetyDiagnoses', 'safety_diagnoses'], []) || []
  const stageAnalyses = Array.isArray(rawStageAnalyses)
    ? rawStageAnalyses.map((stage, idx) => normalizeStageAnalysis(stage, idx))
    : []
  const safetyDiagnoses = Array.isArray(rawSafetyDiagnoses)
    ? rawSafetyDiagnoses.map((diagnosis) => normalizeSafetyDiagnosis(diagnosis))
    : []
  const postureMetrics = pickFirst(data, ['postureMetrics', 'posture_metrics'], null)
  const shootingCorrection = pickFirst(data, ['shootingCorrection', 'shooting_correction'], null)
  const actionCandidates = normalizeActionCandidates(pickFirst(data, ['actionCandidates', 'action_candidates'], []) || [])
  const jointEvidence = pickFirst(data, ['jointEvidence', 'joint_evidence'], null)
  const speedHeatmap = normalizeSpeedHeatmap(pickFirst(data, ['speedHeatmap', 'speed_heatmap'], null))
  const advancedFeatures = normalizeAdvancedFeatures(
    pickFirst(data, ['advancedFeatures', 'advanced_features'], null),
    pickFirst(data, ['sourceFileName', 'source_file_name', 'videoName', 'video_name', 'fileName', 'file_name'], '')
  )
  const videoDuration = toNum(pickFirst(data, ['videoDuration', 'video_duration'], 0), 0)
  const totalFrames = toNum(pickFirst(data, ['totalFrames', 'total_frames'], 0), 0)

  const rawFrames = pickFirst(data, ['keyFrames', 'key_frames', 'frames', 'videoFrames', 'video_frames'], []) || []
  const frames = Array.isArray(rawFrames)
    ? rawFrames.map((frame, idx) => {
      const directKeypoints = normalizeKeypoints(
        pickFirst(frame || {}, ['keypoints', 'key_points', 'joints', 'pose']),
        {
          width: pickFirst(frame || {}, ['width', 'frameWidth', 'frame_width', 'imageWidth', 'image_width']),
          height: pickFirst(frame || {}, ['height', 'frameHeight', 'frame_height', 'imageHeight', 'image_height'])
        }
      )
      const parsedKeypoints = parseKeypointsFromJson(
        pickFirst(frame || {}, ['keypointsJson', 'keypoints_json', 'poseJson', 'pose_json', 'jointsJson', 'joints_json'])
      )
      const keypoints = directKeypoints.length ? directKeypoints : parsedKeypoints

      return {
        ...frame,
        frameIndex: toNum(pickFirst(frame || {}, ['frameIndex', 'frame_index', 'index', 'id'], idx), idx),
        timestampSec: toNum(pickFirst(frame || {}, ['timestampSec', 'timestamp_sec', 'timestamp', 'timeSec', 'time_sec', 'time'], 0), 0),
        keypoints,
        keypoints3d: normalizeKeypoints(
          pickFirst(frame || {}, ['keypoints3d', 'keypoints_3d', 'joints3d']),
          {
            width: pickFirst(frame || {}, ['width', 'frameWidth', 'frame_width', 'imageWidth', 'image_width']),
            height: pickFirst(frame || {}, ['height', 'frameHeight', 'frame_height', 'imageHeight', 'image_height'])
          }
        ),
        thumbnailUrl: pickFirst(frame || {}, ['thumbnailUrl', 'thumbnail_url'], '') || ''
      }
    })
    : []

  const topKeypoints = normalizeKeypoints(
    pickFirst(data, ['keypoints', 'key_points', 'joints', 'pose']),
    {
      width: pickFirst(data, ['width', 'imageWidth', 'image_width', 'videoWidth', 'video_width']),
      height: pickFirst(data, ['height', 'imageHeight', 'image_height', 'videoHeight', 'video_height'])
    }
  )
  const representativeFrame = firstFrameWithKeypoints(frames)
  const keypoints3d = normalizeKeypoints(
    pickFirst(data, ['keypoints3d', 'keypoints_3d', 'joints3d']),
    {
      width: pickFirst(data, ['width', 'imageWidth', 'image_width', 'videoWidth', 'video_width']),
      height: pickFirst(data, ['height', 'imageHeight', 'image_height', 'videoHeight', 'video_height'])
    }
  )
  const biomechanics = normalizeBiomechanicsPayload(pickFirst(data, ['biomechanics'], null))
  const primaryAction = resolveVideoPrimaryAction({
    actionType: actionTypeRaw,
    actionLabel: rawActionLabel,
    jointEvidence,
    actionCandidates,
    stageAnalyses
  })

  return {
    ...data,
    actionType: primaryAction.actionType,
    actionLabel: primaryAction.actionLabel,
    actionSteps,
    actionScore,
    techScore,
    safetyScore,
    finalScore,
    costMs,
    llmAdvice,
    llmModel,
    stageAnalyses,
    safetyDiagnoses,
    postureMetrics,
    shootingCorrection,
    actionCandidates,
    jointEvidence,
    speedHeatmap,
    advancedFeatures,
    biomechanics,
    videoDuration,
    totalFrames,
    keyFrames: frames,
    keypoints: topKeypoints.length ? topKeypoints : (representativeFrame?.keypoints || []),
    keypoints3d: keypoints3d.length ? keypoints3d : (representativeFrame?.keypoints3d || [])
  }
}

export {
  normalizeBiomechanicsPayload,
  buildSingleFrameBiomechanicsPayload,
  buildSequenceBiomechanicsPayload
}
