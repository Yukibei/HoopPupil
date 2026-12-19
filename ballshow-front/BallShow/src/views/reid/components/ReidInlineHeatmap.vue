<template>
  <div
    class="inline-heatmap"
    :class="{
      'is-expanded': expanded,
      'is-loading': loading,
      'inline-heatmap--inline': inlineActions
    }"
  >
    <button
      :class="[
        'heatmap-toggle',
        'reid-press-btn',
        'reid-press-btn--compact',
        expanded ? 'reid-press-btn--primary' : 'reid-press-btn--neutral',
        buttonClass
      ]"
      :disabled="loading && !expanded"
      @click="toggle"
    >
      <svg v-if="!loading" class="heatmap-icon" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6">
        <circle cx="10" cy="10" r="7" />
        <circle cx="10" cy="10" r="4" opacity="0.5" />
        <circle cx="10" cy="10" r="1.5" fill="currentColor" stroke="none" />
      </svg>
      <span v-if="loading" class="heatmap-spinner"></span>
      {{ loading ? '生成中...' : expanded ? '收起热区' : 'AI关注' }}
    </button>

    <Transition name="heatmap-slide">
      <div v-if="expanded" class="heatmap-body">
        <div v-if="errorMessage" class="heatmap-error">
          <span>{{ errorMessage }}</span>
          <button class="heatmap-retry" @click="fetchHeatmap">重试</button>
        </div>
        <template v-else-if="heatmapUrl">
          <div class="heatmap-compare">
            <div class="heatmap-cell">
              <span class="heatmap-label">原图</span>
              <el-image :src="originalUrl" fit="contain" class="heatmap-img" preview-teleported />
            </div>
            <div class="heatmap-cell">
              <span class="heatmap-label">热区</span>
              <el-image :src="heatmapUrl" fit="contain" class="heatmap-img heatmap-img--hot" preview-teleported />
            </div>
          </div>

          <div v-if="topRegions.length" class="heatmap-regions">
            <div v-for="region in topRegions" :key="region.label" class="heatmap-region">
              <span class="region-name">{{ region.label }}</span>
              <div class="region-track">
                <div class="region-fill" :style="{ width: `${region.percent}%` }"></div>
              </div>
              <span class="region-score">{{ region.percent }}%</span>
            </div>
          </div>
        </template>
        <div v-else class="heatmap-placeholder">
          <span class="heatmap-spinner"></span>
          <span>正在生成注意力热区...</span>
        </div>
      </div>
    </Transition>
  </div>
</template>

<script setup>
import { onBeforeUnmount, ref } from 'vue'
import { submitReidExplain } from '@/api/reid'
import { createProtectedImgObjectUrl } from '@/utils/reid-image'

const props = defineProps({
  imageUrl: { type: String, default: '' },
  imageFile: { type: [File, Blob], default: null },
  inlineActions: { type: Boolean, default: false },
  buttonClass: { type: String, default: '' }
})

const expanded = ref(false)
const loading = ref(false)
const errorMessage = ref('')
const heatmapUrl = ref('')
const originalUrl = ref('')
const topRegions = ref([])

let aborted = false

async function toggle() {
  expanded.value = !expanded.value
  if (expanded.value && !heatmapUrl.value && !loading.value) {
    await fetchHeatmap()
  }
}

async function urlToBlob(url) {
  const response = await fetch(url, { credentials: 'include' })
  if (!response.ok) throw new Error('图片下载失败')
  return response.blob()
}

async function fetchHeatmap() {
  if (!props.imageUrl && !props.imageFile) {
    errorMessage.value = '无可用图片'
    return
  }

  loading.value = true
  errorMessage.value = ''
  aborted = false

  try {
    let file = props.imageFile
    if (!file) {
      const blob = await urlToBlob(props.imageUrl)
      file = new File([blob], 'query.jpg', { type: blob.type || 'image/jpeg' })
    }

    if (!originalUrl.value) {
      originalUrl.value = props.imageUrl || URL.createObjectURL(file)
    }

    if (aborted) return

    const response = await submitReidExplain(file, { method: 'rollout' })
    if (aborted) return

    const payload = response?.data || response || {}
    const heatmapSource = payload.image_url || payload.imageUrl || ''

    heatmapUrl.value = await createProtectedImgObjectUrl(heatmapSource, {
      retries: 2,
      retryDelayMs: 300
    })

    const rawRegions = payload.top_regions || payload.topRegions || []
    topRegions.value = rawRegions.slice(0, 4).map((item, index) => {
      const score = Number(item?.attention_score ?? item?.attentionScore ?? 0)
      return {
        label: item?.name || item?.label || `区域 ${index + 1}`,
        percent: Math.max(0, Math.min(100, Math.round(score * 100)))
      }
    })
  } catch (err) {
    if (!aborted) {
      errorMessage.value = err?.message || '热区生成失败'
    }
  } finally {
    if (!aborted) {
      loading.value = false
    }
  }
}

