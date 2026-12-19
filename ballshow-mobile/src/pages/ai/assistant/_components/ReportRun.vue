<script setup lang="ts">
import { ref, watch } from 'vue'
import { request, type ApiDataResponse } from '../../../../api/http'
import { resolveErrorMessage } from '../../../../utils/format'

interface ReportView {
  runId: string
  revision: number
  step?: string
  prompt: string
  content?: string
  draft?: string
  options: { label: string; value: string }[]
}

const props = defineProps<{ sessionId?: string | number | null; streaming: boolean }>()
const run = ref<ReportView | null>(null)
const name = ref('')
const selected = ref<string[]>([])
const busy = ref(false)
const error = ref('')
let epoch = 0
let refreshTimer: ReturnType<typeof setTimeout> | undefined

async function send(value?: string) {
  const current = run.value
  const ticket = ++epoch
  const base = `/ai/assistant/session/${props.sessionId}/runs`
  busy.value = true
  error.value = ''
  try {
    const result = await request<ApiDataResponse<ReportView | null>>(value && current ? {
      url: `${base}/${current.runId}/events`, method: 'POST', timeout: 180000,
      data: { revision: current.revision, value }
    } : { url: `${base}/active`, method: 'GET' })
    if (ticket === epoch) {
      run.value = result.data || null
      name.value = run.value?.draft || ''
      selected.value = []
    }
  } catch (e) {
    if (ticket === epoch) error.value = resolveErrorMessage(e, '任务进度暂不可用')
  } finally {
    if (ticket === epoch) {
      busy.value = false
      scheduleRefresh()
    }
  }
}

function answer(value: string) {
  if (!busy.value && value && run.value?.step) void send(value)
}

function toggle(value: string) {
  selected.value = selected.value.includes(value)
    ? selected.value.filter(item => item !== value)
    : selected.value.length < 8 ? [...selected.value, value] : selected.value
}

function scheduleRefresh() {
  if (refreshTimer) clearTimeout(refreshTimer)
  if (!props.streaming && ['wait_video', 'wait_clip'].includes(run.value?.step || '')) {
    refreshTimer = setTimeout(() => answer('refresh'), 5000)
  }
}

function refresh() {
  epoch++
  if (refreshTimer) clearTimeout(refreshTimer)
  busy.value = false
  run.value = null
  name.value = error.value = ''
  if (props.sessionId && !props.streaming) void send()
}
watch(() => [props.sessionId, props.streaming], refresh, { immediate: true })
watch(() => run.value?.step, scheduleRefresh)
</script>

<template>
  <view v-if="run || error" class="report-run">
    <text>{{ error || run?.prompt }}</text>
    <view class="choices">
      <button v-if="error" :disabled="busy" @tap="refresh">刷新进度</button>
      <template v-else-if="run?.step">
        <template v-if="run.step === 'edit_draft'">
          <textarea v-model="name" :maxlength="500" auto-height />
          <button :disabled="busy || !name.trim()" @tap="answer(name.trim())">预览动态</button>
        </template>
        <template v-if="run.step === 'correct_name'">
          <input v-model="name" :maxlength="80" placeholder="球员姓名" @confirm="answer(name.trim())" />
          <button :disabled="busy || !name.trim()" @tap="answer(name.trim())">查找</button>
        </template>
        <template v-if="run.step === 'pick_segment'">
          <button v-for="option in run.options" :key="option.value" :disabled="busy"
            :class="{ selected: selected.includes(option.value) }" @tap="toggle(option.value)">{{ option.label }}</button>
          <button :disabled="busy || !selected.length" @tap="answer(selected.join(','))">确认所选片段</button>
        </template>
        <button v-else v-for="option in run.options" :key="option.value" :disabled="busy"
          @tap="answer(option.value)">{{ option.label }}</button>
        <button :disabled="busy" @tap="answer('stop')">{{ ['wait_video', 'wait_clip'].includes(run.step || '') ? '停止助手跟踪' : '停止任务' }}</button>
      </template>
      <button v-else @tap="run = null">关闭</button>
    </view>
    <text v-if="run?.content" selectable>{{ run.content }}</text>
  </view>
</template>

<style scoped>
.report-run { margin: 20rpx 30rpx 100rpx; line-height: 1.6; font-size: 28rpx; overflow-wrap: anywhere; }
.choices { display: flex; flex-wrap: wrap; gap: 12rpx; margin: 16rpx 0; }
textarea { width: 100%; background: #fff; padding: 12rpx; box-sizing: border-box; }
button { margin: 0; padding: 8rpx 20rpx; font-size: 26rpx; line-height: 2; background: #fff; color: #214caa; }
button[disabled] { opacity: .5; }
button.selected { background: #214caa; color: #fff; }
input { flex: 1; min-width: 180rpx; height: 68rpx; padding: 0 16rpx; background: #fff; }
</style>
