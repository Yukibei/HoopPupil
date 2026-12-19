<script setup lang="ts">
import { computed } from 'vue'
import { onLoad, onShow } from '@dcloudio/uni-app'
import AppPageHeader from '../../_components/AppPageHeader.vue'
import MobileWorkbenchPageShell from '../../_components/MobileWorkbenchPageShell.vue'
import MobileWorkbenchSectionCard from '../../_components/MobileWorkbenchSectionCard.vue'
import MobileMetricStrip from '../../_components/MobileMetricStrip.vue'
import MobileStateCard from '../../_components/MobileStateCard.vue'
import MobileTaskMeta from '../../_components/MobileTaskMeta.vue'
import MobileActionButton from '../../_components/MobileActionButton.vue'
import AiTipChipRow from '../_components/shared/AiTipChipRow.vue'
import { useAuthStore } from '../../../store/auth'
import { getCurrentPageUrl, openLoginPage } from '../../../utils/auth'
import { AI_PAGE_ROUTES } from '../../../utils/pageRoutes'
import {
  clearLobsterAgentAttachmentBundle,
  readFirstLobsterImageFromQuery,
  type LobsterAgentAttachmentQuery
} from '../../../utils/ai/mobile-agent'
import { useScoutPage } from '../../../hooks/ai/scout'

const scoutTips = ['上传清晰正面照', '生成多维评估', '沉淀历史球探档案']
const sampleGuides = [
  { title: '正面清晰', desc: '建议保留肩部以上或半身主体，减少复杂背景遮挡。' },
  { title: '姿态自然', desc: '避免夸张滤镜和极端角度，方便模型稳定识别轮廓。' },
  { title: '光线均匀', desc: '优先使用室内自然光或训练馆正向补光，提升评分可信度。' }
]
const fallbackHeroTags = ['身体轮廓', '技术动作', '球场风格']

const authStore = useAuthStore()
const profileAvatar = computed(() => authStore.profile?.avatar?.trim() || '')
const {
  selectedImagePath,
  loadingHistory,
  matching,
  deletingReportId,
  errorMessage,
  historyReports,
  latestReport,
  chooseImage,
  applyAgentImage,
  previewImage,
  loadHistory,
  submitMatch,
  openReportPage,
  removeReport
} = useScoutPage()

const isLoggedIn = computed(() => authStore.isLoggedIn)
const heroImage = computed(() => selectedImagePath.value || latestReport.value?.imageUrl || '')
const hero = computed(() => {
  if (latestReport.value) {
    return {
      status: latestReport.value.statusLabel,
      title: `最近报告 #${latestReport.value.reportId}`,
      description:
        latestReport.value.status === '1'
          ? '最新球探报告已经生成，工作台保留样本、摘要与档案入口，完整分析继续进入详情页阅读。'
          : '球探引擎正在分析当前样本，评分、标签和模板球星会在这里持续回填。'
    }
  }
  if (selectedImagePath.value) {
    return {
      status: '待分析',
      title: '球探样本已就绪',
      description: '当前样本已经就位，可以直接发起 AI 球探分析，生成可回看的结构化档案。'
    }
  }
  return {
    status: '待上传',
    title: '准备创建球探档案',
    description: '上传一张清晰球员样本图后，系统会输出身体条件、技术动作和球风表达的综合评估。'
  }
})
const heroTags = computed(() => {
  const tags = latestReport.value?.styleTags.slice(0, 3)
  return tags?.length ? tags : fallbackHeroTags
})
const heroMetrics = computed(() => [
  { value: historyReports.value.length ? String(historyReports.value.length) : '--', label: '历史档案', hint: '最近球探任务' },
  { value: hero.value.status, label: '当前状态', hint: latestReport.value?.displayTime || '等待上传' },
  { value: latestReport.value?.finalScore || '--', label: '最近评分', hint: latestReport.value?.costText || '等待分析' }
])
const heroFootnote = computed(() =>
  latestReport.value
    ? `${latestReport.value.profileLine} · ${latestReport.value.displayTime} · ${latestReport.value.costText}`
    : selectedImagePath.value
      ? '建议先确认样本清晰度，再发起球探分析。'
      : '当前页只承接样本与摘要，完整报告继续放到独立详情页，避免首屏信息过载。'
)
const latestMetrics = computed(() =>
  latestReport.value
    ? [
        { label: '综合评分', value: latestReport.value.finalScore, hint: '最终结论' },
        { label: '身体条件', value: latestReport.value.bodyScore, hint: latestReport.value.profileLine },
        { label: '技术评估', value: latestReport.value.techScore, hint: latestReport.value.statusLabel }
      ]
    : []
)
const reportStyleTags = computed(() => latestReport.value?.styleTags.slice(0, 4) || [])
const reportAbilityTags = computed(() => latestReport.value?.abilityTags.slice(0, 4) || [])
const topStarPreview = computed(() => latestReport.value?.topStars.slice(0, 3) || [])
const reportExcerpt = computed(() => {
  const text = latestReport.value?.llmEvaluation || '完成分析后，这里会显示 AI 对球员轮廓、动作感觉和球风模板的快速解读。'
  return text.length > 88 ? `${text.slice(0, 88)}...` : text
})
const historyStatus = computed(() => {
  if (loadingHistory.value && !historyReports.value.length) return '历史报告加载中...'
  if (!historyReports.value.length) return '还没有球探报告记录。'
  return ''
})

