<script setup lang="ts">
import { computed } from 'vue'
import AppPageHeader from '../../../_components/AppPageHeader.vue'
import MobileStateCard from '../../../_components/MobileStateCard.vue'
import MobileWorkbenchPageShell from '../../../_components/MobileWorkbenchPageShell.vue'
import MobileWorkbenchSectionCard from '../../../_components/MobileWorkbenchSectionCard.vue'
import PoseLabIcon from '../../_components/PoseLabIcon.vue'
import { AI_PAGE_ROUTES, resolvePoseTrainingEntry, resolvePoseTrainingRoute } from '../../../../utils/pageRoutes'
import { usePoseReportPage } from './usePoseReportPage'

const {
  loading,
  emptyState,
  errorMessage,
  statusMessage,
  report,
  analysisPanel,
  loadReport,
  copyShareLink
} = usePoseReportPage()
const poseTrainingEntry = resolvePoseTrainingEntry()
const poseTrainingRoute = resolvePoseTrainingRoute()

const conclusionCards = computed(() => report.value.reportSummaryCards)
const detailScoreCards = computed(() => report.value.scoreCards)
const matchCandidateCards = computed(() => report.value.matchCandidateCards)
const reportSections = computed(() => report.value.reportSections)
const actionSteps = computed(() => report.value.actionSteps.slice(0, 6))
const stageRows = computed(() => report.value.stageRows)
const diagnosisCards = computed(() => analysisPanel.value.diagnoses.slice(0, 4))
const isMatchOnly = computed(() => report.value.mode === 'match-only')
const heroLead = computed(() =>
  report.value.profileLine ||
  (isMatchOnly.value
    ? '当前为匹配简版报告，可继续进入姿态分析补充评分与风险诊断。'
    : report.value.coachTips[0] || analysisPanel.value.llmAdvice || '当前页面以匹配结果为主，建议先查看参考球星，再返回姿态分析补充评分与建议。')
)
const topMatches = computed(() => report.value.topMatches.slice(0, 3))
const evidenceCandidates = computed(() => (isMatchOnly.value ? matchCandidateCards.value : topMatches.value))
const heroFootnote = computed(() => {
  const lines = [statusMessage.value, report.value.taskLine].filter(Boolean)
  return lines.join(' · ') || (isMatchOnly.value ? '下拉可重新同步最新匹配简报' : '下拉可重新同步最新姿态报告')
})

const openCenter = () => {
  uni.reLaunch({ url: AI_PAGE_ROUTES.center })
}

const openPosePage = () => {
  uni.navigateTo({ url: AI_PAGE_ROUTES.pose })
}

const openTrainingPage = () => {
  uni.navigateTo({ url: poseTrainingRoute })
}

const openMatchPage = () => {
  uni.navigateTo({ url: AI_PAGE_ROUTES.poseMatch })
}
</script>

