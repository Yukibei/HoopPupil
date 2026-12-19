<script setup lang="ts">
import MobileActionButton from '../../../_components/MobileActionButton.vue'

interface VideoPlayerOption {
  playerId: string
  playerName: string
  meta: string
}

defineProps<{
  keyword: string
  players: VideoPlayerOption[]
  selectedPlayerId: string
  selectedPlayerName: string
  loading: boolean
}>()

const emit = defineEmits<{
  (event: 'update:keyword', value: string): void
  (event: 'search'): void
  (event: 'select', player: VideoPlayerOption): void
}>()

const updateKeyword = (value: string) => {
  emit('update:keyword', value)
}

const handleInput = (event: Event) => {
  const value = (event as Event & { detail?: { value?: string } }).detail?.value || ''
  updateKeyword(value)
}
</script>

<template>
  <view class="search-bar">
    <input
      class="search-bar__input"
      :value="keyword"
      type="text"
      confirm-type="search"
      placeholder="搜索球员姓名"
      @input="handleInput"
      @confirm="emit('search')"
    />
    <MobileActionButton compact :loading="loading" :disabled="loading" @tap="emit('search')">搜索</MobileActionButton>
  </view>
  <text v-if="selectedPlayerId" class="player-selector__current">当前已选：{{ selectedPlayerName }} / ID {{ selectedPlayerId }}</text>
  <view class="player-list">
    <view
      v-for="item in players"
      :key="item.playerId"
      class="player-card"
      :class="{ 'player-card--active': selectedPlayerId === item.playerId }"
      @tap="emit('select', item)"
    >
      <text class="player-card__title">{{ item.playerName }}</text>
      <text class="player-card__desc">{{ item.meta }}</text>
    </view>
  </view>
</template>

<style scoped lang="scss">
.search-bar {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 220rpx;
  gap: 14rpx;
}

.search-bar__input {
  width: 100%;
  height: 80rpx;
  padding: 0 22rpx;
  border-radius: 18rpx;
  background: #f8fafc;
  font-size: 24rpx;
  color: #0f172a;
}

.player-selector__current,
.player-card__desc {
  display: block;
  margin-top: 12rpx;
  font-size: 24rpx;
  line-height: 1.7;
  color: #475569;
}

.player-list {
  display: flex;
  flex-direction: column;
  gap: 14rpx;
  margin-top: 16rpx;
}

.player-card {
  padding: 28rpx;
  border-radius: 24rpx;
  background: #ffffff;
  box-shadow: 0 10rpx 24rpx rgba(15, 23, 42, 0.06);
}

.player-card--active {
  background: #eff6ff;
  border: 2rpx solid #bfdbfe;
}

.player-card__title {
  display: block;
  font-size: 32rpx;
  font-weight: 700;
  color: #0f172a;
}
</style>
