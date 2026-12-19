<script setup lang="ts">
import type { PoseTrainingDifficulty, PoseTrainingModeKey } from '../training-workspace.js'

interface TrainingModeOption {
  key: PoseTrainingModeKey
  label: string
  description: string
  targetActionLabel: string
}

interface TrainingDifficultyOption {
  key: PoseTrainingDifficulty
  label: string
  passScore: number
}

defineProps<{
  modeOptions: TrainingModeOption[]
  difficultyOptions: TrainingDifficultyOption[]
  selectedMode: PoseTrainingModeKey
  selectedDifficulty: PoseTrainingDifficulty
}>()

defineEmits<{
  (event: 'select-mode', mode: PoseTrainingModeKey): void
  (event: 'select-difficulty', difficulty: PoseTrainingDifficulty): void
}>()
</script>

<template>
  <view class="mode-panel">
    <text class="mode-panel__label">训练动作</text>
    <text class="mode-panel__tip">这里用于切换当前训练模式，选好后直接在下方上传截图开始训练。</text>
    <view class="mode-grid">
      <view
        v-for="item in modeOptions"
        :key="item.key"
        class="mode-card"
        :class="{ 'mode-card--active': selectedMode === item.key }"
        @tap="$emit('select-mode', item.key)"
      >
        <text class="mode-card__status">{{ selectedMode === item.key ? '当前训练页' : '点击切换' }}</text>
        <text class="mode-card__title">{{ item.label }}</text>
        <text class="mode-card__desc">{{ item.description }}</text>
        <text class="mode-card__tag">目标动作：{{ item.targetActionLabel }}</text>
        <text class="mode-card__action">
          {{ selectedMode === item.key ? '已进入该模式，直接继续上传截图。' : '切换后会同步刷新训练计划与反馈目标。' }}
        </text>
      </view>
    </view>
  </view>

  <view class="difficulty-panel">
    <text class="difficulty-panel__label">训练强度</text>
    <view class="difficulty-row">
      <view
        v-for="item in difficultyOptions"
        :key="item.key"
        class="difficulty-chip"
        :class="{ 'difficulty-chip--active': selectedDifficulty === item.key }"
        @tap="$emit('select-difficulty', item.key)"
      >
        <text class="difficulty-chip__title">{{ item.label }}</text>
        <text class="difficulty-chip__desc">{{ item.passScore }} 分通过</text>
      </view>
    </view>
  </view>
</template>

<style scoped lang="scss">
@use '../../../../_components/mobile-ios.scss' as ios;

.mode-panel,
.difficulty-panel {
  margin-top: 18rpx;
}

.mode-panel__label,
.mode-panel__tip,
.difficulty-panel__label,
.mode-card__status,
.mode-card__title,
.mode-card__desc,
.mode-card__tag,
.mode-card__action,
.difficulty-chip__title,
.difficulty-chip__desc {
  display: block;
}

.mode-panel__label,
.difficulty-panel__label {
  font-size: 20rpx;
  font-weight: 700;
  letter-spacing: 2rpx;
  text-transform: uppercase;
  color: #7d8ba5;
}

.mode-panel__tip {
  margin-top: 10rpx;
  font-size: 22rpx;
  line-height: 1.6;
  color: #5b6b82;
}

.mode-grid,
.difficulty-row {
  display: grid;
  gap: 16rpx;
  margin-top: 14rpx;
}

.mode-grid {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.mode-card,
.difficulty-chip {
  @include ios.surface-card(var(--surface-card-strong, rgba(255, 255, 255, 0.94)), 26rpx);
  @include ios.press-feedback();

  padding: 24rpx 22rpx;
}

.mode-card {
  min-height: 250rpx;
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.98), rgba(248, 250, 252, 0.9));
}

.mode-card__status {
  font-size: 18rpx;
  font-weight: 700;
  letter-spacing: 2rpx;
  text-transform: uppercase;
  color: #7d8ba5;
}

.mode-card__title,
.difficulty-chip__title {
  margin-top: 12rpx;
  font-size: 28rpx;
  font-weight: 700;
  color: #10223d;
}

.mode-card__desc,
.mode-card__tag,
.mode-card__action,
.difficulty-chip__desc {
  margin-top: 10rpx;
  font-size: 22rpx;
  line-height: 1.68;
  color: #64748b;
}

.mode-card__tag {
  width: fit-content;
  margin-top: 18rpx;
  padding: 8rpx 16rpx;
  border-radius: 999rpx;
  border: 2rpx solid rgba(15, 23, 42, 0.06);
  background: rgba(15, 23, 42, 0.04);
  font-size: 20rpx;
  font-weight: 600;
  line-height: 1.2;
}

.mode-card__action {
  margin-top: auto;
  padding-top: 18rpx;
  color: #334155;
}

.mode-card--active {
  border-color: rgba(8, 70, 237, 0.14);
  background:
    linear-gradient(160deg, rgba(8, 70, 237, 0.12), rgba(109, 170, 255, 0.08) 62%, rgba(255, 255, 255, 0.94));
  box-shadow: 0 14rpx 28rpx rgba(36, 83, 255, 0.12);
}

.mode-card--active .mode-card__status,
.mode-card--active .mode-card__title,
.mode-card--active .mode-card__desc,
.mode-card--active .mode-card__tag,
.mode-card--active .mode-card__action {
  color: #0d48ef;
}

.difficulty-row {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.difficulty-chip {
  text-align: center;
  background: rgba(248, 250, 252, 0.9);
  box-shadow: none;
}

.difficulty-chip--active {
  border-color: rgba(8, 70, 237, 0.14);
  background: linear-gradient(180deg, rgba(8, 70, 237, 0.12), rgba(109, 170, 255, 0.08));
}

.difficulty-chip--active .difficulty-chip__title,
.difficulty-chip--active .difficulty-chip__desc {
  color: #0d48ef;
}
</style>
