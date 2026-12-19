<script setup lang="ts">
import MobileFeaturePageShell from './MobileFeaturePageShell.vue'
import MobileMetricStrip from './MobileMetricStrip.vue'

interface MetricItem {
  label: string
  value: string
  hint?: string
}

withDefaults(defineProps<{
  eyebrow?: string
  title: string
  description: string
  metrics?: MetricItem[]
  showBrandBar?: boolean
}>(), {
  eyebrow: 'AI Center',
  metrics: () => [],
  showBrandBar: false
})
</script>

<template>
  <MobileFeaturePageShell
    :eyebrow="eyebrow"
    :title="title"
    :description="description"
    :show-brand-bar="showBrandBar"
    tone="hub"
  >
    <template v-if="metrics.length || $slots.heroFooter" #heroFooter>
      <MobileMetricStrip v-if="metrics.length" :items="metrics" inverse />
      <view v-if="$slots.heroFooter" class="hub-page-shell__extra">
        <slot name="heroFooter" />
      </view>
    </template>
    <slot />
  </MobileFeaturePageShell>
</template>

<style scoped lang="scss">
.hub-page-shell__extra {
  margin-top: 18rpx;
  max-width: 100%;
}
</style>
