<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { onHide, onLoad, onPullDownRefresh, onShow, onUnload } from '@dcloudio/uni-app'
import AppFloatingLayer from '../../components/app-floating/AppFloatingLayer.vue'
import MobileStateCard from '../_components/MobileStateCard.vue'
import MessageCallDialog from './_components/MessageCallDialog.vue'
import MessageDetailSidePanel from './_components/MessageDetailSidePanel.vue'
import MessageInlineIcon from './_components/MessageInlineIcon.vue'
import { uploadChatImage } from '../../api/community'
import { getNativeRtcUnavailableReason, hasNativeRtcRuntime } from '../../utils/app/appRtcCall'
import { hasGlobalCallFloatingSupport, initGlobalCallFloatingWindow } from '../../utils/app/call-floating/service'
import { useAuthStore } from '../../store/auth'
import { getCurrentPageUrl, openLoginPage } from '../../utils/auth'
import { resolveDisplayImageUrl } from '../../utils/media/display'
import { resolveErrorMessage } from '../../utils/format'
import { socketConnected, socketConnectStage } from '../../utils/realtime/stomp'
import { useChatCallController } from '../../hooks/message/useChatCallController'
import {
  addCallMinimizedStateListener,
  syncCallMinimizedState
} from '../../hooks/message/call/state'
import { useChatDetailPage } from '../../hooks/message/useChatDetailPage'
import {
  createVoiceRecognitionController,
  buildVoiceRecognitionErrorMessage
} from './support/voiceRecognition'

const authStore = useAuthStore()
const {
  loading, sending, targetId, errorMessage, messageContent, muted, pinned, messages, detailTitle,
  conversationType, displayTargetAvatar, displayTargetInitial, currentUserAvatar, currentUserInitial, targetOnline,
  showSuggestionChips, setTarget, loadDetail, sendMessage, sendCustomMessage, clearHistory, toggleMute, togglePin,
  stopPresencePolling
} = useChatDetailPage()

const {
  callVisible,
  callType,
  callStatus,
  callTimer,
  isMuted: callMuted,
  isCameraOff,
  callMinimized,
  callPeerId,
  callPeerName,
  callPeerAvatar,
  bindMediaElements,
  unbindMediaElements,
  ensureReady: ensureCallReady,
  startOutgoingCall,
  acceptIncomingCall,
  rejectIncomingCall,
  endCurrentCall,
  toggleCallMute,
  toggleCallCamera,
  minimizeCallPanel,
  restoreCallPanel
} = useChatCallController()

