<template>
  <main ref="pageRootRef" class="pipeline-page" data-agent-key="pipeline-root">
    <header class="pipeline-masthead">
      <div class="pipeline-header">
        <h1>高光剪辑</h1>
        <p>从比赛原片挑选球员，核对进球后导出集锦。</p>
      </div>
      <div class="pipeline-flow" data-agent-key="step-bar">
        <PipelineStepBar :steps="steps" :current="state.currentStep" :max-reached="state.maxReachedStep"
          :busy="highlightBusy" @go="goToStep" />
      </div>
    </header>

    <section ref="stageRef" class="pipeline-stage" :class="{ 'pipeline-stage--workbench': state.currentStep < 3 }"
      :aria-label="currentStepLabel" tabindex="-1" data-agent-key="step-content">
      <StepUpload v-if="state.currentStep === 0" ref="uploadRef" :state="state" @change-source="setSource"
        @uploaded="setVideoTask" @retry-preview="retryPreview">
        <template #status>
          <StepDetecting :key="state.videoTaskId ?? 'idle'" :state="state" />
        </template>
        <template #candidates>
          <StepSelectPlayer :state="state" @select="selectPlayer" @preview="uploadRef?.showMoment($event)" />
        </template>
        <template #continue>
          <button v-if="canGoNext" type="button" class="pipeline-button pipeline-button--primary"
            data-agent-key="next-step" @click="goNext">
            审核片段<el-icon><ArrowRight /></el-icon>
          </button>
        </template>
      </StepUpload>
      <StepHighlight v-else-if="state.currentStep === 1" :state="state" @retry-preview="retryPreview" />
      <StepReview v-else-if="state.currentStep === 2" :state="state" @generate-heatmap="generateHeatmap" />
      <StepReport v-else :state="state" @restart="resetAll" />
    </section>

    <footer v-if="state.currentStep > 0 && (canGoPrev || canGoNext)" class="pipeline-footer">
      <button v-if="canGoPrev" type="button" class="pipeline-button" data-agent-key="prev-step" @click="goPrev">
        <el-icon><ArrowLeft /></el-icon>{{ state.currentStep === 1 ? '返回素材与球员' : '上一步' }}
      </button>
      <button v-if="canGoNext" type="button"
        class="pipeline-button pipeline-button--primary" data-agent-key="next-step" @click="goNext">
        {{ nextLabel }}<el-icon><ArrowRight /></el-icon>
      </button>
    </footer>
  </main>
</template>

<script setup name="PipelineHighlight">
import { computed, ref, watch } from 'vue'
import { ArrowLeft, ArrowRight } from '@element-plus/icons-vue'
import { usePageAgent } from '@/components/ai-agent/manifest/usePageAgent.js'
import pipelineManifest from '@/components/ai-agent/manifests/pipelineManifest.js'
import PipelineStepBar from './components/PipelineStepBar.vue'
import StepUpload from './components/StepUpload.vue'
import StepDetecting from './components/StepDetecting.vue'
import StepSelectPlayer from './components/StepSelectPlayer.vue'
import StepHighlight from './components/StepHighlight.vue'
import StepReview from './components/StepReview.vue'
import StepReport from './components/StepReport.vue'
import { usePipelineState } from './composables/usePipelineState'
import { useSourcePreview } from './composables/useSourcePreview'
import { useReviewHeatmap } from './composables/useReviewHeatmap'

const { state, steps, canGoNext, canGoPrev, goNext, goPrev, goToStep,
  highlightBusy, resetAll, selectPlayer, setSource, setVideoTask } = usePipelineState()
const { retryPreview } = useSourcePreview(state)
const { generateHeatmap } = useReviewHeatmap(state)
const currentStepLabel = computed(() => steps[state.currentStep].label)
const nextLabels = { 1: '成片复盘', 2: '查看报告' }
const nextLabel = computed(() => nextLabels[state.currentStep] || '下一步')
const pageRootRef = ref(null)
const stageRef = ref(null)
const uploadRef = ref(null)

watch(() => state.currentStep, () => {
  stageRef.value?.focus({ preventScroll: true })
  pageRootRef.value?.scrollIntoView({ block: 'start' })
}, { flush: 'post' })

usePageAgent(pipelineManifest, {
  rootRef: pageRootRef,
  getResultSummary: () => ({
    currentStep: state.currentStep,
    stepLabel: currentStepLabel.value,
    playerName: state.selectedPlayer?.playerName || '',
    highlightReady: Boolean(state.highlightVideoUrl)
  }),
  onTriggerButton: (key) => {
    if (key === 'next-step' && canGoNext.value) goNext()
    if (key === 'prev-step' && canGoPrev.value) goPrev()
  }
})
</script>

<style scoped lang="scss" src="./styles/pipeline-highlight.scss"></style>
