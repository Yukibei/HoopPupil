<template>
  <section class="assistant-workspace-section">
    <div class="workspace-section-heading">
      <strong>我的长期记忆 <span class="memory-count">{{ memories.length }}/30</span></strong>
      <div class="memory-toolbar">
        <button type="button" aria-label="刷新记忆" title="刷新" :disabled="loading" @click="refresh"><el-icon><Refresh /></el-icon></button>
        <button type="button" aria-label="新增记忆" title="新增记忆" :disabled="memories.length >= 30" @click="edit()"><el-icon><Plus /></el-icon></button>
      </div>
    </div>
    <p class="workspace-note">仅保存你明确要求记住的偏好；每轮对话会作为参考上下文，可随时修改或删除。</p>
    <p v-if="error" class="workspace-error" role="alert">{{ error }}</p>
    <p v-if="loading" class="workspace-note">正在读取记忆…</p>
    <form v-if="draft" class="memory-editor" @submit.prevent="save">
      <label>标题<input v-model="draft.title" maxlength="40" required placeholder="例如：解读偏好"></label>
      <label>内容<textarea v-model="draft.content" maxlength="400" required rows="4" placeholder="希望助手记住什么？" /></label>
      <div class="workspace-actions"><button :disabled="saving" type="submit">{{ saving ? '保存中…' : '保存记忆' }}</button><button type="button" @click="draft = null">取消</button></div>
    </form>
    <details v-for="memory in memories" :key="memory.memoryId" class="workspace-list-item memory-item">
      <summary>
        <strong>{{ memory.title }}</strong>
        <time v-if="memory.updateTime">{{ formatUpdateTime(memory.updateTime) }}</time>
      </summary>
      <p class="memory-full-content">{{ memory.content }}</p>
      <div class="memory-actions">
        <button type="button" aria-label="编辑记忆" title="编辑" @click="edit(memory)"><el-icon><Edit /></el-icon></button>
        <button type="button" aria-label="删除记忆" title="删除" :disabled="saving" @click="forget(memory)"><el-icon><Delete /></el-icon></button>
      </div>
    </details>
    <p v-if="!loading && !memories.length" class="workspace-note">还没有保存的记忆。你也可以在对话中说“记住：我更关注防守数据”。</p>
  </section>
</template>
<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { Delete, Edit, Plus, Refresh } from '@element-plus/icons-vue'
import { deleteMemory, loadMemories, saveMemory } from './assistantWorkspace'
import type { AssistantMemory } from './types'
const memories = ref<AssistantMemory[]>([])
const draft = ref<AssistantMemory | null>(null)
const loading = ref(false)
const saving = ref(false)
const error = ref('')
function edit(memory?: AssistantMemory) { draft.value = memory ? { ...memory } : { title: '', content: '' } }
function formatUpdateTime(value: string) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString('zh-CN')
}
async function refresh() {
  loading.value = true
  error.value = ''
  try { memories.value = (await loadMemories()).data || [] }
  catch { error.value = '记忆读取失败，请检查权限或数据库迁移状态。' }
  finally { loading.value = false }
}
async function save() {
  if (!draft.value || saving.value) return
  saving.value = true
  try { await saveMemory(draft.value); draft.value = null; await refresh() }
  catch { error.value = '保存失败，请检查标题和内容后重试。' }
  finally { saving.value = false }
}
async function forget(memory: AssistantMemory) {
  if (!memory.memoryId || !window.confirm(`删除记忆“${memory.title}”？`)) return
  saving.value = true
  try { await deleteMemory(memory.memoryId); await refresh() }
  catch { error.value = '删除失败，请稍后重试。' }
  finally { saving.value = false }
}
onMounted(refresh)
</script>
