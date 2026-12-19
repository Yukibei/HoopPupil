<template>
  <div class="assistant-workspace">
    <div class="workspace-tabs" role="tablist" aria-label="助手工作区">
      <button v-for="item in tabs" :id="`workspace-tab-${item.key}`" :key="item.key" type="button" role="tab" :aria-selected="tab === item.key" :aria-controls="`workspace-panel-${item.key}`" @click="tab = item.key">{{ item.label }}</button>
    </div>
    <div :id="`workspace-panel-${tab}`" role="tabpanel" :aria-labelledby="`workspace-tab-${tab}`">
      <section v-if="tab === 'skills'" class="assistant-workspace-section">
        <div class="workspace-section-heading"><strong>可用业务技能</strong><button type="button" aria-label="刷新技能目录" title="刷新" @click="refresh"><el-icon><Refresh /></el-icon></button></div>
        <p v-if="error" class="workspace-error" role="alert">{{ error }}</p>
        <div v-if="skills.length" class="assistant-skill-list">
          <button v-for="skill in skills" :key="skill.name" type="button" class="assistant-skill-item" @click="openSkill(skill)">
            <span>{{ skill.label }}</span><el-icon><ArrowRight /></el-icon>
          </button>
        </div>
        <p v-if="!skills.length && !error" class="workspace-note">暂无可用技能</p>
        <el-dialog v-model="skillDetailOpen" :title="selectedSkill?.label || '技能详情'" width="min(520px, 92vw)" append-to-body>
          <p class="assistant-skill-detail">{{ selectedSkill?.description }}</p>
        </el-dialog>
        <div class="assistant-workspace-actions">
          <button type="button" class="workspace-start" @click="$emit('request-player-search')">用图片查找球员</button>
          <RouterLink class="workspace-route-link" :to="{ path: '/reid/smart-search', query: { mode: 'image' } }">打开图片智能检索<el-icon><ArrowRight /></el-icon></RouterLink>
          <RouterLink class="workspace-route-link" :to="{ path: '/reid/smart-search', query: { mode: 'video' } }">打开视频智能检索<el-icon><ArrowRight /></el-icon></RouterLink>
          <button type="button" class="workspace-route-link workspace-prompt-link" @click="$emit('prompt', '我想生成一份球员数据解读，请先询问我要分析哪位球员，再查询可用赛季。')">开始球员数据解读<el-icon><ArrowRight /></el-icon></button>
        </div>
      </section>
      <AssistantMemoryPanel v-else />
    </div>
    <PlayerInsightPanel v-if="reportId" :report-id="reportId" @prompt="$emit('prompt', $event)" @close="$emit('close')" />
  </div>
</template>
<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { ArrowRight, Refresh } from '@element-plus/icons-vue'
import AssistantMemoryPanel from './AssistantMemoryPanel.vue'
import PlayerInsightPanel from './PlayerInsightPanel.vue'
import { loadSkills } from './assistantWorkspace'
import type { AssistantSkill } from './types'
defineProps<{ reportId?: number }>()
const emit = defineEmits<{ prompt: [content: string]; close: []; 'request-player-search': [] }>()
const tab = ref('skills')
const tabs = [{ key: 'skills', label: '技能' }, { key: 'memory', label: '记忆' }]
const skills = ref<AssistantSkill[]>([])
const selectedSkill = ref<AssistantSkill | null>(null)
const skillDetailOpen = ref(false)
const error = ref('')
function openSkill(skill: AssistantSkill) {
  const skillName = `${skill.name} ${skill.label}`
  if (/(search[_ -]?players?|query[_ -]?players?|player[_ -]?(query|search)|球员.{0,6}(查询|检索|搜索|查找)|(查询|检索|搜索|查找).{0,6}球员)/i.test(skillName)) {
    emit('request-player-search')
    return
  }
  selectedSkill.value = skill
  skillDetailOpen.value = true
}
async function refresh() {
  error.value = ''
  try { skills.value = (await loadSkills()).data || [] }
  catch { error.value = '技能目录读取失败，请检查助手权限与服务配置。' }
}
onMounted(refresh)
</script>
<style src="./workspace.scss" lang="scss" />
