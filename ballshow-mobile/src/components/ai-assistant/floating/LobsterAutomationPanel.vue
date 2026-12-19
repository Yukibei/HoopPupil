<script setup lang="ts">
import { computed } from 'vue'
import type { LobsterAutomationStep } from '../../../utils/ai/mobile-agent'

const props = withDefaults(defineProps<{
  steps?: LobsterAutomationStep[]
  active?: boolean
}>(), {
  steps: () => [],
  active: false
})

const visibleSteps = computed(() => props.steps.slice(-5))
const activeStep = computed(() =>
  [...props.steps].reverse().find((step) => step.status === 'active') ||
  [...props.steps].reverse().find((step) => step.status === 'blocked') ||
  props.steps[props.steps.length - 1]
)

const statusLabelMap: Record<LobsterAutomationStep['status'], string> = {
  pending: '等待',
  active: '进行中',
  done: '完成',
  blocked: '需确认'
}
</script>

<template>
  <view v-if="visibleSteps.length" class="lobster-auto">
    <view class="lobster-auto__head">
      <view class="lobster-auto__signal" :class="{ 'lobster-auto__signal--active': props.active }">
        <view class="lobster-auto__signal-core" />
      </view>
      <view class="lobster-auto__title-wrap">
        <text class="lobster-auto__eyebrow">APP CONTROL</text>
        <text class="lobster-auto__title">
          {{ activeStep?.status === 'blocked' ? '等待你拍板' : '小龙虾正在接管前置步骤' }}
        </text>
      </view>
      <text class="lobster-auto__badge">{{ statusLabelMap[activeStep?.status || 'pending'] }}</text>
    </view>

    <view class="lobster-auto__rail">
      <view
        v-for="(step, index) in visibleSteps"
        :key="step.id"
        class="lobster-auto__step"
        :class="`lobster-auto__step--${step.status}`"
      >
        <view class="lobster-auto__node">
          <text>{{ step.status === 'done' ? '✓' : index + 1 }}</text>
        </view>
        <view class="lobster-auto__copy">
          <text class="lobster-auto__label">{{ step.label }}</text>
          <text class="lobster-auto__detail">{{ step.detail }}</text>
        </view>
      </view>
    </view>
  </view>
</template>

<style scoped lang="scss">
.lobster-auto {
  margin-top: 18rpx;
  padding: 18rpx;
  overflow: hidden;
  border-radius: 24rpx;
  border: 2rpx solid rgba(8, 70, 237, 0.08);
  background: linear-gradient(180deg, #f7fbff 0%, #eef5ff 100%);
}

.lobster-auto__head,
.lobster-auto__step {
  display: flex;
  align-items: center;
}

.lobster-auto__head {
  gap: 14rpx;
}

.lobster-auto__signal {
  display: flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 44rpx;
  width: 44rpx;
  height: 44rpx;
  border-radius: 50%;
  background: rgba(8, 70, 237, 0.1);
}

.lobster-auto__signal-core {
  width: 18rpx;
  height: 18rpx;
  border-radius: 50%;
  background: #0846ed;
  box-shadow: 0 0 0 8rpx rgba(8, 70, 237, 0.08);
}

.lobster-auto__signal--active .lobster-auto__signal-core {
  animation: lobster-auto-pulse 1.2s ease-in-out infinite;
}

.lobster-auto__title-wrap,
.lobster-auto__copy {
  flex: 1;
  min-width: 0;
}

.lobster-auto__eyebrow,
.lobster-auto__title,
.lobster-auto__badge,
.lobster-auto__label,
.lobster-auto__detail {
  display: block;
}

.lobster-auto__eyebrow {
  color: rgba(8, 70, 237, 0.62);
  font-size: 16rpx;
  font-weight: 900;
  letter-spacing: 2rpx;
}

.lobster-auto__title {
  margin-top: 4rpx;
  color: #10223d;
  font-size: 23rpx;
  font-weight: 900;
  line-height: 1.3;
}

.lobster-auto__badge {
  padding: 7rpx 14rpx;
  border-radius: 999rpx;
  background: rgba(34, 197, 94, 0.12);
  color: #148240;
  font-size: 18rpx;
  font-weight: 850;
}

.lobster-auto__rail {
  margin-top: 16rpx;
}

.lobster-auto__step {
  position: relative;
  gap: 12rpx;
  min-height: 48rpx;
}

.lobster-auto__step + .lobster-auto__step {
  margin-top: 10rpx;
}

.lobster-auto__step + .lobster-auto__step::before {
  content: '';
  position: absolute;
  top: -13rpx;
  left: 17rpx;
  width: 2rpx;
  height: 16rpx;
  background: rgba(8, 70, 237, 0.14);
}

.lobster-auto__node {
  display: flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 36rpx;
  width: 36rpx;
  height: 36rpx;
  border-radius: 50%;
  background: rgba(82, 101, 127, 0.12);
  color: #52657f;
  font-size: 17rpx;
  font-weight: 900;
}

.lobster-auto__step--active .lobster-auto__node {
  background: #0846ed;
  color: #ffffff;
  box-shadow: 0 0 0 8rpx rgba(8, 70, 237, 0.08);
}

.lobster-auto__step--done .lobster-auto__node {
  background: #22c55e;
  color: #ffffff;
}

.lobster-auto__step--blocked .lobster-auto__node {
  background: #fbbf24;
  color: #7a4a00;
}

.lobster-auto__label {
  color: #10223d;
  font-size: 22rpx;
  font-weight: 850;
  line-height: 1.28;
}

.lobster-auto__detail {
  margin-top: 3rpx;
  color: #52657f;
  font-size: 18rpx;
  line-height: 1.35;
}

@keyframes lobster-auto-pulse {
  0%,
  100% {
    transform: scale(1);
    opacity: 0.82;
  }

  50% {
    transform: scale(1.2);
    opacity: 1;
  }
}
</style>
