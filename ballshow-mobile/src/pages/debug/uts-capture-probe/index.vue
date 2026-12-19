<script setup lang="ts">
import { computed, ref } from 'vue'
import AppPageHeader from '../../_components/AppPageHeader.vue'
import { AI_PAGE_ROUTES } from '../../../utils/pageRoutes'

type NativeCaptureStartOptions = {
  cameraFacing?: 'front' | 'back'
  previewWidth?: number
  previewHeight?: number
}

type NativeCaptureStartResult = {
  ok: boolean
  errorMessage?: string
}

type NativeCapturePhotoOptions = {
  quality?: 'low' | 'medium' | 'high'
}

type NativeCapturePhotoResult = {
  ok: boolean
  path?: string
  width?: number
  height?: number
  ts?: number
  errorMessage?: string
}

type NativeCaptureSwitchResult = {
  ok: boolean
  cameraFacing?: 'front' | 'back'
  errorMessage?: string
}

type NativeCaptureStopResult = {
  ok: boolean
  errorMessage?: string
}

type NativeCaptureModule = {
  startPreview(options?: NativeCaptureStartOptions): Promise<NativeCaptureStartResult>
  stopPreview(): Promise<NativeCaptureStopResult>
  takePhoto(options?: NativeCapturePhotoOptions): Promise<NativeCapturePhotoResult>
  switchCamera(): Promise<NativeCaptureSwitchResult>
}

const FALLBACK_MESSAGE = 'UTS 原生采帧插件尚未接入当前平台构建。'

const unsupportedModule: NativeCaptureModule = {
  async startPreview(_options?: NativeCaptureStartOptions) {
    return { ok: false, errorMessage: FALLBACK_MESSAGE }
  },
  async stopPreview(): Promise<NativeCaptureStopResult> {
    return { ok: false, errorMessage: FALLBACK_MESSAGE }
  },
  async takePhoto() {
    return { ok: false, errorMessage: FALLBACK_MESSAGE }
  },
  async switchCamera(): Promise<NativeCaptureSwitchResult> {
    return { ok: false, errorMessage: FALLBACK_MESSAGE }
  }
}

let nativeCapture: NativeCaptureModule = unsupportedModule

// #ifdef APP-ANDROID
import AndroidNativeCapture from '../../../uni_modules/ballshow-training-camera/utssdk/app-android/index.uts'
nativeCapture = AndroidNativeCapture as NativeCaptureModule
// #endif

// #ifdef APP-IOS
import IosNativeCapture from '../../../uni_modules/ballshow-training-camera/utssdk/app-ios/index.uts'
nativeCapture = IosNativeCapture as NativeCaptureModule
// #endif

const LOG_PREFIX = '[UTS-CAPTURE-PROBE]'
const headerBackUrl = AI_PAGE_ROUTES.poseTraining
const isStarting = ref(false)
const isPreviewReady = ref(false)
const isCapturing = ref(false)
const isStopping = ref(false)
const isSwitchingCamera = ref(false)
const cameraFacing = ref<'front' | 'back'>('back')
const lastError = ref('')
const lastPhoto = ref<NativeCapturePhotoResult | null>(null)
const logs = ref<Array<{ id: number; text: string }>>([])
let logSeed = 0

const appendLog = (tag: string, payload?: unknown) => {
  const suffix = payload === undefined ? '' : ` ${JSON.stringify(payload)}`
  const text = `${new Date().toLocaleTimeString()} ${tag}${suffix}`
  console.log(`${LOG_PREFIX} ${tag}`, payload === undefined ? '' : payload)
  logSeed += 1
  logs.value.unshift({ id: logSeed, text })
  logs.value = logs.value.slice(0, 24)
}

const statusText = computed(() => {
  if (isCapturing.value) return '拍照中'
  if (isStarting.value) return '启动中'
  if (isStopping.value) return '停止中'
  return isPreviewReady.value ? '预览已启动' : '待启动'
})

