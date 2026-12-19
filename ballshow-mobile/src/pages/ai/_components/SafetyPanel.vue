<script setup lang="ts">
defineProps<{
  techScore: string
  safetyScore: string
  finalScore: string
  llmAdvice: string
  llmModel: string
  diagnoses: Array<{
    key: string
    title: string
    riskLabel: string
    angleLine: string
    suggestion: string
  }>
}>()
</script>

<template>
  <view class="panel">
    <view class="panel__scores">
      <view class="panel__score-card">
        <text class="panel__score-label">技术分</text>
        <text class="panel__score-value">{{ techScore }}</text>
      </view>
      <view class="panel__score-card">
        <text class="panel__score-label">安全分</text>
        <text class="panel__score-value">{{ safetyScore }}</text>
      </view>
      <view class="panel__score-card">
        <text class="panel__score-label">综合分</text>
        <text class="panel__score-value">{{ finalScore }}</text>
      </view>
    </view>

    <view class="panel__advice">
      <text class="panel__title">综合建议</text>
      <text class="panel__text">{{ llmAdvice }}</text>
      <text class="panel__meta">分析模型：{{ llmModel }}</text>
    </view>

    <view v-if="diagnoses.length" class="panel__diagnoses">
      <text class="panel__title">安全诊断</text>
      <view v-for="item in diagnoses" :key="item.key" class="panel__diagnosis">
        <text class="panel__diagnosis-title">{{ item.title }} · {{ item.riskLabel }}</text>
        <text class="panel__diagnosis-text">{{ item.angleLine }}</text>
        <text class="panel__diagnosis-text">{{ item.suggestion }}</text>
      </view>
    </view>
  </view>
</template>

<style scoped lang="scss">
.panel,
.panel__score-card,
.panel__advice,
.panel__diagnosis {
  border-radius: 22rpx;
  background: #ffffff;
}

.panel {
  display: flex;
  flex-direction: column;
  gap: 16rpx;
}

.panel__scores {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 14rpx;
}

.panel__score-card,
.panel__advice,
.panel__diagnosis {
  padding: 22rpx;
}

.panel__score-label,
.panel__score-value,
.panel__title,
.panel__text,
.panel__meta,
.panel__diagnosis-title,
.panel__diagnosis-text {
  display: block;
}

.panel__score-label,
.panel__meta,
.panel__diagnosis-text {
  font-size: 22rpx;
  color: #64748b;
}

.panel__score-value {
  margin-top: 10rpx;
  font-size: 30rpx;
  font-weight: 700;
  color: #1d4ed8;
}

.panel__title,
.panel__diagnosis-title {
  font-size: 26rpx;
  font-weight: 700;
  color: #0f172a;
}

.panel__text,
.panel__diagnosis-text {
  margin-top: 10rpx;
  line-height: 1.7;
}

.panel__diagnoses {
  display: flex;
  flex-direction: column;
  gap: 14rpx;
}
</style>
