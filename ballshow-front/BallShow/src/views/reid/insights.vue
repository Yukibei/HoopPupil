<template>
  <div class="reid-insights-page analysis-theme-page">
    <header class="page-header">
      <div>
        <ReidAnimatedTitle :text="reidInsightsCopy.title" size="2.5rem" />
        <p class="page-desc">{{ reidInsightsCopy.desc }}</p>
      </div>
      <ReidSegmentedSwitch v-model="activeTab" :options="tabOptions" min-width="240px" />
    </header>

    <AnalysisWorkflowIntro page="insights" />

    <ReidMetricCards :items="metricCards" />

    <section v-if="showAnalytics" class="chart-grid">
      <ReidTrendPanel :data="trendData" :is-dark="false" />
      <ReidConfidencePanel :data="confidenceData" :is-dark="false" />
    </section>

    <ReidInsightsDetailSection
      :active-tab="activeTab"
      :detail-copy="detailCopy"
      :is-dark="false"
      :task-mode="taskMode"
      :task-modes="taskModes"
      @open-video-task="openVideoTask"
      @update:task-mode="taskMode = $event"
    />
  </div>
</template>

<script setup>
import AnalysisWorkflowIntro from '@/workspace/analysis/AnalysisWorkflowIntro.vue'
import ReidAnimatedTitle from '@/views/reid/components/ReidAnimatedTitle.vue'
import ReidConfidencePanel from '@/views/reid/components/ReidConfidencePanel.vue'
import ReidMetricCards from '@/views/reid/components/ReidMetricCards.vue'
import ReidSegmentedSwitch from '@/views/reid/components/ReidSegmentedSwitch.vue'
import ReidTrendPanel from '@/views/reid/components/ReidTrendPanel.vue'
import ReidInsightsDetailSection from '@/views/reid/insights/ReidInsightsDetailSection.vue'
import { reidInsightsCopy } from '@/views/reid/reidExplainCompareSupport'
import { useReidInsightsState } from '@/views/reid/insights/useReidInsightsState'

const {
  activeTab,
  confidenceData,
  detailCopy,
  metricCards,
  openVideoTask,
  showAnalytics,
  tabOptions,
  taskMode,
  taskModes,
  trendData
} = useReidInsightsState()
</script>

<style src="./insights/reid-insights.scss" lang="scss"></style>
