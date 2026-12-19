import { readFileSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'

const assertEqual = (actual, expected, message) => {
  if (actual !== expected) {
    throw new Error(`${message}: expected ${String(expected)}, received ${String(actual)}`)
  }
}

const run = () => {
  const nativeCapturePath = resolve(process.cwd(), 'src/utils/app/nativeCapture.ts')
  const pluginPackagePath = resolve(process.cwd(), 'src/uni_modules/ballshow-training-camera/package.json')
  const pluginTypesPath = resolve(process.cwd(), 'src/uni_modules/ballshow-training-camera/index.d.ts')

  const nativeCaptureContent = readFileSync(nativeCapturePath, 'utf8')
  const pluginPackage = JSON.parse(readFileSync(pluginPackagePath, 'utf8'))

  assertEqual(
    nativeCaptureContent.includes('/utssdk/index.uts'),
    false,
    'nativeCapture should not hardcode utssdk shared entry'
  )
  assertEqual(
    nativeCaptureContent.includes("@/uni_modules/ballshow-training-camera"),
    false,
    'nativeCapture should avoid plugin root import that app build cannot resolve in this project layout'
  )
  assertEqual(
    nativeCaptureContent.includes("../../uni_modules/ballshow-training-camera/utssdk/app-android/index.uts"),
    true,
    'nativeCapture should import Android platform implementation explicitly'
  )
  assertEqual(
    nativeCaptureContent.includes("../../uni_modules/ballshow-training-camera/utssdk/app-ios/index.uts"),
    true,
    'nativeCapture should import iOS platform implementation explicitly'
  )
  assertEqual(existsSync(pluginTypesPath), true, 'plugin root should expose index.d.ts for type-check')
  assertEqual(pluginPackage.types, 'index.d.ts', 'plugin package should expose root type declaration')

  console.log('UTS native capture import tests passed.')
}

run()
