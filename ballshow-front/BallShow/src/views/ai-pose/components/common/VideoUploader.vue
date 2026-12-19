<template>
  <div class="upload-area">
    <!-- 模式切换 - 由外部控制时隐藏 -->
    <el-radio-group v-if="showModeSwitch" v-model="currentMode" class="mode-switch" @change="handleModeChange">
      <el-radio-button value="image">图片分析</el-radio-button>
      <el-radio-button value="video">视频分析</el-radio-button>
    </el-radio-group>

    <!-- 上传区域 -->
    <el-upload
      ref="uploadRef"
      class="pose-upload pose-upload-custom"
      drag
      :accept="acceptTypes"
      :before-upload="beforeUpload"
      :on-change="handleChange"
      :on-exceed="handleExceed"
      :auto-upload="false"
      :limit="1"
      :file-list="fileList"
      :disabled="disabled"
    >
      <div class="upload-card">
        <div class="upload-card-header">
          <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <path d="M7 10V9C7 6.23858 9.23858 4 12 4C14.7614 4 17 6.23858 17 9V10C19.2091 10 21 11.7909 21 14C21 15.4806 20.1956 16.8084 19 17.5M7 10C4.79086 10 3 11.7909 3 14C3 15.4806 3.8044 16.8084 5 17.5M7 10C7.43285 10 7.84965 10.0688 8.24006 10.1959M12 12V21M12 12L15 15M12 12L9 15" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
          <p>拖拽或点击上传{{ currentMode === 'image' ? '图片' : '视频' }}</p>
        </div>
        <div class="upload-card-footer">
          <svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <path d="M15.331 6H8.5v20h15V14.154h-8.169z"></path>
            <path d="M18.153 6h-.009v5.342H23.5v-.002z"></path>
          </svg>
          <p>{{ fileList.length ? fileList[0].name : 'Not selected file' }}</p>
          <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <path d="M5.16565 10.1534C5.07629 8.99181 5.99473 8 7.15975 8H16.8402C18.0053 8 18.9237 8.9918 18.8344 10.1534L18.142 19.1534C18.0619 20.1954 17.193 21 16.1479 21H7.85206C6.80699 21 5.93811 20.1954 5.85795 19.1534L5.16565 10.1534Z" stroke="currentColor" stroke-width="2"></path>
            <path d="M19.5 5H4.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"></path>
            <path d="M10 3C10 2.44772 10.4477 2 11 2H13C13.5523 2 14 2.44772 14 3V5H10V3Z" stroke="currentColor" stroke-width="2"></path>
          </svg>
        </div>
      </div>
      <template #tip>
        <div class="el-upload__tip" v-if="currentMode === 'image'">支持 JPG / PNG 格式，不超过 10MB</div>
        <div class="el-upload__tip" v-else>支持 MP4 / AVI / MOV 格式，不超过 100MB</div>
      </template>
    </el-upload>

    <!-- 预览 -->
    <div v-if="previewUrl" class="preview-area">
      <img v-if="currentMode === 'image'" :src="previewUrl" class="preview-img" alt="预览" />
      <video v-else :src="previewUrl" controls class="preview-video" />
    </div>

    <!-- 提交按钮 -->
    <div class="action-bar">
      <div class="btn-wrapper">
        <button
          type="button"
          class="btn btn-analyze"
          :class="{ 'is-loading': disabled }"
          :disabled="!selectedFile || disabled"
          @click="handleSubmit"
        >
          <svg class="btn-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              d="M9.813 15.904 9 18.75l-.813-2.846a4.5 4.5 0 0 0-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 0 0 3.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 0 0 3.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 0 0-3.09 3.09ZM18.259 8.715 18 9.75l-.259-1.035a3.375 3.375 0 0 0-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 0 0 2.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 0 0 2.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 0 0-2.456 2.456ZM16.894 20.567 16.5 21.75l-.394-1.183a2.25 2.25 0 0 0-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 0 0 1.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 0 0 1.423 1.423l1.183.394-1.183.394a2.25 2.25 0 0 0-1.423 1.423Z"
            ></path>
          </svg>
          <div class="txt-wrapper">
            <div class="txt-1">
              <span class="btn-letter">开</span>
              <span class="btn-letter">始</span>
              <span class="btn-letter">分</span>
              <span class="btn-letter">析</span>
            </div>
            <div class="txt-2">
              <span class="btn-letter">分</span>
              <span class="btn-letter">析</span>
              <span class="btn-letter">中</span>
            </div>
          </div>
        </button>
      </div>
      <button
        type="button"
        class="clear-icon-btn"
        :disabled="!selectedFile || disabled"
        aria-label="清除已上传文件"
        title="清除"
        @click="handleClear"
      >
        <el-icon><Delete /></el-icon>
      </button>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, getCurrentInstance, watch } from 'vue'
