<template>
  <div class="jersey-customizer">
    <p class="section-tip">选择球队和号码，AI 将基于已生成的头像自动生成穿着球衣的版本。</p>

    <div class="form-section">
      <div class="field-label">球队</div>
      <div class="team-grid">
        <button
          v-for="team in teams"
          :key="team.id"
          type="button"
          class="team-item"
          :class="{ active: selectedTeam === team.id }"
          @click="selectedTeam = team.id"
        >
          <span class="team-color" :style="{ background: team.color }"></span>
          <span class="team-name">{{ team.name }}</span>
        </button>
      </div>
    </div>

    <div class="form-row">
      <div class="field">
        <div class="field-label">号码</div>
        <el-input-number v-model="jerseyNumber" :min="0" :max="99" :step="1" size="small" class="field-control" />
      </div>
      <div class="field">
        <div class="field-label">名字</div>
        <el-input v-model="playerName" maxlength="12" size="small" class="field-control" placeholder="球衣印字" />
      </div>
    </div>

    <div class="action-bar">
      <el-button
        class="jersey-btn jersey-btn--generate"
        :disabled="!canGenerate"
        :loading="generating"
        @click="handleGenerate"
      >
        <el-icon v-if="!generating"><MagicStick /></el-icon>
        {{ generating ? '生成中...' : 'AI 生成球衣' }}
      </el-button>
    </div>

    <div class="footer-note">
      <span v-if="!sourceAvatarId">先完成一张头像生成，再使用 AI 球衣功能。</span>
      <span v-else>生成结果将出现在历史记录中，可直接下载或设为头像。</span>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { MagicStick } from '@element-plus/icons-vue'

const props = defineProps({
  sourceAvatarId: { type: [Number, String], default: null }
})

const emit = defineEmits(['submitted'])

const selectedTeam = ref('lakers')
const jerseyNumber = ref(23)
const playerName = ref('PLAYER')
const generating = ref(false)

const teams = [
  { id: 'lakers', name: '湖人', color: '#552583' },
  { id: 'celtics', name: '凯尔特人', color: '#007A33' },
  { id: 'warriors', name: '勇士', color: '#1D428A' },
  { id: 'bulls', name: '公牛', color: '#CE1141' },
  { id: 'nets', name: '篮网', color: '#000000' },
  { id: 'heat', name: '热火', color: '#98002E' }
]

const canGenerate = computed(() => {
  return props.sourceAvatarId && !generating.value
})

async function handleGenerate() {
  if (!canGenerate.value) return
  generating.value = true
  emit('submitted', {
    avatarId: props.sourceAvatarId,
    team: selectedTeam.value,
    number: jerseyNumber.value,
    name: (playerName.value || 'PLAYER').trim()
  })
  // 父组件会处理实际 API 调用，这里只管 loading 状态
  // 父组件在收到结果后应调用 stopLoading
  setTimeout(() => { generating.value = false }, 3000)
}

function stopLoading() {
  generating.value = false
}

defineExpose({ stopLoading })
</script>

