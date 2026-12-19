import assert from 'node:assert/strict'

import { pickRepresentativeFrame } from './video-frame-utils.js'

const frameWithoutKeypoints = {
  frameIndex: 0,
  timestampSec: 0,
  keypoints: []
}

const frameWithKeypoints = {
  frameIndex: 12,
  timestampSec: 0.8,
  keypoints: [{ name: 'nose', x: 0.5, y: 0.5, confidence: 0.9 }]
}

assert.deepEqual(
  pickRepresentativeFrame([frameWithoutKeypoints, frameWithKeypoints]),
  frameWithKeypoints
)

assert.deepEqual(
  pickRepresentativeFrame([frameWithoutKeypoints]),
  frameWithoutKeypoints
)

assert.equal(pickRepresentativeFrame([]), null)

console.log('video-frame-utils tests passed')
