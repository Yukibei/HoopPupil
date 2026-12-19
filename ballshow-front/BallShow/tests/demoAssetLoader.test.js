import test from 'node:test'
import assert from 'node:assert/strict'

import {
  getDemoAssetDefinition,
  listDemoAssetKeys
} from '../src/components/ai-agent/support/demoAssetCatalog.js'
import { fetchBuiltinDemoFile } from '../src/components/ai-agent/support/fetchBuiltinDemoFile.js'

test('demoAssetCatalog should expose builtin pose and report demo asset keys', () => {
  const keys = listDemoAssetKeys()

  assert.equal(keys.includes('pose-match-image'), true)
  assert.equal(keys.includes('pose-match-video'), true)
  assert.equal(keys.includes('pose-match-image-dunk'), true)
  assert.equal(keys.includes('pose-match-image-pass'), true)
  assert.equal(keys.includes('pose-match-image-layup'), true)
  assert.equal(keys.includes('pose-match-image-dribble'), true)
  assert.equal(keys.includes('ai-report-player'), true)
})

test('demoAssetCatalog should return asset definition by key', () => {
  const asset = getDemoAssetDefinition('pose-match-image')

  assert.equal(asset.type, 'image')
  assert.match(asset.url, /stephen-curry/)
})

test('demoAssetCatalog should return pose video asset definition by key', () => {
  const asset = getDemoAssetDefinition('pose-match-video')

  assert.equal(asset.type, 'video')
  assert.equal(asset.mimeType, 'video/mp4')
  assert.equal(asset.url, '/demo-agent/pose/videos/demo-pose-video.mp4')
})

test('demoAssetCatalog should resolve demo asset aliases for project demo flows', () => {
  const asset = getDemoAssetDefinition('demo-player-1')

  assert.equal(asset.key, 'reid-demo-image')
  assert.equal(asset.fileName, '0001_c1s1_000005_00.jpg')
})

test('demoAssetCatalog should keep defense demo image assets on the unified presentation image', () => {
  const baseAsset = getDemoAssetDefinition('reid-demo-image')
  const defenseImageKeys = ['reid-explain-demo-image', 'pose-analyze-demo-image', 'scout-demo-image']

  for (const assetKey of defenseImageKeys) {
    const asset = getDemoAssetDefinition(assetKey)

    assert.equal(asset.url, baseAsset.url)
    assert.equal(asset.fileName, baseAsset.fileName)
  }
})

test('fetchBuiltinDemoFile should fetch asset blob and convert to File', async () => {
  const file = await fetchBuiltinDemoFile('pose-match-image', async () => new Response(
    new Blob(['demo-image'], { type: 'image/jpeg' }),
    { status: 200 }
  ))

  assert.equal(file.name, 'stephen-curry__shoot__01.jpg')
  assert.equal(file.type, 'image/jpeg')
  assert.equal(await file.text(), 'demo-image')
})
