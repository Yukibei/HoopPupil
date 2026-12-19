import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import {
  normalizeBiomechanicsPayload,
  normalizeVideoResultPayload
} from '../src/views/ai-pose/composables/poseResultNormalizer.js'

const currentDir = dirname(fileURLToPath(import.meta.url))
const poseIndexPath = resolve(currentDir, '../src/views/ai-pose/pages/analyze/index.vue')
const skeletonCanvasPath = resolve(currentDir, '../src/views/ai-pose/components/SkeletonCanvas.vue')

test('biomechanics normalizer should align keypoints3d angles velocity and dynamics fields', () => {
  const normalized = normalizeBiomechanicsPayload({
    mode: 'sequence',
    has_depth: true,
    keypoints_3d: [
      { name: 'right_shoulder', x: 0.42, y: 0.3, z: -0.12, confidence: 0.91 },
      { name: 'right_elbow', x: 0.48, y: 0.44, z: -0.08, confidence: 0.9 }
    ],
    joint_angles: [
      { joint_name: 'right_elbow', label: '肘部角度', value: 118.4, side: 'right' }
    ],
    velocity: {
      peak_velocity_joint: 'right_wrist',
      peak_velocity_value: 2.46,
      peak_acceleration_joint: 'right_wrist',
      peak_acceleration_value: 5.62
    },
    dynamics: {
      timestamps: [0, 0.2, 0.4],
      joint_angles: {
        right_elbow: [91, 108, 132]
      }
    },
    insights: [
      { tone: 'info', title: '动力链完整', detail: '下肢到上肢的传导顺序稳定。' }
    ]
  })

  assert.equal(normalized.mode, 'sequence')
  assert.equal(normalized.hasDepth, true)
  assert.equal(normalized.keypoints3d.length, 2)
  assert.equal(normalized.jointAngles[0].jointName, 'right_elbow')
  assert.equal(normalized.velocity.peakVelocityJoint, 'right_wrist')
  assert.deepEqual(normalized.dynamics.timestamps, [0, 0.2, 0.4])
  assert.equal(normalized.insights[0].title, '动力链完整')
})

test('video payload normalizer should expose biomechanics block when backend returns it', () => {
  const normalized = normalizeVideoResultPayload({
    actionType: 'shoot',
    actionLabel: '投篮',
    biomechanics: {
      mode: 'sequence',
      keypoints_3d: [
        { name: 'nose', x: 0.5, y: 0.1, z: -0.05, confidence: 0.95 }
      ],
      joint_angles: [{ joint_name: 'right_knee', label: '膝部角度', value: 136.8 }],
      velocity: {
        peak_velocity_joint: 'right_wrist',
        peak_velocity_value: 2.18,
        peak_acceleration_joint: 'right_wrist',
        peak_acceleration_value: 5.1
      },
      dynamics: {
        timestamps: [0, 0.16, 0.32],
        joint_angles: { right_knee: [138, 124, 151] }
      }
    }
  })

  assert.equal(normalized.biomechanics.mode, 'sequence')
  assert.equal(normalized.biomechanics.keypoints3d[0].name, 'nose')
  assert.equal(normalized.biomechanics.jointAngles[0].jointName, 'right_knee')
  assert.equal(normalized.biomechanics.velocity.peakAccelerationValue, 5.1)
})

test('pose analyze page should wire the dedicated biomechanics panel and 3d skeleton canvas mode', () => {
  const pageSource = readFileSync(poseIndexPath, 'utf8').replace(/\s+/g, ' ')
  const skeletonSource = readFileSync(skeletonCanvasPath, 'utf8').replace(/\s+/g, ' ')

  assert.match(pageSource, /import BiomechanicsPanel from '@\/views\/ai-pose\/components\/analyze\/biomechanics\/BiomechanicsPanel\.vue'/)
  assert.match(pageSource, /<BiomechanicsPanel[\s\S]*:biomechanics="enhancedBiomechanics"/)
  assert.match(pageSource, /<BiomechanicsPanel[\s\S]*:biomechanics="videoBiomechanics"/)
  assert.match(skeletonSource, /renderMode/)
  assert.match(skeletonSource, /keypoints3d/)
})
