<template>
  <el-dialog v-model="readerOpen" class="insight-reader-dialog" title="球员数据解读" width="min(820px, 92vw)" append-to-body destroy-on-close @closed="$emit('close')">
    <div v-if="selected" class="insight-reader">
      <h2>{{ nameOf(selected) }} · {{ selected.season || '未记录赛季' }}</h2>
      <p>{{ focusLabels[selected.reportType] || '数据解读' }} · {{ selected.aiModel || '历史模型未记录' }} · {{ selected.createTime }}</p>
      <div v-if="evidence" class="insight-evidence">
        <strong>生成时的数据依据</strong>
        <p>{{ evidence.source }}</p>
        <p>采集时间：{{ capturedAt }} · 库内场次：{{ evidence.statistics?.games ?? '未记录' }}</p>
        <details><summary>查看完整证据快照</summary><pre>{{ JSON.stringify(evidence, null, 2) }}</pre></details>
      </div>
      <p v-else class="insight-note">此历史记录未保存证据快照，结论无法追溯验证。</p>
      <AiMessageMarkdown v-if="selected.content" :content="selected.content" :is-dark="false" />
      <p v-else>{{ selected.errorMsg || '尚无解读正文。' }}</p>
      <button type="button" class="insight-followup" @click="followUp">继续分析</button>
    </div>
  </el-dialog>
</template>
<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import AiMessageMarkdown from '../panel/AiMessageMarkdown.vue'
import { readInsight } from './assistantWorkspace'
import type { PlayerEvidence, PlayerInsight } from './types'
const props = defineProps<{ reportId?: number }>()
const emit = defineEmits<{ prompt: [content: string]; close: [] }>()
const selected = ref<PlayerInsight | null>(null)
const readerOpen = ref(false)
const focusLabels: Record<string, string> = { '0': '综合解读', '1': '进攻解读', '2': '防守解读' }
function snapshot(report: PlayerInsight | null): PlayerEvidence | null {
  try { return report?.evidenceJson ? JSON.parse(report.evidenceJson) as PlayerEvidence : null }
  catch { return null }
}
const evidence = computed(() => snapshot(selected.value))
const capturedAt = computed(() => evidence.value?.capturedAt ? new Date(evidence.value.capturedAt).toLocaleString('zh-CN') : '未记录')
function nameOf(report: PlayerInsight) { return snapshot(report)?.player?.playerName || `球员 #${report.playerId}` }
async function open(id?: number) {
  if (!id) return
  try { selected.value = (await readInsight(id)).data; readerOpen.value = true }
  catch { emit('close') }
}
function followUp() {
  if (!selected.value) return
  emit('prompt', `请先读取我保存的解读 #${selected.value.reportId}，结合它的证据快照继续分析。`)
  readerOpen.value = false
}
watch(() => props.reportId, open, { immediate: true })
</script>
<style scoped>
.insight-reader > p, .insight-note { color: #647785; font-size: 12px; }
.insight-reader { line-height: 1.8; overflow-wrap: anywhere; }
.insight-reader h2 { font-size: 22px; margin: 0; }
.insight-reader :deep(.ai-message-markdown) { margin-top: 18px; color: #263b4a; font-size: 14px; line-height: 1.9; }
.insight-reader :deep(.ai-message-markdown h1) { margin: 24px 0 10px; font-size: 21px; }
.insight-reader :deep(.ai-message-markdown h2) { margin: 20px 0 9px; font-size: 18px; }
.insight-reader :deep(.ai-message-markdown h3), .insight-reader :deep(.ai-message-markdown h4) { margin: 16px 0 7px; font-size: 15px; }
.insight-reader :deep(.ai-message-markdown p) { margin: 7px 0; }
.insight-reader :deep(.ai-message-markdown ul), .insight-reader :deep(.ai-message-markdown ol) { margin: 8px 0; padding-left: 22px; }
.insight-reader :deep(.ai-message-markdown li + li) { margin-top: 5px; }
.insight-reader :deep(.ai-message-markdown strong) { color: #183e55; }
.insight-reader :deep(.ai-message-markdown table) { min-width: 0; }
.insight-evidence { margin: 16px 0; padding: 16px; background: #f7fbfd; border: 1px solid #e7eff4; border-radius: 10px; color: #344f62; font-size: 13px; }
.insight-evidence p { margin: 6px 0; }
.insight-evidence pre { max-height: 260px; overflow: auto; white-space: pre-wrap; font-size: 12px; }
.insight-followup { min-height: 38px; margin-top: 20px; padding: 8px 14px; border: 1px solid #087ac0; border-radius: 6px; background: #087ac0; color: #fff; font: inherit; font-size: 13px; font-weight: 600; cursor: pointer; }
.insight-followup:hover, .insight-followup:focus-visible { border-color: #05669f; background: #056da8; }
:global(.insight-reader-dialog .el-dialog__headerbtn), :global(.el-dialog.insight-reader-dialog .el-dialog__headerbtn) { top: 14px; right: 14px; width: 34px; height: 34px; border: 1px solid #cbd8df; border-radius: 6px; background: #fff; color: #405563; }
:global(.insight-reader-dialog .el-dialog__headerbtn:hover), :global(.el-dialog.insight-reader-dialog .el-dialog__headerbtn:hover) { border-color: #7897a8; background: #f3f8fa; color: #174d6d; }
:global(.insight-reader-dialog .el-dialog__headerbtn:focus-visible), :global(.el-dialog.insight-reader-dialog .el-dialog__headerbtn:focus-visible) { outline: 2px solid #087ac0; outline-offset: 2px; }
:global(.insight-reader-dialog .el-dialog__headerbtn .el-dialog__close), :global(.el-dialog.insight-reader-dialog .el-dialog__headerbtn .el-dialog__close) { font-size: 15px; }
</style>
