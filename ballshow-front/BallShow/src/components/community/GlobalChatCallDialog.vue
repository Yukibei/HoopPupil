<template>
  <audio ref="remoteAudioRef" autoplay playsinline preload="auto" class="call-shell__audio"></audio>

  <teleport to="body">
    <div v-if="dialogVisible" class="global-chat-call-dialog">
    <section class="call-shell" :class="[`is-${callStatus}`, `is-${callType}`]">
      <div class="call-shell__chrome">
        <span class="call-shell__tag">{{ callTypeLabel }}</span>
        <div class="call-shell__chrome-actions">
          <span class="call-shell__state">{{ statusLabel }}</span>
          <button
            v-if="canMinimize"
            class="call-shell__minimize"
            type="button"
            title="最小化"
            aria-label="最小化"
            @click="minimizeCallPanel"
          >
            <el-icon><Minus /></el-icon>
          </button>
        </div>
      </div>

      <video
        v-if="showDialogVideo"
        ref="dialogRemoteVideoRef"
        autoplay
        playsinline
        class="call-shell__remote-video"
      ></video>
      <video
        v-if="showDialogVideo"
        ref="dialogLocalVideoRef"
        autoplay
        playsinline
        muted
        class="call-shell__local-video"
      ></video>

      <div v-if="!showDialogVideo" class="call-shell__avatar">
        <UserAvatar :src="resolvedCallPeerAvatar" :name="callPeerName" size="lg" />
      </div>

      <div class="call-shell__identity">
        <strong>{{ callPeerName || '用户' }}</strong>
        <span v-if="callStatus === 'connected'" class="call-shell__timer">{{ formatCallTime(callTimer) }}</span>
      </div>

      <div class="call-shell__actions">
        <template v-if="callStatus === 'incoming'">
          <button class="call-action call-action--accept" type="button" title="接听" aria-label="接听" @click="acceptCall">
            <el-icon><PhoneFilled /></el-icon>
          </button>
          <button class="call-action call-action--hangup" type="button" title="拒绝" aria-label="拒绝" @click="rejectCall">
            <el-icon><PhoneFilled /></el-icon>
          </button>
        </template>

        <template v-else-if="callStatus === 'connected' || callStatus === 'connecting' || callStatus === 'calling'">
          <button
            class="call-action call-action--surface"
            :class="{ 'is-toggled': isMuted }"
            type="button"
            :title="isMuted ? '取消静音' : '静音'"
            :aria-label="isMuted ? '取消静音' : '静音'"
            @click="toggleMute"
          >
            <el-icon><Microphone /></el-icon>
            <span v-if="isMuted" class="call-action__slash"></span>
          </button>
          <button
            v-if="callType === 'video'"
            class="call-action call-action--surface call-action--camera"
            :class="{ 'is-toggled': isCameraOff }"
            type="button"
            :title="isCameraOff ? '开启摄像头' : '关闭摄像头'"
            :aria-label="isCameraOff ? '开启摄像头' : '关闭摄像头'"
            @click="toggleCamera"
          >
            <el-icon><VideoCamera /></el-icon>
            <span v-if="isCameraOff" class="call-action__slash"></span>
          </button>
          <button class="call-action call-action--hangup" type="button" title="挂断" aria-label="挂断" @click="endCall">
            <el-icon><PhoneFilled /></el-icon>
          </button>
        </template>

        <template v-else-if="callStatus === 'ended'">
          <button class="call-action call-action--ghost" type="button" title="关闭" aria-label="关闭" @click="endCall">
            <el-icon><Close /></el-icon>
          </button>
        </template>
      </div>
    </section>
    </div>
  </teleport>

  <button
    v-if="showFloatingBubble"
    class="call-float"
    :class="[`is-${callType}`, `is-${callStatus}`]"
    type="button"
    title="恢复通话窗口"
    aria-label="恢复通话窗口"
    @click="restoreCallPanel"
  >
    <div class="call-float__visual" :class="{ 'is-video': showFloatingVideo }">
      <video
        v-if="showFloatingVideo"
        ref="floatingRemoteVideoRef"
        autoplay
        playsinline
        class="call-float__video"
      ></video>
      <div v-else class="call-float__avatar">
        <UserAvatar :src="resolvedCallPeerAvatar" :name="callPeerName" size="sm" />
        <span class="call-float__voice-icon">
          <el-icon><PhoneFilled /></el-icon>
        </span>
      </div>
    </div>
    <span class="call-float__badge">{{ floatingBadgeLabel }}</span>
    <span class="call-float__meta">
      <strong>{{ callPeerName || '用户' }}</strong>
      <span>{{ floatingStateLabel }}</span>
    </span>
  </button>
