<template>
  <el-dialog :model-value="true" :title="form.matchId ? '编辑比赛' : '新建比赛'" width="min(640px, 94vw)" append-to-body
    :close-on-click-modal="!saving" :close-on-press-escape="!saving" :show-close="!saving" @close="emit('close')">
    <el-form id="match-editor-form" ref="formRef" :model="form" :rules="rules" :disabled="saving" label-position="top" @submit.prevent="save">
      <el-form-item label="比赛名称" prop="matchName"><el-input v-model="form.matchName" maxlength="100" /></el-form-item>
      <div class="editor-fields">
        <el-form-item label="比赛时间" prop="matchDate"><el-date-picker v-model="form.matchDate" type="datetime" value-format="YYYY-MM-DD HH:mm:ss" /></el-form-item>
        <el-form-item label="赛季" prop="season"><el-input v-model="form.season" placeholder="如 2025-2026" /></el-form-item>
        <el-form-item v-for="field in sideFields" :key="field.team" :label="field.label">
          <el-select v-model="form[field.team]" filterable placeholder="选择球队">
            <el-option v-for="team in teams" :key="team.teamId" :label="team.teamName" :value="team.teamId" />
          </el-select>
        </el-form-item>
        <el-form-item v-for="field in sideFields" :key="field.score" :label="`${field.label}得分`">
          <el-input-number v-model="form[field.score]" :min="0" :precision="0" :controls="false" />
        </el-form-item>
        <el-form-item label="场地"><el-input v-model="form.venue" /></el-form-item>
        <el-form-item label="封面链接"><el-input v-model="form.coverImg" /></el-form-item>
      </div>
      <el-form-item label="比赛描述"><el-input v-model="form.description" type="textarea" :rows="2" /></el-form-item>
      <el-form-item label="管理备注"><el-input v-model="form.remark" type="textarea" :rows="2" /></el-form-item>
    </el-form>
    <template #footer>
      <el-button :disabled="saving" @click="emit('close')">取消</el-button>
      <el-button type="primary" native-type="submit" form="match-editor-form" :loading="saving">保存比赛</el-button>
    </template>
  </el-dialog>
</template>

<script setup>
import { reactive, ref } from 'vue'
import { addMatch, updateMatch } from '@/api/basketball/match/match'
import { ElMessage } from '@/utils/element-message'

const props = defineProps({ match: { type: Object, required: true }, teams: { type: Array, required: true } })
const emit = defineEmits(['close', 'saved'])
const form = reactive({ ...props.match })
const formRef = ref(null)
const saving = ref(false)
const sideFields = [{ label: '主队', team: 'homeTeamId', score: 'homeScore' }, { label: '客队', team: 'awayTeamId', score: 'awayScore' }]
const rules = {
  matchName: [{ required: true, whitespace: true, message: '请填写比赛名称', trigger: 'blur' }],
  matchDate: [{ required: true, message: '请选择比赛日期', trigger: 'change' }]
}

async function save() {
  if (saving.value) return
  saving.value = true
  try {
    if (!await formRef.value.validate().catch(() => false)) return
    if (form.homeTeamId != null && String(form.homeTeamId) === String(form.awayTeamId)) {
      ElMessage.warning('主队和客队需要选择不同球队')
      return
    }
    const saveMatch = form.matchId ? updateMatch : addMatch
    await saveMatch({ ...form, matchName: form.matchName.trim() })
    ElMessage.success('比赛已保存')
    emit('saved')
  } catch {
    return
  } finally {
    saving.value = false
  }
}
</script>

<style scoped>
.editor-fields { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0 14px; }
.editor-fields :deep(.el-date-editor), .editor-fields :deep(.el-input-number) { width: 100%; }
@media (max-width: 500px) { .editor-fields { grid-template-columns: 1fr; } }
</style>
