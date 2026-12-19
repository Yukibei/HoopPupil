<script setup lang="ts">
import MobileWorkbenchSectionCard from '../../../../_components/MobileWorkbenchSectionCard.vue'

defineProps<{
  topicCards: Array<{
    title: string
    description: string
    tag: string
    activityText: string
  }>
}>()
</script>

<template>
  <MobileWorkbenchSectionCard
    step="TOPIC"
    title="热议议题"
    description="每个议题都保留为独立讨论单元，后续便于接投票和分层评论。"
  >
    <view v-for="item in topicCards" :key="item.title" class="topic-card">
      <view class="topic-card__top">
        <text class="topic-card__title">{{ item.title }}</text>
        <text class="topic-card__tag">{{ item.tag }}</text>
      </view>
      <text class="topic-card__desc">{{ item.description }}</text>
      <view class="topic-card__foot">
        <text class="topic-card__meta">{{ item.activityText }}</text>
        <text class="topic-card__cta">继续讨论</text>
      </view>
    </view>
  </MobileWorkbenchSectionCard>
</template>

<style scoped src="./CommunityGameTopicSection.scss" lang="scss"></style>
