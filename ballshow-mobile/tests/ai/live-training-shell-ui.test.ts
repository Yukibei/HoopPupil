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
    shellContent.includes('aspect="16:9"'),
    true,
    'training shell should render the live pusher in 16:9 landscape aspect'
  )
  assertEqual(
    shellContent.includes('orientation="horizontal"'),
    true,
    'training shell should force horizontal preview orientation'
  )
  assertEqual(
    shellContent.includes('lockAppLandscape('),
    true,
    'training shell should lock landscape orientation on show'
  )
  assertEqual(
    shellContent.includes('resolveTrainingShellViewportSizePx()'),
    true,
    'training shell should size the nvue landscape stage from the real viewport in px'
  )
  assertEqual(
    shellContent.includes(':style="stageStyle"'),
    true,
    'training shell should bind the measured px stage rectangle into the root stage'
  )
  assertEqual(
    shellStyle.includes('.training-shell__stage {\n  position: relative;\n  width: 960px;'),
    true,
    'training shell should define an explicit px stage container fallback'
  )
  assertEqual(
    shellStyle.includes('.training-shell__pusher {\n  position: absolute;\n  left: 0;\n  top: 0;\n  width: 960px;'),
    true,
    'training shell should give the live pusher an explicit px full-stage rectangle'
  )
  assertEqual(
    /\brpx\b/.test(shellStyle),
    false,
    'training shell styles should not use rpx because it scales incorrectly in landscape nvue'
  )
  assertEqual(
    shellContent.includes('退出全屏'),
    false,
    'training shell should remove the exit full-screen button copy'
  )
  assertEqual(
    shellContent.includes('翻转镜头'),
    false,
    'training shell should replace the verbose switch-camera copy with a compact icon button'
  )
  assertEqual(
    shellContent.includes('training-shell__icon-button'),
    true,
    'training shell should render the switch-camera action as a compact icon button'
  )
  assertEqual(
    shellContent.includes('training-shell__icon-button-text">↻</text>'),
    true,
    'training shell should use an icon glyph for the switch-camera action'
  )
  assertEqual(
    shellContent.includes('toggleSkeleton()') && shellContent.includes("{{ skeletonVisible ? '◎' : '○' }}"),
    true,
    'training shell should expose a compact skeleton visibility toggle'
  )
  assertEqual(
    shellContent.includes('退出训练'),
    true,
    'training shell should keep the exit-training button'
  )
  assertEqual(
    shellContent.includes('画面已接入'),
    false,
    'training shell should remove the large status hud copy that blocks the camera frame'
  )
  assertEqual(
    shellStyle.includes('font-size: 13px;\n  line-height: 16px;\n  font-weight: 800;\n  color: #ffffff;'),
    true,
    'training shell should shrink the main title in landscape mode'
  )
  assertEqual(
    shellStyle.includes('.training-shell__brand-block {\n  width: 104px;'),
    true,
    'training shell should isolate the title block inside a very compact translucent panel'
  )
  assertEqual(
    shellStyle.includes('width: 94px;'),
    true,
    'training shell should shrink the floating stat cards with nvue-compatible fixed width'
  )
  assertEqual(
    shellStyle.includes('.training-shell__stat--target {\n  width: 174px;'),
    true,
    'training shell should keep the current-target card compact while leaving room for target text'
  )
  assertEqual(
    shellStyle.includes('right: 24px;'),
    true,
    'training shell right-side hud should stay close to the boundary while reserving status-bar safe space'
  )
  assertEqual(
    shellContent.includes('training-shell__target-timer'),
    true,
    'training shell should render a timed target progress bar'
  )
  assertEqual(
    shellContent.includes("'training-shell__target--shooting': target.modeTone === 'shooting'")
      && shellContent.includes("'training-shell__target--defense': target.modeTone === 'defense'")
      && shellContent.includes('targetModeTone()'),
    true,
    'training shell should style targets by mode family instead of giving every mode the same touch-point look'
  )
  assertEqual(
    shellStyle.includes('.training-shell__target--shooting .training-shell__target-core')
      && shellStyle.includes('.training-shell__target--defense .training-shell__target-core'),
    true,
    'training shell should define distinct target styling for shooting and defense modes'
  )
  assertEqual(
    shellStyle.includes('.training-shell__icon-button {\n  width: 34px;'),
    true,
    'training shell should keep the switch-camera icon button compact for landscape layout'
  )
  assertEqual(
    shellStyle.includes('.training-shell__text-button {\n  width: 86px;'),
    true,
    'training shell should keep the exit-training text button compact for landscape layout'
  )
  assertEqual(
    shellStyle.includes('font-size: 13px;\n  line-height: 17px;'),
    true,
    'training shell should keep bottom action text smaller than its fixed button height'
  )

  console.log('Live training shell UI tests passed.')
}

run()
