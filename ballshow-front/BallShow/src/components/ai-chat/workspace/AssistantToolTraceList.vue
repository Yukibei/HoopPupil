<template>
  <div class="tool-traces" aria-live="polite">
    <div v-for="trace in traces" :key="trace.callId" class="tool-trace" :data-status="effectiveStatus(trace)" :aria-busy="busyId === trace.confirmationId || cancellingId === trace.confirmationId">
      <div class="tool-trace__heading">
        <strong>{{ trace.label || trace.name }}</strong>
        <span>{{ labels[effectiveStatus(trace)] || effectiveStatus(trace) }}<template v-if="trace.durationMs !== undefined"> · {{ (trace.durationMs / 1000).toFixed(1) }}s</template></span>
      </div>
      <p v-if="trace.summary">{{ trace.summary }}</p>
      <div v-if="resultLinks(trace).length" class="tool-result-links">
        <RouterLink
          v-for="item in resultLinks(trace)"
          :key="item.key"
          :to="item.to"
        >{{ item.label }}<span aria-hidden="true"> →</span></RouterLink>
      </div>
      <dl v-if="trace.confirmationId && trace.status === 'confirmation_required' && details(trace).length" class="confirmation-details">
        <template v-for="item in details(trace)" :key="item.key">
          <dt>{{ item.label }}</dt><dd>{{ item.value }}</dd>
        </template>
      </dl>
      <p v-if="trace.confirmationExpiresAt && trace.status === 'confirmation_required'" class="confirmation-expiry">
        有效至 {{ formatExpiry(trace.confirmationExpiresAt) }}
      </p>
      <div v-if="canDecide(trace) || canCancel(trace)" class="confirmation-actions">
        <button v-if="canDecide(trace)" type="button" :disabled="busyId === trace.confirmationId" @click="decide(trace, 'confirm')">
          {{ busyId === trace.confirmationId ? '处理中…' : '确认执行' }}
        </button>
        <button v-if="canDecide(trace)" type="button" class="reject" :disabled="busyId === trace.confirmationId" @click="decide(trace, 'reject')">拒绝</button>
        <button v-if="canCancel(trace)" type="button" class="reject" :disabled="cancellingId === trace.confirmationId" @click="cancelExecution(trace)">
          {{ cancellingId === trace.confirmationId ? '正在停止…' : '停止任务' }}
        </button>
      </div>
      <RouterLink v-if="trace.reportId" :to="{ path: '/ai-center/assistant', query: { reportId: trace.reportId } }">查看已保存解读与依据 →</RouterLink>
      <RouterLink v-else-if="trace.confirmationStatus === 'INTERRUPTED'" to="/ai-center/assistant">前往核验已保存解读 →</RouterLink>
    </div>
  </div>
</template>
<script setup lang="ts">
import type { ToolTrace } from './types'
import { onMounted, onUnmounted, ref } from 'vue'
import { cancelAssistantConfirmation, decideAssistantConfirmation, getAssistantConfirmationStatus } from '@/api/ai/assistant'
const props = defineProps<{ traces: ToolTrace[] }>()
const busyId = ref('')
const cancellingId = ref('')
const now = ref(Date.now())
let expiryTimer: ReturnType<typeof setInterval> | undefined
let statusTimer: ReturnType<typeof setInterval> | undefined
const pollingIds = new Set<string>()
const labels: Record<string, string> = {
  running: '执行中', interrupted: '中断待核验', done: '已完成', failed: '失败', stopped: '已停止',
  confirmation_required: '等待确认', rejected: '已拒绝', expired: '已过期'
}

onMounted(() => {
  expiryTimer = setInterval(() => { now.value = Date.now() }, 10000)
  void reconcileRunningConfirmations()
  statusTimer = setInterval(() => { void reconcileRunningConfirmations() }, 3000)
})
onUnmounted(() => {
  if (expiryTimer) clearInterval(expiryTimer)
  if (statusTimer) clearInterval(statusTimer)
})

