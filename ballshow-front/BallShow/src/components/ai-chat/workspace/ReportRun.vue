<template>
  <section v-if="run || error" class="report-run" aria-live="polite" :aria-busy="busy">
    <strong>{{ error || run?.prompt }}</strong>
    <div class="choices">
      <el-button v-if="error" :disabled="busy" @click="refresh">刷新进度</el-button>
      <template v-else-if="run?.step">
        <template v-if="run.step === 'edit_draft'">
          <el-input v-model="name" type="textarea" :rows="3" maxlength="500" show-word-limit />
          <el-button :disabled="busy || !name.trim()" @click="answer(name.trim())">预览动态</el-button>
        </template>
        <template v-if="run.step === 'correct_name'">
          <el-input v-model="name" maxlength="80" placeholder="球员姓名" @keyup.enter="answer(name.trim())" />
          <el-button :disabled="busy || !name.trim()" @click="answer(name.trim())">查找</el-button>
        </template>
        <template v-if="run.step === 'pick_segment'">
          <el-button v-for="item in run.options" :key="item.value" :disabled="busy"
            :type="selected.includes(item.value) ? 'primary' : 'default'" @click="toggle(item.value)">{{ item.label }}</el-button>
          <el-button type="primary" :disabled="busy || !selected.length" @click="answer(selected.join(','))">确认所选片段</el-button>
        </template>
        <el-button v-else v-for="item in run.options" :key="item.value" :disabled="busy"
          :type="item.value === 'confirm' ? 'primary' : 'default'" @click="answer(item.value)">{{ item.label }}</el-button>
        <el-button text :disabled="busy" @click="answer('stop')">{{ ['wait_video', 'wait_clip'].includes(run.step) ? '停止助手跟踪' : '停止任务' }}</el-button>
      </template>
      <el-button v-else text @click="run = null">关闭</el-button>
    </div>
    <p v-if="run?.content">{{ run.content }}</p>
  </section>
</template>

<script setup>
import { ref, watch } from 'vue'
import request from '@/utils/request'

const props = defineProps({ sessionId: [Number, String], streaming: Boolean })
const run = ref(null)
const error = ref('')
const busy = ref(false)
const name = ref('')
const selected = ref([])
let epoch = 0
let refreshTimer

function getSessionId() {
  const sessionId = Number(props.sessionId)
  return Number.isSafeInteger(sessionId) && sessionId > 0 ? sessionId : null
}

async function send(value) {
  const sessionId = getSessionId()
  if (!sessionId) return
  const ticket = ++epoch
  const base = `/ai/assistant/session/${sessionId}/runs`
  busy.value = true
  error.value = ''
  try {
    const response = await request(value ? {
      url: `${base}/${run.value.runId}/events`, method: 'post', timeout: 180000,
      data: { revision: run.value.revision, value }
    } : { url: `${base}/active`, method: 'get' })
    if (ticket === epoch) {
      run.value = response.data || null
      name.value = run.value?.draft || ''
      selected.value = []
    }
  } catch (e) {
    if (ticket === epoch) error.value = e.message || '暂时无法读取任务进度'
  } finally {
    if (ticket === epoch) {
      busy.value = false
      scheduleRefresh()
    }
  }
}

function answer(value) {
  if (value && !busy.value && run.value?.step) send(value)
}

function toggle(value) {
  selected.value = selected.value.includes(value)
    ? selected.value.filter(item => item !== value)
    : selected.value.length < 8 ? [...selected.value, value] : selected.value
}

function scheduleRefresh() {
  clearTimeout(refreshTimer)
  if (!props.streaming && ['wait_video', 'wait_clip'].includes(run.value?.step)) {
    refreshTimer = setTimeout(() => answer('refresh'), 5000)
  }
}

function refresh() {
  epoch++
  clearTimeout(refreshTimer)
  run.value = null
  name.value = error.value = ''
  busy.value = false
  if (getSessionId() && !props.streaming) send()
}
watch(() => [props.sessionId, props.streaming], refresh, { immediate: true })
watch(() => run.value?.step, scheduleRefresh)
</script>

<style scoped>
.report-run { max-height: 32vh; overflow: auto; padding: 10px 4px; font-size: 14px; overflow-wrap: anywhere; }
.choices { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
.choices :deep(.el-button) { margin: 0; height: auto; white-space: normal; }
.choices :deep(.el-input) { flex: 1; min-width: 120px; }
p { white-space: pre-wrap; line-height: 1.7; }
</style>
