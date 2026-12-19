<template>
  <section class="panel panel--upload" data-agent-key="upload-panel">
    <div class="panel-head">
      <div>
        <p class="panel-kicker">识别输入</p>
        <div class="panel-heading">上传动作素材</div>
      </div>
      <span class="panel-pill">{{ analyzing ? '识别中' : uploadMode === 'video' ? '视频模式' : '单图模式' }}</span>
    </div>

    <el-upload
      class="pose-upload pose-upload-custom"
      drag
      :auto-upload="false"
      :accept="accept"
      :limit="1"
      :show-file-list="false"
      :file-list="fileList"
      :on-change="handleFileChange"
      :on-exceed="handleExceed"
      data-agent-role="upload-hit"
    >
      <div class="upload-stack">
        <PoseUploadArt class="upload-art-wrap" />
        <div class="upload-copy">
          <strong>{{ uploadTitle }}</strong>
          <span>{{ uploadHint }}</span>
          <small>{{ uploadTip }}</small>
        </div>
      </div>
    </el-upload>

    <div v-if="currentFileName" class="file-brief">
      <div class="file-brief__copy">
        <span class="file-brief__label">当前素材</span>
        <strong>{{ currentFileName }}</strong>
      </div>
      <span class="file-brief__state">{{ previewUrl ? '可预览' : '待预览' }}</span>
    </div>

    <div class="upload-footer" :class="{ 'has-preview': previewUrl }">
      <div class="preview-shell" :class="{ 'has-preview': previewUrl, 'is-empty': !previewUrl }">
        <div v-if="previewUrl" class="preview-media-wrap">
          <img v-if="uploadMode === 'image'" :src="previewUrl" alt="stgcn preview" class="preview-media is-image">
          <video v-else :src="previewUrl" controls class="preview-media is-video"></video>
        </div>
        <PosePreviewEmpty
          v-else
          badge="待上传预览"
          title="上传素材后可在这里预览动作内容"
          description="开始识别前，先确认主体清晰、动作完整。"
        />
      </div>

      <div class="action-row">
        <el-button class="primary-btn" type="primary" round :loading="analyzing" :disabled="!canAnalyze" data-agent-key="analyze-button" @click="$emit('analyze')">
          开始识别
        </el-button>
        <el-button class="clear-btn" circle :disabled="analyzing" title="清空素材与结果" aria-label="清空素材与结果" @click="$emit('clear')">
          <el-icon><Delete /></el-icon>
        </el-button>
      </div>
    </div>
  </section>
</template>

<script setup>
import { computed } from 'vue'
import { Delete } from '@element-plus/icons-vue'
import PosePreviewEmpty from '@/views/ai-pose/components/common/PosePreviewEmpty.vue'
import PoseUploadArt from '@/views/ai-pose/components/common/PoseUploadArt.vue'

const props = defineProps({
  uploadMode: {
    type: String,
    default: 'image'
  },
  fileList: {
    type: Array,
    default: () => []
  },
  previewUrl: {
    type: String,
    default: ''
  },
  analyzing: {
    type: Boolean,
    default: false
  },
  canAnalyze: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['file-change', 'exceed', 'analyze', 'clear'])

const accept = computed(() => (props.uploadMode === 'video' ? '.mp4,.avi,.mov' : '.jpg,.jpeg,.png'))
const uploadTitle = computed(() => (props.uploadMode === 'video' ? '拖拽或点击上传动作视频' : '拖拽或点击上传动作图片'))
const uploadHint = computed(() => (props.uploadMode === 'video'
  ? '支持 MP4 / AVI / MOV，适合完整动作片段识别。'
  : '支持 JPG / PNG，适合单帧动作分类识别。'))
const uploadTip = computed(() => (props.uploadMode === 'video'
  ? '建议上传 2-8 秒、单人主体清晰的动作视频。'
  : '建议上传半身或全身清晰动作图像。'))
const currentFileName = computed(() => props.fileList[0]?.name || props.fileList[0]?.raw?.name || '')

function handleFileChange(file) {
  emit('file-change', file)
}

function handleExceed() {
  emit('exceed')
}
</script>

<style scoped lang="scss">
@use './stgcn-upload-panel.scss';
</style>
