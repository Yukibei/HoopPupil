<script setup lang="ts">
import MobileWorkbenchSectionCard from '../../../../_components/MobileWorkbenchSectionCard.vue'
import CommunityPlayerRatingEntryCard from '../../../_components/CommunityPlayerRatingEntryCard.vue'

defineProps<{
  playerCards: Array<{
    playerId: string
    playerName: string
    teamName: string
    statLine: string
    ratingText: string
    reviewCountText: string
    entryLabel: string
  }>
}>()

defineEmits<{
  (event: 'select', playerId: string): void
}>()
</script>

<template>
  <MobileWorkbenchSectionCard
    v-if="playerCards.length"
    step="RATE"
    title="球员评价入口"
    description="先把球员评分从比赛总讨论里拆出来，后续才能继续做标签和筛选。"
  >
    <CommunityPlayerRatingEntryCard
      v-for="item in playerCards"
      :key="item.playerId"
      :player-name="item.playerName"
      :team-name="item.teamName"
      :stat-line="item.statLine"
      :rating-text="item.ratingText"
      :review-count-text="item.reviewCountText"
      :entry-label="item.entryLabel"
      @select="$emit('select', item.playerId)"
    />
  </MobileWorkbenchSectionCard>
</template>
