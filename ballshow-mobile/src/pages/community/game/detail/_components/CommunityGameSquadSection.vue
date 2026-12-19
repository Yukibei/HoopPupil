<script setup lang="ts">
import MobileWorkbenchSectionCard from '../../../../_components/MobileWorkbenchSectionCard.vue'

defineProps<{
  squadCards: Array<{
    sideLabel: string
    teamName: string
    recordText: string
    focusPlayer: string
    summaryList: string[]
  }>
}>()
</script>

<template>
  <MobileWorkbenchSectionCard
    step="SQUAD"
    title="阵容焦点"
    description="把双方预案单独拉出来，避免信息挤进普通帖子正文。"
  >
    <view class="squad-grid">
      <view v-for="item in squadCards" :key="`${item.sideLabel}-${item.teamName}`" class="squad-card">
        <view class="squad-card__top">
          <text class="squad-card__side">{{ item.sideLabel }}</text>
          <text class="squad-card__record">{{ item.recordText }}</text>
        </view>
        <text class="squad-card__team">{{ item.teamName }}</text>
        <view class="squad-card__focus-card">
          <text class="squad-card__focus-label">焦点球员</text>
          <text class="squad-card__focus">{{ item.focusPlayer }}</text>
        </view>
        <view class="squad-card__summary-list">
          <text v-for="summary in item.summaryList" :key="summary" class="squad-card__summary">{{ summary }}</text>
        </view>
      </view>
    </view>
  </MobileWorkbenchSectionCard>
</template>

<style scoped src="./CommunityGameSquadSection.scss" lang="scss"></style>