const canTakePhoto = computed(() => isPreviewReady.value && !isCapturing.value && !isStarting.value && !isStopping.value)
const canSwitchCamera = computed(() => !isStarting.value && !isCapturing.value && !isStopping.value && !isSwitchingCamera.value)
const canStopPreview = computed(() => isPreviewReady.value && !isStarting.value && !isCapturing.value && !isStopping.value)

const startPreview = async () => {
  if (isStarting.value || isCapturing.value || isStopping.value) return
  isStarting.value = true
  lastError.value = ''
  appendLog('preview:start', { cameraFacing: cameraFacing.value })
  try {
    const result = await nativeCapture.startPreview({
      cameraFacing: cameraFacing.value,
      previewWidth: 720,
      previewHeight: 1280
    })
    if (!result.ok) {
      lastError.value = result.errorMessage || 'startPreview failed'
      appendLog('preview:fail', { message: lastError.value })
      return
    }
    isPreviewReady.value = true
    appendLog('preview:success')
  } catch (error) {
    lastError.value = error instanceof Error ? error.message : String(error)
    appendLog('preview:error', { message: lastError.value })
  } finally {
    isStarting.value = false
  }
}

const takePhoto = async () => {
  if (!canTakePhoto.value) return
  isCapturing.value = true
  lastError.value = ''
  appendLog('photo:request')
  try {
    const result = await nativeCapture.takePhoto({ quality: 'low' })
    lastPhoto.value = result
    if (!result.ok) {
      lastError.value = result.errorMessage || 'takePhoto failed'
      appendLog('photo:fail', { message: lastError.value })
      return
    }
    appendLog('photo:success', {
      path: result.path,
      width: result.width,
      height: result.height,
      ts: result.ts
    })
  } catch (error) {
    lastError.value = error instanceof Error ? error.message : String(error)
    appendLog('photo:error', { message: lastError.value })
  } finally {
    isCapturing.value = false
  }
}

const switchCamera = async () => {
  if (!canSwitchCamera.value) return
  isSwitchingCamera.value = true
  lastError.value = ''
  appendLog('camera:switch:request', { cameraFacing: cameraFacing.value })
  try {
    const result = await nativeCapture.switchCamera()
    if (!result.ok) {
      lastError.value = result.errorMessage || 'switchCamera failed'
      appendLog('camera:switch:fail', { message: lastError.value })
      return
    }
    cameraFacing.value = result.cameraFacing || (cameraFacing.value === 'front' ? 'back' : 'front')
    appendLog('camera:switch:success', { cameraFacing: cameraFacing.value })
  } catch (error) {
    lastError.value = error instanceof Error ? error.message : String(error)
    appendLog('camera:switch:error', { message: lastError.value })
  } finally {
    isSwitchingCamera.value = false
  }
}

const stopPreview = async () => {
  if (!canStopPreview.value) return
  isStopping.value = true
  appendLog('preview:stop:request')
  try {
    const result = await nativeCapture.stopPreview()
    if (!result.ok) {
      lastError.value = result.errorMessage || 'stopPreview failed'
      appendLog('preview:stop:fail', { message: lastError.value })
      return
    }
    isPreviewReady.value = false
    appendLog('preview:stop:success')
  } catch (error) {
    lastError.value = error instanceof Error ? error.message : String(error)
    appendLog('preview:stop:error', { message: lastError.value })
  } finally {
    isStopping.value = false
  }
}
</script>

