<template>
  <div ref="pageRootRef" data-agent-key="reid-compare-root" class="compare-panel" :class="{ 'compare-panel--dark': props.isDark }">
    <section class="compare-hero bs-card">
      <div class="compare-copy">
        <span class="compare-eyebrow">可解释对照</span>
        <h3 class="compare-title">双图热区对比</h3>
        <p class="compare-desc">它的作用是把模型关注区域可视化，让你看清它为什么判断更像或不像同一名球员，不是直接替你做最终裁决。</p>
      </div>
      <div class="compare-actions">
        <el-button class="compare-start-btn" type="primary" round size="large" :loading="loading" :disabled="!canCompare" data-agent-key="compare-btn" @click="runCompare">
          {{ loading ? '对比中' : '开始对比' }}
        </el-button>
        <el-button
          class="compare-clear-btn"
          circle
          plain
          :disabled="loading"
          aria-label="清空当前对比"
          title="清空当前对比"
          @click="resetAll"
        >
          <el-icon><Delete /></el-icon>
        </el-button>
      </div>
    </section>

    <section v-if="statusBanner" class="status-banner" :class="`is-${statusBanner.tone}`">
      <strong>{{ statusBanner.title }}</strong>
      <span>{{ statusBanner.desc }}</span>
    </section>

    <section class="compare-grid">
      <article v-for="panel in visualPanels" :key="panel.key" class="visual-card bs-card" :data-agent-key="panel.key === 'left' ? 'upload-left' : 'upload-right'">
        <div class="visual-head">
          <div class="visual-copy">
            <div class="visual-title-row">
              <h4 class="visual-title" :class="{ 'is-placeholder': !panel.fileName }">{{ panel.fileName || '待上传样本' }}</h4>
              <StageFlipLabel :text="panel.shortLabel" />
            </div>
            <p class="visual-meta">{{ panel.fileName ? '可随时替换样本重新对比' : '支持 JPG / PNG 图片' }}</p>
          </div>
        </div>

        <div class="picker-row">
          <button type="button" class="picker-upload-btn" :disabled="loading" @click="openPicker(panel.key)">
            <svg
              aria-hidden="true"
              stroke="currentColor"
              stroke-width="2"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M13.5 3H12H8C6.34315 3 5 4.34315 5 6V18C5 19.6569 6.34315 21 8 21H11M13.5 3L19 8.625M13.5 3V7.625C13.5 8.17728 13.9477 8.625 14.5 8.625H19M19 8.625V11.8125"
                stroke-linejoin="round"
                stroke-linecap="round"
              />
              <path
                d="M17 15V18M17 21V18M17 18H14M17 18H20"
                stroke-linejoin="round"
                stroke-linecap="round"
              />
            </svg>
            <span>{{ panel.fileName ? '重新上传' : '上传图片' }}</span>
          </button>
          <el-button
            class="picker-remove-btn"
            circle
            plain
            :disabled="loading || !panel.fileName"
            :aria-label="`移除${panel.shortLabel}`"
            title="移除当前样本"
            @click="clearPanel(panel.key)"
          >
            <el-icon><Delete /></el-icon>
          </el-button>
          <input
            :ref="(el) => setPickerRef(panel.key, el)"
            class="picker-input"
            type="file"
            accept="image/jpeg,image/jpg,image/png"
            @change="handleFileChange(panel.key, $event)"
          >
        </div>

        <div class="stage-grid">
          <div class="stage-tile">
            <span class="stage-label">原图</span>
            <el-image v-if="panel.previewUrl" :src="panel.previewUrl" fit="contain" class="stage-image" preview-teleported />
            <el-empty v-else :image-size="72" description="等待上传" />
          </div>

          <div class="stage-tile">
            <span class="stage-label">热区</span>
            <div v-if="panel.heatmapStatus === 'loading'" class="stage-placeholder is-loading">
              <strong>热区生成中</strong>
              <span>正在准备当前样本的 explain 热区</span>
            </div>
            <div v-else-if="panel.heatmapStatus === 'error'" class="stage-placeholder is-error">
              <strong>热区加载失败</strong>
              <span>{{ panel.heatmapError }}</span>
              <el-button text @click="retryHeatmap(panel.key)">重试</el-button>
            </div>
            <el-image
              v-else-if="panel.heatmapUrl"
              :src="panel.heatmapUrl"
              fit="contain"
              class="stage-image"
              preview-teleported
              @error="handleHeatmapRenderError(panel.key)"
            />
            <el-empty v-else :image-size="72" :description="panel.emptyText" />
          </div>
        </div>

        <div class="attention-stack">
          <div v-for="item in panel.topRegions" :key="item.label" class="attention-row">
            <div class="attention-meta">
              <span>{{ item.label }}</span>
              <strong>{{ item.scoreText }}</strong>
            </div>
            <div class="attention-track">
              <span class="attention-fill" :style="{ width: item.scoreText }"></span>
            </div>
          </div>
          <span v-if="!panel.topRegions.length" class="attention-empty">对比后展示重点关注区域</span>
        </div>
      </article>
    </section>

    <section class="result-board bs-card" :class="summaryCardClass" data-agent-key="result-area">
      <div class="summary-head">
        <div>
          <span class="summary-eyebrow">结果解读</span>
          <h4 class="summary-title">{{ summaryHeadline }}</h4>
        </div>
        <span class="summary-status">{{ summaryStatusLabel }}</span>
      </div>

      <p class="summary-text">{{ summaryDescription }}</p>
      <p v-if="resultState.diff.focusShift" class="summary-focus">{{ resultState.diff.focusShift }}</p>

      <div class="metric-grid">
        <div v-for="item in resultState.metrics" :key="item.label" class="metric-card" :class="`tone-${item.tone}`">
          <span class="metric-label">{{ item.label }}</span>
          <strong class="metric-value">{{ item.value }}</strong>
          <span class="metric-helper">{{ item.helper }}</span>
        </div>
      </div>

      <div class="diff-grid">
        <div v-for="group in diffGroups" :key="group.label" class="diff-card" :class="`tone-${group.tone}`">
          <span class="diff-label">{{ group.label }}</span>
          <div class="diff-tags">
            <span v-for="item in group.items" :key="item" class="diff-tag">{{ item }}</span>
            <span v-if="!group.items.length" class="diff-empty">{{ group.emptyText }}</span>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, reactive, ref } from 'vue'
