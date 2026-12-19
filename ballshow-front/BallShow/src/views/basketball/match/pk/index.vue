<template>
  <div ref="pageRootRef" class="app-container pk-page" data-agent-key="player-pk-root">
    <section class="pk-shell">
      <header class="pk-hero">
        <div class="pk-hero__copy">
          <p class="pk-kicker">PLAYER COMPARISON DESK</p>
          <h1 class="page-title">{{ heroTitle }}</h1>
          <p class="pk-hero__description">{{ heroDescription }}</p>

          <div class="pk-hero__metrics">
            <article v-for="item in heroStatCards" :key="item.label" class="pk-hero-metric">
              <span class="pk-hero-metric__label">{{ item.label }}</span>
              <strong class="pk-hero-metric__value">{{ item.value }}</strong>
              <small class="pk-hero-metric__caption">{{ item.caption }}</small>
            </article>
          </div>
        </div>

        <div class="pk-hero__side">
          <div class="pk-status-board" :class="statusToneClass">
            <span class="pk-status-board__label">当前舞台</span>
            <strong>{{ statusTitle }}</strong>
            <p>{{ statusDescription }}</p>
          </div>

          <div class="pk-hero__meta">
            <FlipTextChip
              v-for="item in heroMeta"
              :key="item.label"
              class="pk-meta-chip"
              variant="soft"
              size="sm"
              :text="formatMetaChipText(item)"
            />
          </div>
        </div>
      </header>

      <section class="pk-selector-stage">
        <div class="pk-selector-stage__head">
          <div>
            <p class="pk-kicker pk-kicker--muted">MATCHUP INPUT</p>
            <h2>先锁定两名球员，再判断谁在得分、组织、效率和防守端占优</h2>
          </div>

          <div class="pk-selector-stage__tips">
            <FlipTextChip
              v-for="item in selectorTips"
              :key="item"
              class="pk-selector-tip"
              variant="accent"
              size="sm"
              :text="item"
            />
          </div>
        </div>

        <div class="pk-selector-stage__board">
          <div class="player-selector-panel" data-agent-key="player-select-a">
            <span class="player-selector-panel__label">球员 A</span>
            <el-select
              v-model="playerIdA"
              filterable
              remote
              reserve-keyword
              placeholder="搜索或选择球员 A"
              :remote-method="searchPlayers"
              :loading="searchLoading"
              class="modern-select"
              clearable
              @change="onPlayerChange"
              @focus="() => { if (!playerOptions.length) loadInitialPlayers() }"
            >
              <template #empty>
                <div class="select-empty">{{ searchLoading ? '搜索中...' : '输入姓名搜索球员' }}</div>
              </template>
              <el-option
                v-for="(p, idx) in playerOptions"
                :key="p.playerId"
                :label="p.playerName"
                :value="p.playerId"
              >
                <div class="player-option">
                  <div class="option-avatar" :style="{ background: getGradient(idx) }">{{ (p.playerName || '?')[0] }}</div>
                  <span>{{ p.playerName }}<template v-if="p.teamName"> / {{ p.teamName }}</template></span>
                </div>
              </el-option>
            </el-select>
          </div>

          <div class="pk-selector-stage__versus" data-agent-key="vs-indicator">
            <span class="pk-selector-stage__versus-text">VS</span>
            <small>{{ selectionHint }}</small>
          </div>

          <div class="player-selector-panel player-selector-panel--secondary" data-agent-key="player-select-b">
            <span class="player-selector-panel__label">球员 B</span>
            <el-select
              v-model="playerIdB"
              filterable
              remote
              reserve-keyword
              placeholder="搜索或选择球员 B"
              :remote-method="searchPlayers"
              :loading="searchLoading"
              class="modern-select"
              clearable
              @change="onPlayerChange"
              @focus="() => { if (!playerOptions.length) loadInitialPlayers() }"
            >
              <template #empty>
                <div class="select-empty">{{ searchLoading ? '搜索中...' : '输入姓名搜索球员' }}</div>
              </template>
              <el-option
                v-for="(p, idx) in playerOptions"
                :key="p.playerId"
                :label="p.playerName"
                :value="p.playerId"
              >
                <div class="player-option">
                  <div class="option-avatar" :style="{ background: getGradient(idx) }">{{ (p.playerName || '?')[0] }}</div>
                  <span>{{ p.playerName }}<template v-if="p.teamName"> / {{ p.teamName }}</template></span>
                </div>
              </el-option>
            </el-select>
          </div>
        </div>
      </section>

      <section v-if="compareLoading" class="pk-state pk-state--loading">
        <el-icon class="is-loading"><Loading /></el-icon>
        <span>正在汇总对位数据与近期走势...</span>
      </section>

      <template v-else-if="compareData">
        <section class="pk-duel-stage">
          <div class="pk-duel-stage__head">
            <div>
              <p class="pk-kicker pk-kicker--muted">DUEL SUMMARY</p>
              <h3>{{ verdictTitle }}</h3>
            </div>
            <p>{{ verdictDescription }}</p>
          </div>

          <div class="pk-duel-stage__arena">
            <PlayerInfoCard :player="compareData.playerA" color="#4f46e5" eyebrow="PLAYER A" />

            <div class="pk-verdict">
              <span class="pk-verdict__label">对位读法</span>
              <strong>{{ verdictCenterTitle }}</strong>
              <p>{{ verdictCenterDescription }}</p>

              <div class="pk-verdict__scoreboard">
                <article class="pk-score">
                  <span class="pk-score__side">A 面领先项</span>
                  <strong>{{ leadCountA }}</strong>
                  <small>{{ compareData.playerA.playerName }}</small>
                </article>
                <article class="pk-score pk-score--neutral">
                  <span class="pk-score__side">最大差值</span>
                  <strong>{{ largestGap?.diffText || '--' }}</strong>
                  <small>{{ largestGap?.label || '等待样本' }}</small>
                </article>
                <article class="pk-score pk-score--danger">
                  <span class="pk-score__side">B 面领先项</span>
                  <strong>{{ leadCountB }}</strong>
                  <small>{{ compareData.playerB.playerName }}</small>
                </article>
              </div>
            </div>

            <PlayerInfoCard :player="compareData.playerB" color="#ef4444" eyebrow="PLAYER B" />
          </div>

          <div class="pk-highlight-grid">
            <article
              v-for="item in highlightCards"
              :key="item.label"
              class="pk-highlight"
              :class="`pk-highlight--${item.tone}`"
            >
              <span class="pk-highlight__label">{{ item.label }}</span>
              <strong>{{ item.title }}</strong>
              <p>{{ item.description }}</p>
            </article>
          </div>
        </section>

        <section class="pk-chart-grid">
          <RadarChart :player-a="compareData.playerA" :player-b="compareData.playerB" />
          <BarChart :player-a="compareData.playerA" :player-b="compareData.playerB" />
        </section>

        <section class="pk-trend-stage">
          <div class="pk-trend-stage__head">
            <div>
              <p class="pk-kicker pk-kicker--muted">RECENT TREND</p>
              <h3>{{ trendTitle }}</h3>
              <p>{{ trendDescription }}</p>
            </div>

            <div class="pk-trend-stage__controls">
              <el-select v-model="trendStat" size="large" @change="loadTrendData">
                <el-option label="得分" value="points" />
                <el-option label="篮板" value="rebounds" />
                <el-option label="助攻" value="assists" />
                <el-option label="抢断" value="steals" />
                <el-option label="盖帽" value="blocks" />
              </el-select>
              <el-select v-model="trendLimit" size="large" @change="loadTrendData">
                <el-option label="近 5 场" :value="5" />
                <el-option label="近 10 场" :value="10" />
                <el-option label="近 15 场" :value="15" />
                <el-option label="近 20 场" :value="20" />
              </el-select>
            </div>
          </div>

          <TrendLine
            :trend-data="trendData"
            :player-a-name="compareData.playerA.playerName"
            :player-b-name="compareData.playerB.playerName"
          />
        </section>
      </template>

      <section v-else class="pk-state pk-state--empty">
        <div class="pk-state__icon">PK</div>
        <h3>先选两名球员，再打开这个对位工作台</h3>
        <p>这里应该先给出胜负判断与关键差值，再让图表承担展开说明，而不是把筛选器和图表混成同一层。</p>
      </section>
    </section>
  </div>
