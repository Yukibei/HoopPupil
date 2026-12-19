<template>
  <div class="step-report">
    <header class="report-heading">
      <div>
        <h2>集锦报告</h2>
        <p>{{ playerName }} · {{ state.uploadFileName }}</p>
      </div>
      <span class="report-ready">已导出</span>
    </header>

    <div class="report-grid">
      <section class="report-monitor" aria-label="成片预览">
        <video :src="videoUrl" controls playsinline preload="metadata" aria-label="报告中的进球集锦"
          @error="videoError = true" @loadedmetadata="videoError = false" />
        <p v-if="videoError" role="alert" class="report-error">成片暂时无法播放。</p>
      </section>
      <div class="report-details">
        <dl class="report-metrics">
          <div><dt>已选片段</dt><dd>{{ clipCount }} <span>段</span></dd></div>
          <div><dt>成片时长</dt><dd>{{ durationLabel }}</dd></div>
        </dl>
        <section v-if="heatmap.status !== 'idle'" class="report-heatmap" aria-labelledby="report-heatmap-title">
          <h3 id="report-heatmap-title">单帧识别热区</h3>
          <p v-if="heatmap.status === 'loading'" role="status">热区正在后台生成，可以直接分享成片。</p>
          <p v-else-if="heatmap.status === 'error'" role="status">生成失败，可返回成片复盘重试。</p>
          <template v-else>
            <p>原片 {{ formatClipTime(heatmap.timestamp) }}</p>
            <div class="report-scroll" role="region" aria-labelledby="report-heatmap-title" tabindex="0">
              <PipelineHeatmap :image="heatmap.image" />
            </div>
          </template>
        </section>
      </div>
    </div>

    <div class="report-actions">
      <el-button type="primary" :icon="Share" @click="handleShare">分享到社区</el-button>
      <el-button :icon="RefreshRight" @click="emit('restart')">重新开始</el-button>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { Share, RefreshRight } from '@element-plus/icons-vue'
import { saveCommunityShareDraft } from '@/utils/communityShareDraft'
import PipelineHeatmap from './PipelineHeatmap.vue'
import { formatPipelineDuration } from '../utils/highlight-summary'
import { formatClipTime, resolveHighlightVideoUrl } from '../utils/highlight-review'
import { buildPipelineCommunityShareDraft } from '../utils/report-share'

const props = defineProps({ state: { type: Object, required: true } })
const emit = defineEmits(['restart'])
const router = useRouter()
const playerName = computed(() => props.state.selectedPlayer?.playerName || '选定球员')
const clipCount = computed(() => props.state.reviewedClips.length)
const durationLabel = computed(() => props.state.highlightDurationSec > 0
  ? formatPipelineDuration(props.state.highlightDurationSec)
  : '未取得')
const videoUrl = computed(() => resolveHighlightVideoUrl(props.state.highlightVideoUrl))
const heatmap = computed(() => props.state.heatmap)
const videoError = ref(false)

function handleShare() {
  const draft = buildPipelineCommunityShareDraft({
    playerName: playerName.value,
    clipCount: clipCount.value,
    durationLabel: props.state.highlightDurationSec > 0 ? durationLabel.value : '',
    videoUrl: videoUrl.value
  })
  const draftId = saveCommunityShareDraft(draft)
  const [{ url: shareVideo, fileName: shareVideoName }] = draft.attachments
  router.push({
    path: '/community/post/edit',
    query: { ...(draftId ? { shareDraft: draftId } : { prefill: draft.content }), shareVideo, shareVideoName }
  })
}
</script>

<style scoped lang="scss" src="./styles/step-report.scss"></style>