<template>
  <view class="uts-capture-screen">
    <AppPageHeader subtitle="UTS 原生采帧实验" :back-url="headerBackUrl" />

    <view class="uts-capture-screen__body">
      <view class="uts-capture-card">
        <text class="uts-capture-card__title">UTS 原生采帧实验页</text>
        <text class="uts-capture-card__text">当前页只验证原生采帧插件接口是否可用，不接实时训练主链路。</text>
      </view>

      <view class="uts-capture-grid">
        <view class="uts-capture-chip">
          <text class="uts-capture-chip__label">状态</text>
          <text class="uts-capture-chip__value">{{ statusText }}</text>
        </view>
        <view class="uts-capture-chip">
          <text class="uts-capture-chip__label">镜头</text>
          <text class="uts-capture-chip__value">{{ cameraFacing }}</text>
        </view>
        <view class="uts-capture-chip">
          <text class="uts-capture-chip__label">最近图片</text>
          <text class="uts-capture-chip__value">{{ lastPhoto?.path ? '已返回路径' : '--' }}</text>
        </view>
      </view>

      <view class="uts-capture-actions">
        <button class="uts-capture-button uts-capture-button--primary" :disabled="isStarting || isCapturing || isStopping" @tap="startPreview">启动预览</button>
        <button class="uts-capture-button" :disabled="!canTakePhoto" @tap="takePhoto">单次拍照</button>
        <button class="uts-capture-button" :disabled="!canSwitchCamera" @tap="switchCamera">切换镜头</button>
        <button class="uts-capture-button uts-capture-button--danger" :disabled="!canStopPreview" @tap="stopPreview">停止预览</button>
      </view>

      <view v-if="lastError" class="uts-capture-card uts-capture-card--error">
        <text class="uts-capture-card__title">最近错误</text>
        <text class="uts-capture-card__text">{{ lastError }}</text>
      </view>

      <view class="uts-capture-card">
        <text class="uts-capture-card__title">最近日志</text>
        <view v-for="item in logs" :key="item.id" class="uts-capture-log__item">
          <text class="uts-capture-log__text">{{ item.text }}</text>
        </view>
      </view>
    </view>
  </view>
</template>

<style scoped lang="scss">
.uts-capture-screen {
  min-height: 100vh;
  background: #f5f7fb;
}

.uts-capture-screen__body {
  padding: calc(124rpx + var(--app-safe-top-space, 0px) + var(--app-brand-header-flow-offset, 0px)) 24rpx 48rpx;
}

.uts-capture-card {
  background: #ffffff;
  border-radius: 28rpx;
  padding: 24rpx;
  box-shadow: 0 12rpx 28rpx rgba(15, 23, 42, 0.06);
  margin-bottom: 20rpx;
}

.uts-capture-card--error {
  background: #fff1f2;
}

.uts-capture-card__title {
  display: block;
  font-size: 28rpx;
  font-weight: 800;
  color: #111827;
}

.uts-capture-card__text {
  display: block;
  margin-top: 12rpx;
  font-size: 24rpx;
  line-height: 34rpx;
  color: #4b5563;
}

.uts-capture-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16rpx;
  margin-bottom: 20rpx;
}

.uts-capture-chip {
  background: #ffffff;
  border-radius: 24rpx;
  padding: 20rpx;
}

.uts-capture-chip__label {
  display: block;
  font-size: 22rpx;
  color: #64748b;
}

.uts-capture-chip__value {
  display: block;
  margin-top: 10rpx;
  font-size: 26rpx;
  font-weight: 800;
  color: #0f172a;
}

.uts-capture-actions {
  display: flex;
  flex-direction: column;
  gap: 16rpx;
  margin-bottom: 20rpx;
}

.uts-capture-button {
  height: 84rpx;
  border-radius: 999rpx;
  background: #dbe4ff;
  color: #1e3a8a;
  font-size: 26rpx;
  font-weight: 800;
}

.uts-capture-button::after {
  border: none;
}

.uts-capture-button:disabled {
  opacity: 0.45;
}

.uts-capture-button--primary {
  background: #2563eb;
  color: #ffffff;
}

.uts-capture-button--danger {
  background: #fee2e2;
  color: #b91c1c;
}

.uts-capture-log__item {
  padding: 12rpx 0;
  border-bottom: 1rpx solid #e2e8f0;
}

.uts-capture-log__text {
  display: block;
  font-size: 22rpx;
  line-height: 30rpx;
  color: #334155;
  word-break: break-all;
}
</style>
