<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { resolveRuntimePlatform } from '../../../utils/platform'
import MessageInlineIcon from './MessageInlineIcon.vue'

type CallType = 'voice' | 'video'
type CallStatus = 'idle' | 'calling' | 'incoming' | 'connecting' | 'connected' | 'ended'

interface CallMediaTargets {
  localVideo: unknown | null
  remoteAudio: unknown | null
  remoteVideo: unknown | null
}

const APP_RTC_LOCAL_VIEW_ID = 'ballshow-rtc-local'
const APP_RTC_REMOTE_VIEW_ID = 'ballshow-rtc-remote'

const props = defineProps<{
  visible: boolean
  minimized: boolean
  callType: CallType
  callStatus: CallStatus
  callTimer: number
  peerName: string
  peerId: string
  peerAvatar: string
  peerInitial: string
  isMuted: boolean
  isCameraOff: boolean
}>()

const emit = defineEmits<{
  (event: 'accept'): void
  (event: 'reject'): void
  (event: 'hangup'): void
  (event: 'toggle-mute'): void
  (event: 'toggle-camera'): void
  (event: 'minimize'): void
  (event: 'restore'): void
}>()

const runtimePlatform = resolveRuntimePlatform()
const isAppRuntime = runtimePlatform === 'app-plus'

const localVideoRef = ref<unknown | null>(null)
const remoteVideoRef = ref<unknown | null>(null)

const timerLabel = computed(() => {
  const total = Math.max(Number(props.callTimer) || 0, 0)
  const minutes = Math.floor(total / 60)
  const seconds = total % 60
  return `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`
})
const typeLabel = computed(() => (props.callType === 'video' ? '视频通话' : '语音通话'))
const statusLabel = computed(() => {
  if (props.callStatus === 'incoming') return `${typeLabel.value}邀请`
  if (props.callStatus === 'calling') return '正在呼叫对方'
  if (props.callStatus === 'connecting') return '正在建立连接'
  if (props.callStatus === 'connected') return timerLabel.value
  if (props.callStatus === 'ended') return props.callTimer > 0 ? '通话已结束' : '未接通'
  return typeLabel.value
})
const showVideoPanel = computed(() => props.callType === 'video')
const showIncomingActions = computed(() => props.callStatus === 'incoming')
const showCameraToggle = computed(() => props.callType === 'video' && props.callStatus !== 'incoming')
const callActionsClass = computed(() => ({
  'call-actions--incoming': showIncomingActions.value,
  'call-actions--voice': !showIncomingActions.value && !showCameraToggle.value
}))
const peerAvatarLoadFailed = ref(false)
const showPeerAvatar = computed(() => Boolean(props.peerAvatar && !peerAvatarLoadFailed.value))

watch(() => props.peerAvatar, () => {
  peerAvatarLoadFailed.value = false
})

const handlePeerAvatarError = () => {
  peerAvatarLoadFailed.value = true
}

const getMediaElements = (): CallMediaTargets => ({
  localVideo: isAppRuntime && showVideoPanel.value ? APP_RTC_LOCAL_VIEW_ID : localVideoRef.value,
  remoteAudio: null,
  remoteVideo: isAppRuntime && showVideoPanel.value ? APP_RTC_REMOTE_VIEW_ID : remoteVideoRef.value
})

defineExpose({
  getMediaElements
})
</script>

