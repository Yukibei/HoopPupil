<script setup lang="ts">
import type { FeedbackPlayerOption } from '../../../../hooks/ai/reid'
import type { ReidFeedbackCandidate } from '../../../../utils/ai'

interface InputEventDetail {
  value?: string
}

interface InputEvent {
  detail?: InputEventDetail
}

const props = defineProps<{
  candidate: ReidFeedbackCandidate
  correctionKeyword: string
  playerSearchPerformed: boolean
  playerOptions: FeedbackPlayerOption[]
  selectedPlayer: FeedbackPlayerOption | null
  searchingPlayers: boolean
  submitting: boolean
}>()

const emit = defineEmits<{
  (event: 'cancel'): void
  (event: 'update-keyword', value: string): void
  (event: 'search-players'): void
  (event: 'select-player', playerId: string): void
  (event: 'submit-incorrect', candidate: ReidFeedbackCandidate): void
}>()

const updateKeyword = (event: Event) => {
  const payload = event as Event & InputEvent
  emit('update-keyword', payload.detail?.value || '')
}
</script>

<template>
  <view class="correction-box">
    <view class="correction-box__header">
      <view>
        <text class="correction-box__title">错误候选处理</text>
        <text class="correction-box__desc">可以直接标记有误，也可以先搜索正确球员再提交纠偏。</text>
      </view>
      <view class="correction-box__close" @tap="$emit('cancel')">
        <text>收起</text>
      </view>
    </view>

    <view v-if="selectedPlayer" class="selected-player">
      <text class="selected-player__title">已选球员：{{ selectedPlayer.playerName }}</text>
      <text class="selected-player__meta">{{ selectedPlayer.metaLine }}</text>
    </view>

    <view class="search-row">
      <input
        class="search-row__input"
        :value="correctionKeyword"
        type="text"
        confirm-type="search"
        placeholder="输入正确球员姓名"
        @input="updateKeyword"
        @confirm="$emit('search-players')"
      />
      <view
        class="search-row__button"
        :class="{ 'search-row__button--disabled': searchingPlayers }"
        @tap="!searchingPlayers && $emit('search-players')"
      >
        <text>{{ searchingPlayers ? '搜索中...' : '搜索球员' }}</text>
      </view>
    </view>

    <view v-if="playerOptions.length" class="player-list">
      <view
        v-for="player in playerOptions"
        :key="player.playerId"
        class="player-item"
        :class="{ 'player-item--selected': selectedPlayer?.playerId === player.playerId }"
        @tap="$emit('select-player', player.playerId)"
      >
        <view class="player-item__avatar">
          <image v-if="player.avatarUrl" class="player-item__avatar-image" :src="player.avatarUrl" mode="aspectFill" />
          <text v-else class="player-item__avatar-text">{{ player.playerName.slice(0, 1) }}</text>
        </view>
        <view class="player-item__body">
          <text class="player-item__title">{{ player.playerName }}</text>
          <text class="player-item__meta">{{ player.metaLine }}</text>
        </view>
        <view v-if="selectedPlayer?.playerId === player.playerId" class="player-item__tag">
          <text>已选</text>
        </view>
      </view>
    </view>
    <view v-else-if="playerSearchPerformed && !searchingPlayers" class="inline-state">
      <text>没有找到匹配球员，也可以直接提交“仅标记有误”。</text>
    </view>

    <view class="correction-box__footer">
      <view
        class="correction-box__submit"
        :class="{ 'correction-box__submit--disabled': submitting }"
        @tap="!submitting && $emit('submit-incorrect', candidate)"
      >
        <text>{{ submitting ? '提交中...' : selectedPlayer ? '提交纠偏并绑定球员' : '仅标记有误' }}</text>
      </view>
    </view>
  </view>
</template>

<style scoped lang="scss">
.correction-box,
.selected-player,
.player-item,
.inline-state {
  border-radius: 24rpx;
  background: #ffffff;
  border: 2rpx solid rgba(148, 163, 184, 0.12);
  box-shadow: 0 10rpx 24rpx rgba(15, 23, 42, 0.06);
}