const openLogin = () => openLoginPage({ redirect: getCurrentPageUrl() })
const previewHeroImage = () => heroImage.value && previewImage(heroImage.value)
const openLatestReport = () => latestReport.value && openReportPage(latestReport.value)
const handleHeroSecondaryAction = () => (latestReport.value ? openLatestReport() : chooseImage())

onLoad((query) => {
  const { bundleId, autoRun, image } = readFirstLobsterImageFromQuery(query as LobsterAgentAttachmentQuery)
  if (!bundleId || !image?.filePath) {
    return
  }

  void applyAgentImage(image.filePath, autoRun).finally(() => clearLobsterAgentAttachmentBundle(bundleId))
})

onShow(() => {
  authStore.bootstrap()
  if (authStore.isLoggedIn) void loadHistory()
})
</script>

<template>
  <view class="scout-page">
    <AppPageHeader subtitle="球探对标" :back-url="AI_PAGE_ROUTES.center">
      <template #default>
        <view class="scout-header-action" @tap="latestReport ? openLatestReport() : loadHistory()">
          <image
            v-if="profileAvatar"
            class="scout-header-action__avatar"
            :src="profileAvatar"
            mode="aspectFill"
          />
          <view v-else class="scout-header-action__icon">
            <text class="scout-header-action__dot" />
            <text class="scout-header-action__dot" />
            <text class="scout-header-action__dot" />
          </view>
          <text class="scout-header-action__text">{{ latestReport ? '报告' : '历史' }}</text>
        </view>
      </template>
    </AppPageHeader>

    <MobileWorkbenchPageShell
      class="scout-page__shell"
      eyebrow="Scout Desk"
      title="AI 球探工作台"
      description="把样本上传、球探分析、最新摘要和历史档案收拢到同一张球探台前页里。"
      :metrics="heroMetrics"
      :footnote="heroFootnote"
    >
    <template #heroFooter>
      <view class="scout-hero__overview">
        <view class="scout-hero__visual" @tap="previewHeroImage">
          <image v-if="heroImage" class="scout-hero__image" :src="heroImage" mode="aspectFill" />
          <view class="scout-hero__orb scout-hero__orb--one" />
          <view class="scout-hero__orb scout-hero__orb--two" />
          <view class="scout-hero__overlay">
            <text class="scout-hero__visual-label">Scout Matrix</text>
            <text class="scout-hero__visual-desc">{{ latestReport?.profileLine || '上传球员样本后，这里会承接轮廓信息与分析状态。' }}</text>
            <view class="scout-hero__status"><text>{{ hero.status }}</text></view>
          </view>
        </view>
        <view class="scout-hero__summary">
          <text class="scout-hero__summary-title">{{ hero.title }}</text>
          <text class="scout-hero__summary-desc">{{ hero.description }}</text>
          <view class="scout-tag-row"><text v-for="item in heroTags" :key="item" class="scout-tag-row__item">{{ item }}</text></view>
        </view>
      </view>
      <view class="action-row">
        <MobileActionButton compact variant="ghost" @tap="handleHeroSecondaryAction">{{ latestReport ? '查看完整报告' : '上传样本图片' }}</MobileActionButton>
        <MobileActionButton compact :loading="matching" :disabled="matching" @tap="submitMatch">{{ matching ? '分析中...' : '开始球探分析' }}</MobileActionButton>
      </view>
    </template>

    <view v-if="!isLoggedIn" class="state-wrap">
      <MobileStateCard title="登录后继续使用" message="登录后可上传球员样本、生成 AI 球探报告，并查看历史档案。" button-text="去登录" @action="openLogin" />
    </view>

    <template v-else>
      <view v-if="errorMessage" class="state-wrap">
        <MobileStateCard title="当前提示" :message="errorMessage" tone="error" />
      </view>

      <MobileWorkbenchSectionCard step="SAMPLE" title="样本聚焦区" description="先用一张主样本图承接本次分析，再通过拍摄准则避免结果因为样本质量波动。">
        <AiTipChipRow :items="scoutTips" />
        <view class="sample-grid">
          <view class="sample-stage" @tap="previewHeroImage">
            <image v-if="heroImage" class="sample-stage__image" :src="heroImage" mode="aspectFill" />
            <view v-else class="sample-stage__placeholder">
              <text class="sample-stage__placeholder-title">等待上传样本</text>
              <text class="sample-stage__placeholder-desc">建议使用清晰正面半身照，方便模型稳定识别身体轮廓和动作表达。</text>
            </view>
            <view class="sample-stage__mask">
              <text class="sample-stage__label">Current Sample</text>
              <text class="sample-stage__status">{{ hero.status }}</text>
            </view>
          </view>
          <view class="sample-note">
            <text class="sample-note__eyebrow">Scout Notes</text>
            <view v-for="item in sampleGuides" :key="item.title" class="sample-note__item">
              <text class="sample-note__title">{{ item.title }}</text>
              <text class="sample-note__desc">{{ item.desc }}</text>
            </view>
          </view>
        </view>
        <view class="action-row action-row--single">
          <MobileActionButton compact variant="ghost" @tap="chooseImage">{{ selectedImagePath ? '重新选择样本' : '上传样本图片' }}</MobileActionButton>
        </view>
      </MobileWorkbenchSectionCard>

      <MobileWorkbenchSectionCard step="RESULT" title="最新球探摘要" description="工作台只保留最关键的摘要信息，完整评分、模板球星和长文解读继续放到详情页。">
        <template v-if="latestReport">
          <view class="report-stack">
            <view class="report-overview">
              <image v-if="latestReport.imageUrl" class="report-overview__image" :src="latestReport.imageUrl" mode="aspectFill" @tap="previewImage(latestReport.imageUrl)" />
              <view class="report-overview__body">
                <MobileTaskMeta :badge="latestReport.statusLabel" :line="`${latestReport.displayTime} / ${latestReport.costText}`" />
                <text class="report-overview__profile">{{ latestReport.profileLine }}</text>
                <text class="report-overview__desc">{{ reportExcerpt }}</text>
              </view>
            </view>
            <view class="report-metrics"><MobileMetricStrip :items="latestMetrics" /></view>
            <AiTipChipRow v-if="reportStyleTags.length" :items="reportStyleTags" />
            <view v-if="reportAbilityTags.length" class="ability-panel">
              <text class="ability-panel__title">能力标签</text>
              <view class="ability-panel__list"><text v-for="item in reportAbilityTags" :key="item" class="ability-panel__item">{{ item }}</text></view>
            </view>
            <view v-if="topStarPreview.length" class="star-strip">
              <view v-for="item in topStarPreview" :key="item.key" class="star-card">
                <image v-if="item.avatarUrl" class="star-card__avatar" :src="item.avatarUrl" mode="aspectFill" />
                <view v-else class="star-card__avatar star-card__avatar--placeholder"><text>{{ item.starName.slice(0, 1) }}</text></view>
                <text class="star-card__name">{{ item.starName }}</text>
                <text class="star-card__meta">{{ item.similarityText }}</text>
              </view>
            </view>
            <text v-if="latestReport.errorMessage" class="section-card__error">{{ latestReport.errorMessage }}</text>
            <view class="action-row action-row--section">
              <MobileActionButton compact variant="ghost" @tap="previewImage(latestReport.imageUrl)">预览原图</MobileActionButton>
              <MobileActionButton compact variant="soft" @tap="openReportPage(latestReport)">查看完整报告</MobileActionButton>
            </view>
          </view>
        </template>
        <MobileStateCard v-else title="还没有可展示的球探摘要" message="先上传样本并发起一次分析，工作台会自动承接最新报告的核心信息。" button-text="上传样本图片" @action="chooseImage" />
      </MobileWorkbenchSectionCard>

      <MobileWorkbenchSectionCard step="ARCHIVE" title="历史球探档案" description="保留每次分析的缩略图、评分摘要和明确操作区，方便回看与清理。">
        <view v-if="historyStatus" class="inline-status"><text>{{ historyStatus }}</text></view>
        <view v-else class="history-list">
          <view v-for="item in historyReports" :key="item.reportId" class="history-card">
            <image class="history-card__image" :src="item.imageUrl" mode="aspectFill" @tap="previewImage(item.imageUrl)" />
            <view class="history-card__body">
              <text class="history-card__title">{{ item.statusLabel }} / 综合 {{ item.finalScore }}</text>
              <text class="history-card__meta">{{ item.displayTime }} / {{ item.costText }}</text>
              <text class="history-card__desc">{{ item.profileLine }}</text>
              <view class="history-card__tags"><text v-for="tag in item.styleTags.slice(0, 3)" :key="`${item.reportId}-${tag}`" class="history-card__tag">{{ tag }}</text></view>
              <view class="history-card__actions">
                <view class="history-card__action history-card__action--soft" @tap="openReportPage(item)"><text>查看报告</text></view>
                <view class="history-card__action history-card__action--ghost" @tap="previewImage(item.imageUrl)"><text>原图预览</text></view>
                <view class="history-card__action history-card__action--danger" :class="{ 'history-card__action--disabled': deletingReportId === item.reportId }" @tap="removeReport(item)">
                  <text>{{ deletingReportId === item.reportId ? '删除中...' : '删除记录' }}</text>
                </view>
              </view>
            </view>
          </view>
        </view>
      </MobileWorkbenchSectionCard>
    </template>
    </MobileWorkbenchPageShell>
  </view>
</template>

<style scoped src="./index.scss" lang="scss"></style>
