import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const assertEqual = (actual, expected, message) => {
  if (actual !== expected) {
    throw new Error(`${message}: expected ${String(expected)}, received ${String(actual)}`)
  }
}

const run = () => {
  const shellPath = resolve(process.cwd(), 'src/pages/ai/pose/live-training-shell/index.nvue')
  const poseLandmarkerPath = resolve(process.cwd(), 'src/uni_modules/ballshow-training-camera/utssdk/app-android/camera2PoseLandmarker.uts')
  const androidIndexPath = resolve(process.cwd(), 'src/uni_modules/ballshow-training-camera/utssdk/app-android/index.uts')
  const frameSourcePath = resolve(process.cwd(), 'src/uni_modules/ballshow-training-camera/utssdk/app-android/camera2FrameSource.uts')
  const previewSurfacePath = resolve(process.cwd(), 'src/uni_modules/ballshow-training-camera/utssdk/app-android/camera2PreviewSurface.uts')
  const utsInterfacePath = resolve(process.cwd(), 'src/uni_modules/ballshow-training-camera/utssdk/interface.uts')
  const rootTypesPath = resolve(process.cwd(), 'src/uni_modules/ballshow-training-camera/index.d.ts')
  const shellContent = readFileSync(shellPath, 'utf8')
  const poseLandmarkerContent = readFileSync(poseLandmarkerPath, 'utf8')
  const androidIndexContent = readFileSync(androidIndexPath, 'utf8')
  const androidDefaultModuleContent = androidIndexContent.slice(androidIndexContent.indexOf('const UniNativeCapture: NativeCaptureModule = {'))
  const frameSourceContent = readFileSync(frameSourcePath, 'utf8')
  const previewSurfaceContent = readFileSync(previewSurfacePath, 'utf8')
  const utsInterfaceContent = readFileSync(utsInterfacePath, 'utf8')
  const rootTypesContent = readFileSync(rootTypesPath, 'utf8')

  assertEqual(
    shellContent.includes("from '/uni_modules/ballshow-training-camera'"),
    false,
    'live training shell should not use an absolute UTS plugin root import'
  )
  assertEqual(
    shellContent.includes("from '@/uni_modules/ballshow-training-camera'"),
    true,
    'live training shell should import the UTS plugin through the root proxy so Android native classes stay out of JS Rollup'
  )
  assertEqual(
    shellContent.includes('isNativeCompileFailure(error)'),
    true,
    'live training shell should detect UTS compile-failed proxy calls before continuing nativePoseOnly startup'
  )
  assertEqual(
    shellContent.includes('nativePoseOnly:preview-surface:begin')
      && shellContent.includes('nativePoseOnly:preview-surface:error')
      && shellContent.includes('compile-failed:set-preview-surface'),
    true,
    'live training shell should log setPreviewSurface UTS proxy failures separately from native start'
  )
  assertEqual(
    shellContent.includes('nativePoseOnly:start-call:begin')
      && shellContent.includes('nativePoseOnly:start-call:error')
      && shellContent.includes('compile-failed:start-call'),
    true,
    'live training shell should log native start UTS proxy failures separately from preview surface attach'
  )
  assertEqual(
    shellContent.includes('shell:event-bind:begin')
      && shellContent.includes('shell:event-bind:error')
      && shellContent.includes('compile-failed:event-bind'),
    true,
    'live training shell should log native event binding UTS proxy failures as their own startup stage'
  )
  assertEqual(
    shellContent.includes('continue-start-for-legacy-base-diagnosis'),
    true,
    'live training shell should continue to probe later UTS entry points when an older custom base lacks a non-terminal startup hook'
  )
  assertEqual(
    shellContent.includes("await this.fallbackNativePoseOnly('native-module-compile-failed'"),
    true,
    'live training shell should emit a clear native-module-compile-failed fallback when the UTS proxy throws'
  )
  assertEqual(
    shellContent.includes('reset as nativeCameraReset'),
    false,
    'live training shell should not import reset because older custom bases do not expose resetByJs'
  )
  assertEqual(
    shellContent.includes('camera.reset('),
    false,
    'live training shell should not call resetByJs before nativePoseOnly startup'
  )
  assertEqual(
    shellContent.includes('setPreviewSurface:replace-page'),
    false,
    'live training shell should leave page-relaunch native resource rebuild to the UTS setPreviewSurface entry'
  )
  assertEqual(
    androidIndexContent.includes("resetCamera2NativeResources('setPreviewSurface:replace-page')"),
    true,
    'Android UTS setPreviewSurface should own page-relaunch native resource rebuild'
  )
  assertEqual(
    shellContent.includes('/utssdk/app-android/index.uts'),
    false,
    'live training shell should not import Android UTS internals directly because JS Rollup cannot resolve Android native classes'
  )
  assertEqual(
    shellContent.includes('/utssdk/app-ios/index.uts'),
    false,
    'live training shell should not rely on APP-IOS guarded internal UTS imports in nvue'
  )
  assertEqual(
    shellContent.includes('let NativeTrainingCamera = null'),
    false,
    'live training shell should not leave a null native camera import path'
  )
  assertEqual(
    androidIndexContent.includes('const UniNativeCapture: NativeCaptureModule = {')
      && androidIndexContent.includes('export default UniNativeCapture'),
    true,
    'Android UTS platform entry should expose a default module for direct imports'
  )
  assertEqual(
    androidIndexContent.includes('start: (options: NativeCaptureStartOptions | null): Promise<NativeCaptureStartResult> => start(options)')
      && androidIndexContent.includes('stop: (): Promise<NativeCaptureStopResult> => stop()')
      && androidIndexContent.includes('setPreviewSurface: (viewId: string): Promise<NativeCapturePreviewSurfaceResult> => setPreviewSurface(viewId)'),
    true,
    'Android UTS default module should use explicit function wrappers so Kotlin codegen receives function references'
  )
  assertEqual(
    androidDefaultModuleContent.includes('= null): Promise<') && androidDefaultModuleContent.includes('=>'),
    false,
    'Android UTS default module anonymous function wrappers should not use default parameters because Kotlin forbids them'
  )
  assertEqual(
    frameSourceContent.includes('implements ImageReader.OnImageAvailableListener')
      && previewSurfaceContent.includes('implements TextureView.SurfaceTextureListener'),
    true,
    'Android listener implementations should declare correct Java/Kotlin listener interfaces (no parentheses; vite-plugin-uni 5.07 rejects "implements X()" syntax — UTS official syntax matches TypeScript)'
  )
  assertEqual(
    utsInterfaceContent.includes('reset(reason?: string | null): Promise<NativeCaptureStopResult>')
      && !utsInterfaceContent.includes('reset?(reason?: string | null): Promise<NativeCaptureStopResult>'),
    true,
    'UTS native capture module should expose reset as a required function to avoid nullable Kotlin function slots'
  )
  assertEqual(
    rootTypesContent.includes('reset(reason?: string | null): Promise<NativeCaptureStopResult>'),
    true,
    'Type declarations should expose reset because Android nativePoseOnly uses it for resource rebuilds'
  )
  assertEqual(
    androidIndexContent.includes('  start,\n')
      || androidIndexContent.includes('  stop,\n')
      || androidIndexContent.includes('  setPreviewSurface,\n'),
    false,
    'Android UTS default module should not use shorthand methods because cloud Kotlin codegen treats them as invocation results'
  )
  assertEqual(
    poseLandmarkerContent.includes('let landmarkerGeneration: Int = 0'),
    true,
    'native pose landmarker should keep a generation gate for stale MediaPipe listeners'
  )
  assertEqual(
    poseLandmarkerContent.includes('const myGeneration = landmarkerGeneration'),
    true,
    'native pose startup should capture the active landmarker generation'
  )
  assertEqual(
    poseLandmarkerContent.includes('if (!isActiveLandmarkerGeneration(myGeneration))'),
    true,
    'native pose listeners should ignore callbacks from stale page generations'
  )
  assertEqual(
    poseLandmarkerContent.includes('landmarkerGeneration += 1'),
    true,
    'native pose stop/start should invalidate old listener generations'
  )

  console.log('Live training shell native camera import tests passed.')
}

run()