.correction-box {
  margin-top: 18rpx;
  padding: 24rpx;
  background: linear-gradient(180deg, #fff9ed 0%, #ffffff 100%);
}

.correction-box__header,
.search-row,
.player-item,
.correction-box__footer {
  display: flex;
  gap: 16rpx;
}

.correction-box__header,
.player-item,
.correction-box__footer {
  align-items: center;
  justify-content: space-between;
}

.correction-box__title,
.correction-box__desc,
.selected-player__title,
.selected-player__meta,
.player-item__title,
.player-item__meta,
.inline-state,
.player-item__tag text {
  display: block;
}

.correction-box__title,
.player-item__title {
  font-size: 30rpx;
  font-weight: 800;
  color: #0f172a;
}

.correction-box__desc,
.selected-player__meta,
.player-item__meta,
.inline-state {
  margin-top: 10rpx;
  font-size: 24rpx;
  line-height: 1.68;
  color: #475569;
}

.correction-box__close {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 108rpx;
  min-height: 56rpx;
  padding: 0 20rpx;
  border-radius: 999rpx;
  background: rgba(245, 158, 11, 0.12);
  border: 2rpx solid rgba(245, 158, 11, 0.16);
}

.correction-box__close text {
  font-size: 22rpx;
  font-weight: 700;
  color: #b45309;
}

.selected-player,
.player-item,
.inline-state {
  margin-top: 16rpx;
  padding: 20rpx;
}

.selected-player {
  border-color: rgba(37, 99, 235, 0.16);
  background: #eff6ff;
}

.selected-player__title {
  font-size: 26rpx;
  font-weight: 700;
  color: #1d4ed8;
}

.search-row {
  margin-top: 18rpx;
  align-items: center;
}

.search-row__input {
  flex: 1;
  height: 76rpx;
  padding: 0 24rpx;
  border-radius: 18rpx;
  background: #ffffff;
  border: 2rpx solid rgba(148, 163, 184, 0.14);
  font-size: 24rpx;
}

.search-row__button,
.correction-box__submit {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 76rpx;
  padding: 0 28rpx;
  border-radius: 999rpx;
  background: linear-gradient(135deg, #3d6df5 0%, #8bb7ff 100%);
  box-shadow: 0 12rpx 24rpx rgba(61, 109, 245, 0.18);
}

.search-row__button {
  min-width: 164rpx;
}

.search-row__button text,
.correction-box__submit text {
  display: block;
  line-height: 1.2;
  font-size: 22rpx;
  font-weight: 700;
  text-align: center;
  color: #ffffff;
}

.search-row__button--disabled,
.correction-box__submit--disabled {
  opacity: 0.48;
  box-shadow: none;
}

.player-list {
  margin-top: 12rpx;
}

.player-item {
  margin-bottom: 12rpx;
}

.player-item--selected {
  border-color: rgba(37, 99, 235, 0.26);
  background: #eff6ff;
}

.player-item__avatar {
  width: 84rpx;
  height: 84rpx;
  border-radius: 50%;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  background: linear-gradient(135deg, #1d4ed8 0%, #0f172a 100%);
}

.player-item__avatar-image {
  width: 100%;
  height: 100%;
}

.player-item__avatar-text {
  font-size: 30rpx;
  font-weight: 700;
  color: #ffffff;
}

.player-item__body {
  flex: 1;
  min-width: 0;
}

.player-item__tag {
  padding: 8rpx 16rpx;
  border-radius: 999rpx;
  background: rgba(29, 78, 216, 0.1);
}

.player-item__tag text {
  margin-top: 0;
  font-size: 20rpx;
  font-weight: 700;
  color: #1d4ed8;
}

.inline-state {
  color: #92400e;
}

.correction-box__footer {
  justify-content: center;
  margin-top: 18rpx;
}

.correction-box__submit {
  min-width: 320rpx;
}
</style>
