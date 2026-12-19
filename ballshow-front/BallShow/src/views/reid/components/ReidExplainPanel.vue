<template>
  <div ref="pageRootRef" data-agent-key="reid-explain-root" class="explain-panel" :class="{ 'explain-panel--dark': props.isDark }">
    <section class="explain-hero bs-card">
      <div class="explain-copy">
        <span class="explain-eyebrow">热区解释</span>
        <h3 class="explain-title">单图可解释</h3>
        <p class="explain-desc">
          上传一张样本图，查看模型关注热区与关键区域强度。它用于把模型关注点可视化，让你看清模型为什么更关注这些细节，不直接替你做最终裁决。
        </p>
      </div>
      <div class="explain-controls">
        <div class="explain-methods">
          <el-select v-model="form.method" class="explain-method" :disabled="loading" data-agent-key="method-select">
            <el-option v-for="item in methodOptions" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
          <el-input-number
            v-if="form.method === 'specific_layer'"
            v-model="form.layer"
            class="explain-layer"
            :min="0"
            :max="11"
            :disabled="loading"
          />
        </div>
        <el-button class="explain-start-btn" type="primary" round size="large" :loading="loading" :disabled="!selectedFile" data-agent-key="explain-btn" @click="runExplain">
          {{ loading ? '生成中...' : '开始解释' }}
        </el-button>
      </div>
    </section>

    <section class="explain-upload bs-card" data-agent-key="upload-area">
      <div class="explain-upload__copy">
        <div class="explain-upload__title-row">
          <h4 class="explain-upload__title" :class="{ 'is-placeholder': !selectedFileName }">{{ selectedFileName || '待上传样本' }}</h4>
          <span class="explain-upload__badge">单图</span>
        </div>
        <p class="explain-upload__hint">{{ methodHint }}</p>
      </div>
      <div class="explain-upload__row">
        <button type="button" class="explain-upload-btn" :disabled="loading" @click="openPicker">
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
          <span>{{ selectedFileName ? '重新上传' : '上传图片' }}</span>
        </button>
        <el-button
          class="explain-clear-btn"
          circle
          plain
          :disabled="loading || !selectedFile"
          aria-label="清空当前样本"
          title="清空当前样本"
          @click="resetAll"
        >
          <el-icon><Delete /></el-icon>
        </el-button>
      </div>
      <input
        ref="pickerRef"
        class="explain-upload__input"
        type="file"
        accept="image/jpeg,image/jpg,image/png"
        @change="handleFileChange"
      >
    </section>

    <section v-if="statusBanner" class="explain-status" :class="`is-${statusBanner.tone}`">
      <strong>{{ statusBanner.title }}</strong>
      <span>{{ statusBanner.desc }}</span>
    </section>

    <section class="explain-grid" data-agent-key="heatmap-area">
      <article class="visual-card bs-card">
        <div class="visual-head">
          <span class="visual-label">原图</span>
          <strong class="visual-title" :class="{ 'is-placeholder': !selectedFileName }">{{ selectedFileName || '待上传样本' }}</strong>
        </div>
        <el-image v-if="previewUrl" :src="previewUrl" fit="contain" class="visual-media" preview-teleported />
        <el-empty v-else :image-size="72" description="上传图片后显示原图" />
      </article>

      <article class="visual-card bs-card">
        <div class="visual-head">
          <span class="visual-label">热区</span>
          <strong class="visual-title">{{ explainResult ? '模型关注热区' : selectedFile ? '待生成热区' : '等待生成热区' }}</strong>
        </div>
        <div v-if="loading" class="visual-placeholder">
          <strong>热区生成中</strong>
          <span>正在根据当前解释方式计算热区。</span>
        </div>
        <div v-else-if="errorMessage" class="visual-placeholder is-error">
          <strong>热区加载失败</strong>
          <span>{{ errorMessage }}</span>
        </div>
        <el-image v-else-if="heatmapUrl" :src="heatmapUrl" fit="contain" class="visual-media" preview-teleported />
        <el-empty v-else :image-size="72" :description="heatmapEmptyDesc" />
      </article>
    </section>

    <section class="explain-meta-grid">
      <article v-for="item in metaCards" :key="item.label" class="meta-card bs-card">
        <span class="meta-label">{{ item.label }}</span>
        <strong class="meta-value">{{ item.value }}</strong>
        <span class="meta-helper">{{ item.helper }}</span>
      </article>
    </section>

    <section class="attention-board bs-card">
      <div class="attention-head">
        <div>
          <span class="attention-eyebrow">热区解释</span>
          <h4 class="attention-title">高关注区域</h4>
        </div>
        <span class="attention-hint">{{ explainResult ? '按关注强度排序' : selectedFile ? '生成后显示排序结果' : '等待热区结果' }}</span>
      </div>
      <div v-if="topRegions.length" class="attention-stack">
        <div v-for="item in topRegions" :key="item.label" class="attention-row">
          <div class="attention-meta">
            <span>{{ item.label }}</span>
            <strong>{{ item.scoreText }}</strong>
          </div>
          <div class="attention-track">
            <span class="attention-fill" :style="{ width: item.scoreText }"></span>
          </div>
        </div>
      </div>
      <el-empty v-else :image-size="72" :description="attentionEmptyDesc" />
    </section>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, reactive, ref } from 'vue'