import { ElMessage } from '@/utils/element-message'
import { Delete } from '@element-plus/icons-vue'
import StageFlipLabel from '@/components/ui/StageFlipLabel.vue'
import { submitReidExplainCompare } from '@/api/reid'
import { createProtectedImgObjectUrl, resolveImgUrl } from '@/utils/reid-image'
import {
  createEmptyExplainCompareState,
  createErrorExplainCompareState,
  createLoadingExplainCompareState,
  normalizeExplainCompareResponse
} from '@/views/reid/reidExplainCompareSupport'
import { usePageAgent } from '@/components/ai-agent/manifest/usePageAgent.js'
import reidCompareManifest from '@/components/ai-agent/manifests/reidCompareManifest.js'

const props = defineProps({
  isDark: { type: Boolean, default: false }
})

const pageRootRef = ref(null)
usePageAgent(reidCompareManifest, {
  rootRef: pageRootRef,
  getResultSummary: () => {
    if (!resultState.value || resultState.value.status === 'idle') return null
    return {
      commonRegions: resultState.value.diff?.sharedRegions?.length || 0,
      diffRegions: (resultState.value.diff?.leftOnlyRegions?.length || 0) + (resultState.value.diff?.rightOnlyRegions?.length || 0),
      matchSupport: resultState.value.diff?.supportsMatch ? '匹配支持' : '证据不足',
      loading: loading.value
    }
  },
  onUpload: (file) => {
    // 优先填充左侧，左侧已有则填充右侧
    const targetKey = !drafts.left.file ? 'left' : 'right'
    if (drafts[targetKey].previewUrl) URL.revokeObjectURL(drafts[targetKey].previewUrl)
    drafts[targetKey].file = file
    drafts[targetKey].fileName = file.name
    drafts[targetKey].previewUrl = URL.createObjectURL(file)
  },
  onTriggerButton: (buttonKey) => {
    if (buttonKey === 'compare-btn' && canCompare.value) {
      runCompare()
    }
  }
})