</template>

<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import { Close, Microphone, Minus, PhoneFilled, VideoCamera } from '@element-plus/icons-vue'
import UserAvatar from '@/components/community/UserAvatar.vue'
import { useChatCallCenter } from '@/components/community/chatCallCenter'
import { resolveCommunityAssetUrl } from '@/utils/communityPostImagePool'

const remoteAudioRef = ref(null)
const dialogRemoteVideoRef = ref(null)
const dialogLocalVideoRef = ref(null)
const floatingRemoteVideoRef = ref(null)

const {
  callVisible,
  callType,
  callStatus,
  callTimer,
  isMuted,
  isCameraOff,
  callMinimized,
  callPeerName,
  callPeerAvatar,
  bindMediaElements,
  acceptCall,
  rejectCall,
  endCall,
  toggleMute,
  toggleCamera,
  minimizeCallPanel,
  restoreCallPanel,
  formatCallTime
} = useChatCallCenter()

const hasActiveCall = computed(() => ['incoming', 'calling', 'connecting', 'connected'].includes(callStatus.value))
const dialogVisible = computed({
  get: () => callVisible.value && !callMinimized.value,
  set: (nextVisible) => {
    if (nextVisible) {
      restoreCallPanel()
      return
    }
    if (hasActiveCall.value) {
      minimizeCallPanel()
    }
  }
})

const showDialogVideo = computed(() => callType.value === 'video' && callStatus.value !== 'ended' && !callMinimized.value)
const showFloatingBubble = computed(() => callVisible.value && callMinimized.value && hasActiveCall.value)
const showFloatingVideo = computed(() => showFloatingBubble.value && callType.value === 'video')
const canMinimize = computed(() => hasActiveCall.value)

const callTypeLabel = computed(() => (callType.value === 'video' ? '视频通话' : '语音通话'))
const statusLabel = computed(() => {
  if (callStatus.value === 'incoming') return '来电中'
  if (callStatus.value === 'calling') return '正在呼叫'
  if (callStatus.value === 'connecting') return '连接中'
  if (callStatus.value === 'connected') return '已接通'
  if (callStatus.value === 'ended') return '已结束'
  return '待机中'
})
const floatingBadgeLabel = computed(() => (callType.value === 'video' ? '视频' : '语音'))
const floatingStateLabel = computed(() => {
  if (callStatus.value === 'connected') {
    return formatCallTime(callTimer.value)
  }
  return statusLabel.value
})
const resolvedCallPeerAvatar = computed(() => resolveCommunityAssetUrl(callPeerAvatar.value, import.meta.env.VITE_BASE_API))

function syncMediaElements() {
  bindMediaElements({
    localVideo: callMinimized.value ? null : dialogLocalVideoRef.value,
    remoteAudio: remoteAudioRef.value,
    remoteVideo: callMinimized.value ? floatingRemoteVideoRef.value : dialogRemoteVideoRef.value
  })
}

watch(
  [
    remoteAudioRef,
    dialogRemoteVideoRef,
    dialogLocalVideoRef,
    floatingRemoteVideoRef,
    callMinimized,
    callVisible,
    callType,
    callStatus
  ],
  () => {
    nextTick(syncMediaElements)
  },
  { flush: 'post' }
)
</script>