async function reconcileRunningConfirmations() {
  const pending = props.traces.filter(trace => trace.status === 'running'
    && trace.confirmationId && trace.confirmationStatus === 'CONFIRMED'
    && !pollingIds.has(trace.confirmationId))
  for (const trace of pending) {
    const confirmationId = trace.confirmationId
    if (!confirmationId) continue
    pollingIds.add(confirmationId)
    try {
      const response = await getAssistantConfirmationStatus(confirmationId) as {
        data?: { status?: string; tool?: ToolTrace }
      }
      const result = response?.data
      if (result?.tool) Object.assign(trace, result.tool)
      if (result?.status === 'INTERRUPTED' && !result.tool) {
        trace.status = 'interrupted'
        trace.confirmationStatus = 'INTERRUPTED'
      }
    } catch {
      continue
    } finally {
      pollingIds.delete(confirmationId)
    }
  }
}

function effectiveStatus(trace: ToolTrace) {
  if (trace.status === 'confirmation_required' && trace.confirmationExpiresAt
    && new Date(trace.confirmationExpiresAt).getTime() <= now.value) return 'expired'
  return trace.status
}

function canDecide(trace: ToolTrace) {
  return trace.status === 'confirmation_required' && effectiveStatus(trace) === 'confirmation_required'
    && Boolean(trace.confirmationId)
}

function canCancel(trace: ToolTrace) {
  return Boolean(trace.confirmationId)
    && trace.name === 'generate_player_report'
    && trace.status === 'running'
    && trace.confirmationStatus !== 'CANCELLED'
}

function details(trace: ToolTrace) {
  try {
    const values = JSON.parse(trace.argumentsJson || '') as Record<string, unknown>
    const names: Record<string, string> = { playerId: '球员编号', season: '赛季', focus: '解读方向', title: '记忆标题', content: '保存内容' }
    const focuses: Record<string, string> = { '0': '综合', '1': '进攻', '2': '防守' }
    return Object.entries(values).filter(([key, value]) => names[key] && value != null)
      .map(([key, value]) => ({ key, label: names[key], value: key === 'focus' ? focuses[String(value)] || String(value) : String(value) }))
  } catch {
    return []
  }
}

function formatExpiry(value: string | number) {
  return new Date(value).toLocaleString()
}

type ToolResultLink = {
  key: string
  label: string
  to: { path: string; query: Record<string, string> }
}

function record(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null
}

function validId(value: unknown) {
  const id = Number(value)
  return Number.isSafeInteger(id) && id > 0 ? String(id) : ''
}

function resultLinks(trace: ToolTrace): ToolResultLink[] {
  if (trace.status !== 'done' || !trace.resultJson) return []
  try {
    const result: unknown = JSON.parse(trace.resultJson)
    if (trace.name === 'search_players' && Array.isArray(result)) {
      return result.flatMap((item: unknown) => {
        const player = record(item)
        const playerId = validId(player?.playerId)
        const playerName = typeof player?.playerName === 'string' ? player.playerName : ''
        if (!playerId || !playerName) return []
        return [{
          key: `player-${playerId}`,
          label: `继续分析 ${playerName}`,
          to: { path: '/ai-center/assistant', query: { playerId } }
        }]
      }).slice(0, 8)
    }
    if (trace.name === 'read_player_statistics') {
      const evidence = record(result)
      const player = record(evidence?.player)
      const playerId = validId(player?.playerId)
      return playerId ? [{
        key: `player-${playerId}`,
        label: '继续分析该球员',
        to: { path: '/ai-center/assistant', query: { playerId } }
      }] : []
    }
    if (trace.name === 'read_video_task_status') {
      const task = record(result)
      const taskId = validId(task?.taskId)
      return taskId ? [{
        key: `video-task-${taskId}`,
        label: '打开视频检索任务',
        to: { path: '/reid/smart-search', query: { mode: 'video', taskId } }
      }] : []
    }
    if (trace.name === 'list_recent_video_tasks' && Array.isArray(result)) {
      return result.flatMap((item: unknown) => {
        const task = record(item)
        const taskId = validId(task?.taskId)
        return taskId ? [{
          key: `video-task-${taskId}`,
          label: `打开视频任务 #${taskId}`,
          to: { path: '/reid/smart-search', query: { mode: 'video', taskId } }
        }] : []
      }).slice(0, 10)
    }
    if (trace.name === 'list_player_reports' && Array.isArray(result)) {
      return result.flatMap((item: unknown) => {
        const report = record(item)
        const reportId = validId(report?.reportId)
        if (!reportId) return []
        const season = typeof report?.season === 'string' ? report.season : '已保存'
        return [{
          key: `report-${reportId}`,
          label: `查看 ${season} 解读`,
          to: { path: '/ai-center/assistant', query: { reportId } }
        }]
      }).slice(0, 12)
    }
  } catch {
    return []
  }
  return []
}

