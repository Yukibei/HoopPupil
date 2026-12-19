<template>
  <el-dialog
    v-model="visible"
    width="460px"
    destroy-on-close
    class="feedback-dialog"
    @close="onClose"
  >
    <template #header>
      <div class="dialog-header">
        <el-icon :size="20"><Edit /></el-icon>
        <span>纠正检索结果</span>
      </div>
    </template>
    <el-form label-width="96px" class="feedback-form">
      <el-form-item label="原匹配图片">
        <span class="form-value">{{ target.imgId || '--' }}</span>
      </el-form-item>
      <el-form-item label="原始分数">
        <span class="form-value">{{ target.score ? (target.score * 100).toFixed(1) + '%' : '--' }}</span>
      </el-form-item>
      <el-form-item label="正确球员">
        <el-select
          v-model="correctPlayerId"
          filterable
          remote
          reserve-keyword
          placeholder="输入姓名搜索正确球员"
          :remote-method="searchPlayer"
          :loading="searching"
          style="width: 100%"
        >
          <el-option v-for="p in options" :key="p.playerId" :label="p.playerName" :value="p.playerId" />
        </el-select>
      </el-form-item>
    </el-form>
    <template #footer>
      <div class="dialog-footer">
        <el-button @click="visible = false">取消</el-button>
        <el-button type="primary" :disabled="!correctPlayerId" :loading="submitting" @click="handleSubmit">
          提交纠偏
        </el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup>
import { ref, watch } from 'vue'
import { Edit } from '@element-plus/icons-vue'
import { ElMessage } from '@/utils/element-message'
import { submitFeedback } from '@/api/reid/feedback'
import { listPlayer } from '@/api/basketball/player/player'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  taskId: { type: [Number, String], default: null },
  target: { type: Object, default: () => ({}) },
  resultIndex: { type: Number, default: 0 }
})
const emit = defineEmits(['update:modelValue', 'submitted'])

const visible = ref(false)
const correctPlayerId = ref(null)
const options = ref([])
const searching = ref(false)
const submitting = ref(false)

watch(() => props.modelValue, (v) => { visible.value = v })
watch(visible, (v) => { emit('update:modelValue', v) })

function onClose() {
  correctPlayerId.value = null
  options.value = []
}

function searchPlayer(query) {
  if (!query) return
  searching.value = true
  listPlayer({ playerName: query, pageNum: 1, pageSize: 20 }).then(res => {
    options.value = res.rows || []
  }).finally(() => { searching.value = false })
}

function handleSubmit() {
  submitting.value = true
  submitFeedback({
    taskId: props.taskId,
    resultIndex: props.resultIndex,
    imgId: props.target.imgId || '',
    originalScore: props.target.score,
    isCorrect: '0',
    correctPlayerId: correctPlayerId.value
  }).then(() => {
    ElMessage.success('纠偏已提交')
    emit('submitted', props.resultIndex)
    visible.value = false
  }).catch(() => {
    ElMessage.error('提交失败')
  }).finally(() => { submitting.value = false })
}
</script>

<style scoped>
.dialog-header {
  display: flex;
  align-items: center;
  gap: var(--bs-spacing-sm);
  font-size: var(--bs-font-lg);
  font-weight: 600;
  color: var(--bs-text-primary);
}

.dialog-header .el-icon {
  color: var(--bs-primary);
}

.feedback-form :deep(.el-form-item__label) {
  color: var(--bs-text-secondary);
  font-weight: 500;
}

.form-value {
  color: var(--bs-text-primary);
  font-size: var(--bs-font-sm);
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: var(--bs-spacing-md);
}
</style>