function createDraft() {
  return { file: null, fileName: '', previewUrl: '' }
}

function createHeatmapState() {
  return { url: '', status: 'idle', error: '' }
}

function resolveEmptyText(status, hasSource) {
  if (hasSource) return '等待热区加载'
  if (status === 'ready') return '本次结果未返回热区'
  if (status === 'error') return '本次对比未返回热区'
  return '对比后显示热区'
}

const drafts = reactive({ left: createDraft(), right: createDraft() })
const heatmaps = reactive({ left: createHeatmapState(), right: createHeatmapState() })
const pickerRefs = reactive({ left: null, right: null })
const loading = ref(false)
const resultState = ref(createEmptyExplainCompareState())
let heatmapRequestId = 0

const canCompare = computed(() => Boolean(drafts.left.file && drafts.right.file))
const visualPanels = computed(() => ['left', 'right'].map((key, index) => {
  const panel = resultState.value[key] || {}
  const heatmap = heatmaps[key]
  const hasSource = Boolean(panel.heatmapUrl)
  return {
    key,
    shortLabel: index === 0 ? '样本 A' : '样本 B',
    fileName: drafts[key].fileName,
    previewUrl: panel.sourceUrl ? resolveImgUrl(panel.sourceUrl) : drafts[key].previewUrl,
    heatmapUrl: heatmap.url,
    heatmapStatus: heatmap.status,
    heatmapError: heatmap.error || '请稍后重试',
    topRegions: Array.isArray(panel.topRegions) ? panel.topRegions.slice(0, 3) : [],
    emptyText: resolveEmptyText(resultState.value.status, hasSource)
  }
}))
const summaryCardClass = computed(() => ({
  'is-idle': resultState.value.status === 'idle',
  'is-loading': resultState.value.status === 'loading',
  'is-error': resultState.value.status === 'error',
  'is-positive': resultState.value.status === 'ready' && resultState.value.diff.supportsMatch,
  'is-warning': resultState.value.status === 'ready' && !resultState.value.diff.supportsMatch
}))
const summaryHeadline = computed(() => {
  if (resultState.value.status === 'idle') return '等待上传样本'
  if (resultState.value.status === 'loading') return '正在生成左右热区'
  if (resultState.value.status === 'error') return '本次对比未完成'
  return resultState.value.diff.supportsMatch ? '当前热区支持同人匹配' : '当前热区差异较大'
})
const summaryStatusLabel = computed(() => {
  if (resultState.value.status === 'idle') return '待开始'
  if (resultState.value.status === 'loading') return '处理中'
  if (resultState.value.status === 'error') return '异常'
  return resultState.value.diff.supportsMatch ? '匹配支持' : '证据不足'
})
const summaryDescription = computed(() => {
  if (resultState.value.status === 'idle') {
    return '上传两张样本后，这里会结合左右热区差异，解释模型为什么判断更像或不像。'
  }
  if (resultState.value.status === 'loading' || resultState.value.status === 'error') {
    return resultState.value.summary
  }
  if (resultState.value.diff.supportsMatch) {
    return resultState.value.summary || '当前热区重合度较高，说明模型关注的关键区域基本一致。'
  }
  return '“证据不足”表示当前热区差异较大，模型给不出足够稳定的同人支持结论。这不是报错，而是提示你结合原图再确认一次。'
})
const statusBanner = computed(() => {
  if (resultState.value.status === 'loading') {
    return { tone: 'loading', title: '正在生成热区', desc: '结果返回后会自动展示共同关注区域和左右偏重。' }
  }
  if (resultState.value.status === 'error') {
    return { tone: 'error', title: '本次对比未完成', desc: resultState.value.summary }
  }
  return null
})
const diffGroups = computed(() => [
  { label: '共同关注', items: resultState.value.diff.sharedRegions || [], tone: 'positive', emptyText: '等待对比结果' },
  { label: '样本 A 偏重', items: resultState.value.diff.leftOnlyRegions || [], tone: 'info', emptyText: '暂无单侧偏重' },
  { label: '样本 B 偏重', items: resultState.value.diff.rightOnlyRegions || [], tone: 'warning', emptyText: '暂无单侧偏重' }
])