<style scoped lang="scss">
.jersey-customizer {
  display: flex;
  flex-direction: column;
  gap: 14px;
  height: 100%;
  --jersey-input-bg: linear-gradient(180deg, rgba(255, 255, 255, 0.96), rgba(248, 250, 252, 0.94));
  --jersey-input-border: rgba(191, 219, 254, 0.72);
  --jersey-input-border-hover: rgba(96, 165, 250, 0.62);
  --jersey-input-border-focus: rgba(37, 99, 235, 0.86);
  --jersey-input-focus-shadow: 0 0 0 3px rgba(37, 99, 235, 0.16), 0 12px 24px rgba(37, 99, 235, 0.2);
  --jersey-input-text: var(--bs-text-primary, #1f2937);
  --jersey-stepper-bg: transparent;
  --jersey-stepper-color: var(--bs-text-secondary, #64748b);
}

.section-tip {
  margin: 0;
  font-size: 13px;
  line-height: 1.7;
  color: var(--bs-text-secondary, #64748b);
}

.form-section,
.form-row {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.form-row {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.field-label {
  font-size: 12px;
  font-weight: 700;
  color: var(--bs-text-primary, #1f2937);
}

.field-control {
  width: 100%;
}

.field-control :deep(.el-input__wrapper) {
  border-radius: 12px;
  border: 1px solid var(--jersey-input-border) !important;
  background: var(--jersey-input-bg) !important;
  box-shadow: 0 8px 18px rgba(148, 163, 184, 0.14);
  transition: border-color 0.24s ease, box-shadow 0.24s ease;
}

.field-control :deep(.el-input__wrapper:hover) {
  border-color: var(--jersey-input-border-hover) !important;
}

.field-control :deep(.el-input__wrapper.is-focus) {
  border-color: var(--jersey-input-border-focus) !important;
  box-shadow: var(--jersey-input-focus-shadow) !important;
}

.field-control :deep(.el-input__inner) {
  color: var(--jersey-input-text) !important;
  font-size: 13px;
  font-weight: 600;
  -webkit-text-fill-color: var(--jersey-input-text) !important;
}

.field-control :deep(.el-input__inner::placeholder) {
  color: color-mix(in srgb, var(--jersey-input-text) 58%, transparent) !important;
  -webkit-text-fill-color: color-mix(in srgb, var(--jersey-input-text) 58%, transparent) !important;
}

.field-control :deep(input) {
  color: var(--jersey-input-text) !important;
  -webkit-text-fill-color: var(--jersey-input-text) !important;
}

.field-control :deep(.el-input-number__decrease),
.field-control :deep(.el-input-number__increase) {
  background: var(--jersey-stepper-bg) !important;
  color: var(--jersey-stepper-color) !important;
}

.team-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}

.team-item {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 9px 10px;
  border-radius: 12px;
  border: 1px solid rgba(191, 219, 254, 0.65);
  background: rgba(248, 250, 252, 0.88);
  cursor: pointer;
  transition: all 0.22s ease;
}

.team-item:hover {
  border-color: rgba(96, 165, 250, 0.55);
}

.team-item.active {
  border-color: rgba(37, 99, 235, 0.65);
  background: rgba(239, 246, 255, 0.9);
}

.team-color {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  flex-shrink: 0;
}

.team-name {
  font-size: 12px;
  color: var(--bs-text-secondary, #64748b);
}

.action-bar {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}

.action-bar :deep(.jersey-btn) {
  padding: 0.76em 1.32em;
  min-width: 150px;
  border: 2px solid #fff;
  border-radius: 12px;
  background: none;
  color: #111827;
  font-size: 13px;
  font-weight: 700;
  position: relative;
  overflow: hidden;
  transition: all 0.28s ease;
  box-shadow: 0 2px 0 2px rgba(15, 23, 42, 0.92);
}

.action-bar :deep(.jersey-btn)::before {
  content: '';
  position: absolute;
  width: 110px;
  height: 126%;
  top: 50%;
  transform: skewX(30deg) translate(-155%, -50%);
  transition: transform 0.5s ease;
  z-index: 0;
}

.action-bar :deep(.jersey-btn .el-icon),
.action-bar :deep(.jersey-btn span) {
  position: relative;
  z-index: 1;
}

.action-bar :deep(.jersey-btn--generate) {
  background-color: #a78bfa;
  color: #1e1b4b;
}

.action-bar :deep(.jersey-btn--generate)::before {
  background-color: #7c3aed;
}

.action-bar :deep(.jersey-btn--generate:hover) {
  background-color: #7c3aed;
  color: #ffffff;
  box-shadow: 0 2px 0 2px #4c1d95;
}

.action-bar :deep(.jersey-btn:hover)::before {
  transform: skewX(30deg) translate(150%, -50%);
}

.action-bar :deep(.jersey-btn:active) {
  transform: scale(0.95);
}

.action-bar :deep(.jersey-btn.is-disabled),
.action-bar :deep(.jersey-btn[disabled]) {
  opacity: 0.56;
  cursor: not-allowed;
  box-shadow: 0 1px 0 1px rgba(0, 0, 0, 0.42);
}

.action-bar :deep(.jersey-btn.is-disabled)::before,
.action-bar :deep(.jersey-btn[disabled])::before {
  display: none;
}

.footer-note {
  font-size: 12px;
  color: var(--bs-text-secondary, #64748b);
}

:global(.dark) .jersey-customizer,
:global(html.dark) .jersey-customizer,
:global(body.dark) .jersey-customizer,
:global(html.theme-dark) .jersey-customizer,
:global(body.theme-dark) .jersey-customizer,
:global(.theme-dark) .jersey-customizer {
  color: rgba(226, 232, 240, 0.92);
  --jersey-input-bg: linear-gradient(180deg, #0b0b0b, #151515);
  --jersey-input-border: rgba(96, 165, 250, 0.35);
  --jersey-input-border-hover: rgba(96, 165, 250, 0.55);
  --jersey-input-border-focus: rgba(96, 165, 250, 0.78);
  --jersey-input-focus-shadow: 0 0 0 3px rgba(96, 165, 250, 0.18), 0 8px 18px rgba(2, 6, 23, 0.28);
  --jersey-input-text: #f1f5f9;
  --jersey-stepper-bg: #0f0f0f;
  --jersey-stepper-color: #94a3b8;
}

:global(.dark) .jersey-customizer .section-tip,
:global(html.dark) .jersey-customizer .section-tip,
:global(body.dark) .jersey-customizer .section-tip,
:global(html.theme-dark) .jersey-customizer .section-tip,
:global(body.theme-dark) .jersey-customizer .section-tip,
:global(.theme-dark) .jersey-customizer .section-tip,
:global(.dark) .jersey-customizer .footer-note,
:global(html.dark) .jersey-customizer .footer-note,
:global(body.dark) .jersey-customizer .footer-note,
:global(html.theme-dark) .jersey-customizer .footer-note,
:global(body.theme-dark) .jersey-customizer .footer-note,
:global(.theme-dark) .jersey-customizer .footer-note {
  color: rgba(148, 163, 184, 0.9);
}

:global(.dark) .jersey-customizer .field-label,
:global(html.dark) .jersey-customizer .field-label,
:global(body.dark) .jersey-customizer .field-label,
:global(html.theme-dark) .jersey-customizer .field-label,
:global(body.theme-dark) .jersey-customizer .field-label,
:global(.theme-dark) .jersey-customizer .field-label {
  color: rgba(226, 232, 240, 0.95);
}

:global(.dark) .jersey-customizer .team-item,
:global(html.dark) .jersey-customizer .team-item,
:global(body.dark) .jersey-customizer .team-item,
:global(html.theme-dark) .jersey-customizer .team-item,
:global(body.theme-dark) .jersey-customizer .team-item,
:global(.theme-dark) .jersey-customizer .team-item {
  background: #111111 !important;
  border-color: rgba(71, 85, 105, 0.78) !important;
}

:global(.dark) .jersey-customizer .team-item:hover,
:global(html.dark) .jersey-customizer .team-item:hover,
:global(body.dark) .jersey-customizer .team-item:hover,
:global(html.theme-dark) .jersey-customizer .team-item:hover,
:global(body.theme-dark) .jersey-customizer .team-item:hover,
:global(.theme-dark) .jersey-customizer .team-item:hover {
  border-color: rgba(96, 165, 250, 0.5) !important;
  background: #181818 !important;
}

:global(.dark) .jersey-customizer .team-item.active,
:global(html.dark) .jersey-customizer .team-item.active,
:global(body.dark) .jersey-customizer .team-item.active,
:global(html.theme-dark) .jersey-customizer .team-item.active,
:global(body.theme-dark) .jersey-customizer .team-item.active,
:global(.theme-dark) .jersey-customizer .team-item.active {
  border-color: rgba(96, 165, 250, 0.75) !important;
  background: #232323 !important;
}

:global(.dark) .jersey-customizer .team-name,
:global(html.dark) .jersey-customizer .team-name,
:global(body.dark) .jersey-customizer .team-name,
:global(html.theme-dark) .jersey-customizer .team-name,
:global(body.theme-dark) .jersey-customizer .team-name,
:global(.theme-dark) .jersey-customizer .team-name {
  color: rgba(203, 213, 225, 0.9);
}

:global(.dark) .jersey-customizer .action-bar :deep(.jersey-btn),
:global(html.dark) .jersey-customizer .action-bar :deep(.jersey-btn),
:global(body.dark) .jersey-customizer .action-bar :deep(.jersey-btn),
:global(html.theme-dark) .jersey-customizer .action-bar :deep(.jersey-btn),
:global(body.theme-dark) .jersey-customizer .action-bar :deep(.jersey-btn),
:global(.theme-dark) .jersey-customizer .action-bar :deep(.jersey-btn) {
  border-color: rgba(255, 255, 255, 0.86);
}

/* 强制暗色输入可读性，避免被 Element 默认样式覆盖 */
:global(.dark) .jersey-customizer .field-control :deep(.el-input__wrapper),
:global(html.dark) .jersey-customizer .field-control :deep(.el-input__wrapper),
:global(body.dark) .jersey-customizer .field-control :deep(.el-input__wrapper),
:global(html.theme-dark) .jersey-customizer .field-control :deep(.el-input__wrapper),
:global(body.theme-dark) .jersey-customizer .field-control :deep(.el-input__wrapper),
:global(.theme-dark) .jersey-customizer .field-control :deep(.el-input__wrapper) {
  background: linear-gradient(180deg, #0b0b0b, #151515) !important;
  border-color: rgba(96, 165, 250, 0.4) !important;
}

:global(.dark) .jersey-customizer .field-control :deep(.el-input-number__decrease),
:global(.dark) .jersey-customizer .field-control :deep(.el-input-number__increase),
:global(html.dark) .jersey-customizer .field-control :deep(.el-input-number__decrease),
:global(html.dark) .jersey-customizer .field-control :deep(.el-input-number__increase),
:global(body.dark) .jersey-customizer .field-control :deep(.el-input-number__decrease),
:global(body.dark) .jersey-customizer .field-control :deep(.el-input-number__increase),
:global(html.theme-dark) .jersey-customizer .field-control :deep(.el-input-number__decrease),
:global(html.theme-dark) .jersey-customizer .field-control :deep(.el-input-number__increase),
:global(body.theme-dark) .jersey-customizer .field-control :deep(.el-input-number__decrease),
:global(body.theme-dark) .jersey-customizer .field-control :deep(.el-input-number__increase),
:global(.theme-dark) .jersey-customizer .field-control :deep(.el-input-number__decrease),
:global(.theme-dark) .jersey-customizer .field-control :deep(.el-input-number__increase) {
  background: #0f0f0f !important;
}

:global(.dark) .jersey-customizer .action-bar :deep(.jersey-btn--generate),
:global(html.dark) .jersey-customizer .action-bar :deep(.jersey-btn--generate),
:global(body.dark) .jersey-customizer .action-bar :deep(.jersey-btn--generate),
:global(html.theme-dark) .jersey-customizer .action-bar :deep(.jersey-btn--generate),
:global(body.theme-dark) .jersey-customizer .action-bar :deep(.jersey-btn--generate),
:global(.theme-dark) .jersey-customizer .action-bar :deep(.jersey-btn--generate),
:global(.dark) .jersey-customizer .action-bar :deep(.jersey-btn--generate span),
:global(html.dark) .jersey-customizer .action-bar :deep(.jersey-btn--generate span),
:global(body.dark) .jersey-customizer .action-bar :deep(.jersey-btn--generate span),
:global(html.theme-dark) .jersey-customizer .action-bar :deep(.jersey-btn--generate span),
:global(body.theme-dark) .jersey-customizer .action-bar :deep(.jersey-btn--generate span),
:global(.theme-dark) .jersey-customizer .action-bar :deep(.jersey-btn--generate span),
:global(.dark) .jersey-customizer .action-bar :deep(.jersey-btn--generate .el-icon),
:global(html.dark) .jersey-customizer .action-bar :deep(.jersey-btn--generate .el-icon),
:global(body.dark) .jersey-customizer .action-bar :deep(.jersey-btn--generate .el-icon),
:global(html.theme-dark) .jersey-customizer .action-bar :deep(.jersey-btn--generate .el-icon),
:global(body.theme-dark) .jersey-customizer .action-bar :deep(.jersey-btn--generate .el-icon),
:global(.theme-dark) .jersey-customizer .action-bar :deep(.jersey-btn--generate .el-icon) {
  color: #000000 !important;
  -webkit-text-fill-color: #000000 !important;
}

:global(.dark) .jersey-customizer .field-control :deep(.el-input__inner),
:global(html.dark) .jersey-customizer .field-control :deep(.el-input__inner),
:global(body.dark) .jersey-customizer .field-control :deep(.el-input__inner),
:global(html.theme-dark) .jersey-customizer .field-control :deep(.el-input__inner),
:global(body.theme-dark) .jersey-customizer .field-control :deep(.el-input__inner),
:global(.theme-dark) .jersey-customizer .field-control :deep(.el-input__inner),
:global(.dark) .jersey-customizer .field-control :deep(.el-input-number .el-input__inner),
:global(html.dark) .jersey-customizer .field-control :deep(.el-input-number .el-input__inner),
:global(body.dark) .jersey-customizer .field-control :deep(.el-input-number .el-input__inner),
:global(html.theme-dark) .jersey-customizer .field-control :deep(.el-input-number .el-input__inner),
:global(body.theme-dark) .jersey-customizer .field-control :deep(.el-input-number .el-input__inner),
:global(.theme-dark) .jersey-customizer .field-control :deep(.el-input-number .el-input__inner),
:global(.dark) .jersey-customizer .field-control :deep(input),
:global(html.dark) .jersey-customizer .field-control :deep(input),
:global(body.dark) .jersey-customizer .field-control :deep(input),
:global(html.theme-dark) .jersey-customizer .field-control :deep(input),
:global(body.theme-dark) .jersey-customizer .field-control :deep(input),
:global(.theme-dark) .jersey-customizer .field-control :deep(input) {
  color: #f8fafc !important;
  -webkit-text-fill-color: #f8fafc !important;
  caret-color: #f8fafc !important;
}

:global(.dark) .jersey-customizer .field-control :deep(.el-input__inner::placeholder),
:global(html.dark) .jersey-customizer .field-control :deep(.el-input__inner::placeholder),
:global(body.dark) .jersey-customizer .field-control :deep(.el-input__inner::placeholder),
:global(html.theme-dark) .jersey-customizer .field-control :deep(.el-input__inner::placeholder),
:global(body.theme-dark) .jersey-customizer .field-control :deep(.el-input__inner::placeholder),
:global(.theme-dark) .jersey-customizer .field-control :deep(.el-input__inner::placeholder) {
  color: rgba(148, 163, 184, 0.9) !important;
  -webkit-text-fill-color: rgba(148, 163, 184, 0.9) !important;
}

@media (max-width: 768px) {
  .form-row {
    grid-template-columns: 1fr;
  }

  .team-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .action-bar {
    flex-direction: column;
  }
}
</style>

<style lang="scss">
/* 全局高优先级覆盖：仅作用于头像页 AI 球衣生成卡片（暗色） */
html.dark .avatar-page .jersey-card .jersey-customizer .team-item,
html.theme-dark .avatar-page .jersey-card .jersey-customizer .team-item,
body.dark .avatar-page .jersey-card .jersey-customizer .team-item,
body.theme-dark .avatar-page .jersey-card .jersey-customizer .team-item,
.dark .avatar-page .jersey-card .jersey-customizer .team-item,
.theme-dark .avatar-page .jersey-card .jersey-customizer .team-item {
  background: #111111 !important;
  border-color: rgba(71, 85, 105, 0.78) !important;
}

html.dark .avatar-page .jersey-card .jersey-customizer .team-item:hover,
html.theme-dark .avatar-page .jersey-card .jersey-customizer .team-item:hover,
body.dark .avatar-page .jersey-card .jersey-customizer .team-item:hover,
body.theme-dark .avatar-page .jersey-card .jersey-customizer .team-item:hover,
.dark .avatar-page .jersey-card .jersey-customizer .team-item:hover,
.theme-dark .avatar-page .jersey-card .jersey-customizer .team-item:hover {
  background: #181818 !important;
}

html.dark .avatar-page .jersey-card .jersey-customizer .team-item.active,
html.theme-dark .avatar-page .jersey-card .jersey-customizer .team-item.active,
body.dark .avatar-page .jersey-card .jersey-customizer .team-item.active,
body.theme-dark .avatar-page .jersey-card .jersey-customizer .team-item.active,
.dark .avatar-page .jersey-card .jersey-customizer .team-item.active,
.theme-dark .avatar-page .jersey-card .jersey-customizer .team-item.active {
  background: #232323 !important;
  border-color: rgba(96, 165, 250, 0.75) !important;
}

html.dark .avatar-page .jersey-card .jersey-customizer .field-control .el-input__wrapper,
html.theme-dark .avatar-page .jersey-card .jersey-customizer .field-control .el-input__wrapper,
body.dark .avatar-page .jersey-card .jersey-customizer .field-control .el-input__wrapper,
body.theme-dark .avatar-page .jersey-card .jersey-customizer .field-control .el-input__wrapper,
.dark .avatar-page .jersey-card .jersey-customizer .field-control .el-input__wrapper,
.theme-dark .avatar-page .jersey-card .jersey-customizer .field-control .el-input__wrapper {
  background: linear-gradient(180deg, #0b0b0b, #151515) !important;
}

html.dark .avatar-page .jersey-card .jersey-customizer .field-control .el-input-number__decrease,
html.dark .avatar-page .jersey-card .jersey-customizer .field-control .el-input-number__increase,
html.theme-dark .avatar-page .jersey-card .jersey-customizer .field-control .el-input-number__decrease,
html.theme-dark .avatar-page .jersey-card .jersey-customizer .field-control .el-input-number__increase,
body.dark .avatar-page .jersey-card .jersey-customizer .field-control .el-input-number__decrease,
body.dark .avatar-page .jersey-card .jersey-customizer .field-control .el-input-number__increase,
body.theme-dark .avatar-page .jersey-card .jersey-customizer .field-control .el-input-number__decrease,
body.theme-dark .avatar-page .jersey-card .jersey-customizer .field-control .el-input-number__increase,
.dark .avatar-page .jersey-card .jersey-customizer .field-control .el-input-number__decrease,
.dark .avatar-page .jersey-card .jersey-customizer .field-control .el-input-number__increase,
.theme-dark .avatar-page .jersey-card .jersey-customizer .field-control .el-input-number__decrease,
.theme-dark .avatar-page .jersey-card .jersey-customizer .field-control .el-input-number__increase {
  background: #0f0f0f !important;
}

html.dark .avatar-page .jersey-card .jersey-customizer .action-bar .jersey-btn--generate,
html.dark .avatar-page .jersey-card .jersey-customizer .action-bar .jersey-btn--generate span,
html.dark .avatar-page .jersey-card .jersey-customizer .action-bar .jersey-btn--generate .el-icon,
html.theme-dark .avatar-page .jersey-card .jersey-customizer .action-bar .jersey-btn--generate,
html.theme-dark .avatar-page .jersey-card .jersey-customizer .action-bar .jersey-btn--generate span,
html.theme-dark .avatar-page .jersey-card .jersey-customizer .action-bar .jersey-btn--generate .el-icon,
body.dark .avatar-page .jersey-card .jersey-customizer .action-bar .jersey-btn--generate,
body.dark .avatar-page .jersey-card .jersey-customizer .action-bar .jersey-btn--generate span,
body.dark .avatar-page .jersey-card .jersey-customizer .action-bar .jersey-btn--generate .el-icon,
body.theme-dark .avatar-page .jersey-card .jersey-customizer .action-bar .jersey-btn--generate,
body.theme-dark .avatar-page .jersey-card .jersey-customizer .action-bar .jersey-btn--generate span,
body.theme-dark .avatar-page .jersey-card .jersey-customizer .action-bar .jersey-btn--generate .el-icon,
.dark .avatar-page .jersey-card .jersey-customizer .action-bar .jersey-btn--generate,
.dark .avatar-page .jersey-card .jersey-customizer .action-bar .jersey-btn--generate span,
.dark .avatar-page .jersey-card .jersey-customizer .action-bar .jersey-btn--generate .el-icon,
.theme-dark .avatar-page .jersey-card .jersey-customizer .action-bar .jersey-btn--generate,
.theme-dark .avatar-page .jersey-card .jersey-customizer .action-bar .jersey-btn--generate span,
.theme-dark .avatar-page .jersey-card .jersey-customizer .action-bar .jersey-btn--generate .el-icon {
  color: #000000 !important;
  -webkit-text-fill-color: #000000 !important;
}
</style>
