<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import LobsterAnswerPeek from './LobsterAnswerPeek.vue'
import LobsterAutomationPanel from './LobsterAutomationPanel.vue'
import {
  getLobsterQuickCommandPrompts,
  type LobsterAgentImageAttachment,
  type LobsterAutomationStep
} from '../../../utils/ai/mobile-agent'

type LobsterImageSourceType = 'album' | 'camera'

const props = withDefaults(defineProps<{
  modelValue: string
  visible: boolean
  sending: boolean
  canSend: boolean
  statusText: string
  answerText: string
  imageAttachments?: LobsterAgentImageAttachment[]
  automationSteps?: LobsterAutomationStep[]
}>(), {
  modelValue: '',
  visible: false,
  sending: false,
  canSend: false,
  statusText: '小龙虾待命',
  answerText: '',
  imageAttachments: () => [],
  automationSteps: () => []
})

const emit = defineEmits<{
  (event: 'update:modelValue', value: string): void
  (event: 'quick', value: string): void
  (event: 'send'): void
  (event: 'pick-images', sourceType: LobsterImageSourceType): void
  (event: 'remove-image', attachmentId: string): void
  (event: 'stop'): void
  (event: 'close'): void
  (event: 'expand'): void
  (event: 'voice'): void
}>()

const handleInput = (event: Event) => {
  const detail = event as Event & { detail?: { value?: string } }
  emit('update:modelValue', detail.detail?.value || '')
}

const quickCommands = getLobsterQuickCommandPrompts()
const attachmentPreviewFailures = ref<Record<string, boolean>>({})
const attachmentSourceVisible = ref(false)
const attachmentCount = computed(() => props.imageAttachments.length)
const attachmentButtonText = computed(() => (attachmentCount.value ? '追加图片' : '添加图片'))
const attachmentHintText = computed(() =>
  attachmentCount.value
    ? `已选 ${attachmentCount.value}/6 张，随本次指令执行`
    : '最多 6 张，支持动作分析、ReID、头像、球探和发布'
)

watch(
  () => props.imageAttachments.map((item) => item.id).join('|'),
  () => {
    const nextIds = new Set(props.imageAttachments.map((item) => item.id))
    attachmentPreviewFailures.value = Object.fromEntries(
      Object.entries(attachmentPreviewFailures.value).filter(([id, failed]) => failed && nextIds.has(id))
    )
  }
)

const handleAttachmentPick = () => {
  if (!props.sending) {
    attachmentSourceVisible.value = !attachmentSourceVisible.value
  }
}

const closeAttachmentSource = () => {
  attachmentSourceVisible.value = false
}

const pickAttachmentFrom = (sourceType: LobsterImageSourceType) => {
  if (props.sending) {
    return
  }

  attachmentSourceVisible.value = false
  emit('pick-images', sourceType)
}

const handleAttachmentError = (attachmentId: string) => {
  attachmentPreviewFailures.value = {
    ...attachmentPreviewFailures.value,
    [attachmentId]: true
  }
}
</script>

