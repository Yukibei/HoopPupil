<script setup lang="ts">
import WorkspaceHome from '../WorkspaceHome.vue'
import DailyTopbar from './DailyTopbar.vue'
import DailyTraining from './DailyTraining.vue'
import DailyInsights from './DailyInsights.vue'
import { useDailyOverview } from './useDailyOverview'
import './daily.css'

const { mode, period, training, trend, reid, health, days, minutes, sessions, refreshing, refresh } = useDailyOverview()
</script>

<template>
  <WorkspaceHome>
    <template #actions><DailyTopbar :refreshing="refreshing" @refresh="refresh" /></template>
    <template #training><DailyTraining v-model:mode="mode" v-model:period="period" :trend="trend" :days="days" :minutes="minutes" :sessions="sessions" /></template>
    <section class="daily-overview" aria-label="篮球日常概览">
      <div class="daily-secondary"><DailyInsights :training="training" :trend="trend" :reid="reid" :health="health" :days="days" :mode="mode" /></div>
    </section>
    <slot />
  </WorkspaceHome>
</template>
