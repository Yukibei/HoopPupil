<template>
  <div class="post-attachment-uploader">
    <el-upload
      v-if="isImageMode"
      :show-file-list="false"
      :multiple="true"
      :limit="uploadLimit"
      :accept="accept"
      :before-upload="beforeUpload"
      :http-request="handleUploadRequest"
      :on-exceed="handleExceed"
      :disabled="disabled || uploading"
      list-type="picture-card"
      class="attachment-upload image-upload"
    >
      <el-icon><Plus /></el-icon>
    </el-upload>

    <el-upload
      v-else-if="!attachmentList[0]"
      drag
      :show-file-list="false"
      :multiple="false"
      :limit="1"
      :accept="accept"
      :before-upload="beforeUpload"
      :http-request="handleUploadRequest"
      :on-exceed="handleExceed"
      :disabled="disabled || uploading"
      class="attachment-upload video-upload"
    >
      <div class="video-upload-inner">
        <el-icon class="upload-icon"><UploadFilled /></el-icon>
        <div class="upload-title">拖拽或点击上传视频</div>
        <div class="upload-desc">支持 MP4 / MOV，最大 100MB</div>
      </div>
    </el-upload>

    <div v-else class="video-attached-banner">
      <span class="video-attached-banner__label">已带入视频</span>
      <span class="video-attached-banner__name">{{ attachmentList[0].name }}</span>
      <span class="video-attached-banner__tip">如需替换，请先删除当前视频后重新上传。</span>
    </div>

    <div class="upload-tip">
      <span v-if="isImageMode">最多 9 张，支持 JPG / PNG / WebP，单张不超过 10MB</span>
      <span v-else>仅支持 1 个视频，格式 MP4 / MOV，大小不超过 100MB</span>
    </div>

    <div v-if="isImageMode && attachmentList.length" class="image-grid">
      <div
        v-for="(item, index) in attachmentList"
        :key="item.url"
        class="image-item"
      >
        <el-image
          :src="item.thumbnailUrl || item.url"
          :preview-src-list="imagePreviewList"
          :initial-index="index"
          fit="cover"
          class="image-thumb"
        />
        <button type="button" class="remove-btn" @click="removeAttachment(index)">删除</button>
      </div>
    </div>

    <div v-if="!isImageMode && attachmentList[0]" class="video-preview-card">
      <video
        :src="attachmentList[0].url"
        :poster="attachmentList[0].thumbnailUrl || ''"
        controls
        preload="metadata"
        class="video-preview"
      />
      <div class="video-preview-footer">
        <span class="video-name">{{ attachmentList[0].name }}</span>
        <button type="button" class="remove-btn" @click="removeAttachment(0)">删除</button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { Plus, UploadFilled } from '@element-plus/icons-vue'
import { ElMessage } from '@/utils/element-message'
import { uploadPostAttachment } from '@/api/community/post'
import { normalizeCommunityAttachments } from '@/utils/communityAttachment'

