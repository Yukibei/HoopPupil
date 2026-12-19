<script setup lang="ts">
import { computed } from 'vue'
import AppPageHeader from '../../../_components/AppPageHeader.vue'
import MobileStateCard from '../../../_components/MobileStateCard.vue'
import CourtDetailIcon from '../detail/CourtDetailIcon.vue'
import { useCourtBookingPage } from './useCourtBookingPage'

const {
  loading,
  loadingSlots,
  submitting,
  selectedCourtId,
  selectedDateKey,
  selectedSlotId,
  teamSize,
  contactName,
  remark,
  bookingReceipt,
  errorMessage,
  court,
  courtOptions,
  dateOptions,
  slotOptions,
  selectedSlot,
  currentMonthLabel,
  canSubmit,
  selectCourt,
  selectDate,
  selectSlot,
  submitBooking,
  openCourtDetail
} = useCourtBookingPage()

const receiptIdLine = computed(() => (bookingReceipt.value ? `订单编号：${bookingReceipt.value.bookingId}` : '订单编号：提交后生成'))
const summaryPriceLine = computed(() => selectedSlot.value?.priceLine || court.value?.priceLine || '￥0/小时')
const teamSizeInput = computed({
  get: () => (teamSize.value > 0 ? String(teamSize.value) : ''),
  set: (value: string | number) => {
    const normalizedValue = String(value || '').replace(/[^\d]/g, '')
    teamSize.value = normalizedValue ? Number(normalizedValue) : 0
  }
})
</script>

