<template>
  <div class="avatar-result">
    <div v-if="!task" class="state-panel state-panel--empty">
      <el-empty description="上传图片并提交任务后，在这里查看生成结果" :image-size="110" />
    </div>

    <div v-else-if="task.status === '0'" class="avatar-result__body avatar-result__body--pending">
      <div class="status-bar status-bar--pending">
        <el-icon class="is-loading"><Loading /></el-icon>
        <div>
          <strong>任务处理中</strong>
          <p>系统已提交到头像生成服务，正在等待结果回传。</p>
        </div>
      </div>

      <div class="preview-grid">
        <div class="preview-panel">
          <div class="preview-panel__label">上传原图</div>
          <el-image v-if="resolvedSource" :src="resolvedSource" fit="cover" class="preview-panel__image" />
          <div v-else class="preview-panel__placeholder">暂无原图</div>
        </div>

        <div class="preview-panel preview-panel--ghost">
          <div class="preview-panel__label">生成中</div>
          <div class="pending-board">
            <span></span>
            <span></span>
            <span></span>
          </div>
        </div>
      </div>
    </div>

    <div v-else-if="task.status === '2'" class="avatar-result__body">
      <div class="status-bar status-bar--failed">
        <el-icon><CircleCloseFilled /></el-icon>
        <div>
          <strong>生成失败</strong>
          <p>{{ task.errorMsg || '服务返回异常，请更换图片或稍后重试。' }}</p>
        </div>
      </div>

      <div class="preview-grid preview-grid--single">
        <div class="preview-panel">
          <div class="preview-panel__label">本次提交素材</div>
          <el-image v-if="resolvedSource" :src="resolvedSource" fit="cover" class="preview-panel__image" />
          <div v-else class="preview-panel__placeholder">暂无原图</div>
        </div>
      </div>
    </div>

    <div v-else class="avatar-result__body">
      <div class="result-toolbar">
        <div class="result-tags">
          <span class="result-tag">{{ statusMeta.label }}</span>
          <span v-if="task.avatarId" class="result-tag">任务 {{ task.avatarId }}</span>
          <span v-if="task.costMs" class="result-tag">耗时 {{ (task.costMs / 1000).toFixed(1) }}s</span>
          <span v-if="task.provider" class="result-tag">服务 {{ task.provider }}</span>
        </div>

        <div class="result-actions">
          <el-button class="result-btn result-btn--download" @click="handleDownload">
            <el-icon><Download /></el-icon>
            下载头像
          </el-button>
          <el-button class="result-btn result-btn--apply" @click="$emit('apply', task)">
            <el-icon><UserFilled /></el-icon>
            设为头像
          </el-button>
        </div>
      </div>

      <div class="preview-grid preview-grid--result">
        <div class="preview-panel">
          <div class="preview-panel__label">原图</div>
          <el-image v-if="resolvedSource" :src="resolvedSource" fit="cover" class="preview-panel__image" />
          <div v-else class="preview-panel__placeholder">暂无原图</div>
        </div>

        <div class="preview-panel preview-panel--result">
          <div class="preview-panel__label">生成结果</div>
          <el-image
            v-if="resolvedResult"
            :src="resolvedResult"
            fit="cover"
            class="preview-panel__image"
            :preview-src-list="resolvedResult ? [resolvedResult] : []"
            preview-teleported
          />
          <div v-else class="preview-panel__placeholder">暂无结果图</div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { CircleCloseFilled, Download, Loading, UserFilled } from '@element-plus/icons-vue'
import { getResourceUrl } from '@/utils/common'
import { isHttp } from '@/utils/validate'
import { AVATAR_STATUS_MAP } from '../styleMeta'

const props = defineProps({
  task: { type: Object, default: null }
})

defineEmits(['apply'])

function resolveAsset(url) {
  if (!url) return ''
  if (url.startsWith('blob:') || url.startsWith('data:') || isHttp(url)) {
    return url
  }
  return getResourceUrl(url)
}

