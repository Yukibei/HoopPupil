<script setup>
import DailyOverview from './workspace/home/daily/DailyOverview.vue'
import HomeEditorialContent from './workspace/home/HomeEditorialContent.vue'

defineOptions({ name: 'Index' })
</script>

<template>
  <div class="workspace-index"><DailyOverview><HomeEditorialContent /></DailyOverview></div>
</template>