import { ElMessage } from '@/utils/element-message'
import { Delete } from '@element-plus/icons-vue'
import { submitReidExplain } from '@/api/reid'
import { createProtectedImgObjectUrl } from '@/utils/reid-image'
import { usePageAgent } from '@/components/ai-agent/manifest/usePageAgent.js'
import reidExplainManifest from '@/components/ai-agent/manifests/reidExplainManifest.js'

const props = defineProps({
  isDark: { type: Boolean, default: false }
})

const methodOptions = [
  { label: '整体关注', value: 'rollout', hint: '综合多层关注，适合先看整体关注重心。' },
  { label: '最终关注', value: 'last_layer', hint: '聚焦最终判断前的主要关注区域。' },
  { label: '指定层级', value: 'specific_layer', hint: '需要查看某一层的关注变化时使用。' }
]

const pageRootRef = ref(null)
usePageAgent(reidExplainManifest, {
  rootRef: pageRootRef,
  getResultSummary: () => {
    if (!heatmapUrl.value && !explainResult.value) return null
    return {
      heatmapUrl: heatmapUrl.value || '',
      topRegions: explainResult.value?.top_regions?.length || explainResult.value?.topRegions?.length || 0,
      method: form.method || '',
      loading: loading.value
    }
  },
  onSetField: (key, value) => {
    if (key === 'method') form.method = value
    if (key === 'layer') form.layer = Number(value)
  },
  onUpload: (file) => {
    selectedFile.value = file
    selectedFileName.value = file.name
    if (previewUrl.value) URL.revokeObjectURL(previewUrl.value)
    previewUrl.value = URL.createObjectURL(file)
  },
  onTriggerButton: (buttonKey) => {
    if (buttonKey === 'explain-btn' && selectedFile.value) {
      runExplain()
    }
  }
})

const pickerRef = ref(null)
const selectedFile = ref(null)
const selectedFileName = ref('')
const previewUrl = ref('')
const heatmapUrl = ref('')
const loading = ref(false)
const errorMessage = ref('')
const explainResult = ref(null)
const form = reactive({
  method: 'rollout',
  layer: 0
})

function resolveMethodOption(value) {
  return methodOptions.find((item) => item.value === value)
}

function resolveExplainPayload(response) { return response?.data || response || {} }
const hasPendingExplain = computed(() => Boolean(selectedFile.value && !loading.value && !errorMessage.value && !explainResult.value))
const methodHint = computed(() => resolveMethodOption(form.method)?.hint || '')
const heatmapEmptyDesc = computed(() => (selectedFile.value ? '已上传样本，点击开始解释生成热区' : '生成后显示热区'))
const attentionEmptyDesc = computed(() => (selectedFile.value ? '热区生成后显示重点区域结果' : '生成后显示重点区域结果'))
const topRegions = computed(() => {
  const raw = Array.isArray(explainResult.value?.top_regions)
    ? explainResult.value.top_regions
    : Array.isArray(explainResult.value?.topRegions)
      ? explainResult.value.topRegions
      : []

  return raw.slice(0, 4).map((item, index) => {
    const score = Number(item?.attention_score ?? item?.attentionScore ?? 0)
    return {
      label: item?.name || item?.label || `区域 ${index + 1}`,
      scoreText: `${Math.max(0, Math.min(100, Math.round(score * 100)))}%`
    }
  })
})

