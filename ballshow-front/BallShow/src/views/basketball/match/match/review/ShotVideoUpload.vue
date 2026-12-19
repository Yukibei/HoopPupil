<template>
  <el-dialog :model-value="true" title="上传比赛视频" width="min(500px, 94vw)" append-to-body
    :close-on-click-modal="!submitting" :close-on-press-escape="!submitting" :show-close="!submitting" @close="emit('close')">
    <p>{{ match.matchName || '当前比赛' }} · {{ match.season || '未设置赛季' }}</p>
    <el-upload drag :auto-upload="false" :limit="1" accept=".mp4,video/mp4"
      :disabled="submitting" :on-change="selectFile" :on-remove="clearFile" :on-exceed="showLimit">
      <el-icon><UploadFilled /></el-icon>
      <div>拖放 MP4 视频，或点击选择文件</div>
      <template #tip><p>建议使用 H.264 编码，方便在浏览器回放。</p></template>
    </el-upload>
    <template #footer>
      <el-button :disabled="submitting" @click="emit('close')">取消</el-button>
      <el-button type="primary" :disabled="!file" :loading="submitting" @click="submit">提交分析</el-button>
    </template>
  </el-dialog>
</template>

<script setup>
import { ref } from 'vue'
import { UploadFilled } from '@element-plus/icons-vue'
import { createShotAnalysisTask } from '@/api/ai/shotAnalysis'
import { ElMessage } from '@/utils/element-message'

const props = defineProps({ match: { type: Object, required: true } })
const emit = defineEmits(['close', 'submitted'])
const file = ref(null)
const submitting = ref(false)

function selectFile(item) {
  file.value = /\.mp4$/i.test(item.name) ? item.raw : null
  if (!file.value) ElMessage.warning('请选择 MP4 文件')
}

function clearFile() { file.value = null }
function showLimit() { ElMessage.warning('一次可提交一个比赛视频') }

async function submit() {
  if (submitting.value || !file.value) return
  submitting.value = true
  try {
    const response = await createShotAnalysisTask(file.value, { matchId: props.match.matchId, season: props.match.season })
    ElMessage.success('视频已提交，分析完成后可开始审核')
    emit('submitted', response.data)
  } catch {
    return
  } finally {
    submitting.value = false
  }
}
</script>