import { Delete } from '@element-plus/icons-vue'

const props = defineProps({
  modelValue: { type: [File, null], default: null },
  mode: { type: String, default: 'image' },
  disabled: { type: Boolean, default: false },
  showModeSwitch: { type: Boolean, default: true }
})

const emit = defineEmits(['update:modelValue', 'update:mode', 'submit'])
const { proxy } = getCurrentInstance()

const uploadRef = ref(null)
const selectedFile = ref(null)
const previewUrl = ref('')
const fileList = ref([])

const currentMode = computed({
  get: () => props.mode,
  set: (val) => emit('update:mode', val)
})

const acceptTypes = computed(() =>
  currentMode.value === 'image' ? '.jpg,.jpeg,.png' : '.mp4,.avi,.mov'
)

const maxSize = computed(() => currentMode.value === 'image' ? 10 : 100)

function handleModeChange() {
  handleClear()
}

function beforeUpload(file) {
  if (file.size > maxSize.value * 1024 * 1024) {
    proxy.$modal.msgError(`文件不能超过 ${maxSize.value}MB`)
    return false
  }
  return true
}

function handleChange(file) {
  if (file.raw.size > maxSize.value * 1024 * 1024) {
    proxy.$modal.msgError(`文件不能超过 ${maxSize.value}MB`)
    fileList.value = []
    return
  }
  selectedFile.value = file.raw
  previewUrl.value = URL.createObjectURL(file.raw)
  emit('update:modelValue', file.raw)
}

function handleExceed() {
  proxy.$modal.msgWarning('每次只能上传一个文件，请先清除')
}

function handleClear() {
  selectedFile.value = null
  previewUrl.value = ''
  fileList.value = []
  emit('update:modelValue', null)
}

function handleSubmit() {
  if (!selectedFile.value) return
  emit('submit', selectedFile.value)
}

watch(() => props.modelValue, (val) => {
  if (!val) handleClear()
})
</script>

<style lang="scss" scoped>
@use '../../pose-analyze.scss';

