<template>
  <section class="player-section" aria-labelledby="player-section-title">
    <header class="player-heading">
      <h2 id="player-section-title">候选球员 <span v-if="players.length">{{ players.length }} 人</span></h2>
      <button v-if="selected?.previewTime != null" type="button" class="player-jump" @click="emit('preview', selected.previewTime)">
        <el-icon aria-hidden="true"><VideoPlay /></el-icon>定位到 {{ formatClipTime(selected.previewTime) }}
      </button>
    </header>

    <ul v-if="players.length" class="player-filmstrip" aria-labelledby="player-section-title">
      <li v-for="player in players" :key="player.selectionKey">
        <button type="button" class="player-take" :aria-pressed="selected?.selectionKey === player.selectionKey"
          @click="emit('select', player)">
          <span class="player-frame">
            <img v-if="frames.has(player.previewTime)" :src="frames.get(player.previewTime)" alt="" />
            <span v-else class="player-frame-placeholder">{{ frameStatus(player) }}</span>
            <span v-if="player.previewTime !== null" class="player-time">{{ formatClipTime(player.previewTime) }}</span>
          </span>
          <span class="player-caption">
            <strong>{{ player.playerName }}</strong>
            <el-icon v-if="selected?.selectionKey === player.selectionKey" aria-hidden="true"><Check /></el-icon>
          </span>
          <small class="player-records">{{ player.appearances }} 条识别记录</small>
        </button>
      </li>
    </ul>
    <p v-else class="player-empty" role="status">{{ emptyMessage }}</p>
  </section>
</template>

<script setup>
import { computed } from 'vue'
import { Check, VideoPlay } from '@element-plus/icons-vue'
import { formatClipTime } from '../utils/highlight-review'
import { useVideoThumbnails } from '../composables/useVideoThumbnails'

const props = defineProps({ state: { type: Object, required: true } })
const emit = defineEmits(['select', 'preview'])
const players = computed(() => props.state.detectedPlayers)
const selected = computed(() => props.state.selectedPlayer)
const emptyMessage = computed(() => {
  if (props.state.detectStatus === 'done') return '未找到候选球员，可以调整采样或更换原片后重试。'
  if (props.state.detectStatus === 'polling') return '正在识别，完成后会在这里列出球员和对应的原片截图。'
  return '识别完成后，可在这里看片选人。'
})
const { frames, loadingFrames } = useVideoThumbnails(
  () => props.state.previewFile,
  () => players.value.map(player => player.previewTime)
)

function frameStatus(player) {
  if (player.previewTime === null) return '无识别时间'
  return loadingFrames.value ? '读取原片…' : '未能提取截图'
}
</script>

<style scoped lang="scss" src="./styles/step-select-player.scss"></style>