<style scoped lang="scss">
.call-shell {
  --call-panel-bg: linear-gradient(180deg, rgba(255, 255, 255, 0.98) 0%, rgba(241, 245, 249, 0.98) 100%);
  --call-panel-border: rgba(15, 23, 42, 0.08);
  --call-panel-shadow: 0 24px 56px rgba(15, 23, 42, 0.16);
  --call-panel-highlight: rgba(255, 255, 255, 0.76);
  --call-text-primary: #0f172a;
  --call-text-secondary: rgba(71, 85, 105, 0.84);
  --call-tag-bg: rgba(226, 232, 240, 0.84);
  --call-tag-border: rgba(148, 163, 184, 0.2);
  --call-minimize-bg: rgba(255, 255, 255, 0.72);
  --call-minimize-border: rgba(148, 163, 184, 0.2);
  --call-minimize-color: #334155;
  --call-video-surface: linear-gradient(180deg, #f8fafc 0%, #dbeafe 100%);
  --call-avatar-shell: linear-gradient(180deg, rgba(255, 255, 255, 0.92) 0%, rgba(226, 232, 240, 0.98) 100%);
  --call-action-surface: rgba(219, 234, 254, 0.88);
  --call-action-surface-border: rgba(96, 165, 250, 0.26);
  --call-action-surface-hover: rgba(191, 219, 254, 0.98);
  --call-action-icon: #2563eb;
  --call-action-slash: #1d4ed8;
  --call-action-accept: linear-gradient(135deg, #34d399, #059669);
  --call-action-hangup: linear-gradient(135deg, #fb7185, #e11d48);
  --call-action-hangup-shadow: 0 14px 28px rgba(225, 29, 72, 0.22);
  --call-action-ghost: rgba(226, 232, 240, 0.82);
  --call-action-ghost-hover: rgba(203, 213, 225, 0.96);
  --call-float-bg: linear-gradient(180deg, rgba(255, 255, 255, 0.98) 0%, rgba(241, 245, 249, 0.98) 100%);
  --call-float-surface: rgba(248, 250, 252, 0.98);
  --call-float-border: rgba(15, 23, 42, 0.08);
  --call-float-shadow: 0 20px 36px rgba(15, 23, 42, 0.16);
  --call-float-overlay: linear-gradient(180deg, rgba(15, 23, 42, 0) 0%, rgba(15, 23, 42, 0.74) 100%);
  --call-float-badge-bg: rgba(15, 23, 42, 0.74);
  --call-float-badge-color: #f8fafc;
  --call-float-meta-primary: #0f172a;
  --call-float-meta-secondary: rgba(71, 85, 105, 0.82);
  position: relative;
  display: flex;
  flex-direction: column;
  width: min(342px, calc(100vw - 28px));
  min-height: 508px;
  overflow: hidden;
  padding: 20px 18px 22px;
  border-radius: 28px;
  border: 1px solid var(--call-panel-border);
  background: var(--call-panel-bg);
  box-shadow: var(--call-panel-shadow);
  color: var(--call-text-primary);
}

.call-shell::before {
  content: '';
  position: absolute;
  inset: 0;
  background:
    radial-gradient(circle at top left, rgba(96, 165, 250, 0.14), transparent 42%),
    linear-gradient(180deg, var(--call-panel-highlight) 0%, transparent 54%);
  pointer-events: none;
}

.call-shell > * {
  position: relative;
  z-index: 1;
}

:global(html.dark) .call-shell,
:global(html.theme-dark) .call-shell,
:global(body.dark) .call-shell,
:global(body.theme-dark) .call-shell {
  --call-panel-bg: linear-gradient(180deg, rgba(16, 18, 24, 0.98) 0%, rgba(8, 10, 14, 0.99) 100%);
  --call-panel-border: rgba(255, 255, 255, 0.08);
  --call-panel-shadow: 0 24px 56px rgba(0, 0, 0, 0.34);
  --call-panel-highlight: rgba(255, 255, 255, 0.04);
  --call-text-primary: #f8fafc;
  --call-text-secondary: rgba(226, 232, 240, 0.78);
  --call-tag-bg: rgba(255, 255, 255, 0.08);
  --call-tag-border: rgba(255, 255, 255, 0.08);
  --call-minimize-bg: rgba(255, 255, 255, 0.06);
  --call-minimize-border: rgba(255, 255, 255, 0.12);
  --call-minimize-color: #e2e8f0;
  --call-video-surface: linear-gradient(180deg, #16181d 0%, #08090c 100%);
  --call-avatar-shell: linear-gradient(180deg, rgba(22, 24, 29, 0.92) 0%, rgba(8, 10, 14, 0.98) 100%);
  --call-action-surface: rgba(96, 165, 250, 0.2);
  --call-action-surface-border: rgba(147, 197, 253, 0.28);
  --call-action-surface-hover: rgba(96, 165, 250, 0.3);
  --call-action-icon: #e0f2fe;
  --call-action-slash: #f8fafc;
  --call-action-hangup-shadow: 0 14px 28px rgba(225, 29, 72, 0.32);
  --call-action-ghost: rgba(255, 255, 255, 0.08);
  --call-action-ghost-hover: rgba(255, 255, 255, 0.14);
  --call-float-bg: linear-gradient(180deg, rgba(16, 18, 24, 0.96) 0%, rgba(8, 10, 14, 0.98) 100%);
  --call-float-surface: rgba(8, 10, 14, 0.98);
  --call-float-border: rgba(255, 255, 255, 0.08);
  --call-float-shadow: 0 20px 36px rgba(0, 0, 0, 0.34);
  --call-float-overlay: linear-gradient(180deg, rgba(2, 4, 8, 0) 0%, rgba(2, 4, 8, 0.84) 100%);
  --call-float-badge-bg: rgba(15, 23, 42, 0.72);
  --call-float-badge-color: #f8fafc;
  --call-float-meta-primary: #f8fafc;
  --call-float-meta-secondary: rgba(226, 232, 240, 0.78);
}

.call-shell__chrome {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 18px;
}

.call-shell__chrome-actions {
  display: flex;
  align-items: center;
  gap: 10px;
}

.call-shell__tag,
.call-shell__state {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 28px;
  padding: 0 12px;
  border-radius: 999px;
  background: var(--call-tag-bg);
  border: 1px solid var(--call-tag-border);
  color: var(--call-text-secondary);
  font-size: 12px;
  letter-spacing: 0.08em;
}

.call-shell__minimize {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border: 1px solid var(--call-minimize-border);
  border-radius: 999px;
  background: var(--call-minimize-bg);
  color: var(--call-minimize-color);
  cursor: pointer;
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  transition: background 0.2s ease, transform 0.2s ease, border-color 0.2s ease;
}

.call-shell__minimize:hover {
  background: color-mix(in srgb, var(--call-minimize-bg) 84%, #ffffff 16%);
  transform: translateY(-1px);
}

.call-shell__audio {
  position: fixed;
  width: 1px;
  height: 1px;
  opacity: 0;
  pointer-events: none;
  inset: auto;
}

.call-shell__remote-video {
  width: 100%;
  height: 328px;
  border-radius: 22px;
  background: var(--call-video-surface);
  object-fit: cover;
  border: 1px solid var(--call-panel-border);
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.04);
}

.call-shell__local-video {
  position: absolute;
  top: 68px;
  right: 28px;
  width: 92px;
  height: 122px;
  border-radius: 18px;
  border: 1px solid rgba(255, 255, 255, 0.2);
  background: var(--call-video-surface);
  object-fit: cover;
  box-shadow: 0 18px 28px rgba(15, 23, 42, 0.18);
}

.call-shell__avatar {
  display: flex;
  justify-content: center;
  margin: 20px 0 24px;
  padding: 26px 0 12px;
}

.call-shell__avatar :deep(.community-avatar) {
  background: var(--call-avatar-shell);
  box-shadow: 0 18px 32px rgba(15, 23, 42, 0.14);
}

.call-shell__identity {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  margin-bottom: 24px;
}

.call-shell__identity strong {
  font-size: 24px;
  font-weight: 700;
  line-height: 1.2;
}

.call-shell__timer {
  color: #f59e0b;
  font-size: 14px;
  font-variant-numeric: tabular-nums;
}

.call-shell__actions {
  display: flex;
  justify-content: center;
  gap: 16px;
  margin-top: auto;
}

.call-action {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  appearance: none;
  -webkit-appearance: none;
  width: 62px;
  height: 62px;
  border: 1px solid var(--call-action-surface-border);
  border-radius: 999px;
  color: var(--call-action-icon);
  background: var(--call-action-surface);
  cursor: pointer;
  transition: transform 0.2s ease, box-shadow 0.2s ease, background 0.2s ease, border-color 0.2s ease;
  box-shadow: 0 16px 28px rgba(15, 23, 42, 0.12);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
}

.call-action:hover {
  transform: translateY(-2px);
}

.call-action :deep(svg) {
  width: 22px;
  height: 22px;
}

.call-action--surface {
  border-color: var(--call-action-surface-border);
  background: var(--call-action-surface);
}

.call-action--surface:hover {
  background: var(--call-action-surface-hover);
}

.call-action--surface.is-toggled {
  background: rgba(191, 219, 254, 0.98);
  border-color: rgba(96, 165, 250, 0.42);
}

.call-action--accept {
  background: var(--call-action-accept);
  border-color: rgba(52, 211, 153, 0.42);
  box-shadow: 0 14px 28px rgba(5, 150, 105, 0.3);
  color: #ffffff;
}

.call-action--hangup {
  background: var(--call-action-hangup);
  border-color: rgba(251, 113, 133, 0.42);
  box-shadow: var(--call-action-hangup-shadow);
  color: #ffffff;
}

.call-action--hangup :deep(svg) {
  transform: rotate(135deg);
}

.call-action--ghost {
  background: var(--call-action-ghost);
  border-color: var(--call-tag-border);
}

.call-action--ghost:hover {
  background: var(--call-action-ghost-hover);
}

.call-action__slash {
  position: absolute;
  width: 30px;
  height: 3px;
  border-radius: 999px;
  background: var(--call-action-slash);
  box-shadow: 0 0 0 1px rgba(15, 23, 42, 0.08);
  transform: rotate(-45deg);
}

.call-shell.is-ended .call-shell__state {
  color: rgba(255, 219, 219, 0.84);
}

.call-float {
  position: fixed;
  right: 24px;
  bottom: 96px;
  z-index: 2100;
  display: grid;
  align-items: center;
  gap: 12px;
  padding: 10px 12px;
  border: 1px solid var(--call-float-border);
  border-radius: 28px;
  appearance: none;
  -webkit-appearance: none;
  background-color: var(--call-float-surface);
  background-image: var(--call-float-bg);
  box-shadow: var(--call-float-shadow);
  cursor: pointer;
  overflow: hidden;
  transition: transform 0.2s ease, box-shadow 0.2s ease;
  color: var(--call-float-meta-primary);
}

.call-float:hover {
  transform: translateY(-2px);
  box-shadow: 0 24px 40px rgba(15, 23, 42, 0.18);
}

.call-float.is-voice {
  grid-template-columns: 52px minmax(0, 1fr);
  width: 172px;
  min-height: 78px;
}

.call-float.is-video {
  display: block;
  width: 156px;
  min-height: 192px;
  padding: 8px;
  border-radius: 30px;
}

.call-float__visual {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  border-radius: 22px;
  background: var(--call-video-surface);
}

.call-float.is-voice .call-float__visual {
  width: 52px;
  height: 52px;
  border-radius: 18px;
}

.call-float.is-video .call-float__visual {
  height: 174px;
}

.call-float__video,
.call-float__avatar {
  width: 100%;
  height: 100%;
  border-radius: inherit;
}

.call-float__video {
  object-fit: cover;
  background: var(--call-video-surface);
}

.call-float__avatar {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--call-avatar-shell);
}

.call-float__voice-icon {
  position: absolute;
  right: 4px;
  bottom: 4px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  border-radius: 999px;
  background: linear-gradient(135deg, #60a5fa, #2563eb);
  border: 2px solid color-mix(in srgb, var(--call-float-surface) 78%, transparent);
  color: #ffffff;
  box-shadow: 0 10px 18px rgba(37, 99, 235, 0.24);
}

.call-float__badge {
  position: absolute;
  top: 10px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 34px;
  height: 20px;
  padding: 0 8px;
  border-radius: 999px;
  background: var(--call-float-badge-bg);
  color: var(--call-float-badge-color);
  font-size: 11px;
  font-weight: 700;
}

.call-float.is-voice .call-float__badge {
  right: 10px;
}

.call-float.is-video .call-float__badge {
  left: 12px;
}

.call-float__meta {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  text-align: left;
}

.call-float.is-voice .call-float__meta {
  align-self: center;
  padding-right: 16px;
}

.call-float.is-video .call-float__meta {
  position: absolute;
  right: 8px;
  bottom: 8px;
  left: 8px;
  padding: 40px 10px 10px;
  background: var(--call-float-overlay);
  color: #f8fafc;
}

.call-float__meta strong,
.call-float__meta span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.call-float__meta strong {
  font-size: 12px;
  font-weight: 700;
}

.call-float__meta span {
  font-size: 11px;
  color: var(--call-float-meta-secondary);
}

.call-float.is-video .call-float__meta span {
  color: rgba(226, 232, 240, 0.82);
}

.global-chat-call-dialog {
  position: fixed;
  inset: 0;
  z-index: 2100;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 12px;
  pointer-events: none;
}

.global-chat-call-dialog .call-shell {
  pointer-events: auto;
}

@media (max-width: 640px) {
  .call-shell {
    width: min(320px, calc(100vw - 24px));
    min-height: 468px;
    padding: 16px 16px 18px;
  }

  .call-shell__remote-video {
    height: 296px;
  }

  .call-shell__local-video {
    top: 64px;
    right: 22px;
    width: 84px;
    height: 112px;
  }

  .call-float {
    right: 16px;
    bottom: 84px;
  }

  .call-float.is-voice {
    width: 156px;
  }

  .call-float.is-video {
    width: 144px;
    min-height: 180px;
  }

  .call-float.is-video .call-float__visual {
    height: 162px;
  }
}
</style>