const appCanUseCall = computed(() => {
  // #ifdef APP-PLUS
  return hasNativeRtcRuntime()
  // #endif
  return true
})
const appRtcUnavailableReason = computed(() => {
  // #ifdef APP-PLUS
  return getNativeRtcUnavailableReason()
  // #endif
  return ''
})
const useStandaloneAppCallPage = computed(() => {
  // #ifdef APP-PLUS
  return callVisible.value && !callMinimized.value
  // #endif
  return false
})
const callDialogVisible = computed(() => {
  // #ifdef APP-PLUS
  return callVisible.value && !useStandaloneAppCallPage.value && !callMinimized.value
  // #endif
  return callVisible.value
})
const showAppMiniCallEntry = computed(() => {
  // #ifdef APP-PLUS
  if (hasGlobalCallFloatingSupport()) {
    return false
  }
  // #endif
  return callVisible.value && callMinimized.value && ['calling', 'incoming', 'connecting', 'connected'].includes(callStatus.value)
})
const isLoggedIn = computed(() => authStore.isLoggedIn)
const msgLen = computed(() => messageContent.value.trim().length)
const scrollIntoView = ref('')
const scrollTop = ref(0)
const morePanelVisible = ref(false)
const imageUploading = ref(false)
const callMenuVisible = ref(false)
const isRecording = ref(false)
const callDialogRef = ref<MessageCallDialogExpose | null>(null)
let stopCallMinimizedListener: (() => void) | null = null
const peerAvatarLoadFailed = ref(false)
const currentUserAvatarLoadFailed = ref(false)
const isPeerOnline = computed(() => {
  if (conversationType.value === 'assistant') {
    return false
  }

  return targetOnline.value || ['incoming', 'connecting', 'connected'].includes(callStatus.value)
})
const isPresenceSyncing = computed(() => {
  if (conversationType.value === 'assistant' || socketConnected.value || isPeerOnline.value) {
    return false
  }
  return ['connecting', 'ws-close', 'ws-error', 'timeout', 'stomp-error', 'init-failed'].includes(socketConnectStage.value)
})
const presenceText = computed(() => {
  if (isPeerOnline.value) return '在线'
  if (isPresenceSyncing.value) return '同步中'
  return '离线'
})
const statusText = computed(() => {
  if (conversationType.value === 'assistant') return 'AI 会话'
  if (muted.value) return `消息免打扰 · ${presenceText.value}`
  if (pinned.value) return `已置顶会话 · ${presenceText.value}`
  return `当前${presenceText.value}`
})
const canShowCallEntry = computed(() => {
  if (!isLoggedIn.value || conversationType.value === 'assistant' || !targetId.value) {
    return false
  }
  return true
})
const callPeerInitial = computed(() => (callPeerName.value || detailTitle.value || '聊').slice(0, 1) || '聊')
const voiceRecognitionController = createVoiceRecognitionController({
  onResult(transcript) {
    messageContent.value = `${messageContent.value}${transcript}`
  },
  onError(error) {
    console.error('[ballshow-mobile][voice-recognition]', error)
    showVoiceRecognitionMessage(error)
  },
  onStateChange(recording) {
    isRecording.value = recording
  }
})
const voiceSupport = voiceRecognitionController.support

const suggestionChips = [
  { key: 'drill', label: '训练反馈' },
  { key: 'stats', label: '数据对比' },
  { key: 'highlight', label: '精彩集锦' },
  { key: 'schedule', label: '约场训练' }
]
const CHAT_BOTTOM_ANCHOR_ID = 'chat-bottom-anchor'
const SCROLL_STEP = 120000

interface ChatChooseImageResult {
  tempFilePaths?: string[] | string
  tempFiles?: unknown
}

interface MessageCallDialogExpose {
  getMediaElements: () => {
    localVideo: unknown | null
    remoteAudio: unknown | null
    remoteVideo: unknown | null
  }
}

const openLogin = () => openLoginPage({ redirect: getCurrentPageUrl() })

const decodeRouteText = (value: unknown) => {
  const raw = String(value || '')
  try { return decodeURIComponent(raw) } catch { return raw }
}
const resolveSwitchValue = (event: Event) => {
  const payload = event as Event & { detail?: { value?: boolean } }
  return Boolean(payload.detail?.value)
}
const displayPeerAvatar = computed(() =>
  peerAvatarLoadFailed.value ? '' : String(displayTargetAvatar.value || '').trim()
)
const displayCurrentUserAvatar = computed(() =>
  currentUserAvatarLoadFailed.value ? '' : String(currentUserAvatar.value || '').trim()
)
const displayCallPeerAvatar = computed(() => String(callPeerAvatar.value || displayTargetAvatar.value || '').trim())
const resolveMessageAvatar = (avatar?: string | null) => String(avatar || displayTargetAvatar.value || '').trim()
const handlePeerAvatarError = () => { peerAvatarLoadFailed.value = true }
const handleCurrentUserAvatarError = () => { currentUserAvatarLoadFailed.value = true }
const closeMorePanel = () => { morePanelVisible.value = false }
const syncCallMediaElements = () => {
  if (useStandaloneAppCallPage.value) {
    unbindMediaElements()
    return
  }
  const elements = callDialogRef.value?.getMediaElements()
  if (!elements) {
    return
  }
  bindMediaElements(elements)
}

