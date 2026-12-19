<script setup lang="ts">
const props = withDefaults(defineProps<{
  visible: boolean
  title: string
  description: string
  steps?: string[]
  confirmText: string
  cancelText: string
  loading?: boolean
}>(), {
  visible: false,
  title: '',
  description: '',
  steps: () => [],
  confirmText: '继续',
  cancelText: '取消',
  loading: false
})

const emit = defineEmits<{
  (event: 'confirm'): void
  (event: 'cancel'): void
}>()
</script>

<template>
  <view v-if="props.visible" class="lobster-confirm-mask">
    <view class="lobster-confirm">
      <text class="lobster-confirm__title">{{ props.title }}</text>
      <text class="lobster-confirm__desc">{{ props.description }}</text>
      <view v-if="props.steps.length" class="lobster-confirm__plan">
        <view class="lobster-confirm__plan-head">
          <text class="lobster-confirm__plan-title">动作计划</text>
          <text class="lobster-confirm__plan-badge">待确认</text>
        </view>
        <view
          v-for="(step, index) in props.steps"
          :key="`${index}-${step}`"
          class="lobster-confirm__step"
        >
          <view class="lobster-confirm__step-index">
            <text>{{ index + 1 }}</text>
          </view>
          <text class="lobster-confirm__step-text">{{ step }}</text>
        </view>
      </view>
      <view class="lobster-confirm__actions">
        <button class="lobster-confirm__button lobster-confirm__button--ghost" @tap="emit('cancel')">
          {{ props.cancelText }}
        </button>
        <button class="lobster-confirm__button" :disabled="props.loading" @tap="emit('confirm')">
          {{ props.loading ? '处理中' : props.confirmText }}
        </button>
      </view>
    </view>
  </view>
</template>

<style scoped lang="scss">
.lobster-confirm-mask {
  position: fixed;
  inset: 0;
  z-index: 122;
  display: flex;
  align-items: flex-end;
  padding: 0 16rpx calc(22rpx + env(safe-area-inset-bottom));
  background: rgba(15, 23, 42, 0.18);
}

.lobster-confirm {
  width: 100%;
  padding: 30rpx 26rpx 24rpx;
  border: 2rpx solid rgba(255, 255, 255, 0.72);
  border-radius: 34rpx;
  background: rgba(255, 255, 255, 0.98);
  box-shadow: 0 28rpx 70rpx rgba(15, 23, 42, 0.18);
}

.lobster-confirm__title,
.lobster-confirm__desc,
.lobster-confirm__plan-title,
.lobster-confirm__plan-badge,
.lobster-confirm__step-text {
  display: block;
}

.lobster-confirm__title {
  color: var(--app-ink, #10223d);
  font-size: 32rpx;
  font-weight: 900;
  line-height: 1.3;
}

.lobster-confirm__desc {
  margin-top: 12rpx;
  color: var(--app-body, #52657f);
  font-size: 24rpx;
  line-height: 1.65;
}

.lobster-confirm__plan {
  margin-top: 22rpx;
  padding: 18rpx;
  border-radius: 24rpx;
  background: linear-gradient(180deg, #f6f9ff 0%, #eef4ff 100%);
  border: 2rpx solid rgba(8, 70, 237, 0.08);
}

.lobster-confirm__plan-head,
.lobster-confirm__step {
  display: flex;
  align-items: center;
}

.lobster-confirm__plan-head {
  justify-content: space-between;
  margin-bottom: 14rpx;
}

.lobster-confirm__plan-title {
  color: var(--app-ink, #10223d);
  font-size: 22rpx;
  font-weight: 900;
}

.lobster-confirm__plan-badge {
  padding: 6rpx 12rpx;
  border-radius: 999rpx;
  background: rgba(34, 197, 94, 0.12);
  color: #148240;
  font-size: 18rpx;
  font-weight: 850;
}

.lobster-confirm__step {
  gap: 12rpx;
  min-height: 44rpx;
}

.lobster-confirm__step + .lobster-confirm__step {
  margin-top: 10rpx;
}

.lobster-confirm__step-index {
  display: flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 34rpx;
  width: 34rpx;
  height: 34rpx;
  border-radius: 50%;
  background: #0846ed;
  color: #ffffff;
  font-size: 18rpx;
  font-weight: 900;
  line-height: 1;
}

.lobster-confirm__step-text {
  flex: 1;
  min-width: 0;
  color: #334866;
  font-size: 22rpx;
  font-weight: 750;
  line-height: 1.45;
}

.lobster-confirm__actions {
  display: flex;
  gap: 16rpx;
  margin-top: 26rpx;
}

.lobster-confirm__button {
  flex: 1;
  height: 72rpx;
  margin: 0;
  border-radius: 999rpx;
  background: linear-gradient(180deg, #0846ed, #003cd3);
  color: #ffffff;
  font-size: 25rpx;
  font-weight: 850;
  line-height: 72rpx;
}

.lobster-confirm__button::after {
  border: 0;
}

.lobster-confirm__button--ghost {
  background: rgba(8, 70, 237, 0.08);
  color: var(--app-blue, #0846ed);
}
</style>
