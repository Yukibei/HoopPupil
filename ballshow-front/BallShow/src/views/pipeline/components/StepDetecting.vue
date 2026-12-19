<template>
  <div v-if="state.detectStatus !== 'idle'" class="detect-status">
    <p v-if="state.detectStatus === 'failed'" class="detect-error" role="alert">{{ state.error }} 请重试或更换视频。</p>
    <template v-else>
      <div class="detect-line">
        <span role="status">{{ state.detectStatus === 'polling' ? '正在识别球员' : '识别完成' }}</span>
        <span v-if="state.detectStatus === 'polling'">{{ state.detectProgress }}%</span>
      </div>
      <progress v-if="state.detectStatus === 'polling'" :value="state.detectProgress" max="100" aria-label="球员识别进度" />
    </template>
  </div>
</template>

<script setup>
import { onMounted, onScopeDispose } from 'vue'
import { getVideoTask, getVideoTimeline } from '@/api/reid/video'
import { extractDetectedPlayers, normalizeVideoTimeline } from '../utils/video-detection'

const props = defineProps({ state: { type: Object, required: true } })
const state = props.state
let active = true
let timer
let failures = 0

async function poll(taskId) {
  try {
    const response = await getVideoTask(taskId)
    if (!active || state.videoTaskId !== taskId) return
    const task = response.data || response
    const status = String(task.status)
    if (['3', 'failed'].includes(status)) {
      state.detectStatus = 'failed'
      state.error = task.errorMsg || '视频识别失败。'
      return
    }
    if (['2', 'completed'].includes(status)) {
      const timeline = await getVideoTimeline(taskId)
      if (!active || state.videoTaskId !== taskId) return
      const { allResults, segments } = normalizeVideoTimeline(timeline.data || timeline)
      state.timeline = { segments, allResults }
      state.detectedPlayers = extractDetectedPlayers(allResults, segments)
      state.detectStatus = 'done'
      state.detectProgress = 100
      return
    }
    state.detectProgress = Math.min(100, Math.max(0, Number(task.progress) || 0))
    failures = 0
  } catch (error) {
    if (!active || state.videoTaskId !== taskId) return
    failures += 1
    if (failures >= 3) {
      state.detectStatus = 'failed'
      state.error = error?.message || '暂时无法查询识别状态。'
      return
    }
  }
  timer = setTimeout(() => poll(taskId), 2500)
}

onMounted(() => {
  if (state.detectStatus === 'polling') poll(state.videoTaskId)
})

onScopeDispose(() => {
  active = false
  clearTimeout(timer)
})
</script>

<style scoped lang="scss" src="./styles/step-detecting.scss"></style>