const metaCards = computed(() => {
  if (!explainResult.value) {
    return [
      { label: '解释方式', value: resolveMethodOption(form.method)?.label || '--', helper: selectedFile.value ? '当前选择的解释方式' : '上传后可切换解释方式' },
      { label: '热区网格', value: selectedFile.value ? '待生成' : '--', helper: selectedFile.value ? '点击开始解释后返回热区网格' : '等待结果返回' },
      { label: '关注区域', value: selectedFile.value ? '待生成' : '--', helper: selectedFile.value ? '生成后显示重点区域数量' : '等待结果返回' }
    ]
  }

  const method = resolveMethodOption(explainResult.value.method)?.label || explainResult.value.method || '--'
  const patchRows = explainResult.value.patch_rows ?? explainResult.value.patchRows ?? '--'
  const patchCols = explainResult.value.patch_cols ?? explainResult.value.patchCols ?? '--'

  return [
    { label: '解释方式', value: method, helper: '当前热区采用的解释方式' },
    { label: '热区网格', value: `${patchRows} × ${patchCols}`, helper: '热区切片的行列数量' },
    { label: '关注区域', value: `${topRegions.value.length}`, helper: '当前展示的重点区域数' }
  ]
})

const statusBanner = computed(() => {
  if (loading.value) {
    return { tone: 'loading', title: '正在生成热区', desc: '请求已发出，等待热区结果返回。' }
  }
  if (errorMessage.value) {
    return { tone: 'error', title: '本次解释未完成', desc: errorMessage.value }
  }
  if (hasPendingExplain.value) {
    return { tone: 'loading', title: '样本已上传', desc: '可先确认原图与解释方式，再开始解释生成热区。' }
  }
  if (explainResult.value) {
    return { tone: 'success', title: '热区生成完成', desc: '原图、热区和重点区域已同步更新。' }
  }
  return null
})

function revokeObjectUrl(url) {
  if (url?.startsWith?.('blob:')) {
    URL.revokeObjectURL(url)
  }
}

function openPicker() {
  pickerRef.value?.click?.()
}

function resetAll() {
  selectedFile.value = null
  selectedFileName.value = ''
  explainResult.value = null
  errorMessage.value = ''
  revokeObjectUrl(previewUrl.value)
  revokeObjectUrl(heatmapUrl.value)
  previewUrl.value = ''
  heatmapUrl.value = ''
  if (pickerRef.value) pickerRef.value.value = ''
}

function handleFileChange(event) {
  const file = event.target.files?.[0]
  if (!file) return
  if (!/^image\/(jpeg|jpg|png)$/i.test(file.type)) {
    ElMessage.warning('请上传 JPG 或 PNG 图片')
    event.target.value = ''
    return
  }

  revokeObjectUrl(previewUrl.value)
  previewUrl.value = URL.createObjectURL(file)
  selectedFile.value = file
  selectedFileName.value = file.name
  explainResult.value = null
  errorMessage.value = ''
  revokeObjectUrl(heatmapUrl.value)
  heatmapUrl.value = ''
}

async function runExplain() {
  if (!selectedFile.value) {
    ElMessage.warning('请先上传图片')
    return
  }

  loading.value = true
  errorMessage.value = ''
  explainResult.value = null
  revokeObjectUrl(heatmapUrl.value)
  heatmapUrl.value = ''

  try {
    const response = await submitReidExplain(selectedFile.value, {
      method: form.method,
      layer: form.method === 'specific_layer' ? form.layer : undefined
    })
    const payload = resolveExplainPayload(response)
    const heatmapSource = payload.image_url || payload.imageUrl || ''
    explainResult.value = payload
    heatmapUrl.value = await createProtectedImgObjectUrl(heatmapSource, { retries: 2, retryDelayMs: 240 })
  } catch (error) {
    errorMessage.value = error?.message || '可解释结果生成失败，请稍后重试。'
  } finally {
    loading.value = false
  }
}

onBeforeUnmount(() => {
  revokeObjectUrl(previewUrl.value)
  revokeObjectUrl(heatmapUrl.value)
})
</script>

<style scoped src="./reid-explain-panel.scss"></style>
