import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const assertEqual = (actual, expected, message) => {
  if (actual !== expected) {
    throw new Error(`${message}: expected ${String(expected)}, received ${String(actual)}`)
  }
}

const run = () => {
  const probePath = resolve(process.cwd(), 'src/pages/debug/uts-capture-probe/index.vue')
  const probeContent = readFileSync(probePath, 'utf8')

  assertEqual(
    probeContent.includes("from '../../../utils/app/nativeCapture'"),
    false,
    'UTS capture probe should not go through nativeCapture proxy layer'
  )
  assertEqual(
    probeContent.includes("../../../uni_modules/ballshow-training-camera/utssdk/app-android/index.uts"),
    true,
    'UTS capture probe should import Android UTS implementation directly'
  )
  assertEqual(
    probeContent.includes("../../../uni_modules/ballshow-training-camera/utssdk/app-ios/index.uts"),
    true,
    'UTS capture probe should import iOS UTS implementation directly'
  )
  assertEqual(
    probeContent.includes('let nativeCapture: NativeCaptureModule = unsupportedModule'),
    true,
    'UTS capture probe should keep a local fallback module for unsupported platforms'
  )

  console.log('UTS capture probe direct import tests passed.')
}

run()
