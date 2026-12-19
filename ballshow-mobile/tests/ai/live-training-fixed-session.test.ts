import { readFileSync } from 'node:fs'

const assertEqual = (actual: unknown, expected: unknown, message: string) => {
  if (actual !== expected) {
    throw new Error(`${message}: expected ${String(expected)}, received ${String(actual)}`)
  }
}

const run = () => {
  const pageContent = readFileSync(
    new URL('../../src/pages/ai/pose/live-training/index.vue', import.meta.url),
    'utf8'
  )
  const styleContent = readFileSync(
    new URL('../../src/pages/ai/pose/live-training/index.scss', import.meta.url),
    'utf8'
  )

  assertEqual(
    pageContent.includes('const showFixedTrainingSession = computed('),
    true,
    'live training page should expose a dedicated fixed-session state switch'
  )
  assertEqual(
    pageContent.includes('const showScrollableTrainingContent = computed('),
    true,
    'live training page should expose a dedicated scrollable-content state switch'
  )
  assertEqual(
    pageContent.includes('class="live-training-fixed-session"'),
    true,
    'live training page should render a fixed training session shell for app nvue preview'
  )
  assertEqual(
    pageContent.includes('v-if="showFixedTrainingSession"'),
    true,
    'fixed training session shell should be gated by the dedicated state switch'
  )
  assertEqual(
    pageContent.includes('v-if="showScrollableTrainingContent"'),
    true,
    'scrollable training content should be gated by the dedicated state switch'
  )
  assertEqual(
    pageContent.includes('v-if="stageBridgeVisible"'),
    true,
    'fixed training session should mount the stage bridge once snapshot frames are available'
  )
  assertEqual(
    pageContent.includes('v-if="stageOverlayVisible"'),
    true,
    'fixed training session should mount the pose stage overlay while training runs'
  )
  assertEqual(
    styleContent.includes('.live-training-fixed-session'),
    true,
    'fixed training session shell should define dedicated layout styles'
  )
  assertEqual(
    styleContent.includes('.live-training-screen--nvue-preview {\n  position: fixed;'),
    false,
    'page root should no longer be globally forced to fixed layout for nvue preview'
  )

  console.log('Live training fixed session tests passed.')
}

run()
