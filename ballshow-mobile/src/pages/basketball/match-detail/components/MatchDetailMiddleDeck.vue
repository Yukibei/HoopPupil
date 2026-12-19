<script setup lang="ts">
import { computed } from 'vue'
import type { NormalizedBasketballStat } from '../../../../utils/basketball'

interface LeaderGroup {
  key: string
  eyebrow: string
  teamLabel: string
  players: NormalizedBasketballStat[]
}

const props = defineProps<{
  toolbarStatusLabel: string
  toolbarDateLabel: string
  toolbarVenueLabel: string
  gameStoryTitle: string
  gameStoryDetail: string
  paceValue: string
  maxLeadValue: string
  avgGapValue: string
  focusLeader: NormalizedBasketballStat | null
  focusAvatarUrl: string
  canOpenFocusPlayer: boolean
  homeTeamLabel: string
  awayTeamLabel: string
  homeTopPlayers: NormalizedBasketballStat[]
  awayTopPlayers: NormalizedBasketballStat[]
}>()

const emit = defineEmits<{
  (event: 'open-focus-player'): void
}>()

const storyMetrics = computed(() => [
  { label: '总得分', value: props.paceValue, hint: '比赛火力' },
  { label: '最终分差', value: props.maxLeadValue, hint: '胜负空间' },
  { label: '同步球员', value: props.avgGapValue, hint: '数据覆盖' }
])

const storyMetaItems = computed(() => [
  { label: '比赛状态', value: props.toolbarStatusLabel },
  { label: '开赛时间', value: props.toolbarDateLabel },
  { label: '比赛地点', value: props.toolbarVenueLabel }
])

const focusSnapshot = computed(() => {
  if (!props.focusLeader) {
    return {
      name: '等待关键先生同步',
      detail: '比赛状态与 boxscore 对齐后，会自动锁定本场最高光球员。',
      chips: [] as string[],
      quote: '这里会展示决定比赛走势的球员表现、核心数据与快速入口。'
    }
  }

  return {
    name: props.focusLeader.playerName,
    detail: `${props.focusLeader.teamName} · 本场最高得分 / 关键影响`,
    chips: [
      `${props.focusLeader.points} 分`,
      `${props.focusLeader.rebounds} 板`,
      `${props.focusLeader.assists} 助`,
      `${props.focusLeader.minutesPlayed || '0'} 分钟`
    ],
    quote: `${props.focusLeader.playerName} 贡献 ${props.focusLeader.points} 分、${props.focusLeader.rebounds} 篮板、${props.focusLeader.assists} 助攻，是这场比赛里最值得继续查看评价和讨论的焦点。`
  }
})

const isUpcoming = computed(() => props.toolbarStatusLabel.includes('未开始'))
const isFinal = computed(() => props.toolbarStatusLabel.includes('结束'))

const resolveQuarterLabel = (rawLabel: string) => {
  const normalized = rawLabel.trim().toUpperCase()
  const quarterMatch = normalized.match(/Q(\d+)/)
  if (quarterMatch) {
    const quarter = Number(quarterMatch[1])
    if (quarter === 1) return '第一节'
    if (quarter === 2) return '第二节'
    if (quarter === 3) return '第三节'
    if (quarter === 4) return '第四节'
    return `第${quarter}节`
  }

  const overtimeMatch = normalized.match(/OT(\d+)?/)
  if (overtimeMatch) {
    return overtimeMatch[1] ? `第${overtimeMatch[1]}个加时` : '加时赛'
  }

  if (normalized.includes('HALFTIME')) {
    return '中场休息'
  }

  return ''
}

const resolveClockLabel = (rawLabel: string) => {
  const normalized = rawLabel.trim().toUpperCase()
  const timeMatch = normalized.match(/PT(?:(\d+)M)?(?:(\d+(?:\.\d+)?)S)?/)

  if (!timeMatch) {
    return ''
  }

  const minutes = String(Number(timeMatch[1] || 0)).padStart(2, '0')
  const seconds = String(Math.floor(Number(timeMatch[2] || 0))).padStart(2, '0')
  return `${minutes}:${seconds}`
}

const storySignals = computed(() => {
  const quarterLabel = resolveQuarterLabel(props.toolbarDateLabel)
  const clockLabel = resolveClockLabel(props.toolbarDateLabel)

  return [
    {
      key: 'quarter',
      label: '比赛阶段',
      value: isUpcoming.value ? '暂未开始' : isFinal.value ? '全场结束' : quarterLabel || '比赛进行中'
    },
    {
      key: 'clock',
      label: '剩余时间',
      value: isUpcoming.value
        ? '暂未开始'
        : isFinal.value
          ? '全场结束'
          : clockLabel
            ? `${clockLabel}（最近同步）`
            : '比赛进行中（最近同步）'
    },
    {
      key: 'quarter-score',
      label: '单节得分',
      value: isUpcoming.value ? '暂未开始' : '暂未同步'
    }
  ]
})

const leaderGroups = computed<LeaderGroup[]>(() => [
  {
    key: 'home',
    eyebrow: '主队焦点',
    teamLabel: props.homeTeamLabel,
    players: props.homeTopPlayers.slice(0, 2)
  },
  {
    key: 'away',
    eyebrow: '客队焦点',
    teamLabel: props.awayTeamLabel,
    players: props.awayTopPlayers.slice(0, 2)
  }
])