const goBack = () => {
  const pages = getCurrentPages()
  if (pages.length > 1) {
    uni.navigateBack()
  } else {
    uni.switchTab({ url: '/pages/message/index' })
  }
}

const resolveMessageAnchorId = (message: { id?: string; sendTime?: string }) => {
  const raw = String(message.id || message.sendTime || '')
  return `msg-${raw.replace(/[^0-9A-Za-z_-]/g, '_')}`
}
let scrollTimer: ReturnType<typeof setTimeout> | null = null
let scrollLateTimer: ReturnType<typeof setTimeout> | null = null
const clearScrollTimers = () => {
  if (scrollTimer) {
    clearTimeout(scrollTimer)
    scrollTimer = null
  }
  if (scrollLateTimer) {
    clearTimeout(scrollLateTimer)
    scrollLateTimer = null
  }
}
const applyBottomScroll = () => {
  if (!messages.value.length) return
  scrollIntoView.value = CHAT_BOTTOM_ANCHOR_ID
  scrollTop.value += SCROLL_STEP
}
const scrollToBottom = () => {
  if (!messages.value.length) return
  clearScrollTimers()
  nextTick(() => {
    applyBottomScroll()
    scrollTimer = setTimeout(applyBottomScroll, 80)
    scrollLateTimer = setTimeout(applyBottomScroll, 220)
  })
}
const lastMessageAnchor = computed(() => {
  const last = messages.value[messages.value.length - 1]
  if (!last) {
    return ''
  }
  return `${last.id || last.sendTime}|${last.sendTime}|${last.content}|${last.msgType}`
})

const handleSend = async () => {
  await sendMessage()
}

