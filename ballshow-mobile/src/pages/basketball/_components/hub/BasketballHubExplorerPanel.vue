<script setup lang="ts">
import MobileStateCard from '../../../_components/MobileStateCard.vue'
import MobileActionButton from '../../../_components/MobileActionButton.vue'
import type {
  NormalizedBasketballMatch,
  NormalizedBasketballPlayer,
  NormalizedBasketballTeam
} from '../../../../utils/basketball/types.js'

type BasketballHubTabKey = 'player' | 'team' | 'match'

interface BasketballHubExplorerState {
  activeTab: BasketballHubTabKey
  playerKeyword: string
  selectedMatchDate: string
  loading: boolean
  loadingMorePlayers: boolean
  errorMessage: string
  playerHasMore: boolean
  players: NormalizedBasketballPlayer[]
  teams: NormalizedBasketballTeam[]
  matches: NormalizedBasketballMatch[]
}

interface InputEventDetail {
  detail?: {
    value?: string
  }
}

defineProps<{
  isLoggedIn: boolean
  state: BasketballHubExplorerState
}>()

const emit = defineEmits<{
  (event: 'open-login'): void
  (event: 'update:playerKeyword', value: string): void
  (event: 'switch-tab', tab: BasketballHubTabKey): void
  (event: 'search-players'): void
  (event: 'reset-player-search'): void
  (event: 'load-more-players'): void
  (event: 'change-match-date', offset: number): void
  (event: 'open-player-detail', playerId: string): void
  (event: 'open-team-detail', teamId: string): void
  (event: 'open-match-detail', matchId: string): void
}>()

const tabItems = [
  { key: 'player', label: '球员', desc: '名单与资料' },
  { key: 'team', label: '球队', desc: '阵容与主场' },
  { key: 'match', label: '赛程', desc: '日期与比分' }
] as const

const updateKeyword = (event: Event) => {
  const payload = event as Event & InputEventDetail
  emit('update:playerKeyword', payload.detail?.value || '')
}

const openPlayer = (playerId: string) => {
  emit('open-player-detail', playerId)
}

const openTeam = (teamId: string) => {
  emit('open-team-detail', teamId)
}

const openMatch = (matchId: string) => {
  emit('open-match-detail', matchId)
}
</script>