<template>
  <view class="pose-report-page">
    <AppPageHeader subtitle="AI 姿态报告" :back-url="AI_PAGE_ROUTES.pose">
      <template #default>
        <view class="pose-report-header-action pose-report-header-action--ghost" @tap="openCenter">
          <PoseLabIcon name="grid" class="pose-report-header-action__icon" />
        </view>
      </template>
    </AppPageHeader>

    <view class="pose-report-page__shell">
      <MobileWorkbenchPageShell
        eyebrow="Pose Report"
        :title="report.heroTitle"
        :description="report.heroDescription"
        :metrics="report.heroMetrics"
        :footnote="heroFootnote"
      >
        <template #toolbar>
          <view class="report-hero__toolbar">
            <view class="report-hero__badge">
              <PoseLabIcon name="report" class="report-hero__badge-icon" />
              <text>{{ report.actionLabel }}</text>
            </view>
            <view v-if="statusMessage" class="report-hero__badge report-hero__badge--ghost">
              <PoseLabIcon name="spark" class="report-hero__badge-icon" />
              <text>{{ statusMessage }}</text>
            </view>
          </view>
        </template>

        <template #heroFooter>
          <view class="report-hero__overview">
            <view class="report-hero__summary-card report-hero__summary-card--full">
              <view class="report-hero__summary-row">
                <text class="report-hero__summary-label">动作类型</text>
                <text class="report-hero__summary-value">{{ report.actionLabel }}</text>
              </view>
              <view class="report-hero__summary-row">
                <text class="report-hero__summary-label">报告任务</text>
                <text class="report-hero__summary-value report-hero__summary-value--soft">
                  {{ report.taskLine }}
                </text>
              </view>
              <view class="report-hero__summary-row report-hero__summary-row--block">
                <text class="report-hero__summary-label">{{ isMatchOnly ? '匹配摘要' : '教练摘要' }}</text>
                <text class="report-hero__summary-text">{{ heroLead }}</text>
              </view>
            </view>
          </view>

          <view class="report-hero__actions">
            <view class="report-hero__action report-hero__action--ghost" @tap="copyShareLink">
              <PoseLabIcon name="report" class="report-hero__action-icon" />
              <text>分享报告</text>
            </view>
            <view class="report-hero__action" @tap="openTrainingPage">
              <PoseLabIcon name="train" class="report-hero__action-icon" />
              <text>{{ `进入${poseTrainingEntry.title}` }}</text>
            </view>
          </view>
        </template>

        <view v-if="loading" class="report-state-wrap">
          <MobileStateCard
            title="正在同步姿态报告"
            message="正在整理动作拆解、阶段偏差和球星匹配结果，请稍候。"
          />
        </view>

        <view v-else-if="errorMessage" class="report-state-wrap">
          <MobileStateCard
            title="姿态报告加载失败"
            :message="errorMessage"
            button-text="重新加载"
            tone="error"
            @action="loadReport"
          />
        </view>

        <view v-else-if="emptyState" class="report-state-wrap">
          <MobileStateCard
            title="还没有可展示的姿态报告"
            message="先完成一次姿态分析或球星匹配，报告页会自动接入最近一次结果。"
            button-text="去做姿态分析"
            @action="openPosePage"
          />
        </view>

        <template v-else>
          <MobileWorkbenchSectionCard
            step="MEDIA"
            :title="report.mediaType === 'video' ? '视频来源' : '动作样本'"
            :description="report.mediaType === 'video' ? '保留视频预览与关键摘要，便于回看本轮任务来源。' : '当前报告基于最近一次动作截图分析生成。'"
          >
            <view v-if="report.previewUrl" class="report-preview-card">
              <video
                v-if="report.previewType === 'video'"
                class="report-preview-card__video"
                :src="report.previewUrl"
                :poster="report.posterUrl"
                controls
                object-fit="contain"
              />
              <image v-else class="report-preview-card__image" :src="report.previewUrl" mode="aspectFit" />
              <text v-if="report.videoSummaryLine" class="report-preview-card__meta">{{ report.videoSummaryLine }}</text>
            </view>
            <view v-else class="report-empty-card">
              <PoseLabIcon name="report" class="report-empty-card__icon" />
              <text class="report-empty-card__title">暂未恢复到可预览的素材</text>
              <text class="report-empty-card__desc">可返回姿态首页重新上传图片或视频并再次生成报告。</text>
            </view>
          </MobileWorkbenchSectionCard>

          <MobileWorkbenchSectionCard
            step="CONCLUSION"
            :title="isMatchOnly ? '报告结论' : '核心结论'"
            :description="isMatchOnly ? '先用短卡片和结构化结论说明本轮模板方向，再进入证据层查看候选球星。' : '先看短卡片式核心结论，再补充完整总结与下一步动作。'"
          >
            <view class="report-summary-grid">
              <view v-for="item in conclusionCards" :key="item.label" class="report-summary-card">
                <text class="report-summary-card__label">{{ item.label }}</text>
                <text class="report-summary-card__value">{{ item.value }}</text>
                <text v-if="item.hint" class="report-summary-card__hint">{{ item.hint }}</text>
              </view>
            </view>

            <view class="report-conclusion-card">
              <text class="report-conclusion-card__eyebrow">Profile Line</text>
              <view class="report-conclusion-card__headline">
                <text class="report-conclusion-card__title">{{ report.profileLine }}</text>
                <view v-if="!isMatchOnly && report.finalScore !== '--'" class="report-conclusion-card__score-pill">
                  <text class="report-conclusion-card__score-label">综合评分</text>
                  <text class="report-conclusion-card__score-value">{{ report.finalScore }}</text>
                </view>
              </view>
              <text class="report-conclusion-card__desc">{{ report.reportLongSummary }}</text>
            </view>

            <view class="report-next-card">
              <text class="report-next-card__eyebrow">Next Action</text>
              <text class="report-next-card__title">{{ report.nextAction.label }}</text>
              <text class="report-next-card__desc">{{ report.nextAction.detail }}</text>
            </view>
          </MobileWorkbenchSectionCard>

          <MobileWorkbenchSectionCard
            step="SECTION"
            title="结构化解读"
            description="把主发展模板、差距原因、调整建议和风险提醒拆成短段卡片，移动端阅读更集中。"
          >
            <view class="report-section-list">
              <view
                v-for="item in reportSections"
                :key="item.key"
                class="report-section-card"
                :class="{
                  'report-section-card--primary': item.tone === 'primary',
                  'report-section-card--warning': item.tone === 'warning'
                }"
              >
                <text class="report-section-card__title">{{ item.title }}</text>
                <text class="report-section-card__summary">{{ item.summary }}</text>
                <text class="report-section-card__detail">{{ item.detail }}</text>
              </view>
            </view>
          </MobileWorkbenchSectionCard>

          <MobileWorkbenchSectionCard
            v-if="detailScoreCards.length"
            step="DETAIL"
            title="详细评分"
            description="保留动作、技术、安全与耗时原始评分，方便对照本轮报告来源。"
          >
            <view class="report-summary-grid">
              <view v-for="item in detailScoreCards" :key="item.label" class="report-summary-card">
                <text class="report-summary-card__label">{{ item.label }}</text>
                <text class="report-summary-card__value">{{ item.value }}</text>
              </view>
            </view>
          </MobileWorkbenchSectionCard>

          <MobileWorkbenchSectionCard
            v-if="!isMatchOnly && actionSteps.length"
            step="ACTION"
            title="动作拆解"
            description="按识别出的关键步骤拆成连续动作卡，方便对照回看。"
          >
            <view class="report-step-grid">
              <view v-for="(item, index) in actionSteps" :key="`${item}-${index}`" class="report-step-card">
                <text class="report-step-card__index">{{ String(index + 1).padStart(2, '0') }}</text>
                <text class="report-step-card__text">{{ item }}</text>
              </view>
            </view>
          </MobileWorkbenchSectionCard>

          <MobileWorkbenchSectionCard
            v-if="!isMatchOnly && stageRows.length"
            step="STAGE"
            title="阶段偏差"
            description="每个动作阶段单独看分数差值、偏差描述和修正建议。"
          >
            <view class="report-stage-list">
              <view v-for="item in stageRows" :key="item.key" class="report-stage-card">
                <view class="report-stage-card__head">
                  <view class="report-stage-card__copy">
                    <text class="report-stage-card__title">{{ item.title }}</text>
                    <text class="report-stage-card__score">{{ item.scoreText }}</text>
                  </view>
                  <text
                    class="report-stage-card__gap"
                    :class="{
                      'report-stage-card__gap--positive': item.gapText.startsWith('+'),
                      'report-stage-card__gap--negative': !item.gapText.startsWith('+') && item.gapText !== '0'
                    }"
                  >
                    {{ item.gapText }}
                  </text>
                </view>
                <text class="report-stage-card__desc">{{ item.deviation }}</text>
                <text class="report-stage-card__tip">{{ item.suggestion }}</text>
              </view>
            </view>
          </MobileWorkbenchSectionCard>

          <MobileWorkbenchSectionCard
            v-if="!isMatchOnly && diagnosisCards.length"
            step="RISK"
            title="风险诊断"
            description="把关键关节的风险等级、角度范围和处理建议单独拎出来。"
          >
            <view class="report-diagnosis-grid">
              <view v-for="item in diagnosisCards" :key="item.key" class="report-diagnosis-card">
                <view class="report-diagnosis-card__head">
                  <view class="report-diagnosis-card__icon">
                    <PoseLabIcon name="joint" class="report-diagnosis-card__icon-glyph" />
                  </view>
                  <view class="report-diagnosis-card__copy">
                    <text class="report-diagnosis-card__title">{{ item.title }}</text>
                    <text class="report-diagnosis-card__risk">{{ item.riskLabel }}</text>
                  </view>
                </view>
                <text class="report-diagnosis-card__line">{{ item.angleLine }}</text>
                <text class="report-diagnosis-card__desc">{{ item.suggestion }}</text>
              </view>
            </view>
          </MobileWorkbenchSectionCard>

          <MobileWorkbenchSectionCard
            v-if="evidenceCandidates.length"
            step="EVIDENCE"
            :title="isMatchOnly ? '候选球星证据' : '模板证据层'"
            :description="isMatchOnly ? '保留主候选与补充模板作为证据层，先看结论，再看 Top1/Top2/Top3。' : '候选球星保留在证据层，作为结论后的模板参照。'"
          >
            <template v-if="isMatchOnly">
              <view class="report-match-highlight-card">
                <text class="report-match-highlight-card__eyebrow">主候选模板</text>
                <text class="report-match-highlight-card__title">{{ report.matchHighlightTitle }}</text>
                <text class="report-match-highlight-card__desc">{{ report.matchHighlightDetail }}</text>
              </view>

              <view class="report-match-candidate-list">
                <view v-for="item in matchCandidateCards" :key="item.key" class="report-match-candidate-card" @tap="openMatchPage">
                  <view class="report-match-candidate-card__media">
                    <image
                      v-if="item.hasAvatar"
                      class="report-match-candidate-card__avatar"
                      :src="item.avatarUrl"
                      mode="aspectFill"
                    />
                    <view v-else class="report-match-candidate-card__avatar report-match-candidate-card__avatar--placeholder">
                      <text>{{ item.starName.slice(0, 1) }}</text>
                    </view>
                  </view>

                  <view class="report-match-candidate-card__body">
                    <view class="report-match-candidate-card__head">
                      <text class="report-match-candidate-card__rank">{{ item.rank }}</text>
                      <text class="report-match-candidate-card__similarity">{{ item.similarityText }}</text>
                    </view>
                    <text class="report-match-candidate-card__title">{{ item.starName }}</text>
                    <text class="report-match-candidate-card__subtitle">{{ item.subtitle }}</text>
                    <text class="report-match-candidate-card__summary">{{ item.summary }}</text>
                    <text class="report-match-candidate-card__hint">{{ item.secondaryHint }}</text>
                  </view>
                </view>
              </view>
            </template>

            <scroll-view v-else class="report-match-scroll" scroll-x>
              <view class="report-match-track">
                <view v-for="item in topMatches" :key="item.key" class="report-match-card" @tap="openMatchPage">
                  <image
                    v-if="item.templateImg"
                    class="report-match-card__image"
                    :src="item.templateImg"
                    mode="aspectFill"
                  />
                  <view v-else class="report-match-card__placeholder">
                    <text>{{ item.starName.slice(0, 1) }}</text>
                  </view>
                  <text class="report-match-card__rank">{{ item.rank }}</text>
                  <text class="report-match-card__title">{{ item.starName }}</text>
                  <text class="report-match-card__meta">{{ item.similarityText }}</text>
                </view>
              </view>
            </scroll-view>
          </MobileWorkbenchSectionCard>

          <MobileWorkbenchSectionCard
            step="ACTION"
            title="后续动作"
            description="给出直接可执行的下一步入口，方便继续训练或重新生成报告。"
          >
            <view class="report-shortcut-row">
              <view class="report-shortcut-card" @tap="openTrainingPage">
                <PoseLabIcon name="train" class="report-shortcut-card__icon" />
                <text class="report-shortcut-card__title">进入{{ poseTrainingEntry.title }}</text>
                <text class="report-shortcut-card__desc">按本轮结论继续训练和回测</text>
              </view>

              <view class="report-shortcut-card" @tap="openPosePage">
                <PoseLabIcon name="camera" class="report-shortcut-card__icon" />
                <text class="report-shortcut-card__title">重新上传动作</text>
                <text class="report-shortcut-card__desc">更新一版新的报告结果</text>
              </view>
            </view>
          </MobileWorkbenchSectionCard>
        </template>
      </MobileWorkbenchPageShell>
    </view>
  </view>
</template>

<style scoped src="./index.scss" lang="scss"></style>