const handleChipTap = (chip: typeof suggestionChips[number]) => {
  messageContent.value = chip.label
}
const handleMuteChange = (event: Event) => {
  if (resolveSwitchValue(event) !== muted.value) {
    void toggleMute()
  }
}
const handlePinChange = (event: Event) => {
  if (resolveSwitchValue(event) !== pinned.value) {
    void togglePin()
  }
}
const handleClearHistory = async () => {
  closeMorePanel()
  await clearHistory()
}
const handleSearchChat = () => {
  uni.showToast({ title: '聊天内容检索待接入', icon: 'none' })
}
const handleCallShortcut = async (type: 'voice' | 'video') => {
  closeMorePanel()
  if (!isLoggedIn.value || conversationType.value === 'assistant' || !targetId.value) {
    uni.showToast({ title: '当前会话不支持通话', icon: 'none' })
    return
  }
  if (!appCanUseCall.value) {
    uni.showToast({ title: appRtcUnavailableReason.value || '当前 App 基底暂不支持音视频通话', icon: 'none', duration: 3200 })
    return
  }

  const started = await startOutgoingCall({
    type,
    targetId: targetId.value,
    targetName: detailTitle.value,
    targetAvatar: displayPeerAvatar.value
  })
  if (started) {
    nextTick(syncCallMediaElements)
  }
}
const resolveMediaUrl = (value: string) => resolveDisplayImageUrl(value, value)
const previewMessageMedia = (content: string) => {
  const current = resolveMediaUrl(content)
  if (!current) {
    return
  }
  uni.previewImage({ current, urls: [current] })
}
const showVoiceRecognitionMessage = (error: unknown) => {
  const message =
    typeof error === 'string'
      ? error
      : buildVoiceRecognitionErrorMessage(error, voiceSupport)
  if (message) {
    uni.showToast({ title: message, icon: 'none', duration: 2500 })
  }
}
const resolveChosenImagePath = (result: ChatChooseImageResult) => {
  if (Array.isArray(result.tempFilePaths) && result.tempFilePaths[0]) {
    return result.tempFilePaths[0]
  }

  if (typeof result.tempFilePaths === 'string' && result.tempFilePaths.length > 0) {
    return result.tempFilePaths
  }

  const tempFiles = Array.isArray(result.tempFiles)
    ? result.tempFiles
    : result.tempFiles
      ? [result.tempFiles]
      : []
  const firstFile = tempFiles[0] as { path?: string } | undefined
  return firstFile?.path || ''
}
const chooseChatImage = (sourceType: Array<'album' | 'camera'> = ['album', 'camera']) => {
  if (!isLoggedIn.value || imageUploading.value) {
    if (!isLoggedIn.value) openLogin()
    return
  }

  uni.chooseImage({
    count: 1,
    sizeType: ['compressed'],
    sourceType,
    success: async (result) => {
      const filePath = resolveChosenImagePath(result)
      if (!filePath) {
        return
      }

      imageUploading.value = true
      try {
        const response = await uploadChatImage(filePath)
        const imageUrl = response.url?.trim()
        if (!imageUrl) {
          throw new Error('图片上传成功，但未返回可发送地址')
        }
        await sendCustomMessage(imageUrl, 2)
      } catch (error) {
        uni.showToast({
          title: resolveErrorMessage(error, '图片发送失败'),
          icon: 'none'
        })
      } finally {
        imageUploading.value = false
      }
    }
  })
}
const toggleVoiceInput = () => {
  if (!voiceSupport.usable) {
    showVoiceRecognitionMessage(voiceSupport.unavailableReason)
    return
  }

  if (isRecording.value) {
    voiceRecognitionController.stop()
    return
  }

  try {
    voiceRecognitionController.start()
  } catch (error) {
    isRecording.value = false
    showVoiceRecognitionMessage(error)
  }
}
const openCallMenu = () => {
  if (!isLoggedIn.value) {
    openLogin()
    return
  }
  if (conversationType.value === 'assistant' || !targetId.value) {
    uni.showToast({ title: '当前会话不支持通话', icon: 'none' })
    return
  }
  if (!appCanUseCall.value) {
    uni.showToast({ title: appRtcUnavailableReason.value || '当前 App 基底暂不支持音视频通话', icon: 'none', duration: 3200 })
    return
  }
  callMenuVisible.value = true
}
const closeCallMenu = () => { callMenuVisible.value = false }
const handleCallMenuSelect = (type: 'voice' | 'video') => {
  callMenuVisible.value = false
  void handleCallShortcut(type)
}

const refreshPage = async () => {
  authStore.bootstrap()
  if (authStore.isLoggedIn) {
    ensureCallReady()
    await loadDetail()
    scrollToBottom()
  }
}

const initFloatingWindowSafely = () => {
  try {
    initGlobalCallFloatingWindow()
  } catch (error) {
    console.warn('[ballshow-mobile][chat-detail] init call floating failed', error)
  }
}

watch(callDialogRef, () => {
  nextTick(syncCallMediaElements)
}, { flush: 'post' })
watch(displayTargetAvatar, () => {
  peerAvatarLoadFailed.value = false
})
watch(currentUserAvatar, () => {
  currentUserAvatarLoadFailed.value = false
})
watch(callVisible, (visible) => {
  if (visible) {
    nextTick(syncCallMediaElements)
  }
})
watch(callMinimized, () => {
  if (callVisible.value) {
    nextTick(syncCallMediaElements)
  }
})
watch(lastMessageAnchor, (next, prev) => {
  if (!next || next === prev) {
    return
  }
  nextTick(scrollToBottom)
}, { flush: 'post' })

