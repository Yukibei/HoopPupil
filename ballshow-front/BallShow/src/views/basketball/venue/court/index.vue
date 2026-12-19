<template>
  <div class="app-container court-page">
    <header class="court-page__hero">
      <div class="court-page__intro">
        <p class="court-page__eyebrow">COURT STORIES <span>·</span> 场地与比赛</p>
        <h1>去球场，<br>找到下一场精彩</h1>
        <p class="court-page__description">探索场馆、查看可约时段。比赛结束后上传视频，用 AI 复盘每一次跑位。</p>
        <div class="court-page__hero-actions">
          <button type="button" class="court-page__primary-action" @click="showCourts">
            探索场馆 <el-icon><Right /></el-icon>
          </button>
          <button type="button" class="court-page__secondary-action" @click="openReviewDialog(null)">
            <el-icon><VideoPlay /></el-icon>上传视频复盘
          </button>
        </div>
        <div class="court-page__highlights" aria-label="页面功能">
          <span>场馆探索</span><span>3D 场地预览</span><span>AI 视频复盘</span>
        </div>
      </div>
      <div class="court-page__visual">
        <img src="/images/court-hero.jpg" alt="夕阳下的海边篮球场" class="court-page__photo" />
        <div class="court-page__photo-caption">
          <span>球场影像 · COURT MOMENTS</span>
          <strong>把热爱留在场上</strong>
        </div>
      </div>
    </header>

    <div class="court-tabs">
      <NewsSegmentedSwitch
        v-model="activeTab"
        size="md"
        class="court-tabs-switch"
        aria-label="场地预约页面内容切换"
        :options="tabOptions"
      />
    </div>

    <CourtListSection
      v-if="activeTab === 'courts'"
      :court-list="courtList"
      :loading="courtLoading"
      :query="courtQuery"
      :total="courtTotal"
      @detail="openCourtDetail"
      @manage="openManagePage"
      @reset="resetCourtQuery"
      @review="openReviewDialog"
      @search="fetchCourts"
    />

    <CourtBookingSection
      v-else
      :booking-list="bookingList"
      :booking-status-text="bookingStatusText"
      :booking-status-type="bookingStatusType"
      :loading="bookingLoading"
      :query="bookingQuery"
      :total="bookingTotal"
      @cancel="handleCancel"
      @reset="resetBookingQuery"
      @search="fetchBookings"
    />

    <BookingPanel v-model="drawerVisible" :court="currentCourt" :selected-date="courtQuery.bookingDate" @booked="onBooked" />
    <CourtReviewDialog v-model="reviewVisible" :court="reviewCourt" />
  </div>
</template>

<script setup name="BasketballCourt">
import { nextTick } from 'vue'
import { Right, VideoPlay } from '@element-plus/icons-vue'
import BookingPanel from './components/BookingPanel.vue'
import CourtReviewDialog from './components/CourtReviewDialog.vue'
import CourtBookingSection from './page/CourtBookingSection.vue'
import CourtListSection from './page/CourtListSection.vue'
import { useCourtPageState } from './support/useCourtPageState'
import NewsSegmentedSwitch from '../news/components/NewsSegmentedSwitch.vue'

const {
  activeTab,
  bookingList,
  bookingLoading,
  bookingQuery,
  bookingStatusText,
  bookingStatusType,
  bookingTotal,
  courtList,
  courtLoading,
  courtQuery,
  courtTotal,
  currentCourt,
  drawerVisible,
  fetchBookings,
  fetchCourts,
  handleCancel,
  onBooked,
  openCourtDetail,
  openManagePage,
  openReviewDialog,
  resetBookingQuery,
  resetCourtQuery,
  reviewCourt,
  reviewVisible,
  tabOptions
} = useCourtPageState()

async function showCourts() {
  activeTab.value = 'courts'
  await nextTick()
  document.getElementById('court-list')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}
</script>

<style src="./page/court-page.scss" lang="scss"></style>
