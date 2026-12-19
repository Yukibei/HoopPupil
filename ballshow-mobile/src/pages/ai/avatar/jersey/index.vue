<script setup lang="ts">
import { computed } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import MobileWorkbenchPageShell from '../../../_components/MobileWorkbenchPageShell.vue'
import MobileWorkbenchSectionCard from '../../../_components/MobileWorkbenchSectionCard.vue'
import AppPageHeader from '../../../_components/AppPageHeader.vue'
import { useAuthStore } from '../../../../store/auth'
import { AI_PAGE_ROUTES } from '../../../../utils/pageRoutes'
import AvatarJerseyEditorPanel from './_components/AvatarJerseyEditorPanel.vue'
import AvatarJerseyPreviewCard from './_components/AvatarJerseyPreviewCard.vue'
import AvatarJerseyTeamGrid from './_components/AvatarJerseyTeamGrid.vue'
import { useAvatarJerseyPage } from './useAvatarJerseyPage.js'

const authStore = useAuthStore()
const {
  sourceAvatar,
  teamOptions,
  styleOptions,
  selectedTeamId,
  selectedStyleId,
  playerName,
  jerseyNumber,
  drafts,
  preview,
  heroMetrics,
  numberPresets,
  hydrate,
  selectTeam,
  selectStyle,
  selectNumber,
  changeJerseyNumber,
  updatePlayerName,
  saveCurrentDraft,
  applyDraft
} = useAvatarJerseyPage()

const profileAvatar = computed(() => authStore.profile?.avatar?.trim() || '')

const goBackToAvatar = () => {
  uni.redirectTo({ url: AI_PAGE_ROUTES.avatar })
}

const heroWorkflowCards = computed(() => [
  {
    label: '球队',
    value: preview.value.teamName,
    hint: preview.value.summaryCards[0]?.hint || '模板已就绪',
    tone: 'team'
  },
  {
    label: '印字',
    value: `${preview.value.playerName} / ${preview.value.jerseyNumber}`,
    hint: preview.value.finishText,
    tone: 'number'
  },
  {
    label: '来源',
    value: sourceAvatar.value.sourceTag,
    hint: sourceAvatar.value.styleLabel,
    tone: 'source-alt'
  }
])
const draftSummaryLine = computed(() => {
  if (!drafts.value.length) {
    return '保存当前定制后，会在这里沉淀为本地草稿，后面可以直接回填继续编辑。'
  }

  return `当前已保存 ${drafts.value.length} 份本地草稿，最近一份记录于 ${drafts.value[0]?.createdText}。`
})

onLoad((options) => {
  authStore.bootstrap()
  hydrate(options || {})
})
</script>

