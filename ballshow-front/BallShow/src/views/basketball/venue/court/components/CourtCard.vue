<template>
  <article class="court-card">
    <button type="button" class="court-card__cover" :aria-label="`探索${court.courtName}`" @click="emit('detail', court)">
      <el-image v-if="coverImageUrl" :src="coverImageUrl" fit="cover" class="court-card__image" />
      <span v-else class="court-card__placeholder"><el-icon><Basketball /></el-icon></span>
      <span v-if="court.status === '1'" class="court-card__status">暂停开放</span>
    </button>
    <div class="court-card__body">
      <div class="court-card__heading">
        <h3>{{ court.courtName }}</h3>
        <span v-if="court.status === '1'" class="court-card__ai">暂停开放</span>
      </div>
      <p class="court-card__detail"><el-icon><Location /></el-icon>{{ court.address || '暂无地址' }}</p>
      <p class="court-card__detail"><el-icon><Clock /></el-icon>{{ openingHours }} · {{ court.courtCount ? `${court.courtCount} 块场地` : '场地数量待确认' }}</p>
      <div class="court-card__footer">
        <div class="court-card__price"><strong>{{ court.price != null ? `¥${court.price}` : '价格待确认' }}</strong><span v-if="court.price != null"> / 小时</span></div>
        <div class="court-card__actions">
          <button type="button" class="court-card__review" @click="emit('review', court)">上传视频</button>
          <button type="button" class="court-card__explore" @click="emit('detail', court)">{{ court.status === '1' ? '查看场馆' : '探索场馆' }} <el-icon><Right /></el-icon></button>
        </div>
      </div>
    </div>
  </article>
</template>

<script setup>
import { computed } from 'vue'
import { Basketball, Clock, Location, Right } from '@element-plus/icons-vue'
import { resolveCourtAssetUrl } from '@/api/basketball/venue/court'

const props = defineProps({ court: { type: Object, required: true } })
const emit = defineEmits(['detail', 'review'])
const coverImageUrl = computed(() => resolveCourtAssetUrl(props.court?.coverImg))
const openingHours = computed(() => props.court.openTime && props.court.closeTime
  ? `${props.court.openTime} - ${props.court.closeTime}` : '营业时间待确认')
</script>

<style scoped src="../page/CourtCard.css"></style>
