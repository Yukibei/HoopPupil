<template>
  <section class="basketball-profile" aria-labelledby="basketball-profile-title" v-loading="loading">
    <header class="profile-heading">
      <h2 id="basketball-profile-title" class="profile-section-title">篮球资料</h2>
      <el-button v-if="profile && !error && canEdit && !draft" type="primary" @click="edit">编辑资料</el-button>
    </header>
    <el-alert v-if="error" :title="error" type="error" :closable="false">
      <el-button text type="primary" @click="load">重试</el-button>
    </el-alert>
    <template v-else-if="profile">
      <div class="basketball-profile__body">
        <aside class="portrait-panel" aria-label="球场写真">
          <PlayerPortraitCard
            :key="Boolean(draft)"
            :model-value="(draft || profile).portraitUrl"
            :display-name="`${displayName}的球场写真`"
            :disabled="!draft || saving"
            @update:model-value="setPortrait"
            @busy-change="uploading = $event"
          />
        </aside>

        <div v-if="!draft">
          <dl class="profile-metrics">
            <div v-for="cell in displayMetrics" :key="cell.label">
              <dt>{{ cell.label }}</dt><dd>{{ cell.value }}</dd>
            </div>
          </dl>
          <div class="profile-bio"><h3>个人简介</h3><p>{{ profile.bio || '还未填写个人简介。' }}</p></div>
        </div>

        <el-form v-else :model="draft" :disabled="saving" label-position="top" @submit.prevent="save">
          <div class="profile-fields">
            <el-form-item label="常打位置">
              <el-select v-model="draft.preferredPosition" clearable placeholder="选择位置">
                <el-option v-for="(label, value) in positions" :key="value" :label="label" :value="value" />
              </el-select>
            </el-form-item>
            <el-form-item label="打球水平">
              <el-select v-model="draft.skillLevel" placeholder="选择水平">
                <el-option v-for="(label, value) in levels" :key="value" :label="label" :value="value" />
              </el-select>
            </el-form-item>
            <el-form-item label="支持球队">
              <el-select v-model="draft.favoriteTeamId" :disabled="teamsUnavailable" filterable :placeholder="teamsUnavailable ? '球队暂不可用' : '搜索球队'">
                <el-option v-for="team in teams" :key="team.teamId" :label="team.teamName" :value="team.teamId" />
              </el-select>
            </el-form-item>
            <el-form-item v-for="field in measurements" :key="field.key" :label="`${field.label}（${field.unit}）`">
              <el-input-number v-model="draft[field.key]" :min="field.min" :max="field.max" :precision="0" :controls="false" />
            </el-form-item>
          </div>
          <el-form-item label="个人简介">
            <el-input v-model="draft.bio" type="textarea" :rows="3" :maxlength="500" show-word-limit />
          </el-form-item>
          <footer class="profile-form-actions">
            <el-button :disabled="uploading || saving" @click="draft = null">取消</el-button>
            <el-button type="primary" native-type="submit" :loading="saving" :disabled="uploading">保存资料</el-button>
          </footer>
        </el-form>
      </div>
    </template>
  </section>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { getUserProfile, updateUserProfile } from '@/api/basketball/player/profile'
import { listTeamAll } from '@/api/basketball/player/team'
import { ElMessage } from '@/utils/element-message'
import { checkPermi } from '@/utils/permission'
import PlayerPortraitCard from '@/views/basketball/player/profile/components/PlayerPortraitCard.vue'
import { normalizePortraitValue } from '@/views/basketball/player/profile/utils/portrait-url'

defineProps({ displayName: { type: String, default: '' } })

const canEdit = checkPermi(['basketball:profile:edit'])
const positions = { PG: '控球后卫', SG: '得分后卫', SF: '小前锋', PF: '大前锋', C: '中锋' }
const levels = { 0: '业余爱好者', 1: '校队水平', 2: '半职业', 3: '职业' }
const measurements = [
  { key: 'yearsPlaying', label: '球龄', unit: '年', min: 0, max: 50 },
  { key: 'height', label: '身高', unit: 'cm', min: 100, max: 250 },
  { key: 'weight', label: '体重', unit: 'kg', min: 30, max: 200 }
]
const profile = ref(null)
const draft = ref(null)
const teams = ref([])
const teamsUnavailable = ref(false)
const loading = ref(false)
const saving = ref(false)
const uploading = ref(false)
const error = ref('')