<template>
  <view v-if="props.visible" class="lobster-sheet-mask" @tap="emit('close')">
    <view class="lobster-sheet" @tap.stop>
      <view class="lobster-sheet__head">
        <view>
          <text class="lobster-sheet__title">小龙虾</text>
          <text class="lobster-sheet__subtitle">一句话操作 App</text>
        </view>
        <text class="lobster-sheet__close" @tap="emit('close')">×</text>
      </view>

      <view class="lobster-sheet__input-wrap">
        <view class="lobster-sheet__tools">
          <view
            class="lobster-sheet__tool-button"
            :class="{
              'lobster-sheet__tool-button--active': attachmentCount > 0,
              'lobster-sheet__tool-button--open': attachmentSourceVisible,
              'lobster-sheet__tool-button--disabled': props.sending
            }"
            @tap="handleAttachmentPick"
          >
            <view class="lobster-sheet__tool-icon" />
            <text class="lobster-sheet__tool-button-text">{{ attachmentButtonText }}</text>
            <text v-if="attachmentCount" class="lobster-sheet__tool-badge">{{ attachmentCount }}</text>
          </view>
          <text class="lobster-sheet__tool-hint">{{ attachmentHintText }}</text>
        </view>

        <view v-if="attachmentSourceVisible" class="lobster-sheet__source-panel" @tap.stop>
          <view class="lobster-sheet__source-head">
            <text class="lobster-sheet__source-title">选择图片来源</text>
            <text class="lobster-sheet__source-limit">还可添加 {{ Math.max(0, 6 - attachmentCount) }} 张</text>
          </view>
          <view class="lobster-sheet__source-grid">
            <view class="lobster-sheet__source-card" @tap="pickAttachmentFrom('camera')">
              <view class="lobster-sheet__source-icon lobster-sheet__source-icon--camera" />
              <view class="lobster-sheet__source-copy">
                <text class="lobster-sheet__source-label">拍摄</text>
                <text class="lobster-sheet__source-desc">现场拍动作或球鞋</text>
              </view>
            </view>
            <view class="lobster-sheet__source-card" @tap="pickAttachmentFrom('album')">
              <view class="lobster-sheet__source-icon lobster-sheet__source-icon--album" />
              <view class="lobster-sheet__source-copy">
                <text class="lobster-sheet__source-label">从相册选择</text>
                <text class="lobster-sheet__source-desc">支持多图自动化</text>
              </view>
            </view>
          </view>
          <text class="lobster-sheet__source-close" @tap="closeAttachmentSource">收起</text>
        </view>

        <scroll-view v-if="props.imageAttachments.length" class="lobster-sheet__assets" scroll-x>
          <view class="lobster-sheet__asset-row">
            <view
              v-for="(item, index) in props.imageAttachments"
              :key="item.id"
              class="lobster-sheet__asset"
            >
              <image
                v-if="!attachmentPreviewFailures[item.id]"
                class="lobster-sheet__asset-image"
                :src="item.filePath"
                mode="aspectFill"
                @error="handleAttachmentError(item.id)"
              />
              <view v-else class="lobster-sheet__asset-fallback">
                <text>未加载</text>
              </view>
              <text class="lobster-sheet__asset-index">{{ index + 1 }}</text>
              <text class="lobster-sheet__asset-remove" @tap="emit('remove-image', item.id)">×</text>
            </view>
          </view>
        </scroll-view>
        <textarea
          class="lobster-sheet__input"
          :value="props.modelValue"
          :disabled="props.sending"
          :maxlength="160"
          :auto-height="true"
          :show-confirm-bar="false"
          placeholder="例如：帮我看姿态报告"
          placeholder-class="lobster-sheet__placeholder"
          @input="handleInput"
        />
      </view>

      <view v-if="!props.sending && !props.answerText" class="lobster-sheet__quick">
        <text class="lobster-sheet__quick-title">自动化大手</text>
        <scroll-view class="lobster-sheet__quick-scroll" scroll-x>
          <view class="lobster-sheet__quick-row">
            <text
              v-for="item in quickCommands"
              :key="item"
              class="lobster-sheet__quick-chip"
              @tap="emit('quick', item)"
            >
              {{ item }}
            </text>
          </view>
        </scroll-view>
      </view>

      <LobsterAutomationPanel
        :steps="props.automationSteps"
        :active="props.sending"
      />

      <LobsterAnswerPeek
        :visible="Boolean(props.answerText)"
        :answer="props.answerText"
        @expand="emit('expand')"
        @voice="emit('voice')"
      />

      <view class="lobster-sheet__footer">
        <text class="lobster-sheet__status">{{ props.statusText }}</text>
        <button
          class="lobster-sheet__button"
          :class="{ 'lobster-sheet__button--disabled': !props.canSend && !props.sending }"
          @tap="props.sending ? emit('stop') : emit('send')"
        >
          {{ props.sending ? '停止' : '发送' }}
        </button>
      </view>
    </view>
  </view>
</template>

<style scoped lang="scss">
.lobster-sheet-mask {
  position: fixed;
  inset: 0;
  z-index: 120;
  display: flex;
  align-items: flex-end;
  padding: 0 20rpx calc(28rpx + env(safe-area-inset-bottom));
  background: rgba(15, 23, 42, 0.12);
}

