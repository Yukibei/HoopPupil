<template>
  <section class="detail-shell">
    <div v-if="showDetailHead" class="detail-head">
      <div class="detail-copy">
        <span class="detail-eyebrow">{{ detailCopy.eyebrow }}</span>
        <h2 class="detail-title">{{ detailCopy.title }}</h2>
        <p class="detail-desc">{{ detailCopy.desc }}</p>
      </div>
      <ReidSegmentedSwitch
        v-if="activeTab === 'tasks'"
        v-model="taskModeModel"
        :options="taskModes"
        compact
        min-width="224px"
      />
    </div>

    <HistoryView v-if="activeTab === 'tasks' && taskMode === 'image'" embedded />
    <ReidVideoTaskTable
      v-else-if="activeTab === 'tasks'"
      :title="reidInsightsCopy.videoTableTitle"
      :page-size="10"
      @open-task="emit('open-video-task', $event)"
    />
    <ReidExplainPanel v-else-if="activeTab === 'explain'" :is-dark="isDark" />
    <ReidExplainComparePanel v-else-if="activeTab === 'compare'" :is-dark="isDark" />
    <FeedbackView v-else embedded :show-stats="false" />
  </section>
</template>

<script setup>
import { computed } from 'vue'
import FeedbackView from '@/views/reid/feedback.vue'
import HistoryView from '@/views/reid/history.vue'
import { reidInsightsCopy } from '@/views/reid/reidExplainCompareSupport'
import ReidExplainComparePanel from '@/views/reid/components/ReidExplainComparePanel.vue'
import ReidExplainPanel from '@/views/reid/components/ReidExplainPanel.vue'
import ReidSegmentedSwitch from '@/views/reid/components/ReidSegmentedSwitch.vue'
import ReidVideoTaskTable from '@/views/reid/components/ReidVideoTaskTable.vue'

const props = defineProps({
  activeTab: {
    type: String,
    required: true
  },
  detailCopy: {
    type: Object,
    required: true
  },
  isDark: {
    type: Boolean,
    default: false
  },
  taskMode: {
    type: String,
    required: true
  },
  taskModes: {
    type: Array,
    required: true
  }
})

const emit = defineEmits(['open-video-task', 'update:taskMode'])

const taskModeModel = computed({
  get: () => props.taskMode,
  set: (value) => emit('update:taskMode', value)
})

const showDetailHead = computed(() => props.activeTab !== 'compare' && props.activeTab !== 'explain')
</script>