function setPickerRef(key, element) {
  pickerRefs[key] = element
}

function openPicker(key) {
  pickerRefs[key]?.click?.()
}

function revokePreview(key) {
  if (drafts[key].previewUrl) URL.revokeObjectURL(drafts[key].previewUrl)
}

function clearHeatmap(key) {
  if (heatmaps[key].url?.startsWith('blob:')) URL.revokeObjectURL(heatmaps[key].url)
  Object.assign(heatmaps[key], createHeatmapState())
}

function releaseHeatmaps() {
  heatmapRequestId += 1
  clearHeatmap('left')
  clearHeatmap('right')
}

function resetCompareState() {
  resultState.value = createEmptyExplainCompareState()
  releaseHeatmaps()
}

function handleFileChange(key, event) {
  const file = event.target.files?.[0]
  if (!file) return
  if (!/^image\/(jpeg|jpg|png)$/i.test(file.type)) {
    ElMessage.warning('仅支持 JPG 或 PNG 图片')
    event.target.value = ''
    return
  }

  revokePreview(key)
  drafts[key].file = file
  drafts[key].fileName = file.name
  drafts[key].previewUrl = URL.createObjectURL(file)
  resetCompareState()
  event.target.value = ''
}

function clearPanel(key) {
  revokePreview(key)
  Object.assign(drafts[key], createDraft())
  resetCompareState()
}

function resetAll() {
  clearPanel('left')
  clearPanel('right')
}

async function loadHeatmap(key, sourceUrl, requestId) {
  clearHeatmap(key)
  if (!sourceUrl) return

  heatmaps[key].status = 'loading'
  try {
    const objectUrl = await createProtectedImgObjectUrl(sourceUrl, { retries: 3, retryDelayMs: 320 })
    if (requestId !== heatmapRequestId) {
      if (objectUrl.startsWith('blob:')) URL.revokeObjectURL(objectUrl)
      return
    }
    heatmaps[key].url = objectUrl
    heatmaps[key].status = 'ready'
  } catch (error) {
    if (requestId !== heatmapRequestId) return
    heatmaps[key].status = 'error'
    heatmaps[key].error = error?.message || '热区资源暂时不可用'
  }
}

async function syncHeatmaps(nextState) {
  const requestId = ++heatmapRequestId
  await Promise.all([
    loadHeatmap('left', nextState.left?.heatmapUrl || '', requestId),
    loadHeatmap('right', nextState.right?.heatmapUrl || '', requestId)
  ])
}

function retryHeatmap(key) {
  const sourceUrl = resultState.value[key]?.heatmapUrl || ''
  if (!sourceUrl) return
  void loadHeatmap(key, sourceUrl, heatmapRequestId)
}

function handleHeatmapRenderError(key) {
  clearHeatmap(key)
  heatmaps[key].status = 'error'
  heatmaps[key].error = '热区展示失败，请重试'
}

async function runCompare() {
  if (!canCompare.value) {
    ElMessage.warning('请先选择两张图片')
    return
  }

  loading.value = true
  releaseHeatmaps()
  resultState.value = createLoadingExplainCompareState(resultState.value)
  try {
    const response = await submitReidExplainCompare(drafts.left.file, drafts.right.file)
    const nextState = normalizeExplainCompareResponse(response?.data || response || {})
    resultState.value = nextState
    await syncHeatmaps(nextState)
  } catch (error) {
    resultState.value = createErrorExplainCompareState(error?.message || '对比接口暂时不可用', resultState.value)
    releaseHeatmaps()
  } finally {
    loading.value = false
  }
}

onBeforeUnmount(() => {
  revokePreview('left')
  revokePreview('right')
  releaseHeatmaps()
})
</script>

<style scoped src="./reid-explain-compare-panel.scss"></style>