const displayMetrics = computed(() => {
  const data = profile.value
  const team = teams.value.find(option => String(option.teamId) === String(data.favoriteTeamId))
  return [
    { label: '常打位置', value: positions[data.preferredPosition] || data.preferredPosition || '未填写' },
    { label: '打球水平', value: levels[data.skillLevel] || '未填写' },
    { label: '支持球队', value: team?.teamName || (data.favoriteTeamId ? '队名暂不可用' : '未填写') },
    ...measurements.map(field => ({
      label: field.label,
      value: data[field.key] == null ? '未填写' : `${data[field.key]} ${field.unit}`
    }))
  ]
})

async function load() {
  loading.value = true
  error.value = ''
  try {
    const response = await getUserProfile()
    const data = response.data || {}
    profile.value = { ...data, portraitUrl: normalizePortraitValue(data.portraitUrl) }
  } catch {
    error.value = '篮球资料加载失败，请重试。'
  } finally {
    loading.value = false
  }
}

function edit() {
  draft.value = {
    ...profile.value,
    skillLevel: profile.value.skillLevel == null ? '0' : String(profile.value.skillLevel),
    favoriteTeamId: profile.value.favoriteTeamId ?? undefined
  }
}

function setPortrait(value) {
  if (draft.value) draft.value.portraitUrl = normalizePortraitValue(value)
}

async function save() {
  if (saving.value || uploading.value || !draft.value) return
  saving.value = true
  try {
    const { preferredPosition, skillLevel, favoriteTeamId, bio, portraitUrl, height, weight, yearsPlaying } = draft.value
    const data = { preferredPosition: preferredPosition || '', skillLevel, favoriteTeamId, bio, portraitUrl, height, weight, yearsPlaying }
    await updateUserProfile(data)
    draft.value = null
    profile.value = { ...profile.value, ...data }
    ElMessage.success('篮球资料已保存')
  } catch {
    ElMessage.error('保存失败，可以重试。')
  } finally {
    saving.value = false
  }
}

onMounted(() => {
  load()
  if (!checkPermi(['basketball:team:list'])) {
    teamsUnavailable.value = true
    return
  }
  listTeamAll().then(response => { teams.value = response.rows || response.data || [] })
    .catch(() => { teamsUnavailable.value = true })
})
</script>

<style scoped>
.basketball-profile { min-height: 160px; }
.profile-heading { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 10px; margin-bottom: 20px; }
.profile-heading .profile-section-title { margin: 0; }
.basketball-profile__body { display: grid; grid-template-columns: minmax(150px, 220px) minmax(0, 1fr); align-items: start; gap: 24px; }
.portrait-panel { min-width: 0; }
.profile-metrics { margin: 0; border-top: 1px solid var(--profile-line); }
.profile-metrics div { display: grid; grid-template-columns: 90px minmax(0, 1fr); gap: 8px; padding-block: 9px; border-bottom: 1px solid var(--profile-line); font-size: 14px; }
.profile-metrics dt { color: var(--profile-muted); }
.profile-metrics dd { margin: 0; overflow-wrap: anywhere; font-variant-numeric: tabular-nums; }
.profile-fields { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); column-gap: 12px; }
.profile-bio { padding-top: 18px; }
.profile-bio h3 { margin: 0; font-size: 15px; font-weight: 650; }
.profile-bio p { margin: 8px 0 0; color: var(--profile-muted); white-space: pre-wrap; overflow-wrap: anywhere; }
.profile-fields :deep(.el-input-number), .profile-fields :deep(.el-select) { width: 100%; }
.profile-form-actions { display: flex; justify-content: flex-end; flex-wrap: wrap; row-gap: 8px; }
@container (max-width: 490px) { .basketball-profile__body { grid-template-columns: minmax(0, 1fr); } .portrait-panel { width: min(100%, 220px); justify-self: center; } .profile-fields { grid-template-columns: 1fr; } }
</style>