async function decide(trace: ToolTrace, decision: 'confirm' | 'reject') {
  if (!trace.confirmationId || busyId.value) return
  busyId.value = trace.confirmationId
  if (decision === 'confirm') {
    trace.status = 'running'
    trace.confirmationStatus = 'CONFIRMED'
    trace.summary = '操作已确认，正在执行'
  }
  try {
    const response = await decideAssistantConfirmation(trace.confirmationId, decision) as {
      data?: { status: string; tool: ToolTrace }
    }
    const result = response?.data
    if (result?.tool) Object.assign(trace, result.tool)
    if (result?.status === 'REJECTED') {
      trace.status = 'rejected'
      trace.confirmationStatus = 'REJECTED'
      trace.summary = '用户拒绝了此操作'
    }
  } catch (error) {
    trace.summary = error instanceof Error ? error.message : '操作未能提交，请稍后重试'
    if (trace.summary.includes('过期')) {
      trace.status = 'expired'
      trace.confirmationStatus = 'EXPIRED'
    }
  } finally {
    busyId.value = ''
  }
}

async function cancelExecution(trace: ToolTrace) {
  if (!trace.confirmationId || cancellingId.value) return
  cancellingId.value = trace.confirmationId
  try {
    await cancelAssistantConfirmation(trace.confirmationId)
    trace.summary = '已请求停止，等待服务端确认结果'
  } catch (error) {
    trace.summary = error instanceof Error ? error.message : '停止请求未能提交'
  } finally {
    cancellingId.value = ''
  }
}
</script>
<style scoped>
.tool-traces { display: grid; gap: 8px; margin-bottom: 8px; min-width: 0; }
.tool-trace { padding: 12px; border: 1px solid #e5edf2; background: #fff; border-radius: 10px; overflow-wrap: anywhere; color: #263b4a; }
.tool-trace__heading { display: flex; justify-content: space-between; gap: 12px; font-size: 12px; }
.tool-trace__heading span { color: #617786; white-space: nowrap; }
.tool-trace p { margin: 6px 0 0; font-size: 12px; line-height: 1.6; }
.tool-trace a { display: inline-block; margin-top: 8px; color: #087ac0; font-size: 12px; }
.tool-result-links { display: flex; flex-wrap: wrap; gap: 4px 14px; margin-top: 2px; }
.tool-result-links a { min-height: 28px; display: inline-flex; align-items: center; }
.tool-trace[data-status="failed"] { background: #fff5ef; border-color: #f3d6c0; }
.tool-trace[data-status="running"] { border-color: #3ea2e8; }
.confirmation-details { display: grid; grid-template-columns: max-content minmax(0, 1fr); gap: 5px 12px; margin: 10px 0 0; font-size: 12px; }
.confirmation-details dt { color: #617786; }
.confirmation-details dd { min-width: 0; margin: 0; color: #263b4a; overflow-wrap: anywhere; }
.confirmation-expiry { color: #617786; }
.confirmation-actions { display: flex; gap: 8px; margin-top: 10px; }
.confirmation-actions button { min-height: 32px; padding: 0 12px; border: 1px solid #0b7f76; border-radius: 6px; background: #0b7f76; color: #fff; font: inherit; font-size: 12px; cursor: pointer; }
.confirmation-actions button.reject { border-color: #d7e0e5; background: #fff; color: #425563; }
.confirmation-actions button:disabled { cursor: wait; opacity: .58; }
.tool-trace[data-status="expired"], .tool-trace[data-status="rejected"] { background: #f7f9fa; }
.tool-trace[data-status="interrupted"] { background: #fffaf0; border-color: #ead9ad; }
:deep(.ai-message-row.is-dark) .tool-trace { border-color: #34343a; background: #18181b; color: #e4e4e7; }
:deep(.ai-message-row.is-dark) .confirmation-details dt,
:deep(.ai-message-row.is-dark) .confirmation-expiry { color: #a1a1aa; }
:deep(.ai-message-row.is-dark) .confirmation-details dd { color: #e4e4e7; }
:deep(.ai-message-row.is-dark) .confirmation-actions button.reject { border-color: #45454d; background: #202024; color: #e4e4e7; }
</style>