<template>
  <view class="ai-avatar-jersey-page-wrap">
    <AppPageHeader subtitle="训练中枢" :back-url="AI_PAGE_ROUTES.avatar">
      <template #default>
        <view class="ai-avatar-jersey-topbar__avatar">
          <image
            v-if="profileAvatar"
            class="ai-avatar-jersey-topbar__avatar-img"
            :src="profileAvatar"
            mode="aspectFill"
          />
          <view v-else class="ai-avatar-jersey-topbar__avatar-placeholder">
            <view class="ai-avatar-jersey-topbar__avatar-head" />
            <view class="ai-avatar-jersey-topbar__avatar-body" />
          </view>
        </view>
      </template>
    </AppPageHeader>

    <view class="ai-avatar-jersey-page__shell">
      <MobileWorkbenchPageShell
        class="ai-avatar-jersey-page"
        eyebrow="球衣换装"
        title="AI 球衣定制器"
        description="把头像来源、球队模板、号码印字和本地草稿放进同一条移动端定制链路里。"
        :metrics="heroMetrics"
        footnote="当前版本先把头像带入、本地定制保存和草稿回填做实，后续再把生成接口接到这一步。"
      >
        <template #heroFooter>
          <view class="avatar-overview-strip">
            <view
              v-for="item in heroWorkflowCards"
              :key="item.label"
              class="avatar-overview-strip__item"
              :class="`avatar-overview-strip__item--${item.tone}`"
            >
              <view class="avatar-overview-strip__head">
                <text class="avatar-overview-strip__tag">{{ item.label }}</text>
                <view class="avatar-overview-strip__dot" />
              </view>
              <text class="avatar-overview-strip__value">{{ item.value }}</text>
              <text class="avatar-overview-strip__hint">{{ item.hint }}</text>
            </view>
          </view>
        </template>

        <MobileWorkbenchSectionCard
          step="来源"
          title="基础头像确认"
          description="这里只确认换装底稿，不再把所有动作挤回头像主页。当前优先把信息分层做稳。"
        >
          <view class="source-card">
            <view class="source-card__identity">
              <image v-if="sourceAvatar.previewImage" class="source-card__image" :src="sourceAvatar.previewImage" mode="aspectFill" />
              <view v-else class="source-card__fallback">{{ preview.fallbackMonogram }}</view>
              <view class="source-card__copy">
                <text class="source-card__title">{{ sourceAvatar.sourceTitle }}</text>
                <text class="source-card__desc">{{ sourceAvatar.styleLabel }} / {{ sourceAvatar.sourceTag }}</text>
                <text class="source-card__hint">{{ sourceAvatar.hintLine }}</text>
              </view>
            </view>
            <button class="secondary-button" @tap="goBackToAvatar">返回头像页</button>
          </view>
        </MobileWorkbenchSectionCard>

        <MobileWorkbenchSectionCard
          step="球队"
          title="球队模板选择"
          description="先用 6 套主流球队模板搭建移动端视觉骨架，后续新增球队时只需要补目录数据。"
        >
          <AvatarJerseyTeamGrid
            :team-options="teamOptions"
            :selected-team-id="selectedTeamId"
            @select="selectTeam"
          />
        </MobileWorkbenchSectionCard>

        <MobileWorkbenchSectionCard
          step="印字"
          title="印字与成片风格"
          description="号码、印字和成片风格拆开表达，避免页面既像表单页又像画廊页。"
        >
          <AvatarJerseyEditorPanel
            :style-options="styleOptions"
            :selected-style-id="selectedStyleId"
            :player-name="playerName"
            :jersey-number="jerseyNumber"
            :number-presets="numberPresets"
            @select-style="selectStyle"
            @select-number="selectNumber"
            @change-number="changeJerseyNumber"
            @update-player-name="updatePlayerName"
          />
          <view class="avatar-panel-card avatar-panel-card--style">
            <text class="avatar-panel-card__eyebrow">当前预览方向</text>
            <text class="avatar-panel-card__title">{{ preview.heroTitle }}</text>
            <text class="avatar-panel-card__desc">{{ preview.finishText }}</text>
          </view>
        </MobileWorkbenchSectionCard>

        <MobileWorkbenchSectionCard
          step="预览"
          title="预览与本地草稿"
          description="当前版本会把当前配置保存为本地定制草稿，后续有生成接口时直接接到这一步。"
        >
          <AvatarJerseyPreviewCard :preview="preview" :source="sourceAvatar" />
          <view class="draft-summary-card">
            <text class="draft-summary-card__eyebrow">草稿区说明</text>
            <text class="draft-summary-card__title">{{ preview.heroTitle }}</text>
            <text class="draft-summary-card__desc">{{ draftSummaryLine }}</text>
          </view>
          <button class="primary-button" @tap="saveCurrentDraft">保存当前定制</button>

          <view class="draft-list">
            <view v-for="(item, index) in drafts" :key="item.draftId" class="draft-card" @tap="applyDraft(item.draftId)">
              <view class="draft-card__top">
                <text class="draft-card__serial">0{{ index + 1 }}</text>
                <text class="draft-card__badge">{{ item.badgeText }}</text>
              </view>
              <text class="draft-card__title">{{ item.title }}</text>
              <text class="draft-card__meta">{{ item.metaLine }}</text>
              <text class="draft-card__meta">{{ item.createdText }}</text>
              <text class="draft-card__hint">{{ item.paletteLine }}</text>
            </view>
          </view>
        </MobileWorkbenchSectionCard>
      </MobileWorkbenchPageShell>
    </view>
  </view>
</template>

<style scoped src="./index.scss" lang="scss"></style>
