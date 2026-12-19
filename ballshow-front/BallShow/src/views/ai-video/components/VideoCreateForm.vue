<template>
  <el-card class="player-create" shadow="never">
    <template #header>
      <h2 class="video-card-title"><el-icon><User /></el-icon>球员视频生成</h2>
    </template>

    <form class="video-composer" @submit.prevent="handleSubmit">
      <div class="video-fields">
        <div class="video-field">
          <label for="player-video-select">选择球员</label>
          <el-select id="player-video-select" v-model="playerId" filterable remote clearable placeholder="搜索球员姓名"
            :remote-method="searchPlayers" :loading="searching" :disabled="submitting" no-data-text="输入姓名搜索球员"
            no-match-text="未找到球员" aria-label="按姓名搜索球员" @change="selectPlayer">
            <el-option v-for="player in playerOptions" :key="player.playerId" :label="player.playerName" :value="player.playerId" />
          </el-select>
        </div>
        <p v-if="searchError" class="video-error" role="alert">{{ searchError }}</p>
        <div v-if="selectedPlayer?.avatarUrl && avatarStatus !== 'error'" :key="selectedPlayer.playerId" class="video-reference">
          <img :src="resolveVideoMedia(selectedPlayer.avatarUrl)" alt="" @load="avatarStatus = 'ready'" @error="avatarStatus = 'error'" />
          <div>
            <strong>{{ selectedPlayer.playerName }}</strong>
            <p class="video-hint">{{ avatarStatus === 'loading' ? '正在读取档案照…' : '使用球员档案照' }}</p>
          </div>
        </div>
        <VideoReferenceImage v-else-if="selectedPlayer" :key="selectedPlayer.playerId" v-model="reference"
          :label="avatarStatus === 'error' ? '档案照读取失败，请上传参考照片' : '该球员暂无档案照，请上传参考照片'" :disabled="submitting" />
      </div>

      <VideoScenePicker v-model="sceneId" :scenes="playerScenes" label="选择镜头" name="player-scene" :disabled="submitting" />

      <section class="shot-plan" aria-labelledby="player-shot-plan-title">
        <header class="shot-plan-heading">
          <div>
            <h3 id="player-shot-plan-title">镜头安排</h3>
            <p>{{ scene.camera }}</p>
          </div>
          <span>{{ playerShotDuration }} 秒</span>
        </header>
        <ol class="shot-timeline">
          <li v-for="beat in timeline" :key="beat.time">
            <span class="shot-time">{{ beat.time }}</span>
            <span>{{ beat.action }}</span>
          </li>
        </ol>
        <details class="video-shot-notes">
          <summary><el-icon><Plus /></el-icon><span>镜头补充</span><small>{{ notes.trim() ? '已填写' : '选填' }}</small></summary>
          <label class="video-field">
            <span>场地、光线或球衣要求</span>
            <textarea v-model="notes" :disabled="submitting" maxlength="240" rows="3" :placeholder="scene.noteExample" />
          </label>
        </details>
      </section>

      <div class="video-submit-row">
        <button type="submit" class="video-button video-button--primary" :disabled="submitting || Boolean(submissionHint)"
          data-agent-key="generate-btn">
          <el-icon><VideoPlay /></el-icon>{{ submitting ? '正在提交…' : '生成球员短片' }}
        </button>
        <p v-if="submissionHint" class="video-hint" role="status">{{ submissionHint }}</p>
        <p v-if="message" class="video-error" role="alert">{{ message }}</p>
      </div>
    </form>
  </el-card>
</template>

<script setup>
import { computed, reactive, ref } from 'vue'
import { Plus, User, VideoPlay } from '@element-plus/icons-vue'
import { createAiVideo } from '@/api/ai/video'
import { listPlayer } from '@/api/basketball/player/player'
import VideoScenePicker from './VideoScenePicker.vue'
import VideoReferenceImage from './VideoReferenceImage.vue'
import { playerPromptRules, playerScenes, playerShotDuration, playerShotPhases } from '../scene-presets'
import { resolveVideoMedia, uploadVideoReference } from '../video-media'

const emit = defineEmits(['created'])
const selectedPlayer = ref(null)
const playerId = ref(null)
const searchResults = ref([])
const searching = ref(false)
const searchError = ref('')
const avatarStatus = ref('idle')
const reference = ref(null)
const sceneId = ref(playerScenes[0].id)
const scene = computed(() => playerScenes.find(item => item.id === sceneId.value))
const timeline = computed(() => scene.value.beats.map((action, index) => ({ time: `${playerShotPhases[index]} 秒`, action })))
const notesByScene = reactive(new Map())
const notes = computed({
  get: () => notesByScene.get(sceneId.value) || '',
  set: value => notesByScene.set(sceneId.value, value)
})
const submitting = ref(false)
const message = ref('')
let searchVersion = 0

const submissionHint = computed(() => {
  if (!selectedPlayer.value) return '请先选择球员。'
  if (avatarStatus.value === 'loading') return '正在读取球员照片。'
  if (avatarStatus.value !== 'ready' && !reference.value) return '请选择一张球员参考照片。'
  return ''
})

const playerOptions = computed(() => {
  const player = selectedPlayer.value
  if (!player || searchResults.value.some(item => item.playerId === player.playerId)) return searchResults.value
  return [player, ...searchResults.value]
})

async function searchPlayers(query) {
  const name = query.trim()
  const version = ++searchVersion
  searchError.value = ''
  searchResults.value = []
  searching.value = Boolean(name)
  if (!name) return
  try {
    const response = await listPlayer({ playerName: name, pageNum: 1, pageSize: 12 })
    if (version === searchVersion) searchResults.value = response.rows || []
  } catch {
    if (version === searchVersion) searchError.value = '球员搜索失败，请重新输入姓名。'
  } finally {
    if (version === searchVersion) searching.value = false
  }
}

function selectPlayer(id) {
  selectedPlayer.value = playerOptions.value.find(item => item.playerId === id) || null
  reference.value = null
  avatarStatus.value = selectedPlayer.value?.avatarUrl ? 'loading' : 'idle'
  message.value = ''
}

async function handleSubmit() {
  if (submitting.value || submissionHint.value) return
  const player = selectedPlayer.value
  const shot = scene.value
  const extra = notes.value.trim()
  const prompt = [
    `${shot.title}，${playerShotDuration} 秒。机位：${shot.camera}。`,
    ...timeline.value.map(beat => `${beat.time}：${beat.action}`),
    extra && `镜头补充：${extra}`,
    playerPromptRules
  ].filter(Boolean).join('\n')
  submitting.value = true
  message.value = ''
  try {
    const referenceUrl = reference.value ? await uploadVideoReference(reference.value) : ''
    const response = await createAiVideo({
      playerId: player.playerId,
      videoType: 'custom',
      title: `${player.playerName} · ${shot.title}`,
      prompt,
      style: shot.style,
      duration: playerShotDuration,
      sourceImgIds: referenceUrl ? JSON.stringify([referenceUrl]) : undefined
    })
    emit('created', response.data)
  } catch (error) {
    message.value = error?.message || '提交失败，请重试。'
  } finally {
    submitting.value = false
  }
}

defineExpose({ handleSubmit })
</script>

<style scoped lang="scss" src="../styles/player-video.scss"></style>
