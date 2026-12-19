import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { readRouterSource } from './helpers/routerSource.js'

const currentDir = dirname(fileURLToPath(import.meta.url))
const aiPoseRoot = resolve(currentDir, '../src/views/ai-pose')
const analyzePagePath = resolve(aiPoseRoot, 'pages/analyze/index.vue')
const matchPagePath = resolve(aiPoseRoot, 'pages/match/index.vue')
const scoutPagePath = resolve(aiPoseRoot, 'pages/scout/index.vue')
const reportPagePath = resolve(aiPoseRoot, 'pages/report/index.vue')
const stgcnPagePath = resolve(aiPoseRoot, 'pages/stgcn/index.vue')
const shootingLabPath = resolve(aiPoseRoot, 'labs/shooting-lab/index.vue')
const trainingPagePath = resolve(aiPoseRoot, 'training/index.vue')
const trainingSocketPath = resolve(aiPoseRoot, 'training/trainingWebSocket.js')
const videoInsightFallbackPath = resolve(aiPoseRoot, 'composables/videoInsightFallback.js')

test('router should keep ai pose urls but resolve pages from governed subdirectories', () => {
  const source = readRouterSource()

  assert.match(source, /@\/views\/ai-pose\/pages\/analyze\/index\.vue/)
  assert.match(source, /@\/views\/ai-pose\/pages\/match\/index\.vue/)
  assert.match(source, /@\/views\/ai-pose\/pages\/scout\/index\.vue/)
  assert.match(source, /@\/views\/ai-pose\/training\/index\.vue/)
  assert.match(source, /@\/views\/ai-pose\/labs\/shooting-lab\/index\.vue/)
  assert.match(source, /@\/views\/ai-pose\/pages\/stgcn\/index\.vue/)
  assert.match(source, /@\/views\/ai-pose\/pages\/report\/index\.vue/)
})

test('ai pose governed page files should exist under pages labs and training directories', () => {
  assert.equal(existsSync(analyzePagePath), true)
  assert.equal(existsSync(matchPagePath), true)
  assert.equal(existsSync(scoutPagePath), true)
  assert.equal(existsSync(reportPagePath), true)
  assert.equal(existsSync(stgcnPagePath), true)
  assert.equal(existsSync(shootingLabPath), true)
  assert.equal(existsSync(trainingPagePath), true)
  assert.equal(existsSync(trainingSocketPath), true)
})

test('pose analyze page and video fallback should consume categorized analyze components', () => {
  const analyzeSource = readFileSync(analyzePagePath, 'utf8').replace(/\s+/g, ' ')
  const fallbackSource = readFileSync(videoInsightFallbackPath, 'utf8').replace(/\s+/g, ' ')

  assert.match(analyzeSource, /components\/analyze\/video\/SafetyPanel\.vue/)
  assert.match(analyzeSource, /components\/analyze\/video\/StageTimeline\.vue/)
  assert.match(analyzeSource, /components\/analyze\/video\/KeyFrameStrip\.vue/)
  assert.match(analyzeSource, /components\/analyze\/video\/JointActionPanel\.vue/)
  assert.match(analyzeSource, /components\/analyze\/video\/SpeedHeatmap\.vue/)
  assert.match(analyzeSource, /components\/analyze\/shared\/PostureMetrics\.vue/)
  assert.match(analyzeSource, /components\/analyze\/shared\/RadarCompare\.vue/)
  assert.match(analyzeSource, /components\/analyze\/shared\/TrainingAdvice\.vue/)
  assert.match(analyzeSource, /components\/analyze\/shared\/StaticInsightPanel\.vue/)
  assert.match(analyzeSource, /components\/analyze\/biomechanics\/ShootingCorrection\.vue/)
  assert.match(analyzeSource, /components\/analyze\/biomechanics\/BiomechanicsPanel\.vue/)
  assert.match(fallbackSource, /components\/analyze\/shared\/radarUtils/)
})