const statusMeta = computed(() => AVATAR_STATUS_MAP[props.task?.status] || { label: '待处理', type: 'info' })
const resolvedSource = computed(() => resolveAsset(props.task?.sourceImg))
const resolvedResult = computed(() => resolveAsset(props.task?.resultImg))

function handleDownload() {
  if (!resolvedResult.value) return
  const anchor = document.createElement('a')
  anchor.href = resolvedResult.value
  anchor.download = `avatar_${props.task?.avatarId || 'preview'}.png`
  anchor.target = '_blank'
  anchor.click()
}
</script>

<style scoped lang="scss">
.avatar-result {
  min-height: 380px;
  display: flex;
  flex-direction: column;
  height: 100%;
}

.avatar-result__body {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.avatar-result__body--pending .preview-grid {
  margin-top: 70px;
}

.state-panel {
  flex: 1;
  min-height: 340px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  border: 1px dashed rgba(191, 219, 254, 0.7);
  border-radius: 14px;
  background: rgba(248, 250, 252, 0.72);
}

.status-bar {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 16px;
  border-radius: 12px;
  border: 1px solid rgba(191, 219, 254, 0.7);
  background: rgba(239, 246, 255, 0.72);
}

.status-bar strong {
  display: block;
  color: var(--bs-text-primary, #1f2937);
}

.status-bar p {
  margin: 4px 0 0;
  font-size: 13px;
  color: var(--bs-text-secondary, #64748b);
}

.status-bar--pending .el-icon {
  color: #2563eb;
  font-size: 18px;
}

.status-bar--failed {
  border-color: rgba(248, 113, 113, 0.35);
  background: rgba(254, 242, 242, 0.9);
}

.status-bar--failed .el-icon {
  color: #ef4444;
  font-size: 18px;
}

.preview-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}

.preview-grid--result {
  margin-top: 100px;
}

.preview-grid--single {
  grid-template-columns: minmax(0, 1fr);
}

.preview-panel {
  padding: 12px;
  border-radius: 14px;
  border: 1px solid rgba(191, 219, 254, 0.65);
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.96), rgba(248, 250, 252, 0.94));
}

