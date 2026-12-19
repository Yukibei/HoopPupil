<script setup lang="ts">
import { reactive } from 'vue'
import PoseLabIcon from '../../../_components/PoseLabIcon.vue'
import type { PoseMatchCandidateCard } from '../pose-match-directory'

const props = defineProps<{
  topCandidate: PoseMatchCandidateCard | null
  secondaryCandidates: PoseMatchCandidateCard[]
  taskLine: string
}>()

const brokenImages = reactive<Record<string, boolean>>({})

const markBroken = (key: string) => {
  brokenImages[key] = true
}

const canUseAvatar = (item: PoseMatchCandidateCard) => item.hasAvatar && !brokenImages[`${item.key}:avatar`]
const canUseTemplate = (item: PoseMatchCandidateCard) => item.hasTemplate && !brokenImages[`${item.key}:template`]

defineEmits<{
  (event: 'preview-template', image: string): void
  (event: 'open-report'): void
}>()
</script>

<template>
  <template v-if="topCandidate">
    <view class="match-highlight-card">
      <view class="match-highlight-card__header-row">
        <view class="match-highlight-card__identity">
          <view class="match-highlight-card__avatar-wrap">
            <image
              v-if="canUseAvatar(topCandidate)"
              class="match-highlight-card__avatar"
              :src="topCandidate.avatarUrl"
              mode="aspectFill"
              @error="markBroken(`${topCandidate.key}:avatar`)"
            />
            <image
              v-else-if="canUseTemplate(topCandidate)"
              class="match-highlight-card__avatar"
              :src="topCandidate.templateImg"
              mode="aspectFill"
              @tap="$emit('preview-template', topCandidate.templateImg)"
              @error="markBroken(`${topCandidate.key}:template`)"
            />
            <view v-else class="match-highlight-card__avatar-fallback">
              <PoseLabIcon name="match" class="match-highlight-card__avatar-fallback-icon" />
            </view>
            <view class="match-highlight-card__top-tag">TOP 1</view>
          </view>
          <view class="match-highlight-card__identity-copy">
            <text class="match-highlight-card__title">{{ topCandidate.starName }}</text>
            <text class="match-highlight-card__subtitle">{{ topCandidate.subtitle }}</text>
            <text v-if="topCandidate.teamAbbr" class="match-highlight-card__team">{{ topCandidate.teamAbbr }}</text>
          </view>
        </view>

        <view class="match-highlight-card__score-box">
          <text class="match-highlight-card__score-label">Match</text>
          <text class="match-highlight-card__score">{{ topCandidate.similarityText }}</text>
        </view>
      </view>

      <view v-if="canUseTemplate(topCandidate)" class="match-highlight-card__summary-box">
        <view class="match-highlight-card__summary-thumb">
          <image
            class="match-highlight-card__summary-image"
            :src="topCandidate.templateImg"
            mode="aspectFill"
            @tap="$emit('preview-template', topCandidate.templateImg)"
            @error="markBroken(`${topCandidate.key}:template`)"
          />
        </view>
        <text class="match-highlight-card__summary-text">{{ topCandidate.summary }}</text>
      </view>

      <text v-else class="match-highlight-card__summary-text match-highlight-card__summary-text--solo">{{ topCandidate.summary }}</text>

      <text class="match-highlight-card__meta">{{ taskLine }}</text>
    </view>

    <view v-if="secondaryCandidates.length" class="match-candidate-list">
      <view
        v-for="item in secondaryCandidates"
        :key="item.key"
        class="match-candidate-row"
        @tap="canUseTemplate(item) ? $emit('preview-template', item.templateImg) : undefined"
      >
        <view class="match-candidate-row__identity">
          <view class="match-candidate-row__media">
            <image
              v-if="canUseAvatar(item)"
              class="match-candidate-row__image"
              :src="item.avatarUrl"
              mode="aspectFill"
              @error="markBroken(`${item.key}:avatar`)"
            />
            <image
              v-else-if="canUseTemplate(item)"
              class="match-candidate-row__image"
              :src="item.templateImg"
              mode="aspectFill"
              @error="markBroken(`${item.key}:template`)"
            />
            <view v-else class="match-candidate-row__fallback">
              <PoseLabIcon name="match" class="match-candidate-row__fallback-icon" />
            </view>
          </view>
          <view class="match-candidate-row__body">
            <text class="match-candidate-row__title">{{ item.starName }}</text>
            <text class="match-candidate-row__subtitle">{{ item.subtitle }}</text>
            <text class="match-candidate-row__desc">{{ item.secondaryHint }}</text>
          </view>
        </view>

        <view class="match-candidate-row__aside">
          <text class="match-candidate-row__score">{{ item.similarityText }}</text>
          <text v-if="canUseTemplate(item)" class="match-candidate-row__link">查看</text>
        </view>
      </view>
    </view>
  </template>

  <view v-else class="match-empty-card match-empty-card--result">
    <PoseLabIcon name="spark" class="match-empty-card__icon" />
    <text class="match-empty-card__title">还没有姿态候选</text>
    <text class="match-empty-card__desc">完成一次匹配后，这里会优先突出 Top 1 模板并展示后续候选。</text>
  </view>