.lobster-sheet {
  width: 100%;
  min-height: 252rpx;
  padding: 30rpx 30rpx 32rpx;
  border: 2rpx solid rgba(255, 255, 255, 0.68);
  border-radius: 36rpx;
  background: rgba(255, 255, 255, 0.98);
  box-shadow: 0 28rpx 70rpx rgba(15, 23, 42, 0.16);
}

.lobster-sheet__head,
.lobster-sheet__footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18rpx;
}

.lobster-sheet__title,
.lobster-sheet__subtitle {
  display: block;
}

.lobster-sheet__title {
  color: var(--app-ink, #10223d);
  font-size: 30rpx;
  font-weight: 900;
  line-height: 1.2;
}

.lobster-sheet__subtitle {
  margin-top: 4rpx;
  color: var(--app-muted, #7a879a);
  font-size: 21rpx;
  line-height: 1.2;
}

.lobster-sheet__close {
  width: 56rpx;
  height: 56rpx;
  color: var(--app-muted, #7a879a);
  font-size: 42rpx;
  line-height: 52rpx;
  text-align: center;
}

.lobster-sheet__input-wrap {
  margin-top: 24rpx;
  padding: 22rpx 26rpx;
  border: 2rpx solid rgba(8, 70, 237, 0.12);
  border-radius: 24rpx;
  background: rgba(8, 70, 237, 0.04);
}

.lobster-sheet__tools {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16rpx;
  margin-bottom: 16rpx;
}

.lobster-sheet__tool-button {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 10rpx;
  flex: 0 0 auto;
  min-width: 164rpx;
  height: 62rpx;
  margin: 0;
  padding: 0 22rpx;
  border-radius: 999rpx;
  border: 2rpx solid rgba(8, 70, 237, 0.12);
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.98), rgba(242, 247, 255, 0.96)),
    radial-gradient(circle at 18% 20%, rgba(8, 70, 237, 0.12), transparent 34%);
  color: #0846ed;
  box-shadow: 0 12rpx 24rpx rgba(8, 70, 237, 0.08);
}

.lobster-sheet__tool-button--active {
  border-color: rgba(8, 70, 237, 0.2);
  background:
    linear-gradient(135deg, rgba(8, 70, 237, 0.98), rgba(14, 95, 233, 0.96)),
    #0846ed;
  color: #ffffff;
}

.lobster-sheet__tool-button--open {
  box-shadow: 0 16rpx 34rpx rgba(8, 70, 237, 0.16);
  transform: translateY(-1rpx);
}

.lobster-sheet__tool-button--disabled {
  opacity: 0.52;
}

.lobster-sheet__tool-icon {
  position: relative;
  width: 30rpx;
  height: 30rpx;
  border: 3rpx solid currentColor;
  border-radius: 10rpx;
  box-sizing: border-box;
}

.lobster-sheet__tool-icon::before {
  content: '';
  position: absolute;
  left: 5rpx;
  right: 5rpx;
  bottom: 5rpx;
  height: 10rpx;
  border-radius: 8rpx 8rpx 5rpx 5rpx;
  background: currentColor;
  opacity: 0.18;
}

.lobster-sheet__tool-icon::after {
  content: '+';
  position: absolute;
  right: -12rpx;
  top: -14rpx;
  width: 24rpx;
  height: 24rpx;
  border-radius: 999rpx;
  background: currentColor;
  color: #ffffff;
  font-size: 18rpx;
  font-weight: 900;
  line-height: 22rpx;
  text-align: center;
}

.lobster-sheet__tool-button--active .lobster-sheet__tool-icon::after {
  background: #ffffff;
  font-size: 22rpx;
  color: #0846ed;
}

.lobster-sheet__tool-button-text {
  font-size: 22rpx;
  font-weight: 900;
  line-height: 1;
}

.lobster-sheet__tool-badge {
  position: absolute;
  top: -8rpx;
  right: -6rpx;
  min-width: 34rpx;
  height: 34rpx;
  padding: 0 8rpx;
  border: 3rpx solid #ffffff;
  border-radius: 999rpx;
  background: #f97316;
  color: #ffffff;
  font-size: 19rpx;
  font-weight: 900;
  line-height: 28rpx;
  text-align: center;
  box-sizing: border-box;
}

.lobster-sheet__tool-button::after {
  border: 0;
}

.lobster-sheet__tool-hint {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  color: rgba(82, 101, 127, 0.72);
  font-size: 21rpx;
  line-height: 30rpx;
  text-align: right;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.lobster-sheet__source-panel {
  margin: 0 0 18rpx;
  padding: 18rpx;
  border: 2rpx solid rgba(8, 70, 237, 0.12);
  border-radius: 24rpx;
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.96), rgba(245, 248, 255, 0.98)),
    rgba(255, 255, 255, 0.96);
  box-shadow: 0 18rpx 42rpx rgba(15, 23, 42, 0.1);
}

