<template>
  <el-dialog v-model="visible" title="分享训练成果" width="420" center class="share-poster-dialog" @close="$emit('update:modelValue', false)">
    <div class="poster-preview">
      <div v-if="generating" class="poster-loading">
        <el-icon class="is-loading"><Loading /></el-icon>
        <span>生成海报中...</span>
      </div>
      <img v-else-if="posterUrl" :src="posterUrl" class="poster-img" alt="训练海报" />
    </div>
    <template #footer>
      <el-button round @click="$emit('update:modelValue', false)">关闭</el-button>
      <el-button type="primary" round :disabled="!posterUrl" @click="downloadPoster">保存图片</el-button>
    </template>
  </el-dialog>
</template>

<script setup>
import { ref, watch } from 'vue'
import { Loading } from '@element-plus/icons-vue'
import { generateTrainingPoster } from '../trainingPoster.js'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  summary: { type: Object, default: null },
  mode: { type: String, default: '' },
  title: { type: Object, default: null },
  isNewRecord: { type: Boolean, default: false },
  userName: { type: String, default: '' },
  avatarUrl: { type: String, default: '' },
})

defineEmits(['update:modelValue'])

const visible = ref(false)
const posterUrl = ref('')
const generating = ref(false)

watch(() => props.modelValue, (val) => {
  visible.value = val
  if (val && props.summary) {
    generate()
  }
})

async function generate() {
  generating.value = true
  posterUrl.value = ''
  try {
    posterUrl.value = await generateTrainingPoster({
      summary: props.summary,
      mode: props.mode,
      title: props.title,
      isNewRecord: props.isNewRecord,
      userName: props.userName,
      avatarUrl: props.avatarUrl,
    })
  } catch (e) {
    console.warn('[SharePoster] 海报生成失败:', e)
  } finally {
    generating.value = false
  }
}

function downloadPoster() {
  if (!posterUrl.value) return
  const link = document.createElement('a')
  link.href = posterUrl.value
  link.download = `hoop-pupil-training-${Date.now()}.png`
  link.click()
}
</script>

<style scoped>
.poster-preview {
  display: flex;
  justify-content: center;
  min-height: 300px;
  align-items: center;
}
.poster-loading {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  color: #94a3b8;
  font-size: 14px;
}
.poster-loading .is-loading { font-size: 28px; }
.poster-img {
  width: 100%;
  max-width: 340px;
  border-radius: 16px;
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.2);
}
</style>
