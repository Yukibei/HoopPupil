<script setup lang="ts">
import MobileWorkbenchSectionCard from '../../../../_components/MobileWorkbenchSectionCard.vue'

defineProps<{
  coverImage: string
  badgeText: string
  scheduleLine: string
  locationLine: string
  briefing: string
  ctaLine: string
  stageText: string
}>()
</script>

<template>
  <MobileWorkbenchSectionCard step="BRIEF" title="比赛脉络" :description="stageText">
    <view class="briefing-panel">
      <image class="cover-image" :src="coverImage" mode="aspectFill" />
      <view class="briefing-panel__body">
        <view class="briefing-meta">
          <text class="meta-pill">{{ badgeText }}</text>
          <view class="meta-grid">
            <view class="meta-card">
              <text class="meta-card__label">赛程</text>
              <text class="meta-line">{{ scheduleLine }}</text>
            </view>
            <view class="meta-card">
              <text class="meta-card__label">地点</text>
              <text class="meta-line">{{ locationLine }}</text>
            </view>
          </view>
        </view>
        <text class="briefing-text">{{ briefing }}</text>
        <view class="cta-card">
          <text class="cta-card__eyebrow">讨论提示</text>
          <text class="cta-line">{{ ctaLine }}</text>
        </view>
      </view>
    </view>
  </MobileWorkbenchSectionCard>
</template>

<style scoped src="./CommunityGameBriefingSection.scss" lang="scss"></style>