.lobster-sheet__source-head,
.lobster-sheet__source-grid,
.lobster-sheet__source-card {
  display: flex;
  align-items: center;
}

.lobster-sheet__source-head {
  justify-content: space-between;
  gap: 16rpx;
  margin-bottom: 14rpx;
}

.lobster-sheet__source-title {
  color: #10223d;
  font-size: 22rpx;
  font-weight: 900;
  line-height: 1.2;
}

.lobster-sheet__source-limit {
  color: rgba(82, 101, 127, 0.68);
  font-size: 20rpx;
  line-height: 1.2;
}

.lobster-sheet__source-grid {
  gap: 14rpx;
}

.lobster-sheet__source-card {
  flex: 1;
  min-width: 0;
  gap: 12rpx;
  min-height: 98rpx;
  padding: 16rpx;
  border: 2rpx solid rgba(8, 70, 237, 0.1);
  border-radius: 20rpx;
  background: rgba(248, 251, 255, 0.96);
  box-sizing: border-box;
}

.lobster-sheet__source-card:active {
  background: rgba(236, 243, 255, 0.98);
}

.lobster-sheet__source-icon {
  position: relative;
  flex: 0 0 auto;
  width: 52rpx;
  height: 52rpx;
  border-radius: 18rpx;
  background: linear-gradient(135deg, rgba(8, 70, 237, 0.14), rgba(14, 165, 233, 0.14));
}

.lobster-sheet__source-icon::before,
.lobster-sheet__source-icon::after {
  content: '';
  position: absolute;
  box-sizing: border-box;
}

.lobster-sheet__source-icon--camera::before {
  left: 12rpx;
  top: 16rpx;
  width: 28rpx;
  height: 21rpx;
  border: 4rpx solid #0846ed;
  border-radius: 8rpx;
}

.lobster-sheet__source-icon--camera::after {
  left: 21rpx;
  top: 22rpx;
  width: 10rpx;
  height: 10rpx;
  border-radius: 999rpx;
  background: #0846ed;
}

.lobster-sheet__source-icon--album::before {
  left: 12rpx;
  top: 12rpx;
  width: 28rpx;
  height: 28rpx;
  border: 4rpx solid #0846ed;
  border-radius: 8rpx;
}

.lobster-sheet__source-icon--album::after {
  left: 16rpx;
  bottom: 13rpx;
  width: 20rpx;
  height: 12rpx;
  border-radius: 10rpx 10rpx 6rpx 6rpx;
  background: rgba(8, 70, 237, 0.18);
}

.lobster-sheet__source-copy {
  flex: 1;
  min-width: 0;
}

.lobster-sheet__source-label,
.lobster-sheet__source-desc {
  display: block;
}

.lobster-sheet__source-label {
  color: #10223d;
  font-size: 23rpx;
  font-weight: 900;
  line-height: 1.25;
}

