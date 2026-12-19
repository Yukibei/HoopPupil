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

  assertEqual(
    shellContent.includes('const STAGE_HEIGHT_RPX = 720'),
    false,
    'training shell should not hardcode a 720rpx stage height because it leaves a black area under the live preview'
  )
  assertEqual(
    shellContent.includes('this.viewportSizePx = resolveTrainingShellViewportSizePx()'),
    true,
    'training shell should size the full stage from the real viewport in px'
  )
  assertEqual(
    shellStyle.includes('.training-shell__stage {\n  position: relative;\n  width: 750rpx;\n  height: 720rpx;'),
    false,
    'training shell stage should no longer pin itself to a 720rpx height'
  )
  assertEqual(
    shellStyle.includes('height: 540px;'),
    true,
    'training shell stage should keep a px fallback height for landscape rendering'
  )

  console.log('Live training shell stage fill tests passed.')
}

run()
