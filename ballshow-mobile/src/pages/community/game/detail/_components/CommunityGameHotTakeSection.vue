<script setup lang="ts">
import MobileWorkbenchSectionCard from '../../../../_components/MobileWorkbenchSectionCard.vue'

defineProps<{
  hotTakes: Array<{
    authorName: string
    roleLabel: string
    content: string
    supportText: string
  }>
}>()
</script>

<template>
  <MobileWorkbenchSectionCard
    step="TAKE"
    title="热门观点"
    description="先沉淀观点摘要，再决定后续是否追加更深层的互动组件。"
  >
    <view v-for="item in hotTakes" :key="`${item.authorName}-${item.roleLabel}`" class="take-card">
      <view class="take-card__top">
        <view class="take-card__identity">
          <text class="take-card__avatar">{{ item.authorName.slice(0, 1) }}</text>
          <view>
            <text class="take-card__author">{{ item.authorName }}</text>
          </view>
        </view>
        <text class="take-card__role">{{ item.roleLabel }}</text>
      </view>
      <text class="take-card__content">{{ item.content }}</text>
      <text class="take-card__support">{{ item.supportText }}</text>
    </view>
  </MobileWorkbenchSectionCard>
</template>

<style scoped src="./CommunityGameHotTakeSection.scss" lang="scss"></style>
