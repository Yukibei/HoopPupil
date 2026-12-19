<script setup lang="ts">
import MobileWorkbenchSectionCard from '../../../../_components/MobileWorkbenchSectionCard.vue'

defineProps<{
  followUpQuestions: string[]
  relatedPosts: Array<{
    postId: string
    title: string
    metaLine: string
  }>
}>()

defineEmits<{
  (event: 'select-post', postId: string): void
}>()
</script>

<template>
  <MobileWorkbenchSectionCard
    step="NEXT"
    title="赛后追问"
    description="保留后续复盘入口，让比赛页和普通帖子页形成分层联动。"
  >
    <view class="question-list">
      <view v-for="(item, index) in followUpQuestions" :key="item" class="question-card">
        <text class="question-card__index">0{{ index + 1 }}</text>
        <text class="question-item">{{ item }}</text>
      </view>
    </view>
    <view class="related-list">
      <view
        v-for="item in relatedPosts"
        :key="item.postId"
        class="related-card"
        @tap="$emit('select-post', item.postId)"
      >
        <view class="related-card__top">
          <text class="related-card__title">{{ item.title }}</text>
          <text class="related-card__arrow">进入帖子</text>
        </view>
        <text class="related-card__meta">{{ item.metaLine }}</text>
      </view>
    </view>
  </MobileWorkbenchSectionCard>
</template>

<style scoped src="./CommunityGameFollowUpSection.scss" lang="scss"></style>