<template>
  <view v-if="visible">
    <view v-if="minimized" class="call-chip" @tap="emit('restore')">
      <view class="call-chip__dot" />
      <text class="call-chip__label">{{ peerName || '通话中' }}</text>
      <text class="call-chip__meta">{{ statusLabel }}</text>
    </view>

      <view v-else class="call-overlay">
      <view class="call-shell" :class="{ 'call-shell--video': showVideoPanel }">
        <template v-if="isAppRuntime">
          <view class="call-video" :class="showVideoPanel ? 'call-video--remote' : 'call-video--audio-only'">
            <view v-if="showVideoPanel && peerId" class="call-native-surface call-native-surface--placeholder">
              <text class="call-native-surface__label">远端 RTC 画面待接入</text>
            </view>
          </view>
        </template>
        <template v-else>
          <video
            ref="remoteVideoRef"
            class="call-video"
            :class="showVideoPanel ? 'call-video--remote' : 'call-video--audio-only'"
            autoplay
            playsinline
          />
        </template>

        <view v-if="showVideoPanel" class="call-shell__video-layer">
          <view class="call-video__placeholder">
            <image
              v-if="showPeerAvatar"
              class="call-hero__avatar"
              :src="peerAvatar"
              mode="aspectFill"
              @error="handlePeerAvatarError"
            />
            <view v-else class="call-hero__avatar call-hero__avatar--placeholder">
              <text class="call-hero__avatar-text">{{ peerInitial }}</text>
            </view>
          </view>
          <template v-if="isAppRuntime">
            <view class="call-video call-video--local">
              <view class="call-native-surface call-native-surface--placeholder">
                <text class="call-native-surface__label">本地 RTC 画面待接入</text>
              </view>
            </view>
          </template>
          <template v-else>
            <video
              ref="localVideoRef"
              class="call-video call-video--local"
              autoplay
              playsinline
              muted
            />
          </template>
        </view>

        <view class="call-hero">
          <image
            v-if="!showVideoPanel && showPeerAvatar"
            class="call-hero__avatar"
            :src="peerAvatar"
            mode="aspectFill"
            @error="handlePeerAvatarError"
          />
          <view v-else-if="!showVideoPanel" class="call-hero__avatar call-hero__avatar--placeholder">
            <text class="call-hero__avatar-text">{{ peerInitial }}</text>
          </view>

          <text class="call-hero__name">{{ peerName || '聊天对象' }}</text>
          <text class="call-hero__status">{{ statusLabel }}</text>
          <text v-if="showVideoPanel" class="call-hero__type">{{ typeLabel }}</text>
        </view>

        <view class="call-actions" :class="callActionsClass">
          <template v-if="showIncomingActions">
            <view class="call-action call-action--danger" @tap="emit('reject')">
              <view class="call-action__icon call-action__icon--danger">
                <MessageInlineIcon name="hangup" />
              </view>
              <text class="call-action__label">拒绝</text>
            </view>
            <view class="call-action call-action--accept" @tap="emit('accept')">
              <view class="call-action__icon call-action__icon--accept">
                <MessageInlineIcon name="accept" />
              </view>
              <text class="call-action__label">接听</text>
            </view>
          </template>

          <template v-else>
            <view class="call-action" @tap="emit('toggle-mute')">
              <view class="call-action__icon" :class="{ 'call-action__icon--active': isMuted }">
                <MessageInlineIcon name="mic" />
              </view>
              <text class="call-action__label">{{ isMuted ? '取消静音' : '麦克风' }}</text>
            </view>

            <view v-if="showCameraToggle" class="call-action" @tap="emit('toggle-camera')">
              <view class="call-action__icon" :class="{ 'call-action__icon--active': isCameraOff }">
                <MessageInlineIcon name="video" />
              </view>
              <text class="call-action__label">{{ isCameraOff ? '打开摄像头' : '摄像头' }}</text>
            </view>

            <view class="call-action" @tap="emit('minimize')">
              <view class="call-action__icon">
                <MessageInlineIcon name="minus" />
              </view>
              <text class="call-action__label">最小化</text>
            </view>

            <view class="call-action call-action--danger" @tap="emit('hangup')">
              <view class="call-action__icon call-action__icon--danger">
                <MessageInlineIcon name="hangup" />
              </view>
              <text class="call-action__label">{{ callStatus === 'ended' ? '关闭' : '挂断' }}</text>
            </view>
          </template>
        </view>
      </view>
    </view>
  </view>
</template>

<style scoped lang="scss">
$primary: #4b7cff;
$surface: #eaf4ff;
$text: #f8fafc;
$text-muted: rgba(248, 250, 252, 0.8);

.call-chip {
  position: fixed;
  right: 24rpx;
  bottom: calc(180rpx + env(safe-area-inset-bottom));
  z-index: 120;
  display: flex;
  flex-direction: column;
  gap: 4rpx;
  min-width: 220rpx;
  padding: 20rpx 24rpx;
  border-radius: 28rpx;
  background: linear-gradient(135deg, rgba(241, 248, 255, 0.96), rgba(199, 224, 255, 0.96));
  box-shadow: 0 20rpx 48rpx rgba(75, 124, 255, 0.18);
  border: 2rpx solid rgba(255, 255, 255, 0.72);
}

.call-chip__dot {
  width: 12rpx;
  height: 12rpx;
  border-radius: 999rpx;
  background: #22c55e;
}

.call-chip__label {
  font-size: 24rpx;
  font-weight: 800;
  color: #16305f;
}

.call-native-surface {
  width: 100%;
  height: 100%;
}

.call-native-surface--placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 28rpx;
  background: linear-gradient(145deg, rgba(15, 23, 42, 0.72), rgba(30, 41, 59, 0.92));
  border: 2rpx solid rgba(255, 255, 255, 0.12);
}

.call-native-surface__label {
  padding: 0 24rpx;
  font-size: 24rpx;
  font-weight: 700;
  color: rgba(248, 250, 252, 0.72);
  text-align: center;
}