</template>

<script setup name="PlayerPk">
import { Loading } from '@element-plus/icons-vue'
import FlipTextChip from '@/components/ui/FlipTextChip.vue'
import BarChart from './components/BarChart.vue'
import PlayerInfoCard from './components/PlayerInfoCard.vue'
import RadarChart from './components/RadarChart.vue'
import TrendLine from './components/TrendLine.vue'
import { usePkWorkbenchData } from './usePkWorkbenchData.js'
import { usePkWorkbenchView } from './usePkWorkbenchView.js'
import { ref } from 'vue'
import { usePageAgent } from '@/components/ai-agent/manifest/usePageAgent.js'
import playerPkManifest from '@/components/ai-agent/manifests/playerPkManifest.js'

const gradients = [
  'linear-gradient(135deg, #4f46e5, #818cf8)',
  'linear-gradient(135deg, #0f766e, #2dd4bf)',
  'linear-gradient(135deg, #d97706, #fbbf24)',
  'linear-gradient(135deg, #dc2626, #f87171)',
  'linear-gradient(135deg, #2563eb, #60a5fa)',
  'linear-gradient(135deg, #9333ea, #d8b4fe)'
]

const {
  playerIdA,
  playerIdB,
  playerOptions,
  searchLoading,
  compareLoading,
  compareData,
  trendData,
  trendStat,
  trendLimit,
  searchPlayers,
  loadInitialPlayers,
  onPlayerChange,
  loadTrendData
} = usePkWorkbenchData()

const {
  heroTitle,
  heroDescription,
  heroStatCards,
  heroMeta,
  statusTitle,
  statusDescription,
  statusToneClass,
  selectorTips,
  selectionHint,
  leadCountA,
  leadCountB,
  largestGap,
  verdictTitle,
  verdictDescription,
  verdictCenterTitle,
  verdictCenterDescription,
  highlightCards,
  trendTitle,
  trendDescription
} = usePkWorkbenchView({
  compareData,
  compareLoading,
  playerIdA,
  playerIdB,
  playerOptions,
  trendStat,
  trendLimit
})

const pageRootRef = ref(null)
usePageAgent(playerPkManifest, {
  rootRef: pageRootRef,
  getResultSummary: () => {
    if (!compareData?.value) return null
    return {
      playerNameA: compareData.value.playerA?.playerName || '',
      playerNameB: compareData.value.playerB?.playerName || '',
      leadItems: compareData.value.leadCount || 0
    }
  },
  onSetField: (key, value) => {
    if (key === 'playerIdA') playerIdA.value = value
    if (key === 'playerIdB') playerIdB.value = value
  }
})

function getGradient(idx) {
  return gradients[idx % gradients.length]
}

function formatMetaChipText(item) {
  return `${item.label} / ${item.value}`
}
</script>

<style scoped src="./index.scss"></style>
