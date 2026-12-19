<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue'
import { ArrowLeft, Basketball, Refresh, UserFilled } from '@element-plus/icons-vue'
import { getNbaTeamLogo, type NbaTeamBrand } from './nbaTeamBrands'
import { INSIGHT_STRIPE_COUNT, useInsightReveal } from './useInsightReveal'
import type { HomeInsightItem, HomeInsightSection } from './homeInsight.types'

const props = defineProps<{ section: HomeInsightSection }>()
const emit = defineEmits<{ refresh: [] }>()
const stage = ref<HTMLElement | null>(null)
const back = ref<HTMLButtonElement | null>(null)
const activeId = ref<string | null>(null)
const theme = ref<NbaTeamBrand | null>(null)
const failedImages = ref<Set<string>>(new Set())
const previewId = useId()
const selected = computed(() => props.section.items.find(item => item.id === activeId.value))
const brandStyle = computed(() => ({ '--wipe-stripes': INSIGHT_STRIPE_COUNT, '--team-primary': theme.value?.primary ?? '#20252d', '--team-secondary': theme.value?.secondary ?? '#8c969f' }))
const { transitioning, reveal } = useInsightReveal(stage)
let trigger: HTMLButtonElement | null = null

watch(selected, item => {
  if (!item) activeId.value = null
  else if (!transitioning.value) theme.value = item.team
})

function openPreview(item: HomeInsightItem, event: MouseEvent) {
  if (transitioning.value) return
  trigger = event.currentTarget as HTMLButtonElement
  theme.value = item.team
  reveal(() => { activeId.value = item.id }, () => back.value?.focus({ preventScroll: true }))
}
function closePreview() {
  if (!selected.value || transitioning.value) return
  reveal(() => { activeId.value = null }, () => { if (trigger?.isConnected) trigger.focus({ preventScroll: true }) })
}
function formatRank(rank: number) { return String(rank).padStart(2, '0') }
function imageFailed(url: string) { failedImages.value.add(url) }
</script>

<template>
  <section class="section insight-col" @keydown.esc="closePreview">
    <div class="section-header">
      <h3 class="section-title"><el-icon><component :is="section.icon === 'player' ? UserFilled : Basketball" /></el-icon>{{ section.title }}</h3>
      <button v-if="section.status !== 'forbidden'" class="insight-refresh" type="button" :disabled="section.status === 'loading'" :aria-label="`刷新${section.title}`" @click="emit('refresh')"><el-icon><Refresh /></el-icon></button>
    </div>
    <div class="insight-card" :aria-busy="section.status === 'loading'">
      <div class="insight-card-header"><span class="section-badge">{{ section.metricLabel }}</span></div>
      <div ref="stage" class="insight-stage" :class="{ 'is-previewing': selected, 'is-transitioning': transitioning }" :style="brandStyle">
        <div class="insight-list" :inert="Boolean(selected)">
          <button v-for="item in section.items" :key="item.id" type="button" class="insight-row" :title="`${item.name} · ${item.detail} · ${item.stat} · ${item.subStat}`" :aria-expanded="activeId === item.id" :aria-controls="previewId" @click="openPreview(item, $event)">
            <span class="insight-rank-wrap" aria-hidden="true"><span class="insight-rank-shadow"></span><span class="insight-rank">{{ formatRank(item.rank) }}</span></span>
            <img v-if="item.imageUrl && !failedImages.has(item.imageUrl)" :src="item.imageUrl" :class="['insight-logo', `insight-logo--${item.imageType}`]" alt="" @error="imageFailed(item.imageUrl)" />
            <span v-else class="insight-logo insight-logo--empty" aria-hidden="true"><el-icon><component :is="item.imageType === 'player' ? UserFilled : Basketball" /></el-icon></span>
            <span class="insight-copy"><span class="insight-name">{{ item.name }}</span><span class="insight-meta">{{ item.detail }}</span></span>
            <span class="insight-side"><span class="insight-stat">{{ item.stat }}</span><span class="insight-substat">{{ item.subStat }}</span></span>
          </button>
        </div>
        <div v-if="section.items.length === 0" class="empty-hint" role="status">{{ section.emptyText }}</div>
        <div v-if="selected" :id="previewId" class="insight-spotlight" :class="`insight-spotlight--${selected.imageType}`" role="group" :aria-label="`${selected.name}的排行详情`">
          <img v-if="selected.imageType === 'team' && selected.imageUrl && !failedImages.has(selected.imageUrl)" :src="selected.imageUrl" class="insight-spotlight__backdrop" alt="" aria-hidden="true" @error="imageFailed(selected.imageUrl)" />
          <div class="insight-spotlight__top"><span>{{ selected.team?.abbr || 'NBA' }} <span>/</span> NO. {{ formatRank(selected.rank) }}</span><button ref="back" type="button" class="insight-back" :disabled="transitioning" @click="closePreview"><el-icon><ArrowLeft /></el-icon>返回榜单</button></div>
          <div class="insight-spotlight__media">
            <span class="insight-spotlight__rank" aria-hidden="true">{{ formatRank(selected.rank) }}</span>
            <div v-if="selected.imageType === 'team'" class="insight-spotlight__crest"><img v-if="selected.imageUrl && !failedImages.has(selected.imageUrl)" :src="selected.imageUrl" alt="" @error="imageFailed(selected.imageUrl)" /><el-icon v-else><Basketball /></el-icon></div>
            <template v-else>
              <img v-if="selected.team && !failedImages.has(getNbaTeamLogo(selected.team.id))" :src="getNbaTeamLogo(selected.team.id)" class="insight-spotlight__watermark" alt="" @error="imageFailed(getNbaTeamLogo(selected.team.id))" />
              <img v-if="selected.imageUrl && !failedImages.has(selected.imageUrl)" :src="selected.imageUrl" alt="" class="insight-spotlight__portrait" @error="imageFailed(selected.imageUrl)" />
              <el-icon v-else class="insight-spotlight__fallback"><UserFilled /></el-icon>
            </template>
          </div>
          <div class="insight-spotlight__copy">
            <div><p class="insight-spotlight__label">{{ selected.imageType === 'player' ? selected.team?.name || 'NBA' : section.title }}</p><h4>{{ selected.name }}</h4></div>
            <div class="insight-spotlight__score"><strong>{{ selected.stat }}</strong><span>{{ selected.subStat }}</span></div>
            <dl class="insight-spotlight__metrics"><div v-for="metric in selected.metrics" :key="metric.label"><dt>{{ metric.label }}</dt><dd>{{ metric.value }}</dd></div></dl>
          </div>
        </div>
        <div class="insight-wipe" aria-hidden="true"><span v-for="stripe in INSIGHT_STRIPE_COUNT" :key="stripe" class="insight-wipe__stripe"></span></div>
      </div>
      <p v-if="section.status === 'ready'" class="insight-source">NBA Stats · {{ section.updatedText ? `同步于 ${section.updatedText}` : '赛季统计' }}</p>
    </div>
  </section>
</template>

<style scoped lang="scss" src="./homeInsightCard.scss"></style>