.lobster-sheet__source-desc {
  margin-top: 6rpx;
  overflow: hidden;
  color: rgba(82, 101, 127, 0.72);
  font-size: 19rpx;
  line-height: 1.25;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.lobster-sheet__source-close {
  display: block;
  margin-top: 14rpx;
  color: rgba(8, 70, 237, 0.76);
  font-size: 21rpx;
  font-weight: 800;
  line-height: 1.2;
  text-align: center;
}

.lobster-sheet__assets {
  width: 100%;
  margin-bottom: 16rpx;
  white-space: nowrap;
}

.lobster-sheet__asset-row {
  display: inline-flex;
  gap: 12rpx;
  padding-right: 12rpx;
}

.lobster-sheet__asset {
  position: relative;
  width: 96rpx;
  height: 96rpx;
  overflow: hidden;
  border-radius: 20rpx;
  border: 2rpx solid rgba(255, 255, 255, 0.78);
  background:
    linear-gradient(180deg, rgba(241, 245, 249, 0.98), rgba(226, 232, 240, 0.92)),
    rgba(15, 23, 42, 0.08);
  box-shadow: 0 10rpx 22rpx rgba(15, 23, 42, 0.1);
}

.lobster-sheet__asset-image {
  width: 100%;
  height: 100%;
}

.lobster-sheet__asset-fallback {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  background:
    radial-gradient(circle at 32% 24%, rgba(255, 255, 255, 0.8), transparent 28%),
    linear-gradient(135deg, rgba(8, 70, 237, 0.14), rgba(14, 165, 233, 0.16));
}

.lobster-sheet__asset-fallback text {
  color: #0846ed;
  font-size: 18rpx;
  font-weight: 800;
}

.lobster-sheet__asset-index {
  position: absolute;
  left: 6rpx;
  top: 6rpx;
  min-width: 28rpx;
  height: 28rpx;
  padding: 0 6rpx;
  border-radius: 999rpx;
  background: rgba(15, 23, 42, 0.62);
  color: #ffffff;
  font-size: 18rpx;
  font-weight: 900;
  line-height: 28rpx;
  text-align: center;
  box-sizing: border-box;
}

.lobster-sheet__asset-remove {
  position: absolute;
  top: 4rpx;
  right: 4rpx;
  width: 32rpx;
  height: 32rpx;
  border-radius: 999rpx;
  background: rgba(15, 23, 42, 0.76);
  color: #ffffff;
  font-size: 24rpx;
  font-weight: 900;
  line-height: 30rpx;
  text-align: center;
}

.lobster-sheet__input {
  width: 100%;
  min-height: 78rpx;
  max-height: 150rpx;
  color: var(--app-ink, #10223d);
  font-size: 28rpx;
  line-height: 40rpx;
}

.lobster-sheet__placeholder {
  color: rgba(82, 101, 127, 0.58);
}

.lobster-sheet__quick {
  margin-top: 18rpx;
}

.lobster-sheet__quick-title {
  display: block;
  color: rgba(8, 70, 237, 0.68);
  font-size: 18rpx;
  font-weight: 900;
  letter-spacing: 2rpx;
}

.lobster-sheet__quick-scroll {
  width: 100%;
  margin-top: 10rpx;
  white-space: nowrap;
}

.lobster-sheet__quick-row {
  display: inline-flex;
  gap: 10rpx;
  padding-right: 12rpx;
}

.lobster-sheet__quick-chip {
  display: inline-flex;
  align-items: center;
  height: 56rpx;
  padding: 0 18rpx;
  border-radius: 999rpx;
  background: rgba(8, 70, 237, 0.08);
  color: #0846ed;
  font-size: 21rpx;
  font-weight: 800;
  line-height: 56rpx;
  white-space: nowrap;
}

.lobster-sheet__footer {
  margin-top: 24rpx;
  min-height: 72rpx;
}

.lobster-sheet__status {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  padding: 0 18rpx 0 2rpx;
  color: var(--app-body, #52657f);
  font-size: 24rpx;
  line-height: 34rpx;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.lobster-sheet__button {
  flex: 0 0 auto;
  min-width: 132rpx;
  height: 72rpx;
  margin: 0;
  padding: 0 28rpx;
  border-radius: 999rpx;
  background: linear-gradient(180deg, #0846ed, #003cd3);
  color: #ffffff;
  font-size: 26rpx;
  font-weight: 800;
  line-height: 72rpx;
}

.lobster-sheet__button::after {
  border: 0;
}

.lobster-sheet__button--disabled {
  opacity: 0.42;
}
</style>