const props = defineProps({
  modelValue: {
    type: Array,
    default: () => []
  },
  type: {
    type: String,
    default: 'image'
  },
  disabled: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['update:modelValue'])

const attachmentList = ref([])
const uploading = ref(false)

const isImageMode = computed(() => props.type === 'image')
const uploadLimit = computed(() => (isImageMode.value ? 9 : 1))
const accept = computed(() => (isImageMode.value ? '.jpg,.jpeg,.png,.webp' : '.mp4,.mov'))
const imagePreviewList = computed(() => attachmentList.value.map((item) => item.url))

watch(
  () => props.modelValue,
  (value) => {
    attachmentList.value = normalizeCommunityAttachments({ attachments: value || [] })
  },
  { deep: true, immediate: true }
)

function beforeUpload(file) {
  const extension = file.name.split('.').pop()?.toLowerCase() || ''
  const allowedExtensions = isImageMode.value ? ['jpg', 'jpeg', 'png', 'webp'] : ['mp4', 'mov']
  const maxSize = isImageMode.value ? 10 : 100

  if (!allowedExtensions.includes(extension)) {
    ElMessage.error(isImageMode.value ? '仅支持 JPG / PNG / WebP 图片' : '仅支持 MP4 / MOV 视频')
    return false
  }

  if (file.size / 1024 / 1024 > maxSize) {
    ElMessage.error(`文件不能超过 ${maxSize}MB`)
    return false
  }

  return true
}

async function handleUploadRequest(options) {
  uploading.value = true
  try {
    const res = await uploadPostAttachment(options.file)
    const uploaded = normalizeCommunityAttachments({ attachments: [res.data] })[0]
    if (!uploaded) {
      throw new Error('上传结果无效')
    }
    const nextList = isImageMode.value
      ? [...attachmentList.value, uploaded].slice(0, uploadLimit.value)
      : [uploaded]
    attachmentList.value = nextList
    emit('update:modelValue', nextList)
    ElMessage.success('附件上传成功')
    options.onSuccess?.(res.data)
  } catch (error) {
    options.onError?.(error)
  } finally {
    uploading.value = false
  }
}

function handleExceed() {
  ElMessage.warning(isImageMode.value ? '最多上传 9 张图片' : '最多上传 1 个视频')
}

function removeAttachment(index) {
  const nextList = attachmentList.value.filter((_, currentIndex) => currentIndex !== index)
  attachmentList.value = nextList
  emit('update:modelValue', nextList)
}
</script>

<style scoped>
.post-attachment-uploader {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.upload-tip {
  font-size: 12px;
  color: var(--bs-text-tertiary, #8b949e);
}

.video-attached-banner {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 10px;
  align-items: center;
  padding: 14px 16px;
  border-radius: 16px;
  border: 1px solid color-mix(in srgb, var(--bs-primary, #2563eb) 18%, #c7d2fe);
  background:
    linear-gradient(
      180deg,
      color-mix(in srgb, var(--bs-primary, #2563eb) 6%, #ffffff 94%),
      color-mix(in srgb, var(--bs-primary-light, #60a5fa) 10%, #f8fbff 90%)
    );
}

.video-attached-banner__label {
  display: inline-flex;
  align-items: center;
  padding: 4px 10px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--bs-primary, #2563eb) 14%, #ffffff);
  color: var(--bs-primary, #2563eb);
  font-size: 12px;
  font-weight: 700;
}

.video-attached-banner__name {
  color: var(--bs-text-primary, #0f172a);
  font-size: 13px;
  font-weight: 600;
  word-break: break-all;
}

.video-attached-banner__tip {
  color: var(--bs-text-secondary, #475569);
  font-size: 12px;
}

.image-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
  gap: 12px;
}

.image-item,
.video-preview-card {
  position: relative;
  border: 1px solid color-mix(in srgb, var(--bs-border, #d7deea) 82%, #ffffff 18%);
  border-radius: 16px;
  overflow: hidden;
  background:
    linear-gradient(
      180deg,
      color-mix(in srgb, var(--bs-bg-dark-hover, #f8fbff) 86%, #ffffff 14%),
      color-mix(in srgb, var(--bs-bg-dark, #eef4ff) 90%, #ffffff 10%)
    );
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.7),
    0 14px 26px rgba(15, 23, 42, 0.08);
}

.image-thumb {
  width: 100%;
  height: 120px;
  display: block;
}

.video-preview {
  width: 100%;
  aspect-ratio: 16 / 9;
  max-height: 320px;
  display: block;
  object-fit: contain;
  background:
    linear-gradient(
      180deg,
      color-mix(in srgb, var(--bs-bg-dark-hover, #f8fbff) 88%, #ffffff 12%),
      color-mix(in srgb, var(--bs-bg-dark, #eef4ff) 92%, #ffffff 8%)
    );
}

.video-preview-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px;
}

.video-name {
  color: var(--bs-text-primary, #0f172a);
  font-size: 13px;
  word-break: break-all;
}

.remove-btn {
  border: none;
  background: rgba(220, 38, 38, 0.12);
  color: #f87171;
  border-radius: 8px;
  padding: 6px 10px;
  cursor: pointer;
}

.video-upload :deep(.el-upload-dragger) {
  border-radius: 16px;
  border-color: color-mix(in srgb, var(--bs-primary, #2563eb) 18%, #cbd5e1);
  background:
    linear-gradient(
      180deg,
      color-mix(in srgb, var(--bs-bg-dark-hover, #f8fbff) 88%, #ffffff 12%),
      color-mix(in srgb, var(--bs-bg-dark, #eef4ff) 94%, #ffffff 6%)
    );
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.72),
    0 14px 24px rgba(15, 23, 42, 0.06);
}

.video-upload :deep(.el-upload-dragger:hover) {
  border-color: color-mix(in srgb, var(--bs-primary, #2563eb) 56%, #93c5fd);
  background:
    linear-gradient(
      180deg,
      color-mix(in srgb, var(--bs-primary, #2563eb) 8%, #ffffff 92%),
      color-mix(in srgb, var(--bs-primary-light, #60a5fa) 12%, #f8fbff 88%)
    );
}

.video-upload-inner {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 12px 0;
}

.upload-icon {
  font-size: 28px;
  color: var(--bs-primary, #409eff);
}

.upload-title {
  color: var(--bs-text-primary, #0f172a);
  font-weight: 600;
}

.upload-desc {
  color: var(--bs-text-tertiary, #64748b);
  font-size: 12px;
}
</style>
