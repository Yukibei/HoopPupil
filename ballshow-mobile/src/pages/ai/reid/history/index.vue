<script setup lang="ts">
import { computed } from 'vue'
import { onPullDownRefresh, onShow } from '@dcloudio/uni-app'
import AppPageHeader from '../../../_components/AppPageHeader.vue'
import MobileWorkbenchSectionCard from '../../../_components/MobileWorkbenchSectionCard.vue'
import MobileMetricStrip from '../../../_components/MobileMetricStrip.vue'
import MobileStateCard from '../../../_components/MobileStateCard.vue'
import MobileTaskMeta from '../../../_components/MobileTaskMeta.vue'
import MobileActionButton from '../../../_components/MobileActionButton.vue'
import ReidHistoryList from '../../_components/reid/ReidHistoryList.vue'
import ReidSearchResultList from '../../_components/reid/ReidSearchResultList.vue'
import { useAuthStore } from '../../../../store/auth'
import { getCurrentPageUrl, openLoginPage } from '../../../../utils/auth'
import { AI_PAGE_ROUTES } from '../../../../utils/pageRoutes'
import { useReidHistoryPage } from '../../../../hooks/ai/reid'

const authStore = useAuthStore()
const {
  loading,
  deletingTaskId,
  pendingDeleteTask,
  errorMessage,
  activeFilter,
  pageModel,
  loadPage,
  selectFilter,
  selectTask,
  previewImage,
  previewResultImage,
  openPlayerDetail,
  requestRemoveTask,
  cancelRemoveTask,
  confirmRemoveTask
} = useReidHistoryPage()

const isLoggedIn = computed(() => authStore.isLoggedIn)
const selectedTask = computed(() => pageModel.value.selectedTask)
const activeFilterLabel = computed(
  () => pageModel.value.filters.find((item) => item.key === activeFilter.value)?.label || '全部'
)
const overviewMetrics = computed(() => [
  { label: '当前筛选', value: activeFilterLabel.value, hint: '历史状态' },
  { label: '任务数量', value: String(pageModel.value.filteredTasks.length), hint: '当前结果' },
  {
    label: '最近状态',
    value: selectedTask.value?.statusLabel || '待选择',
    hint: selectedTask.value?.displayTime || '等待历史任务'
  }
])
const detailMetrics = computed(() =>
  selectedTask.value
    ? [
        { label: '候选数量', value: selectedTask.value.resultCountText, hint: '已回收结果' },
        { label: '检索深度', value: selectedTask.value.topKText, hint: '本次 TopK' },
        { label: '耗时', value: selectedTask.value.costText, hint: selectedTask.value.displayTime }
      ]
    : []
)
const canOpenMatchedPlayer = computed(
  () => Boolean(selectedTask.value?.matchedPlayerId || selectedTask.value?.results[0]?.playerId)
)

const openLogin = () => openLoginPage({ redirect: getCurrentPageUrl() })
const goImageSearch = () => uni.navigateTo({ url: AI_PAGE_ROUTES.reid })
const previewSelectedImage = () => selectedTask.value?.queryImgUrl && previewImage(selectedTask.value.queryImgUrl)
const openMatchedPlayer = () => {
  const playerId = selectedTask.value?.matchedPlayerId || selectedTask.value?.results[0]?.playerId || ''
  if (playerId) openPlayerDetail(playerId)
}
const refreshPage = async () => {
  authStore.bootstrap()
  if (authStore.isLoggedIn) await loadPage()
}

onShow(() => {
  void refreshPage()
})

onPullDownRefresh(async () => {
  await refreshPage()
  uni.stopPullDownRefresh()
})
</script>

