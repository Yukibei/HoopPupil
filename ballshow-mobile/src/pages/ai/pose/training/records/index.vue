<script setup lang="ts">
import AppPageHeader from '../../../../_components/AppPageHeader.vue'
import MobileWorkbenchPageShell from '../../../../_components/MobileWorkbenchPageShell.vue'
import MobileWorkbenchSectionCard from '../../../../_components/MobileWorkbenchSectionCard.vue'
import MobileStateCard from '../../../../_components/MobileStateCard.vue'
import PoseLabIcon from '../../../_components/PoseLabIcon.vue'
import { AI_PAGE_ROUTES } from '../../../../../utils/pageRoutes'
import { usePoseTrainingRecordsPage } from './usePoseTrainingRecordsPage.js'

const headerBackUrl = AI_PAGE_ROUTES.poseTrainingReview
const {
  selectedFilter,
  view,
  selectFilter,
  openActionRoute,
  openRecordAction
} = usePoseTrainingRecordsPage()

const openCenter = () => uni.reLaunch({ url: AI_PAGE_ROUTES.center })
</script>

<template>
  <view class="pose-training-records-page">
    <AppPageHeader subtitle="训练记录" :back-url="headerBackUrl">
      <template #default>
        <view class="pose-training-records-header__action" @tap="openCenter">
          <PoseLabIcon name="grid" class="pose-training-records-header__action-icon" />
        </view>
      </template>
    </AppPageHeader>

    <view class="pose-training-records-page__shell">
      <MobileWorkbenchPageShell
        eyebrow="训练记录"
        :title="view.heroTitle"
        :description="view.heroDescription"
        :metrics="view.summaryCards"
      >
        <template #toolbar>
          <view class="training-records-filter-row">
            <view
              v-for="item in view.filterChips"
              :key="item.key"
              class="training-records-filter-chip"
              :class="{ 'training-records-filter-chip--active': item.active }"
              @tap="selectFilter(item.key)"
            >
              <text>{{ item.label }}</text>
            </view>
          </view>
        </template>

        <template v-if="view.featuredRecord">
          <MobileWorkbenchSectionCard
            step="最近"
            title="最近一次训练"
            description="先看离你最近的一条训练记录，决定今天要继续跟进哪一轮。"
          >
            <view class="training-record-entry training-record-entry--featured">
              <view class="training-record-entry__head">
                <view>
                  <text class="training-record-entry__eyebrow">{{ view.featuredRecord.sourceLabel }}</text>
                  <text class="training-record-entry__title">{{ view.featuredRecord.modeLabel }} · {{ view.featuredRecord.title }}</text>
                </view>
                <text class="training-record-entry__score">{{ view.featuredRecord.scoreText }}</text>
              </view>
              <view class="training-record-entry__meta">
                <text class="training-record-pill">{{ view.featuredRecord.statusText }}</text>
                <text class="training-record-pill training-record-pill--ghost">{{ view.featuredRecord.metricText }}</text>
              </view>
              <text class="training-record-entry__desc">{{ view.featuredRecord.detail }}</text>
              <view class="training-record-entry__foot">
                <text class="training-record-entry__time">{{ view.featuredRecord.createdText }}</text>
                <text class="training-record-entry__action" @tap="openRecordAction(view.featuredRecord)">{{ view.featuredRecord.actionText }}</text>
              </view>
            </view>
          </MobileWorkbenchSectionCard>

          <MobileWorkbenchSectionCard
            step="列表"
            title="全部记录"
            description="训练校验和实时互动训练会统一放在这里，方便你按来源和时间快速回看。"
          >
            <view class="training-record-entry-list">
              <view v-for="item in view.recordItems" :key="item.key" class="training-record-entry">
                <view class="training-record-entry__head">
                  <view>
                    <text class="training-record-entry__eyebrow">{{ item.sourceLabel }}</text>
                    <text class="training-record-entry__title">{{ item.modeLabel }} · {{ item.title }}</text>
                  </view>
                  <text class="training-record-entry__score">{{ item.scoreText }}</text>
                </view>
                <view class="training-record-entry__meta">
                  <text class="training-record-pill">{{ item.statusText }}</text>
                  <text class="training-record-pill training-record-pill--ghost">{{ item.metricText }}</text>
                </view>
                <text class="training-record-entry__desc">{{ item.detail }}</text>
                <view class="training-record-entry__foot">
                  <text class="training-record-entry__time">{{ item.createdText }}</text>
                  <text class="training-record-entry__action" @tap="openRecordAction(item)">{{ item.actionText }}</text>
                </view>
              </view>
            </view>
          </MobileWorkbenchSectionCard>
        </template>

        <view v-else class="training-records-empty-wrap">
          <MobileStateCard
            :title="view.emptyState.title"
            :message="view.emptyState.description"
            :button-text="view.emptyState.actionLabel"
            @action="openActionRoute(view.emptyState.route)"
          />
        </view>
      </MobileWorkbenchPageShell>
    </view>
  </view>
</template>

<style scoped src="./index.scss" lang="scss"></style>
