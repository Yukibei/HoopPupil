import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const assertEqual = (actual, expected, message) => {
  if (actual !== expected) {
    throw new Error(`${message}: expected ${String(expected)}, received ${String(actual)}`)
  }
}

const assertIncludes = (content, needle, message) => {
  assertEqual(content.includes(needle), true, message)
}

const run = () => {
  const root = process.cwd()
  const configPath = resolve(root, 'src/uni_modules/ballshow-training-camera/utssdk/app-android/config.json')
  const poseLandmarkerPath = resolve(root, 'src/uni_modules/ballshow-training-camera/utssdk/app-android/camera2PoseLandmarker.uts')
  const precheckPath = resolve(root, 'scripts/check-uts-mediapipe-deps.sh')
  const appBuildPath = resolve(root, 'scripts/build-app-artifacts.sh')
  const cloudBuildPath = resolve(root, 'scripts/build-app-android-cloud.sh')
  const mobilePath = resolve(root, 'scripts/mobile.sh')
  const hbuilderxGuardPath = resolve(root, 'scripts/assert-hbuilderx-home.sh')
  const commonPath = resolve(root, 'scripts/hbuilderx/common.sh')

  const config = JSON.parse(readFileSync(configPath, 'utf8'))
  const poseLandmarkerContent = readFileSync(poseLandmarkerPath, 'utf8')
  const precheckContent = readFileSync(precheckPath, 'utf8')
  const appBuildContent = readFileSync(appBuildPath, 'utf8')
  const cloudBuildContent = readFileSync(cloudBuildPath, 'utf8')
  const mobileContent = readFileSync(mobilePath, 'utf8')
  const hbuilderxGuardContent = readFileSync(hbuilderxGuardPath, 'utf8')
  const commonContent = readFileSync(commonPath, 'utf8')

  assertEqual(
    config.dependencies.includes('com.google.mediapipe:tasks-vision:0.10.29'),
    true,
    'Android UTS config should declare the MediaPipe Maven coordinate'
  )
  assertIncludes(
    poseLandmarkerContent,
    "import PoseLandmarker from 'com.google.mediapipe.tasks.vision.poselandmarker.PoseLandmarker'",
    'pose landmarker should keep native MediaPipe imports visible to the preflight'
  )
  assertIncludes(
    precheckContent,
    'EXPECTED_GROUP="com.google.mediapipe"',
    'preflight should validate the exact MediaPipe Maven coordinate'
  )
  assertIncludes(
    precheckContent,
    'EXPECTED_ARTIFACT="tasks-vision"',
    'preflight should validate the exact MediaPipe artifact'
  )
  assertIncludes(
    precheckContent,
    'EXPECTED_VERSION="0.10.29"',
    'preflight should validate the exact MediaPipe version'
  )
  assertIncludes(
    precheckContent,
    'rg -n "import .*',
    'preflight should list all com.google.mediapipe imports before building'
  )
  assertIncludes(
    precheckContent,
    '.gradle/caches/modules-2/files-2.1',
    'preflight should verify local Gradle cache resolution for the MediaPipe artifact'
  )
  assertIncludes(
    appBuildContent,
    'bash scripts/assert-hbuilderx-home.sh',
    'App artifact build should assert the fixed HBuilderX path before compiling'
  )
  assertIncludes(
    appBuildContent,
    'bash scripts/check-uts-mediapipe-deps.sh',
    'App artifact build should run the MediaPipe UTS preflight before compiling'
  )
  assertIncludes(
    cloudBuildContent,
    'bash "${SCRIPT_DIR}/assert-hbuilderx-home.sh"',
    'HBuilderX cloud/custom-base build should assert the fixed HBuilderX path before submitting'
  )
  assertIncludes(
    cloudBuildContent,
    'bash "${SCRIPT_DIR}/check-uts-mediapipe-deps.sh"',
    'HBuilderX cloud/custom-base build should run the MediaPipe UTS preflight before submitting'
  )
  assertIncludes(
    appBuildContent,
    'assert_no_uts_compile_errors logs/build-app-artifacts.log',
    'App artifact build should fail when UTS errors appear in a nominally successful build log'
  )
  assertIncludes(
    appBuildContent,
    '找不到名称"mediapipe"',
    'App artifact build should specifically fail on the swallowed MediaPipe UTS compiler error'
  )
  assertIncludes(
    mobileContent,
    'check-uts-mediapipe-deps)',
    'mobile.sh should expose a first-class MediaPipe UTS preflight action'
  )
  assertIncludes(
    hbuilderxGuardContent,
    'EXPECTED_HBUILDERX_HOME="${BALLSHOW_EXPECTED_HBUILDERX_HOME:-E:/HBuilderX}"',
    'HBuilderX guard should default to E:/HBuilderX'
  )
  assertIncludes(
    commonContent,
    'local fixed_home="${HBUILDERX_HOME:-}"',
    'HBuilderX resolver should respect the fixed HBUILDERX_HOME before probing installed copies'
  )

  console.log('UTS MediaPipe build guard tests passed.')
}

run()
