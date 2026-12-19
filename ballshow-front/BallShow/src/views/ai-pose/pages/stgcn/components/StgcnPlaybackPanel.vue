<template>
  <section class="panel panel-playback" data-agent-key="playback-panel">
    <div class="panel-head">
      <div>
        <p class="panel-kicker">骨架回放</p>
        <div class="panel-heading">骨架序列回放</div>
      </div>
      <span class="panel-pill" :class="{ 'is-ready': playbackFrames.length }">{{ playbackFrames.length ? '可回放' : '等待结果' }}</span>
    </div>

    <div class="panel-caption">{{ playbackLabel }}</div>

    <div v-if="playbackFrames.length" class="playback-wrap">
      <div class="playback-stage">
        <SkeletonCanvas
          :image-url="canvasImageUrl"
          :keypoints="currentPlaybackFrame?.keypoints || []"
          :width="560"
          :height="380"
          :show-labels="true"
          fallback-title="ST-GCN"
        />
      </div>

      <div v-if="playbackFrames.length > 1" class="playback-slider">
        <div class="playback-slider__head">
          <span>帧定位</span>
          <strong>{{ playbackIndex + 1 }} / {{ playbackFrames.length }}</strong>
        </div>
        <input v-model.number="playbackIndexProxy" type="range" min="0" :max="playbackFrames.length - 1" step="1">
        <div class="slider-ticks">
          <span>第 1 帧</span>
          <span>第 {{ playbackFrames.length }} 帧</span>
        </div>
      </div>
    </div>

    <div v-else class="empty-shell">
      <el-empty description="识别完成后会展示骨架时间序列" />
    </div>
  </section>
</template>

<script setup>
import { computed } from 'vue'
import SkeletonCanvas from '@/views/ai-pose/components/SkeletonCanvas.vue'

const props = defineProps({
  playbackFrames: {
    type: Array,
    default: () => []
  },
  currentPlaybackFrame: {
    type: Object,
    default: null
  },
  canvasImageUrl: {
    type: String,
    default: ''
  },
  playbackIndex: {
    type: Number,
    default: 0
  },
  playbackLabel: {
    type: String,
    default: '等待识别结果'
  }
})

const emit = defineEmits(['update:playback-index'])

const playbackIndexProxy = computed({
  get: () => props.playbackIndex,
  set: (value) => emit('update:playback-index', Number(value))
})
</script>

<style scoped lang="scss">
@use './stgcn-playback-panel.scss';
</style>