</template>

<style scoped lang="scss">
@use '../../../../_components/mobile-ios.scss' as ios;

.match-highlight-card,
.match-empty-card,
.match-candidate-row {
  @include ios.surface-card(var(--surface-card-strong, rgba(255, 255, 255, 0.94)), 32rpx);
}

.match-highlight-card,
.match-candidate-list,
.match-empty-card {
  margin-top: 18rpx;
}

.match-highlight-card__header-row,
.match-highlight-card__identity,
.match-highlight-card__summary-box,
.match-pill-row,
.match-candidate-row,
.match-candidate-row__identity,
.match-candidate-row__aside {
  display: flex;
}

.match-highlight-card__header-row,
.match-candidate-row {
  align-items: center;
  justify-content: space-between;
  gap: 20rpx;
}

.match-highlight-card__identity-copy,
.match-candidate-row__body {
  min-width: 0;
}

.match-highlight-card__title,
.match-highlight-card__subtitle,
.match-highlight-card__score-label,
.match-highlight-card__score,
.match-highlight-card__summary-text,
.match-highlight-card__meta,
.match-empty-card__title,
.match-empty-card__desc,
.match-candidate-row__title,
.match-candidate-row__subtitle,
.match-candidate-row__desc,
.match-candidate-row__score,
.match-candidate-row__link {
  display: block;
}

.match-highlight-card {
  padding: 24rpx;
  background: #ffffff;
  border-left: 8rpx solid #3251c5;
  box-shadow: 0 16rpx 30rpx rgba(50, 81, 197, 0.08);
}

.match-highlight-card__avatar-wrap {
  position: relative;
  width: 128rpx;
  height: 128rpx;
  flex: none;
}

.match-highlight-card__avatar,
.match-highlight-card__avatar-fallback,
.match-highlight-card__summary-image,
.match-highlight-card__summary-fallback,
.match-candidate-row__image,
.match-candidate-row__fallback {
  width: 100%;
  height: 100%;
}

.match-highlight-card__avatar,
.match-highlight-card__summary-image,
.match-candidate-row__image {
  display: block;
}

.match-highlight-card__avatar,
.match-highlight-card__avatar-fallback {
  border-radius: 24rpx;
  object-fit: cover;
}

.match-highlight-card__avatar-fallback,
.match-highlight-card__summary-fallback,
.match-candidate-row__fallback {
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(224, 227, 228, 0.9);
  color: #3251c5;
}

.match-highlight-card__avatar-fallback-icon,
.match-highlight-card__summary-fallback-icon,
.match-candidate-row__fallback-icon {
  font-size: 32rpx;
}

.match-highlight-card__top-tag {
  position: absolute;
  right: -8rpx;
  bottom: -10rpx;
  padding: 6rpx 14rpx;
  border-radius: 12rpx;
  background: #3251c5;
  color: #ffffff;
  font-size: 18rpx;
  font-weight: 800;
}

.match-highlight-card__identity {
  align-items: center;
  gap: 18rpx;
}