.preview-panel__label {
  margin-bottom: 10px;
  font-size: 12px;
  font-weight: 700;
  color: var(--bs-text-secondary, #64748b);
}

.preview-panel__image,
.preview-panel__placeholder,
.pending-board {
  width: 100%;
  aspect-ratio: 1 / 1;
  border-radius: 12px;
}

.preview-panel__image {
  overflow: hidden;
}

.preview-panel__placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(241, 245, 249, 0.92);
  color: var(--bs-text-secondary, #64748b);
  font-size: 13px;
}

.preview-panel--result {
  border-color: rgba(96, 165, 250, 0.68);
}

.preview-panel--ghost {
  background: linear-gradient(180deg, rgba(248, 250, 252, 0.95), rgba(241, 245, 249, 0.95));
}

.pending-board {
  display: grid;
  gap: 12px;
  padding: 18px;
  border: 1px dashed rgba(191, 219, 254, 0.75);
  background: rgba(239, 246, 255, 0.65);
}

.pending-board span {
  display: block;
  border-radius: 10px;
  background: linear-gradient(90deg, rgba(226, 232, 240, 0.9) 25%, rgba(191, 219, 254, 0.95) 50%, rgba(226, 232, 240, 0.9) 75%);
  background-size: 220% 100%;
  animation: avatar-loading 1.8s linear infinite;
}

.pending-board span:nth-child(1) {
  height: 42px;
}

.pending-board span:nth-child(2) {
  height: 96px;
}

.pending-board span:nth-child(3) {
  height: 42px;
}

.result-toolbar {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
}

.result-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.result-tag {
  padding: 5px 10px;
  border-radius: 999px;
  font-size: 12px;
  color: var(--bs-text-secondary, #64748b);
  background: rgba(239, 246, 255, 0.78);
  border: 1px solid rgba(191, 219, 254, 0.65);
}

.result-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  justify-content: flex-end;
}

.result-actions :deep(.result-btn) {
  padding: 0.78em 1.35em;
  background: none;
  border: 2px solid #fff;
  font-size: 14px;
  color: #131313;
  cursor: pointer;
  position: relative;
  overflow: hidden;
  transition: all 0.3s;
  border-radius: 12px;
  font-weight: 700;
  box-shadow: 0 2px 0 2px #000;
}

.result-actions :deep(.result-btn)::before {
  content: '';
  position: absolute;
  width: 100px;
  height: 120%;
  top: 50%;
  transform: skewX(30deg) translate(-150%, -50%);
  transition: all 0.5s;
  z-index: 0;
}

.result-actions :deep(.result-btn .el-icon),
.result-actions :deep(.result-btn span) {
  position: relative;
  z-index: 1;
}

.result-actions :deep(.result-btn--download) {
  background-color: #64a1ff;
  border-color: #ffffff;
  color: #0f172a;
}

.result-actions :deep(.result-btn--download)::before {
  background-color: #1d4ed8;
}

.result-actions :deep(.result-btn--download:hover) {
  background-color: #2563eb;
  color: #ffffff;
  box-shadow: 0 2px 0 2px #0d3b66;
}

.result-actions :deep(.result-btn--apply) {
  background-color: #4ade80;
  border-color: #ffffff;
  color: #052e16;
}

.result-actions :deep(.result-btn--apply)::before {
  background-color: #16a34a;
}

.result-actions :deep(.result-btn--apply:hover) {
  background-color: #16a34a;
  color: #ffffff;
  box-shadow: 0 2px 0 2px #14532d;
}

.result-actions :deep(.result-btn:hover)::before {
  transform: skewX(30deg) translate(150%, -50%);
  transition-delay: 0.1s;
}

.result-actions :deep(.result-btn:active) {
  transform: scale(0.94);
}

.result-actions :deep(.result-btn.is-disabled),
.result-actions :deep(.result-btn[disabled]) {
  opacity: 0.55;
  cursor: not-allowed;
  box-shadow: 0 1px 0 1px rgba(0, 0, 0, 0.4);
}

.result-actions :deep(.result-btn.is-disabled)::before,
.result-actions :deep(.result-btn[disabled])::before {
  display: none;
}

:global(.dark) .result-actions :deep(.result-btn),
:global(html.dark) .result-actions :deep(.result-btn),
:global(html.theme-dark) .result-actions :deep(.result-btn),
:global(.theme-dark) .result-actions :deep(.result-btn) {
  border-color: rgba(255, 255, 255, 0.85);
}

@keyframes avatar-loading {
  from {
    background-position: 200% 0;
  }
  to {
    background-position: -20% 0;
  }
}

:global(.dark) .avatar-result .state-panel,
:global(html.dark) .avatar-result .state-panel {
  background: rgba(33, 38, 45, 0.86);
  border-color: rgba(48, 54, 61, 0.95);
}

:global(.dark) .avatar-result .preview-panel,
:global(html.dark) .avatar-result .preview-panel {
  background: linear-gradient(180deg, rgba(30, 35, 48, 0.95), rgba(22, 27, 34, 0.92)) !important;
  border-color: rgba(55, 65, 81, 0.75) !important;
}

:global(.dark) .avatar-result .preview-panel__label,
:global(html.dark) .avatar-result .preview-panel__label {
  color: rgba(203, 213, 225, 0.92) !important;
}

:global(.dark) .avatar-result .preview-panel__placeholder,
:global(html.dark) .avatar-result .preview-panel__placeholder {
  background: rgba(33, 38, 45, 0.92);
  color: rgba(148, 163, 184, 0.9);
}

:global(.dark) .avatar-result .result-tag,
:global(html.dark) .avatar-result .result-tag {
  background: rgba(55, 65, 81, 0.75) !important;
  border-color: rgba(75, 85, 99, 0.65) !important;
  color: rgba(203, 213, 225, 0.92) !important;
}

@media (max-width: 768px) {
  .preview-grid {
    grid-template-columns: 1fr;
  }

  .result-toolbar {
    flex-direction: column;
  }

  .result-actions {
    width: 100%;
    justify-content: stretch;
  }

  .result-actions :deep(.el-button) {
    flex: 1;
  }
}
</style>