.call-chip__meta {
  font-size: 20rpx;
  color: rgba(22, 48, 95, 0.72);
}

.call-overlay {
  position: fixed;
  inset: 0;
  z-index: 120;
  display: flex;
  align-items: stretch;
  justify-content: center;
  background: rgba(138, 182, 255, 0.24);
  backdrop-filter: blur(10rpx);
}

.call-shell {
  position: relative;
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  padding: calc(56rpx + var(--app-overlay-safe-top-space, var(--app-safe-top-space, 0px))) 36rpx calc(env(safe-area-inset-bottom) + 48rpx);
  background:
    radial-gradient(circle at top left, rgba(255, 255, 255, 0.86), transparent 34%),
    radial-gradient(circle at 78% 14%, rgba(182, 217, 255, 0.76), transparent 28%),
    linear-gradient(180deg, #edf7ff 0%, #cfe5ff 44%, #8dbbff 100%);
  overflow: hidden;
}

.call-shell--video {
  background:
    radial-gradient(circle at top left, rgba(255, 255, 255, 0.28), transparent 30%),
    linear-gradient(180deg, rgba(221, 238, 255, 0.9) 0%, rgba(124, 171, 255, 0.88) 100%);
}

.call-shell__video-layer {
  position: absolute;
  inset: 0;
  z-index: 0;
}

.call-video {
  position: absolute;
  background: rgba(96, 146, 230, 0.45);
  object-fit: cover;
}

.call-video--remote {
  inset: 0;
  width: 100%;
  height: 100%;
  z-index: 1;
}

.call-video--audio-only {
  width: 0;
  height: 0;
  opacity: 0;
  pointer-events: none;
}

.call-video--local {
  top: calc(28rpx + var(--app-overlay-safe-top-space, var(--app-safe-top-space, 0px)));
  right: 24rpx;
  width: 180rpx;
  height: 300rpx;
  border-radius: 28rpx;
  border: 4rpx solid rgba(255, 255, 255, 0.64);
  box-shadow: 0 24rpx 60rpx rgba(75, 124, 255, 0.24);
  z-index: 3;
}

.call-video__placeholder {
  position: absolute;
  inset: 0;
  z-index: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background:
    radial-gradient(circle at center, rgba(255, 255, 255, 0.48), transparent 30%),
    linear-gradient(180deg, rgba(239, 247, 255, 0.36), rgba(104, 158, 245, 0.72));
}

.call-hero {
  position: relative;
  z-index: 2;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12rpx;
  margin-top: 40rpx;
}

.call-hero__avatar {
  width: 180rpx;
  height: 180rpx;
  border-radius: 48rpx;
  border: 6rpx solid rgba(255, 255, 255, 0.22);
  background: rgba(255, 255, 255, 0.12);
}

.call-hero__avatar--placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
}

.call-hero__avatar-text {
  font-size: 68rpx;
  font-weight: 800;
  color: #ffffff;
}

.call-hero__name {
  font-size: 42rpx;
  font-weight: 800;
  color: #ffffff;
}

.call-hero__status {
  font-size: 26rpx;
  font-weight: 700;
  color: rgba(255, 255, 255, 0.88);
}

.call-hero__type {
  padding: 10rpx 20rpx;
  border-radius: 999rpx;
  background: rgba(255, 255, 255, 0.14);
  font-size: 20rpx;
  font-weight: 700;
  color: rgba(255, 255, 255, 0.9);
}

.call-actions {
  position: relative;
  z-index: 2;
  display: grid;
  width: 100%;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 18rpx;
  align-items: end;
}

.call-actions--incoming {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.call-actions--incoming .call-action--accept {
  grid-column: auto;
}

.call-actions--voice {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.call-action {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12rpx;
}

.call-action--accept {
  grid-column: span 2;
}

.call-action__icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 104rpx;
  height: 104rpx;
  border-radius: 999rpx;
  background: rgba(255, 255, 255, 0.28);
  color: #ffffff;
  box-shadow: 0 14rpx 32rpx rgba(75, 124, 255, 0.22);
}

.call-action__icon :deep(.message-inline-icon) {
  width: 44rpx;
  height: 44rpx;
  color: currentColor;
}

.call-action__icon--active {
  background: rgba($primary, 0.9);
}

.call-action__icon--accept {
  width: 120rpx;
  height: 120rpx;
  background: #22c55e;
}

.call-action__icon--danger {
  background: #ef4444;
}

.call-action__label {
  font-size: 20rpx;
  font-weight: 700;
  color: rgba(255, 255, 255, 0.88);
  text-align: center;
}
</style>