<template>
  <view class="reid-history-page">
    <AppPageHeader subtitle="检索历史" :back-url="AI_PAGE_ROUTES.reid" />

    <view class="reid-history-page__body">
      <view class="history-overview-card">
        <text class="history-overview-card__eyebrow">History Workspace</text>
        <text class="history-overview-card__title">历史任务回看与结果复盘</text>
        <text class="history-overview-card__desc">保留筛选、当前任务和历史列表三块核心信息，避免重复展示。</text>
        <view class="history-overview-card__metrics">
          <view v-for="item in overviewMetrics" :key="item.label" class="history-overview-card__metric">
            <text class="history-overview-card__metric-label">{{ item.label }}</text>
            <text class="history-overview-card__metric-value">{{ item.value }}</text>
            <text class="history-overview-card__metric-hint">{{ item.hint }}</text>
          </view>
        </view>
      </view>

      <view v-if="!isLoggedIn" class="state-wrap">
        <MobileStateCard title="登录后查看检索历史" message="登录后可筛选图片检索记录、回看结果详情，并集中清理无效任务。" button-text="去登录" @action="openLogin" />
      </view>

      <template v-else>
        <view v-if="errorMessage" class="state-wrap">
          <MobileStateCard title="历史记录加载失败" :message="errorMessage" tone="error" />
        </view>

        <MobileWorkbenchSectionCard step="FILTER" title="状态筛选" description="按任务状态快速查看历史记录。">
          <view class="filter-row">
            <view v-for="item in pageModel.filters" :key="item.key" class="filter-chip" :class="{ 'filter-chip--active': activeFilter === item.key }" @tap="selectFilter(item.key)">
              <text class="filter-chip__label">{{ item.label }}</text>
              <text class="filter-chip__count">{{ item.count }}</text>
            </view>
          </view>
        </MobileWorkbenchSectionCard>

        <MobileWorkbenchSectionCard step="DETAIL" title="当前任务" description="确认样本、任务状态和识别结果。">
          <template v-if="selectedTask">
            <view class="detail-grid">
              <view class="detail-stage" @tap="previewSelectedImage">
                <image v-if="selectedTask.queryImgUrl" class="detail-stage__image" :src="selectedTask.queryImgUrl" mode="aspectFill" />
                <view v-else class="detail-stage__placeholder">
                  <text class="detail-stage__placeholder-title">等待任务样本</text>
                  <text class="detail-stage__placeholder-desc">当前筛选下还没有可展示的样本图片。</text>
                </view>
                <view class="detail-stage__mask">
                  <text class="detail-stage__status">{{ selectedTask.statusLabel }}</text>
                </view>
              </view>
              <view class="detail-summary">
                <MobileTaskMeta :badge="selectedTask.statusLabel" :line="`${selectedTask.displayTime} / ${selectedTask.helperLine}`" />
                <text class="detail-summary__desc">当前筛选：{{ activeFilterLabel }}</text>
              </view>
            </view>
            <view class="detail-metrics"><MobileMetricStrip :items="detailMetrics" /></view>
            <view class="action-row action-row--section">
              <MobileActionButton compact variant="ghost" :disabled="!selectedTask.queryImgUrl" @tap="previewSelectedImage">预览样本原图</MobileActionButton>
              <MobileActionButton compact :disabled="!canOpenMatchedPlayer" @tap="openMatchedPlayer">查看命中球员</MobileActionButton>
            </view>
            <ReidSearchResultList :task="selectedTask" @preview="previewResultImage(selectedTask, $event)" @open-player="openPlayerDetail" />
          </template>
          <MobileStateCard v-else title="当前筛选下还没有任务" message="切换状态筛选，或返回图片检索页生成新的 ReID 任务。" button-text="返回图片检索" @action="goImageSearch" />
        </MobileWorkbenchSectionCard>

        <MobileWorkbenchSectionCard step="HISTORY" title="历史任务列表" description="保留最近任务，方便继续回看和清理。">
          <ReidHistoryList :tasks="pageModel.filteredTasks" :loading="loading" :deleting-task-id="deletingTaskId" :selected-task-id="selectedTask?.taskId || ''" @select="selectTask" @preview-image="previewImage" @remove="requestRemoveTask" />
        </MobileWorkbenchSectionCard>
      </template>

      <view v-if="pendingDeleteTask" class="history-delete-dialog">
        <view class="history-delete-dialog__mask" @tap="cancelRemoveTask" />
        <view class="history-delete-dialog__panel">
          <text class="history-delete-dialog__title">删除这条记录？</text>
          <text class="history-delete-dialog__desc">删除后将无法恢复，该条检索记录、结果摘要和关联样本入口会一并移除。</text>
          <view class="history-delete-dialog__meta">任务 #{{ pendingDeleteTask.taskId.slice(-6) || pendingDeleteTask.taskId }}</view>
          <view class="history-delete-dialog__actions">
            <view class="history-delete-dialog__button history-delete-dialog__button--ghost" @tap="cancelRemoveTask">先保留</view>
            <view class="history-delete-dialog__button history-delete-dialog__button--danger" @tap="confirmRemoveTask">确认删除</view>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<style scoped src="./index.scss" lang="scss"></style>