<template>
  <view class="basketball-court-booking-page">
    <AppPageHeader subtitle="球场预约" />

    <template v-if="court">
      <view class="basketball-court-booking-hero">
        <image class="basketball-court-booking-hero__image" :src="court.coverImage" mode="aspectFill" />
        <view class="basketball-court-booking-hero__shade" />

        <view class="basketball-court-booking-hero__content">
          <view class="basketball-court-booking-hero__badge">{{ court.capacityLine }}</view>
          <text class="basketball-court-booking-hero__title">{{ court.courtName }}</text>
          <view class="basketball-court-booking-hero__meta">
            <CourtDetailIcon name="location" class="basketball-court-booking-hero__meta-icon" />
            <text>{{ `${court.address} · ${court.timeLine}` }}</text>
          </view>
        </view>
      </view>

      <view class="basketball-court-booking-shell">
        <view class="basketball-court-booking-section">
          <view class="basketball-court-booking-section__head">
            <text class="basketball-court-booking-section__title">选择日期</text>
            <text class="basketball-court-booking-section__meta">{{ currentMonthLabel }}</text>
          </view>

          <scroll-view scroll-x class="basketball-court-booking-date-scroll" show-scrollbar="false">
            <view class="basketball-court-booking-date-row">
              <view
                v-for="item in dateOptions"
                :key="item.key"
                class="basketball-court-booking-date-card"
                :class="{ 'basketball-court-booking-date-card--active': selectedDateKey === item.key }"
                @tap="selectDate(item.key)"
              >
                <text class="basketball-court-booking-date-card__week">{{ item.weekday }}</text>
                <text class="basketball-court-booking-date-card__day">{{ item.dayText }}</text>
              </view>
            </view>
          </scroll-view>
        </view>

        <view class="basketball-court-booking-section">
          <view class="basketball-court-booking-section__head">
            <text class="basketball-court-booking-section__title">选择场地</text>
          </view>

          <scroll-view scroll-x class="basketball-court-booking-venue-scroll" show-scrollbar="false">
            <view class="basketball-court-booking-venue-row">
              <view
                v-for="item in courtOptions"
                :key="item.courtId"
                class="basketball-court-booking-venue-card"
                :class="{ 'basketball-court-booking-venue-card--active': selectedCourtId === item.courtId }"
                @tap="selectCourt(item.courtId)"
              >
                <view class="basketball-court-booking-venue-card__icon-shell">
                  <CourtDetailIcon name="court" class="basketball-court-booking-venue-card__icon" />
                </view>
                <view class="basketball-court-booking-venue-card__body">
                  <text class="basketball-court-booking-venue-card__title">{{ item.courtName }}</text>
                  <text class="basketball-court-booking-venue-card__meta">{{ item.address }}</text>
                  <text class="basketball-court-booking-venue-card__meta">{{ `${item.priceLine} · ${item.timeLine}` }}</text>
                </view>
              </view>
            </view>
          </scroll-view>
        </view>

        <view class="basketball-court-booking-section">
          <view class="basketball-court-booking-section__head">
            <text class="basketball-court-booking-section__title">选择时段</text>
          </view>

          <view v-if="loadingSlots" class="basketball-court-booking-state-hint">正在同步实时库存...</view>

          <scroll-view v-else-if="slotOptions.length" scroll-x class="basketball-court-booking-slot-scroll" show-scrollbar="false">
            <view class="basketball-court-booking-slot-row">
              <view
                v-for="slot in slotOptions"
                :key="slot.slotId"
                class="basketball-court-booking-slot-chip"
                :class="[
                  `basketball-court-booking-slot-chip--${slot.status}`,
                  { 'basketball-court-booking-slot-chip--active': selectedSlotId === slot.slotId }
                ]"
                @tap="selectSlot(slot.slotId)"
              >
                <text class="basketball-court-booking-slot-chip__time">{{ slot.startTime }}</text>
                <text class="basketball-court-booking-slot-chip__state">
                  {{ selectedSlotId === slot.slotId ? '已选' : slot.statusLabel }}
                </text>
              </view>
            </view>
          </scroll-view>

          <MobileStateCard v-else message="当前日期暂无可预约时段，请切换日期或球馆。" />
        </view>

        <view class="basketball-court-booking-summary">
          <view class="basketball-court-booking-summary__head">
            <view class="basketball-court-booking-summary__title-wrap">
              <CourtDetailIcon name="court" class="basketball-court-booking-summary__icon" />
              <text class="basketball-court-booking-summary__title">预约详情摘要</text>
            </view>
            <text class="basketball-court-booking-summary__order">{{ receiptIdLine }}</text>
          </view>

          <view v-if="bookingReceipt" class="basketball-court-booking-summary__receipt">
            <text class="basketball-court-booking-summary__receipt-title">预约已写入系统</text>
            <text class="basketball-court-booking-summary__receipt-meta">
              {{ `${bookingReceipt.createdText} · ${bookingReceipt.statusLabel}` }}
            </text>
          </view>

          <view class="basketball-court-booking-summary__list">
            <view class="basketball-court-booking-summary__row">
              <text>球馆名称</text>
              <text>{{ court.courtName }}</text>
            </view>
            <view class="basketball-court-booking-summary__row">
              <text>预约日期</text>
              <text>{{ dateOptions.find((item) => item.key === selectedDateKey)?.label || '未选日期' }}</text>
            </view>
            <view class="basketball-court-booking-summary__row">
              <text>预约时段</text>
              <text>{{ selectedSlot ? `${selectedSlot.startTime}-${selectedSlot.endTime}` : '未选时段' }}</text>
            </view>
            <view class="basketball-court-booking-summary__row basketball-court-booking-summary__row--price">
              <text>合计预估</text>
              <text>{{ summaryPriceLine }}</text>
            </view>
          </view>
        </view>

        <view class="basketball-court-booking-section basketball-court-booking-section--form">
          <view class="basketball-court-booking-section__head">
            <text class="basketball-court-booking-section__title">填写预约信息</text>
            <text class="basketball-court-booking-section__meta">真实提交</text>
          </view>

          <view class="basketball-court-booking-form-card">
            <view class="basketball-court-booking-form">
              <view class="basketball-court-booking-field">
                <text class="basketball-court-booking-field__label">联系人</text>
                <input v-model.trim="contactName" class="basketball-court-booking-field__input" placeholder="填写联系人姓名" />
              </view>

              <view class="basketball-court-booking-field">
                <text class="basketball-court-booking-field__label">人数</text>
                <input
                  v-model="teamSizeInput"
                  class="basketball-court-booking-field__input"
                  type="number"
                  placeholder="填写到场人数"
                />
              </view>

              <view class="basketball-court-booking-field basketball-court-booking-field--full">
                <text class="basketball-court-booking-field__label">备注</text>
                <textarea
                  v-model.trim="remark"
                  class="basketball-court-booking-field__textarea"
                  maxlength="120"
                  placeholder="补充拼场、训练或器材需求"
                />
              </view>
            </view>
          </view>
        </view>

        <view class="basketball-court-booking-sticky">
          <button class="basketball-court-booking-sticky__ghost" @tap="openCourtDetail">查看详情</button>
          <button class="basketball-court-booking-sticky__submit" :disabled="submitting || !canSubmit" :loading="submitting" @tap="submitBooking">
            确认预约
          </button>
        </view>
      </view>
    </template>

    <view v-else class="basketball-court-booking-page__state">
      <MobileStateCard
        :title="loading ? '球馆同步中' : '当前球场不可预约'"
        :message="loading ? '正在拉取真实球馆与库存数据，请稍候。' : errorMessage || '请返回球场详情重新选择。'"
        :tone="loading ? 'default' : 'error'"
        button-text="返回球场"
        @action="openCourtDetail"
      />
    </view>
  </view>
</template>

<style scoped src="./index.scss" lang="scss"></style>