onBeforeUnmount(() => {
  aborted = true
  if (heatmapUrl.value?.startsWith('blob:')) {
    URL.revokeObjectURL(heatmapUrl.value)
  }
})
</script>

<style scoped>
.inline-heatmap {
  width: 100%;
}

.inline-heatmap--inline {
  display: contents;
}

.heatmap-toggle {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 36px;
  padding: 0 14px;
  border-radius: var(--bs-radius-button);
  cursor: pointer;
  transition: all var(--bs-transition-base);
  white-space: nowrap;
}

.inline-heatmap--inline .heatmap-toggle {
  flex: 0 0 auto;
}

.heatmap-toggle--action {
  min-width: 104px;
}

.heatmap-icon {
  width: 15px;
  height: 15px;
  flex-shrink: 0;
}

.heatmap-body {
  margin-top: 12px;
  padding: 14px;
  border-radius: var(--bs-radius-card);
  background: color-mix(in srgb, var(--bs-primary) 4%, var(--bs-bg-dark));
  border: 1px solid color-mix(in srgb, var(--bs-primary) 14%, var(--bs-border));
}

.inline-heatmap--inline .heatmap-body {
  flex: 1 0 100%;
  width: 100%;
  margin-top: 0;
}

.heatmap-compare {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
  margin-bottom: 10px;
}

.heatmap-cell {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.heatmap-label {
  font-size: 11px;
  font-weight: 700;
  color: var(--bs-text-tertiary);
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.heatmap-img {
  width: 100%;
  height: 120px;
  overflow: hidden;
  border: 1px solid var(--bs-border);
  border-radius: 10px;
}

.heatmap-img :deep(.el-image__inner),
.heatmap-img :deep(img) {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.heatmap-img--hot {
  border-color: color-mix(in srgb, var(--bs-primary) 30%, var(--bs-border));
  box-shadow: 0 0 12px color-mix(in srgb, var(--bs-primary) 12%, transparent);
}

.heatmap-regions {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.heatmap-region {
  display: flex;
  align-items: center;
  gap: 8px;
}

.region-name {
  min-width: 48px;
  flex-shrink: 0;
  font-size: 11px;
  color: var(--bs-text-secondary);
}

.region-track {
  flex: 1;
  height: 6px;
  overflow: hidden;
  border-radius: 3px;
  background: color-mix(in srgb, var(--bs-primary) 10%, var(--bs-bg-dark-hover));
}

.region-fill {
  height: 100%;
  border-radius: 3px;
  background: linear-gradient(90deg, var(--bs-primary), color-mix(in srgb, var(--bs-primary) 60%, #f97316));
  transition: width 0.6s cubic-bezier(0.4, 0, 0.2, 1);
}

.region-score {
  min-width: 32px;
  font-size: 11px;
  font-weight: 700;
  color: var(--bs-text-primary);
  text-align: right;
}

.heatmap-placeholder,
.heatmap-error {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 20px;
  font-size: 13px;
  color: var(--bs-text-tertiary);
}

.heatmap-error {
  color: var(--bs-danger, #ef4444);
}

.heatmap-retry {
  padding: 4px 12px;
  border: 1px solid var(--bs-border);
  border-radius: 8px;
  background: none;
  color: var(--bs-text-secondary);
  cursor: pointer;
  font-size: 12px;
  transition: all var(--bs-transition-base);
}

.heatmap-retry:hover {
  color: var(--bs-primary);
  border-color: var(--bs-primary);
}

.heatmap-spinner {
  width: 14px;
  height: 14px;
  flex-shrink: 0;
  border: 2px solid var(--bs-border);
  border-top-color: var(--bs-primary);
  border-radius: 50%;
  animation: heatmap-spin 0.7s linear infinite;
}

@keyframes heatmap-spin {
  to {
    transform: rotate(360deg);
  }
}

.heatmap-slide-enter-active,
.heatmap-slide-leave-active {
  overflow: hidden;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.heatmap-slide-enter-from,
.heatmap-slide-leave-to {
  opacity: 0;
  max-height: 0;
  margin-top: 0;
  padding: 0 14px;
}

.heatmap-slide-enter-to,
.heatmap-slide-leave-from {
  opacity: 1;
  max-height: 400px;
}
</style>
<style scoped src="../reid-press-buttons.css"></style>