const openFocusPlayer = () => {
  if (props.canOpenFocusPlayer) {
    emit('open-focus-player')
  }
}
</script>

<template>
  <view class="match-story-page">
    <view class="match-story-board">
      <view class="match-story-board__head">
        <view class="match-story-board__copy">
          <text class="match-story-page__eyebrow">比赛脉络</text>
          <text class="match-story-board__title">{{ gameStoryTitle }}</text>
        </view>
        <text class="match-story-board__badge">{{ toolbarStatusLabel }}</text>
      </view>
      <text class="match-story-board__desc">{{ gameStoryDetail }}</text>

      <view class="match-story-board__stats">
        <view
          v-for="item in storyMetrics"
          :key="item.label"
          class="match-story-stat"
        >
          <text class="match-story-stat__label">{{ item.label }}</text>
          <text class="match-story-stat__value">{{ item.value }}</text>
          <text class="match-story-stat__hint">{{ item.hint }}</text>
        </view>
      </view>

      <view class="match-story-board__meta">
        <view v-for="item in storyMetaItems" :key="item.label" class="match-story-meta">
          <text class="match-story-meta__label">{{ item.label }}</text>
          <text class="match-story-meta__value">{{ item.value }}</text>
        </view>
      </view>
    </view>

    <view class="match-story-signals">
      <view class="match-story-signals__head">
        <view class="match-story-signals__head-copy">
          <text class="match-story-page__eyebrow">比赛信号</text>
          <text class="match-story-signals__title">这场比赛发生了什么</text>
        </view>
      </view>
      <view class="match-story-signals__list">
        <view v-for="item in storySignals" :key="item.key" class="match-story-signals__item">
          <view class="match-story-signals__dot" />
          <view class="match-story-signals__copy">
            <text class="match-story-signals__label">{{ item.label }}</text>
            <text class="match-story-signals__value">{{ item.value }}</text>
          </view>
        </view>
      </view>
    </view>

    <view
      class="match-story-spotlight"
      :class="{ 'is-clickable': canOpenFocusPlayer }"
      @tap="openFocusPlayer"
    >
      <view class="match-story-spotlight__top">
        <view class="match-story-spotlight__copy-head">
          <text class="match-story-page__eyebrow">关键先生</text>
          <text class="match-story-spotlight__title">{{ focusSnapshot.name }}</text>
        </view>
        <text class="match-story-spotlight__hint">{{ canOpenFocusPlayer ? '进入球员评价' : '等待同步' }}</text>
      </view>

      <view class="match-story-spotlight__player">
        <view class="match-story-spotlight__avatar">
          <image
            v-if="focusAvatarUrl"
            class="match-story-spotlight__avatar-image"
            :src="focusAvatarUrl"
            mode="aspectFill"
          />
          <text v-else>{{ focusSnapshot.name.slice(0, 1) }}</text>
        </view>
        <view class="match-story-spotlight__copy">
          <text class="match-story-spotlight__detail">{{ focusSnapshot.detail }}</text>
          <view v-if="focusSnapshot.chips.length" class="match-story-spotlight__chips">
            <text
              v-for="chip in focusSnapshot.chips"
              :key="chip"
              class="match-story-spotlight__chip"
            >
              {{ chip }}
            </text>
          </view>
        </view>
      </view>

      <view class="match-story-spotlight__quote">
        <text>{{ focusSnapshot.quote }}</text>
      </view>
    </view>

    <view class="match-story-duel">
      <view class="match-story-duel__head">
        <view class="match-story-duel__copy">
          <text class="match-story-page__eyebrow">焦点对位</text>
          <text class="match-story-duel__title">双队焦点轮换</text>
        </view>
        <text class="match-story-duel__meta">比起一堆普通列表，这里更像这场比赛的主客队内容板。</text>
      </view>

      <view v-for="group in leaderGroups" :key="group.key" class="match-story-lane">
        <view class="match-story-lane__label">
          <text class="match-story-lane__eyebrow">{{ group.eyebrow }}</text>
          <text class="match-story-lane__team">{{ group.teamLabel }}</text>
        </view>

        <view class="match-story-lane__players">
          <view
            v-for="player in group.players"
            :key="player.statId"
            class="match-story-player"
          >
            <view class="match-story-player__top">
              <text class="match-story-player__name">{{ player.playerName }}</text>
              <text class="match-story-player__value">{{ `${player.points} 分` }}</text>
            </view>
            <text class="match-story-player__meta">
              {{ `${player.rebounds} 板 · ${player.assists} 助 · ${player.minutesPlayed || '0'} MIN` }}
            </text>
            <text class="match-story-player__impact">{{ `${player.steals} 抢断 · ${player.blocks} 盖帽` }}</text>
          </view>
          <view v-if="!group.players.length" class="match-story-player match-story-player--empty">
            <text class="match-story-player__name">等待同步</text>
            <text class="match-story-player__meta">比赛结束后会补充队内得分王与关键轮换。</text>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<style scoped src="./MatchDetailMiddleDeck.scss" lang="scss"></style>
