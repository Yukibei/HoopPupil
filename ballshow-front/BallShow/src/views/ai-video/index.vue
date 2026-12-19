<template>
  <main ref="pageRootRef" class="ai-video-page" data-agent-key="ai-video-root">
    <header class="video-masthead">
      <div>
        <h1>AI 视频</h1>
        <p>用文字、照片或球员档案制作篮球短片。</p>
      </div>
      <router-link to="/pipeline/highlight" class="video-button video-match-link">
        <el-icon><Scissor /></el-icon>剪辑比赛原片<el-icon><ArrowRight /></el-icon>
      </router-link>
    </header>

    <div class="mode-tabs-container" data-agent-key="tab-bar">
      <div class="tab-button-group" role="group" aria-label="视频类型">
        <button v-for="mode in modes" :key="mode.id" type="button" class="tab-button"
          :aria-pressed="activeTab === mode.id" @click="activeTab = mode.id">
          <el-icon><component :is="mode.icon" /></el-icon>{{ mode.name }}
        </button>
      </div>
    </div>

    <div class="feature-content">
      <section class="create-panel" aria-label="新建视频">
        <KeepAlive>
          <AiCreativeForm v-if="activeTab === 'creative'" ref="composer" data-agent-key="creative-form" @created="onCreativeTaskCreated" />
          <VideoCreateForm v-else ref="composer" data-agent-key="player-form" @created="onTaskCreated" />
        </KeepAlive>
      </section>
      <aside class="task-panel" aria-label="视频预览与任务">
        <VideoTaskList ref="taskList" />
      </aside>
    </div>
  </main>
</template>

<script setup name="AiVideo">
import { nextTick, ref } from 'vue'
import { ArrowRight, MagicStick, Scissor, User } from '@element-plus/icons-vue'
import { createCreativeVideo } from '@/api/ai/video'
import { ElMessage } from '@/utils/element-message'
import { usePageAgent } from '@/components/ai-agent/manifest/usePageAgent.js'
import aiVideoManifest from '@/components/ai-agent/manifests/aiVideoManifest.js'
import AiCreativeForm from './components/AiCreativeForm.vue'
import VideoCreateForm from './components/VideoCreateForm.vue'
import VideoTaskList from './components/VideoTaskList.vue'

const modes = [
  { id: 'creative', name: 'AI 创意视频', icon: MagicStick },
  { id: 'player', name: '球员视频生成', icon: User }
]
const activeTab = ref('creative')
const pageRootRef = ref(null)
const composer = ref(null)
const taskList = ref(null)

function onTaskCreated(taskId) {
  return taskList.value?.taskCreated(taskId)
}

async function onCreativeTaskCreated(payload, done) {
  let response
  try {
    response = await createCreativeVideo(payload)
  } catch {
    done(false)
    return
  }
  done(true)
  ElMessage.success('创意视频任务创建成功')
  await onTaskCreated(response.data)
}

usePageAgent(aiVideoManifest, {
  rootRef: pageRootRef,
  getResultSummary: () => ({ activeTab: activeTab.value, ...taskList.value?.getSummary() }),
  async onSetField(key, value) {
    if (key === 'activeTab' && modes.some(mode => mode.id === value)) {
      activeTab.value = value
      await nextTick()
    }
    if (key === 'prompt' && activeTab.value === 'creative' && composer.value) composer.value.form.prompt = value
  },
  onTriggerButton(key) {
    if (key !== 'generate-btn') return
    return composer.value?.handleSubmit()
  }
})
</script>

<style scoped lang="scss" src="./styles/video-page.scss"></style>
