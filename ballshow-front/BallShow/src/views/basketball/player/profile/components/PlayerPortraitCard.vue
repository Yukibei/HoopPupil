<template>
  <div class="portrait-card" :class="{ 'portrait-card--disabled': disabled }">
    <button
      type="button"
      class="portrait-card__poster"
      :class="{ 'portrait-card__poster--empty': !previewSrc }"
      :disabled="disabled || uploading"
      @click="triggerSelect"
    >
      <img v-if="previewSrc" :src="previewSrc" :alt="displayName" class="portrait-card__image" />
      <div v-else class="portrait-card__placeholder">
        <span class="portrait-card__placeholder-icon">
          <el-icon><PictureFilled /></el-icon>
        </span>
        <strong>{{ disabled ? '暂无球场写真' : '选择球场写真' }}</strong>
        <p>{{ disabled ? '编辑资料时可添加照片' : '建议使用竖版半身照' }}</p>
      </div>
      <span v-if="previewSrc && !disabled" class="portrait-card__mask">
        <span class="portrait-card__mask-badge">
          <el-icon><Camera /></el-icon>
        </span>
        <span class="portrait-card__mask-text">{{ uploading ? '上传中...' : '更换写真' }}</span>
      </span>
    </button>

    <div v-if="!disabled" class="portrait-card__actions">
      <button type="button" class="portrait-card__action portrait-card__action--primary" :disabled="uploading" @click="triggerSelect">
        {{ uploading ? '上传中...' : previewSrc ? '更换写真' : '上传写真' }}
      </button>
      <button
        v-if="previewSrc"
        type="button"
        class="portrait-card__action portrait-card__action--ghost"
        :disabled="uploading"
        @click="clearPortrait"
      >
        移除
      </button>
    </div>

    <small v-if="!disabled">JPG、PNG 或 WebP · 最大 {{ maxSizeMB }} MB</small>
    <input
      ref="fileInputRef"
      type="file"
      hidden
      accept="image/png,image/jpeg,image/webp"
      :disabled="disabled || uploading"
      @change="handleFileChange"
    />
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, ref } from 'vue'
import { ElMessage } from '@/utils/element-message'
import { Camera, PictureFilled } from '@element-plus/icons-vue'
import { upload } from '@/api/upload'
import { pickPortraitPersistValue, resolvePortraitAssetUrl } from '../utils/portrait-url'

const props = defineProps({
  modelValue: { type: String, default: '' },
  displayName: { type: String, default: '当前用户' },
  disabled: { type: Boolean, default: false },
  maxSizeMB: { type: Number, default: 8 }
})

const emit = defineEmits(['update:modelValue', 'uploaded', 'preview-change', 'busy-change'])
const fileInputRef = ref(null)
const uploading = ref(false)
const localPreviewUrl = ref('')

const previewSrc = computed(() => localPreviewUrl.value || resolvePortraitAssetUrl(props.modelValue))

function syncPreview(url = '') {
  if (localPreviewUrl.value?.startsWith('blob:')) {
    URL.revokeObjectURL(localPreviewUrl.value)
  }
  localPreviewUrl.value = url
  emit('preview-change', url)
}

function triggerSelect() {
  if (props.disabled || uploading.value) return
  fileInputRef.value?.click()
}

function validateFile(file) {
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
    ElMessage.error('仅支持 JPG、PNG、WEBP 图片。')
    return false
  }
  if (file.size / 1024 / 1024 > props.maxSizeMB) {
    ElMessage.error(`图片大小不能超过 ${props.maxSizeMB}MB。`)
    return false
  }
  return true
}

async function handleFileChange(event) {
  const [file] = event.target.files || []
  event.target.value = ''
  if (!file || !validateFile(file)) return

  syncPreview(URL.createObjectURL(file))
  const formData = new FormData()
  formData.append('file', file)
  uploading.value = true
  emit('busy-change', true)
  try {
    const response = await upload(formData)
    const portraitUrl = pickPortraitPersistValue(response)
    if (!portraitUrl) throw new Error('未获取到上传结果')
    emit('update:modelValue', portraitUrl)
    emit('uploaded', portraitUrl)
    ElMessage.success('个人写真已上传。')
  } catch (error) {
    syncPreview('')
    ElMessage.error(error?.message || '上传失败，请稍后重试。')
  } finally {
    uploading.value = false
    emit('busy-change', false)
  }
}

function clearPortrait() {
  syncPreview('')
  emit('update:modelValue', '')
}

onBeforeUnmount(() => {
  if (localPreviewUrl.value?.startsWith('blob:')) {
    URL.revokeObjectURL(localPreviewUrl.value)
  }
})
</script>

<style scoped>
.portrait-card { display: grid; gap: 12px; min-width: 0; text-align: center; }
.portrait-card__poster {
  display: grid;
  position: relative;
  place-items: center;
  width: 100%;
  aspect-ratio: 4 / 5;
  overflow: hidden;
  padding: 0;
  border: 1px solid var(--profile-line);
  border-radius: 20px;
  background: linear-gradient(145deg, #e2efff, #eef1f9);
  color: var(--profile-ink);
  font: inherit;
  cursor: pointer;
}
.portrait-card__poster:disabled { cursor: default; }
.portrait-card__poster:focus-visible { outline: 3px solid var(--profile-accent); outline-offset: 3px; }
.portrait-card__poster--empty:not(:disabled) { border: 1px dashed #659bd5; }
.portrait-card__poster:hover:not(:disabled) { border-color: var(--profile-accent); }
.portrait-card__image { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.portrait-card__placeholder { display: grid; justify-items: center; gap: 8px; padding: 10px; font-size: 14px; }
.portrait-card__placeholder-icon {
  display: grid;
  place-items: center;
  width: 52px;
  height: 52px;
  background: #ffffffbf;
  color: var(--profile-accent);
  font-size: 24px;
  border-radius: 16px;
}
.portrait-card__placeholder p, .portrait-card small {
  margin: 0;
  color: var(--profile-muted);
  font-size: 13px;
  line-height: 1.5;
}
.portrait-card__mask {
  position: absolute;
  bottom: 12px;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 7px 12px;
  border-radius: 20px;
  background: #102039b3;
  backdrop-filter: blur(12px);
  color: white;
  font-size: 13px;
}
.portrait-card__actions { display: flex; justify-content: center; flex-wrap: wrap; gap: 8px; }
</style>