onLoad((options) => {
  syncCallMinimizedState()
  stopCallMinimizedListener = addCallMinimizedStateListener(() => {
    syncCallMinimizedState()
  })
  setTarget({
    id: String(options?.id || ''),
    name: decodeRouteText(options?.name),
    avatar: decodeRouteText(options?.avatar),
    type: String(options?.type || ''),
    online: options?.online
  })
  void refreshPage()
})
onShow(() => {
  closeMorePanel()
  syncCallMinimizedState()
  void refreshPage()
  initFloatingWindowSafely()
  setTimeout(initFloatingWindowSafely, 260)
})
onHide(() => { stopPresencePolling() })
onUnload(() => {
  clearScrollTimers()
  stopCallMinimizedListener?.()
  stopCallMinimizedListener = null
  voiceRecognitionController.destroy()
  stopPresencePolling()
  unbindMediaElements()
})
onPullDownRefresh(async () => { await refreshPage(); uni.stopPullDownRefresh() })
</script>

<template>
  <view class="chat-page">
    <view class="chat-topbar">
      <view class="chat-topbar__left">
        <view class="chat-topbar__back" @tap="goBack">
          <MessageInlineIcon name="back" />
        </view>

        <view class="chat-topbar__profile">
          <view class="chat-topbar__avatar-wrap">
            <image
              v-if="displayPeerAvatar"
              class="chat-topbar__avatar"
              :src="displayPeerAvatar"
              mode="aspectFill"
              @error="handlePeerAvatarError"
            />
            <view v-else class="chat-topbar__avatar chat-topbar__avatar--placeholder">
              <text class="chat-topbar__avatar-text">{{ displayTargetInitial }}</text>
            </view>
            <view
              v-if="conversationType !== 'assistant'"
              class="chat-topbar__online-dot"
              :class="{
                'chat-topbar__online-dot--offline': !isPeerOnline && !isPresenceSyncing,
                'chat-topbar__online-dot--syncing': isPresenceSyncing
              }"
            />
          </view>

          <view class="chat-topbar__info">
            <text class="chat-topbar__name">{{ detailTitle }}</text>
            <text class="chat-topbar__status">{{ statusText }}</text>
          </view>
        </view>
      </view>

      <view class="chat-topbar__right">
        <view v-if="canShowCallEntry" class="chat-topbar__action" @tap="openCallMenu">
          <MessageInlineIcon name="phone" />
        </view>
        <view v-if="isLoggedIn" class="chat-topbar__action" @tap="morePanelVisible = true">
          <MessageInlineIcon name="more" />
        </view>
      </view>
    </view>

    <scroll-view
      class="chat-canvas"
      scroll-y
      :scroll-into-view="scrollIntoView"
      :scroll-top="scrollTop"
      :scroll-with-animation="false"
      :show-scrollbar="false"
    >
      <view class="chat-canvas__content">
        <view v-if="!isLoggedIn" class="chat-canvas__state">
          <MobileStateCard
            title="登录后查看聊天"
            message="登录后可查看历史消息并继续对话"
            button-text="去登录"
            @action="openLogin"
          />
        </view>

        <view v-else-if="errorMessage" class="chat-canvas__state">
          <MobileStateCard title="加载失败" :message="errorMessage" tone="error" button-text="重试" @action="refreshPage" />
        </view>

        <view v-else-if="loading && !messages.length" class="chat-canvas__state">
          <MobileStateCard message="加载中..." />
        </view>

        <template v-else>
          <view v-if="!messages.length" class="chat-canvas__empty">
            <text class="chat-canvas__empty-text">发送第一条消息开始对话</text>
          </view>

          <template v-else>
            <view class="chat-marker">
              <text class="chat-marker__text">今天</text>
            </view>

            <view
              v-for="msg in messages"
              :id="resolveMessageAnchorId(msg)"
              :key="msg.id || msg.sendTime"
              class="chat-row"
              :class="{ 'chat-row--mine': msg.mine }"
            >
              <template v-if="!msg.mine">
                <image
                  v-if="resolveMessageAvatar(msg.senderAvatar)"
                  class="chat-row__avatar"
                  :src="resolveMessageAvatar(msg.senderAvatar)"
                  mode="aspectFill"
                />
                <view v-else class="chat-row__avatar chat-row__avatar--placeholder">
                  <text class="chat-row__avatar-letter">{{ displayTargetInitial }}</text>
                </view>
              </template>
              <view class="chat-col" :class="{ 'chat-col--mine': msg.mine }">
                <view
                  class="chat-bubble"
                  :class="{
                    'chat-bubble--mine': msg.mine,
                    'chat-bubble--media': msg.msgType !== 1,
                    'chat-bubble--emoji': msg.msgType === 3
                  }"
                >
                  <text v-if="msg.msgType === 1" class="chat-bubble__text">{{ msg.content }}</text>
                  <image
                    v-else
                    class="chat-bubble__image"
                    :class="{ 'chat-bubble__image--emoji': msg.msgType === 3 }"
                    :src="resolveMediaUrl(msg.content)"
                    mode="widthFix"
                    @tap="previewMessageMedia(msg.content)"
                  />
                </view>
                <text class="chat-row__time" :class="{ 'chat-row__time--mine': msg.mine }">
                  {{ msg.sendTime }}
                </text>
              </view>
              <template v-if="msg.mine">
                <image
                  v-if="displayCurrentUserAvatar"
                  class="chat-row__avatar"
                  :src="displayCurrentUserAvatar"
                  mode="aspectFill"
                  @error="handleCurrentUserAvatarError"
                />
                <view v-else class="chat-row__avatar chat-row__avatar--placeholder chat-row__avatar--mine">
                  <text class="chat-row__avatar-letter">{{ currentUserInitial }}</text>
                </view>
              </template>
            </view>
            <view :id="CHAT_BOTTOM_ANCHOR_ID" class="chat-bottom-anchor" />
          </template>
        </template>
      </view>
    </scroll-view>

    <view v-if="isLoggedIn" class="chat-input-area">
      <view v-if="showSuggestionChips" class="chat-chips-wrap">
        <scroll-view class="chat-chips" scroll-x>
          <view class="chat-chips__track">
            <view
              v-for="(chip, idx) in suggestionChips"
              :key="chip.key"
              class="chat-chips__item"
              :class="{ 'chat-chips__item--primary': idx === 0 }"
              @tap="handleChipTap(chip)"
            >
              <MessageInlineIcon v-if="idx === 0" name="layers" class="chat-chips__icon" />
              <text class="chat-chips__label">{{ chip.label }}</text>
            </view>
          </view>
        </scroll-view>
      </view>

      <view class="chat-composer">
        <view class="chat-composer__tools">
          <view class="chat-composer__tool" @tap="chooseChatImage(['camera'])">
            <MessageInlineIcon name="camera" />
          </view>
          <view class="chat-composer__tool" @tap="chooseChatImage(['album'])">
            <MessageInlineIcon name="album" />
          </view>
          <view class="chat-composer__tool" :class="{ 'chat-composer__tool--active': isRecording }" @tap="toggleVoiceInput">
            <MessageInlineIcon name="mic" />
          </view>
        </view>

        <view class="chat-composer__input-wrap">
          <input
            v-model="messageContent"
            class="chat-composer__input"
            maxlength="300"
            :placeholder="`发送给${detailTitle}`"
            confirm-type="send"
            :adjust-position="true"
            :cursor-spacing="24"
            @confirm="handleSend"
          />
        </view>

        <view
          class="chat-composer__send"
          :class="{ 'chat-composer__send--active': msgLen > 0 }"
          @tap="handleSend"
        >
          <MessageInlineIcon name="send" />
        </view>
      </view>
    </view>

    <MessageDetailSidePanel
      v-if="isLoggedIn"
      :visible="morePanelVisible"
      :avatar="displayPeerAvatar"
      :initial="displayTargetInitial"
      :title="detailTitle"
      :status-text="statusText"
      :allow-call="canShowCallEntry"
      :muted="muted"
      :pinned="pinned"
      @close="closeMorePanel"
      @search="handleSearchChat"
      @mute-change="handleMuteChange"
      @pin-change="handlePinChange"
      @clear="handleClearHistory"
      @call="handleCallShortcut"
    />

    <view v-if="isRecording" class="voice-recording-mask" @tap="toggleVoiceInput">
      <view class="voice-recording-sheet" @tap.stop>
        <view class="voice-recording-sheet__wave">
          <view class="voice-recording-sheet__bar" />
          <view class="voice-recording-sheet__bar" />
          <view class="voice-recording-sheet__bar" />
          <view class="voice-recording-sheet__bar" />
          <view class="voice-recording-sheet__bar" />
        </view>
        <text class="voice-recording-sheet__title">正在聆听</text>
        <text class="voice-recording-sheet__hint">对着麦克风说话，点击任意位置结束</text>
        <view class="voice-recording-sheet__action" @tap.stop="toggleVoiceInput">
          <text>结束录音</text>
        </view>
      </view>
    </view>

    <view v-if="callMenuVisible" class="call-menu-mask" @tap="closeCallMenu">
      <view class="call-menu-sheet" @tap.stop>
        <view class="call-menu-sheet__header">
          <text class="call-menu-sheet__title">发起通话</text>
          <text class="call-menu-sheet__subtitle">选择通话方式</text>
        </view>
        <view class="call-menu-sheet__options">
          <view class="call-menu-option" @tap="handleCallMenuSelect('voice')">
            <view class="call-menu-option__icon call-menu-option__icon--voice">
              <MessageInlineIcon name="phone" />
            </view>
            <view class="call-menu-option__content">
              <text class="call-menu-option__label">语音通话</text>
              <text class="call-menu-option__hint">仅语音，流量消耗更少</text>
            </view>
            <MessageInlineIcon name="arrow" class="call-menu-option__arrow" />
          </view>
          <view class="call-menu-option" @tap="handleCallMenuSelect('video')">
            <view class="call-menu-option__icon call-menu-option__icon--video">
              <MessageInlineIcon name="camera" />
            </view>
            <view class="call-menu-option__content">
              <text class="call-menu-option__label">视频通话</text>
              <text class="call-menu-option__hint">面对面，更清晰的交流体验</text>
            </view>
            <MessageInlineIcon name="arrow" class="call-menu-option__arrow" />
          </view>
        </view>
        <view class="call-menu-sheet__cancel" @tap="closeCallMenu">
          <text>取消</text>
        </view>
      </view>
    </view>

    <MessageCallDialog
      ref="callDialogRef"
      :visible="callDialogVisible"
      :minimized="callMinimized"
      :call-type="callType"
      :call-status="callStatus"
      :call-timer="callTimer"
      :peer-name="callPeerName || detailTitle"
      :peer-id="callPeerId"
      :peer-avatar="displayCallPeerAvatar"
      :peer-initial="callPeerInitial"
      :is-muted="callMuted"
      :is-camera-off="isCameraOff"
      @accept="acceptIncomingCall"
      @reject="rejectIncomingCall"
      @hangup="endCurrentCall"
      @toggle-mute="() => { void toggleCallMute() }"
      @toggle-camera="() => { void toggleCallCamera() }"
      @minimize="minimizeCallPanel"
      @restore="restoreCallPanel"
    />

    <view v-if="showAppMiniCallEntry" class="app-call-mini-entry" @tap="restoreCallPanel">
      <view class="app-call-mini-entry__dot" />
      <view class="app-call-mini-entry__content">
        <text class="app-call-mini-entry__title">{{ callPeerName || detailTitle || '通话中' }}</text>
        <text class="app-call-mini-entry__meta">
          {{ callStatus === 'connected' ? '点击返回通话' : '通话进行中，点击返回' }}
        </text>
      </view>
    </view>
    <AppFloatingLayer />
  </view>
</template>

<style scoped src="./detail.scss" lang="scss"></style>
