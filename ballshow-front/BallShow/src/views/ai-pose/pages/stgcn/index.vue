<template>
  <div ref="pageRootRef" class="feature-page stgcn-page analysis-theme-page" data-agent-key="shooting-lab-root">
    <div class="feature-page-header stgcn-header">
      <div class="stgcn-header__copy">
        <ReidAnimatedTitle
          text="ST-GCN 动作识别"
          tag="h1"
          size="2.5rem"
          tracking="0.04em"
          color="#0f172a"
          shine-color="rgba(255, 255, 255, 0.98)"
        />
        <p class="stgcn-header__desc">上传单图或短视频，快速查看动作识别标签、Top-N 置信度与骨架序列回放，适合动作分类主链路演示。</p>
      </div>
    </div>

    <AnalysisWorkflowIntro page="stgcn" />

    <el-card shadow="never" class="stgcn-card">
      <div v-if="analyzing" class="stgcn-progress">
        <div class="stgcn-progress__copy">
          <span class="stgcn-progress__eyebrow">识别处理中</span>
          <strong>{{ analysisStatusText }}</strong>
        </div>
        <div class="stgcn-progress__bar"><span></span></div>
        <div class="stgcn-progress__meta">
          <span>{{ uploadMode === 'video' ? '视频时序骨架' : '单图动作标签' }}</span>
          <span>结果会直接写回当前页面</span>
        </div>
      </div>

      <div class="stgcn-toolbar">
        <div class="glass-radio-group">
          <input id="stgcn-image" v-model="uploadMode" type="radio" name="stgcn-mode" value="image">
          <label for="stgcn-image">单图识别</label>
          <input id="stgcn-video" v-model="uploadMode" type="radio" name="stgcn-mode" value="video">
          <label for="stgcn-video">视频识别</label>
          <div class="glass-glider" :class="{ 'is-video': uploadMode === 'video' }"></div>
        </div>

        <div class="toolbar-side">
          <span class="toolbar-side__label">输出数量</span>
          <el-select popper-class="analysis-select-popper" v-model="topNCount" size="small" class="topn-select">
            <el-option v-for="item in topNOptions" :key="item" :label="`Top ${item}`" :value="item" />
          </el-select>
        </div>
      </div>

      <div class="stgcn-grid">
        <StgcnUploadPanel
          :upload-mode="uploadMode"
          :file-list="fileList"
          :preview-url="previewUrl"
          :analyzing="analyzing"
          :can-analyze="Boolean(selectedFile)"
          @file-change="handleFileChange"
          @exceed="handleExceed"
          @analyze="handleAnalyze"
          @clear="handleClear"
        />

        <div class="stgcn-results-grid">
          <StgcnResultPanel
            :result="result"
            :action-label="actionLabel"
            :action-type="actionType"
            :primary-confidence-text="primaryConfidenceText"
            :result-warning-tag="resultWarningTag"
            :result-warning="resultWarning"
            :top-n-count="topNCount"
            :top-predictions="topPredictions"
            :meta-cards="metaCards"
          />

          <StgcnPlaybackPanel
            :playback-frames="playbackFrames"
            :current-playback-frame="currentPlaybackFrame"
            :canvas-image-url="canvasImageUrl"
            :playback-index="playbackIndex"
            :playback-label="playbackLabel"
            @update:playback-index="playbackIndex = $event"
          />
        </div>
      </div>
    </el-card>
  </div>
</template>

<script setup name="PoseStgcn">
import AnalysisWorkflowIntro from '@/workspace/analysis/AnalysisWorkflowIntro.vue'
import { computed, getCurrentInstance, onBeforeUnmount, onMounted, ref } from 'vue'
import { createShootingLabPageContext } from '@/components/ai-agent/page-contexts/shootingLabPageContext'
import { registerAgentPageContext, unregisterAgentPageContext } from '@/components/ai-agent/support/agentPageContextRegistry'
import ReidAnimatedTitle from '@/views/reid/components/ReidAnimatedTitle.vue'
import StgcnPlaybackPanel from './components/StgcnPlaybackPanel.vue'
import StgcnResultPanel from './components/StgcnResultPanel.vue'
import StgcnUploadPanel from './components/StgcnUploadPanel.vue'
import { useStgcnPage } from './useStgcnPage'

const { proxy } = getCurrentInstance()

const pageRootRef = ref(null)

const {
  uploadMode,
  selectedFile,
  fileList,
  previewUrl,
  result,
  analyzing,
  topNCount,
  topNOptions,
  playbackIndex,
  playbackFrames,
  currentPlaybackFrame,
  canvasImageUrl,
  actionLabel,
  actionType,
  primaryConfidenceText,
  resultWarningTag,
  resultWarning,
  topPredictions,
  metaCards,
  playbackLabel,
  handleFileChange,
  handleExceed,
  handleClear,
  handleAnalyze
} = useStgcnPage(proxy?.$modal)

const pageContext = createShootingLabPageContext({
  rootRef: pageRootRef,
  uploadMode,
  selectedFile,
  fileList,
  previewUrl,
  result,
  analyzing,
  actionLabel,
  actionType,
  primaryConfidenceText,
  topPredictions,
  handleAnalyze,
  handleClear
})

const analysisStatusText = computed(() => (
  uploadMode.value === 'video'
    ? '正在解析视频动作与时序骨架'
    : '正在解析图像动作与姿态标签'
))

onMounted(() => {
  registerAgentPageContext('shooting-lab', pageContext)
})

onBeforeUnmount(() => {
  unregisterAgentPageContext('shooting-lab')
})
</script>

<style scoped lang="scss">
@use './stgcn-page.scss';
</style>