<template>
  <view class="explorer-card">
    <view class="explorer-card__head">
      <view>
        <text class="explorer-card__title">实时浏览台</text>
        <text class="explorer-card__desc">把球员、球队和赛程浏览放在同一层级，首页负责快速判断，详情页继续承接深内容。</text>
      </view>
      <text class="explorer-card__badge">{{ tabItems.find((item) => item.key === state.activeTab)?.label || '球员' }}</text>
    </view>

    <view v-if="!isLoggedIn" class="state-wrap">
      <MobileStateCard
        title="登录后查看篮球数据"
        message="登录后可直接浏览球员、球队和赛程列表，再跳转到对应详情页继续查看。"
        button-text="去登录"
        @action="emit('open-login')"
      />
    </view>

    <template v-else>
      <view class="tab-strip">
        <view
          v-for="item in tabItems"
          :key="item.key"
          class="tab-strip__item"
          :class="{ 'tab-strip__item--active': state.activeTab === item.key }"
          @tap="emit('switch-tab', item.key)"
        >
          <text class="tab-strip__label">{{ item.label }}</text>
          <text class="tab-strip__desc">{{ item.desc }}</text>
        </view>
      </view>

      <view v-if="state.errorMessage" class="state-wrap">
        <MobileStateCard title="加载状态" :message="state.errorMessage" tone="error" />
      </view>

      <template v-if="state.activeTab === 'player'">
        <view class="search-bar">
          <input
            :value="state.playerKeyword"
            class="search-bar__input"
            type="text"
            confirm-type="search"
            placeholder="搜索球员姓名"
            @input="updateKeyword"
            @confirm="emit('search-players')"
          />
          <view class="search-bar__actions">
            <MobileActionButton compact @tap="emit('search-players')">搜索</MobileActionButton>
            <MobileActionButton compact variant="ghost" @tap="emit('reset-player-search')">重置</MobileActionButton>
          </view>
        </view>

        <view v-if="state.loading && !state.players.length" class="state-wrap">
          <MobileStateCard message="球员列表加载中，请稍候。" />
        </view>

        <view v-else-if="!state.players.length" class="state-wrap">
          <MobileStateCard message="当前筛选下没有匹配的球员数据。" />
        </view>

        <view
          v-for="player in state.players"
          :key="player.playerId"
          class="entity-card"
          @tap="openPlayer(player.playerId)"
        >
          <view class="entity-card__avatar">
            <image v-if="player.avatarUrl" class="entity-card__avatar-image" :src="player.avatarUrl" mode="aspectFill" />
            <text v-else class="entity-card__avatar-text">{{ player.playerName.slice(0, 1) }}</text>
          </view>
          <view class="entity-card__body">
            <view class="entity-card__top">
              <text class="entity-card__title">{{ player.playerName }}</text>
              <text class="entity-card__tag">#{{ player.jerseyNumber }}</text>
            </view>
            <text class="entity-card__meta">{{ player.teamName }} / {{ player.positionLabel }}</text>
            <text class="entity-card__desc">{{ player.heightLabel }} / {{ player.weightLabel }} / {{ player.statusLabel }}</text>
          </view>
        </view>

        <view v-if="state.playerHasMore" class="load-more">
          <MobileActionButton compact :loading="state.loadingMorePlayers" @tap="emit('load-more-players')">
            {{ state.loadingMorePlayers ? '加载中...' : '加载更多球员' }}
          </MobileActionButton>
        </view>
      </template>

      <template v-else-if="state.activeTab === 'team'">
        <view v-if="state.loading && !state.teams.length" class="state-wrap">
          <MobileStateCard message="球队列表加载中，请稍候。" />
        </view>

        <view v-else-if="!state.teams.length" class="state-wrap">
          <MobileStateCard message="当前暂无可展示的球队数据。" />
        </view>

        <view
          v-for="team in state.teams"
          :key="team.teamId"
          class="entity-card"
          @tap="openTeam(team.teamId)"
        >
          <view class="entity-card__avatar entity-card__avatar--team" :style="{ background: team.teamColor || '#1d4ed8' }">
            <image v-if="team.teamLogo" class="entity-card__avatar-image" :src="team.teamLogo" mode="aspectFill" />
            <text v-else class="entity-card__avatar-text">{{ team.teamName.slice(0, 1) }}</text>
          </view>
          <view class="entity-card__body">
            <view class="entity-card__top">
              <text class="entity-card__title">{{ team.teamName }}</text>
              <text class="entity-card__tag">{{ team.statusLabel }}</text>
            </view>
            <text class="entity-card__meta">{{ team.homeVenue }}</text>
            <text class="entity-card__desc">{{ team.description }}</text>
          </view>
        </view>
      </template>

      <template v-else>
        <view class="date-bar">
          <MobileActionButton compact variant="ghost" @tap="emit('change-match-date', -1)">前一天</MobileActionButton>
          <text class="date-bar__value">{{ state.selectedMatchDate }}</text>
          <MobileActionButton compact @tap="emit('change-match-date', 1)">后一天</MobileActionButton>
        </view>

        <view v-if="state.loading && !state.matches.length" class="state-wrap">
          <MobileStateCard message="赛程列表加载中，请稍候。" />
        </view>

        <view v-else-if="!state.matches.length" class="state-wrap">
          <MobileStateCard message="当前日期暂无可展示的比赛数据。" />
        </view>

        <view
          v-for="match in state.matches"
          :key="match.matchId"
          class="match-card"
          @tap="openMatch(match.matchId)"
        >
          <view class="match-card__top">
            <text class="match-card__title">{{ match.matchName }}</text>
            <text class="match-card__tag">{{ match.statusLabel }}</text>
          </view>
          <text class="match-card__score">{{ match.homeTeamName }} {{ match.homeScore }} : {{ match.awayScore }} {{ match.awayTeamName }}</text>
          <text class="match-card__meta">{{ match.displayTime }} / {{ match.venue }}</text>
          <text class="match-card__meta">{{ match.season }} / {{ match.matchType }}</text>
        </view>
      </template>
    </template>
  </view>
</template>

<style scoped src="./BasketballHubExplorerPanel.scss" lang="scss"></style>