.upload-area {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.mode-switch {
  align-self: flex-start;
}

/* 模式切换按钮样式优化 */
.mode-switch :deep(.el-radio-button__inner) {
  background: var(--bs-bg-dark);
  border-color: var(--bs-border);
  color: var(--bs-text-secondary);
  font-weight: 500;
}

.mode-switch :deep(.el-radio-button__original-radio:checked + .el-radio-button__inner) {
  background: linear-gradient(135deg, var(--bs-primary), var(--bs-primary-light));
  border-color: transparent;
  color: #fff;
  box-shadow: none;
}

.uploader-drag {
  width: 100%;
}

.uploader-drag :deep(.el-upload-dragger) {
  background: var(--bs-bg-dark);
  border: 2px dashed var(--bs-border);
  border-radius: 16px;
  padding: 40px 20px;
  transition: all 0.3s ease;
}

.uploader-drag :deep(.el-upload-dragger:hover) {
  border-color: var(--bs-primary);
  background: var(--bs-bg-dark-hover);
}

.uploader-drag :deep(.el-upload-dragger.is-dragover) {
  border-color: var(--bs-primary);
  background: var(--bs-bg-dark-hover);
}

.upload-icon {
  color: var(--bs-primary);
  transition: transform 0.3s ease;
}

.upload-icon:hover {
  transform: scale(1.1);
}

.preview-area {
  position: relative;
  text-align: center;
  margin-top: 14px;
  padding: 10px;
  border-radius: 12px;
  overflow: hidden;
  border: 1px solid var(--bs-border);
  background: linear-gradient(180deg, color-mix(in srgb, var(--pose-surface, #ffffff) 92%, transparent), color-mix(in srgb, var(--pose-surface-soft, #eff6ff) 88%, transparent));
}

.preview-area::before,
.preview-area::after {
  content: '';
  position: absolute;
  border-radius: 999px;
  pointer-events: none;
}

.preview-area::before {
  width: 120px;
  height: 120px;
  top: -38px;
  left: -22px;
  background: radial-gradient(circle, rgba(59, 130, 246, 0.14), transparent 72%);
}

.preview-area::after {
  width: 140px;
  height: 140px;
  right: -34px;
  bottom: -52px;
  background: radial-gradient(circle, rgba(249, 115, 22, 0.13), transparent 72%);
}

.preview-img {
  position: relative;
  z-index: 1;
  max-width: 100%;
  max-height: 200px;
  border-radius: 10px;
  border: 1px solid var(--bs-border);
  box-shadow: 0 6px 18px rgba(15, 23, 42, 0.08);
}

.preview-video {
  position: relative;
  z-index: 1;
  max-width: 100%;
  max-height: 200px;
  border-radius: 10px;
  border: 1px solid var(--bs-border);
  box-shadow: 0 6px 18px rgba(15, 23, 42, 0.08);
}

.upload-area .action-bar {
  margin-top: 2px;
  display: flex;
  align-items: center;
  gap: 10px;
}

.clear-icon-btn {
  width: 40px;
  height: 40px;
  min-width: 40px;
  border-radius: 12px;
  border: 1px solid rgba(239, 68, 68, 0.25);
  background: linear-gradient(160deg, #fff7f7, #ffe4e6);
  color: #dc2626;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.25s ease;
}

.clear-icon-btn .el-icon {
  font-size: 16px;
}

.clear-icon-btn:hover {
  border-color: rgba(220, 38, 38, 0.4);
  color: #b91c1c;
  transform: translateY(-1px);
  box-shadow: 0 10px 18px rgba(220, 38, 38, 0.16);
}

.clear-icon-btn:active {
  transform: translateY(0);
}

.clear-icon-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
  box-shadow: none;
  transform: none;
}

:global(html.dark) .preview-area,
:global(html.theme-dark) .preview-area,
:global(body.dark) .preview-area,
:global(body.theme-dark) .preview-area,
:global(.dark) .preview-area,
:global(.theme-dark) .preview-area {
  background: linear-gradient(180deg,
    color-mix(in srgb, var(--bs-bg-dark) 92%, transparent),
    color-mix(in srgb, var(--bs-bg-dark-hover) 88%, transparent));
  border-color: var(--bs-border);
}

:global(html.dark) .preview-area::before,
:global(html.theme-dark) .preview-area::before,
:global(body.dark) .preview-area::before,
:global(body.theme-dark) .preview-area::before,
:global(.dark) .preview-area::before,
:global(.theme-dark) .preview-area::before {
  background: radial-gradient(circle, rgba(96, 165, 250, 0.24), transparent 72%);
}

:global(html.dark) .preview-area::after,
:global(html.theme-dark) .preview-area::after,
:global(body.dark) .preview-area::after,
:global(body.theme-dark) .preview-area::after,
:global(.dark) .preview-area::after,
:global(.theme-dark) .preview-area::after {
  background: radial-gradient(circle, rgba(251, 146, 60, 0.2), transparent 72%);
}

:global(html.dark) .preview-img,
:global(html.dark) .preview-video,
:global(html.theme-dark) .preview-img,
:global(html.theme-dark) .preview-video,
:global(body.dark) .preview-img,
:global(body.dark) .preview-video,
:global(body.theme-dark) .preview-img,
:global(body.theme-dark) .preview-video,
:global(.dark) .preview-img,
:global(.dark) .preview-video,
:global(.theme-dark) .preview-img,
:global(.theme-dark) .preview-video {
  border-color: var(--bs-border);
  box-shadow: 0 6px 18px rgba(2, 6, 23, 0.24);
}
</style>
