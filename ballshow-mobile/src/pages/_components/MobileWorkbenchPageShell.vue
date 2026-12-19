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
  footnote?: string
  showBrandBar?: boolean
}>(), {
  eyebrow: 'AI Workbench',
  metrics: () => [],
  footnote: '',
  showBrandBar: false
})
</script>

<template>
  <MobileFeaturePageShell
    :eyebrow="eyebrow"
    :title="title"
    :description="description"
    :show-brand-bar="showBrandBar"
    tone="workbench"
  >
    <template v-if="$slots.toolbar || metrics.length || footnote || $slots.heroFooter" #heroFooter>
      <view v-if="$slots.toolbar" class="workbench-page-shell__toolbar">
        <slot name="toolbar" />
      </view>
      <MobileMetricStrip v-if="metrics.length" :items="metrics" inverse />
      <text v-if="footnote" class="workbench-page-shell__footnote">{{ footnote }}</text>
      <view v-if="$slots.heroFooter" class="workbench-page-shell__extra">
        <slot name="heroFooter" />
      </view>
    </template>
    <slot />
  </MobileFeaturePageShell>
</template>

<style scoped lang="scss">
.workbench-page-shell__toolbar,
.workbench-page-shell__extra {
  margin-bottom: 18rpx;
}

.workbench-page-shell__extra {
  margin-bottom: 0;
  margin-top: 18rpx;
}

.workbench-page-shell__footnote {
  display: block;
  margin-top: 16rpx;
  max-width: 94%;
  font-size: 22rpx;
  line-height: 1.7;
  letter-spacing: 0.6rpx;
  color: var(--shell-text-muted, #6b7280);
}
</style>