.match-highlight-card__title,
.match-empty-card__title,
.match-candidate-row__title {
  font-size: 30rpx;
  font-weight: 800;
  color: #2c2f30;
}

.match-highlight-card__subtitle,
.match-candidate-row__subtitle {
  margin-top: 8rpx;
  font-size: 20rpx;
  color: #595c5d;
}

.match-highlight-card__team {
  margin-top: 6rpx;
  font-size: 18rpx;
  font-weight: 700;
  letter-spacing: 1.5rpx;
  text-transform: uppercase;
  color: #757778;
}

.match-highlight-card__score-box {
  text-align: right;
}

.match-highlight-card__score-label {
  font-size: 18rpx;
  font-weight: 800;
  letter-spacing: 3rpx;
  text-transform: uppercase;
  color: #3251c5;
}

.match-highlight-card__score {
  margin-top: 8rpx;
  font-size: 44rpx;
  font-weight: 800;
  color: #3251c5;
}

.match-highlight-card__summary-box {
  align-items: center;
  gap: 18rpx;
  margin-top: 22rpx;
  padding: 18rpx;
  border-radius: 24rpx;
  background: #eff1f2;
}

.match-highlight-card__summary-thumb {
  overflow: hidden;
  flex: none;
  width: 132rpx;
  height: 84rpx;
  border-radius: 18rpx;
  background: #ffffff;
}

.match-highlight-card__summary-text {
  font-size: 20rpx;
  line-height: 1.7;
  font-weight: 700;
  color: #595c5d;
}

.match-highlight-card__summary-text--solo {
  margin-top: 22rpx;
  padding-top: 18rpx;
}

.match-highlight-card__meta,
.match-empty-card__desc,
.match-candidate-row__desc,
.match-candidate-row__link {
  color: #757778;
}

.match-highlight-card__meta {
  margin-top: 18rpx;
  font-size: 18rpx;
  letter-spacing: 1.5rpx;
  text-transform: uppercase;
}

.match-pill-row {
  gap: 14rpx;
  flex-wrap: wrap;
  margin-top: 20rpx;
}

.match-pill-action {
  display: inline-flex;
  align-items: center;
  gap: 8rpx;
  padding: 14rpx 18rpx;
  border-radius: 999rpx;
  background: #3251c5;
  color: #ffffff;
  font-size: 22rpx;
  font-weight: 700;
}

.match-pill-action--ghost {
  background: #e6e8ea;
  color: #2c2f30;
}

.match-pill-action__icon {
  font-size: 18rpx;
}

.match-candidate-list {
  display: grid;
  gap: 14rpx;
}

.match-candidate-row {
  padding: 20rpx;
  background: rgba(255, 255, 255, 0.96);
  box-shadow: 0 8rpx 18rpx rgba(50, 81, 197, 0.04);
}

.match-candidate-row__identity {
  align-items: center;
  gap: 14rpx;
  flex: 1;
}

.match-candidate-row__media {
  overflow: hidden;
  flex: none;
  width: 84rpx;
  height: 84rpx;
  border-radius: 20rpx;
  background: #eff1f2;
}

.match-candidate-row__title {
  font-size: 24rpx;
}

.match-candidate-row__subtitle,
.match-candidate-row__desc {
  margin-top: 6rpx;
  font-size: 18rpx;
  line-height: 1.6;
}

.match-candidate-row__aside {
  flex: none;
  min-width: 112rpx;
  align-items: flex-end;
  flex-direction: column;
  gap: 10rpx;
}

.match-candidate-row__score {
  font-size: 24rpx;
  font-weight: 800;
  color: #595c5d;
}

.match-candidate-row__link {
  font-size: 18rpx;
  font-weight: 700;
}

.match-empty-card {
  padding: 24rpx;
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.96), rgba(239, 241, 242, 0.96));
}

.match-empty-card__icon {
  font-size: 28rpx;
  color: #3251c5;
}

.match-empty-card__desc {
  margin-top: 10rpx;
  font-size: 22rpx;
  line-height: 1.7;
}
</style>
