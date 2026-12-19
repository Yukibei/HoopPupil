import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

import {
  FROZEN_ADVANCED_FEATURE_CASES,
  REFERENCE_ADVANCED_FEATURE_CASES,
  findFrozenAdvancedFeatureCase,
  findReferenceAdvancedFeatureCase,
  getAdvancedFeatureAvailabilityMeta,
  normalizeAdvancedFeatures
} from '../src/views/ai-pose/composables/poseAdvancedFeaturesSupport.js'
import { normalizeVideoResultPayload } from '../src/views/ai-pose/composables/poseResultNormalizer.js'

const currentDir = dirname(fileURLToPath(import.meta.url))
const poseIndexPath = resolve(currentDir, '../src/views/ai-pose/pages/analyze/index.vue')

test('A 高级特征基线应保持 6 个正式样例与 1 个参考样例', () => {
  const names = FROZEN_ADVANCED_FEATURE_CASES.map((item) => item.name)
  assert.deepEqual(names, ['简单2', '困难2', '困难4', '反例2', 'V2-L01', 'V2-R01'])
  assert.deepEqual(REFERENCE_ADVANCED_FEATURE_CASES.map((item) => item.name), ['V1-U01'])
})

test('A 页应继续隐藏高级特征展示面板', () => {
  const source = readFileSync(poseIndexPath, 'utf8').replace(/\s+/g, ' ')
  assert.doesNotMatch(source, /<VideoAdvancedFeaturesPanel/)
  assert.doesNotMatch(source, /import VideoAdvancedFeaturesPanel/)
})

test('高级特征 support 应为缺失子字段补齐结构化降级对象', () => {
  const normalized = normalizeAdvancedFeatures({
    trajectory_curvature: {
      available: true,
      confidence: 0.78,
      score: 0.64,
      level: 'high',
      samples: 7,
      peak_frame_index: 148,
      summary: '轨迹弯折明显，更像完整终结。'
    },
    landing_direction: {
      available: false,
      confidence: 0,
      direction: 'unknown',
      reason: '终结段遮挡，落点不稳定'
    }
  })

  assert.equal(normalized.trajectoryCurvature.available, true)
  assert.equal(normalized.trajectoryCurvature.peakFrameIndex, 148)
  assert.equal(normalized.rimDistanceSeries.available, false)
  assert.equal(normalized.rimDistanceSeries.reason, '后端未返回该特征')
  assert.equal(normalized.landingDirection.available, false)
  assert.equal(normalized.landingDirection.reason, '终结段遮挡，落点不稳定')
})

test('高级特征 support 应能识别正式样例与参考样例并给出展示状态', () => {
  const sampleCase = findFrozenAdvancedFeatureCase('ballshow-reid-service/output/素材视频/困难/困难4.mp4')
  assert.equal(sampleCase?.name, '困难4')
  const referenceCase = findReferenceAdvancedFeatureCase('ballshow-reid-service/output/pose_advanced_samples/V1-U01.mp4')
  assert.equal(referenceCase?.name, 'V1-U01')

  const meta = getAdvancedFeatureAvailabilityMeta({
    available: false,
    confidence: 0,
    reason: '多人干扰，终结段丢失'
  })
  assert.equal(meta.tone, 'critical')
  assert.match(meta.label, /参考性有限/)
})

test('视频结果归一化应透传 advanced_features 并兼容 sample 名识别', () => {
  const normalized = normalizeVideoResultPayload({
    actionType: 'shoot',
    advanced_features: {
      trajectory_curvature: {
        available: true,
        confidence: 0.71,
        score: 0.52,
        level: 'medium',
        samples: 6,
        peak_frame_index: 88,
        summary: '轨迹有一定上扬。'
      },
      rim_distance_series: {
        available: true,
        confidence: 0.66,
        trend: 'approaching',
        min_distance: 0.21,
        approach_ratio: 0.63,
        samples: [{ frame_index: 88, timestamp_sec: 2.93, distance: 0.21, visible: true }],
        summary: '球路在向筐收束。'
      },
      landing_direction: {
        available: true,
        confidence: 0.58,
        direction: 'center',
        horizontal_offset: 0.02,
        vertical_offset: 0.05,
        zone: 'center',
        summary: '落点接近居中。'
      }
    },
    sourceFileName: '简单2.mp4'
  })

  assert.equal(normalized.advancedFeatures.trajectoryCurvature.level, 'medium')
  assert.equal(normalized.advancedFeatures.rimDistanceSeries.samples[0].frameIndex, 88)
  assert.equal(normalized.advancedFeatures.sampleCase.name, '简单2')
  assert.equal(normalized.advancedFeatures.referenceCase, null)
})
