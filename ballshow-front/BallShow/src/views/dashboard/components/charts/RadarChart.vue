<template>
  <div class="radar-chart-wrap" :class="{ 'light-card': !isDark }">
    <div class="panel-header">
      <div class="panel-icon">
        <el-icon><TrendCharts /></el-icon>
      </div>
      <span class="panel-title">球员能力雷达图</span>
    </div>
    <div class="radar-content">
      <!-- 左侧：雷达图 -->
      <div class="radar-chart-block">
        <div ref="radarRef" class="radar-box"></div>
        <div class="current-player-info" v-if="currentPlayer">
          <span class="player-name">{{ currentPlayer.playerName }}</span>
          <span class="player-position">{{ currentPlayer.position || '未知位置' }}</span>
        </div>
      </div>
      
      <!-- 右侧：球员海报（点击海报切换下一位） -->
      <div class="poster-block" v-if="currentPoster">
        <div class="poster-frame">
          <img
            :src="currentPoster"
            :alt="currentPlayer?.playerName"
            class="poster-img"
            @click="nextPlayer"
          />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onUnmounted, nextTick } from 'vue'
import * as echarts from 'echarts'
import { TrendCharts } from '@element-plus/icons-vue'

const props = defineProps({
  data: { type: Array, default: () => [] },
  isDark: { type: Boolean, default: true }
})

const radarRef = ref(null)
let chart = null

// 去重后的球员列表，带海报路径（与 /public/legends 对应）
// 每位球员只出现一次，避免重复人物
const playerList = [
  { playerId: 1,  playerName: 'Jayson Tatum',          position: '前锋', color: '#4CAF50',  image: '/legends/jayson-tatum.png' },
  { playerId: 2,  playerName: 'Paul George',           position: '前锋', color: '#FF5722',  image: '/legends/paul-george.png' },
  { playerId: 3,  playerName: 'Russell Westbrook',     position: '后卫', color: '#2196F3',  image: '/legends/russell-westbrook-back.png' },
  { playerId: 4,  playerName: 'Ja Morant',             position: '后卫', color: '#9C27B0',  image: '/legends/ja-morant.png' },
  { playerId: 5,  playerName: 'LaMelo Ball',           position: '后卫', color: '#FF9800',  image: '/legends/lamelo-ball.png' },
  { playerId: 6,  playerName: 'Kyrie Irving',          position: '后卫', color: '#00BCD4',  image: '/legends/kyrie-irving-poster.png' },
  { playerId: 7,  playerName: 'Kobe Bryant',           position: '后卫', color: '#F44336',  image: '/legends/kobe-bryant.png' },
  { playerId: 8,  playerName: 'Tracy McGrady',         position: '前锋', color: '#E91E63',  image: '/legends/tracy-mcgrady-dunk.png' },
  { playerId: 9,  playerName: 'Klay Thompson',         position: '后卫', color: '#3F51B5',  image: '/legends/klay-thompson.png' },
  { playerId: 10, playerName: 'Allen Iverson',         position: '后卫', color: '#795548',  image: '/legends/allen-iverson-sit.png' },
  { playerId: 11, playerName: 'Derrick Rose',          position: '后卫', color: '#607D8B',  image: '/legends/derrick-rose.png' },
  { playerId: 12, playerName: 'Trae Young',            position: '后卫', color: '#8BC34A',  image: '/legends/trae-young.png' },
  { playerId: 13, playerName: 'Zach LaVine',           position: '后卫', color: '#CDDC39',  image: '/legends/zach-lavine.png' },
  { playerId: 14, playerName: 'Michael Jordan',        position: '后卫', color: '#FFEB3B',  image: '/legends/michael-jordan.png' },
  { playerId: 15, playerName: 'LeBron James',          position: '前锋', color: '#6D4C41',  image: '/legends/lebron-james.png' },
  { playerId: 16, playerName: 'Stephen Curry',         position: '后卫', color: '#1DE9B6',  image: '/legends/stephen-curry.png' },
  { playerId: 17, playerName: 'Kevin Durant',          position: '前锋', color: '#FF6E40',  image: '/legends/kevin-durant.png' },
  { playerId: 18, playerName: 'Kevin Garnett',         position: '中锋', color: '#536DFE',  image: '/legends/kevin-garnett.png' },
  { playerId: 19, playerName: 'Giannis Antetokounmpo', position: '前锋', color: '#22c55e',  image: '/legends/giannis-antetokounmpo.png' },
]

// 为每个球员生成模拟能力数据
function generatePlayerAbility(player) {
  // 根据球员ID生成一致的能力值
  const seed = player.playerId
  return {
    shooting: 60 + (seed * 17) % 40,
    rebounding: 50 + (seed * 13) % 45,
    passing: 55 + (seed * 19) % 40,
    defense: 50 + (seed * 11) % 45,
    speed: 60 + (seed * 23) % 35,
    stamina: 55 + (seed * 7) % 40
  }
}

// 使用登录页球员数据，如果后端有数据则合并
const players = computed(() => {
  // 以本地海报为基准构建去重球员映射
  const map = new Map()
  playerList.forEach(p => {
    map.set(p.playerName, {
      ...p,
      ...generatePlayerAbility(p)
    })
  })

  // 如后端有数据，则按名字合并覆盖能力数值
  if (props.data && props.data.length > 0) {
    props.data.forEach(raw => {
      const name = raw.playerName || raw.name
      if (!name || !map.has(name)) return
      const base = map.get(name)
      map.set(name, {
        ...base,
        ...raw
      })
    })
  }

  return Array.from(map.values())
})

const currentPlayer = ref(null)
watch(() => players.value, (list) => {
  if (list?.length) currentPlayer.value = currentPlayer.value || list[0]
}, { immediate: true })

const currentPoster = computed(() => {
  if (!currentPlayer.value) return '/legends/jayson-tatum.png'
  return currentPlayer.value.image || '/legends/jayson-tatum.png'
})

function selectPlayer(player) {
  currentPlayer.value = player
  renderChart()
}

// 切换到下一个球员
function nextPlayer() {
  const list = players.value
  if (!list?.length) return
  const currentIdx = list.findIndex(p => p.playerId === currentPlayer.value?.playerId)
  const nextIdx = (currentIdx + 1) % list.length
  currentPlayer.value = list[nextIdx]
  renderChart()
}

// 切换到上一个球员
function prevPlayer() {
  const list = players.value
  if (!list?.length) return
  const currentIdx = list.findIndex(p => p.playerId === currentPlayer.value?.playerId)
  const prevIdx = currentIdx <= 0 ? list.length - 1 : currentIdx - 1
  currentPlayer.value = list[prevIdx]
  renderChart()
}

function getPlayerValues(p) {
  // 从传入数据获取，如果没有则使用默认能力值
  return [
    p.shooting || 75,
    p.rebounding || 70,
    p.passing || 72,
    p.defense || 68,
    p.speed || 80,
    p.stamina || 75
  ]
}

function initChart() {
  if (!radarRef.value) return
  chart = echarts.init(radarRef.value)
  renderChart()
}

function renderChart() {
  if (!chart) return
  const p = currentPlayer.value
  if (!p) return

  const colors = props.isDark ? {
    text: '#94a3b8',
    splitLine: 'rgba(255,255,255,0.1)',
    line: 'rgba(255,77,77,0.75)',
    area: 'rgba(255,77,77,0.18)'
  } : {
    text: '#64748b',
    splitLine: 'rgba(0,0,0,0.08)',
    line: 'rgba(37,99,235,0.85)',
    area: 'rgba(37,99,235,0.15)'
  }

  const values = getPlayerValues(p)

  chart.setOption({
    backgroundColor: 'transparent',
    tooltip: {
      trigger: 'item',
      backgroundColor: props.isDark ? 'rgba(15,15,25,0.95)' : 'rgba(255,255,255,0.95)',
      borderColor: props.isDark ? 'rgba(255,77,77,0.3)' : 'rgba(37,99,235,0.3)',
      textStyle: { color: colors.text, fontSize: 12 }
    },
    radar: {
      indicator: [
        { name: '投篮', max: 100 },
        { name: '篮板', max: 100 },
        { name: '传球', max: 100 },
        { name: '防守', max: 100 },
        { name: '速度', max: 100 },
        { name: '体力', max: 100 }
      ],
      shape: 'polygon',
      center: ['50%', '50%'],
      radius: '75%',
      splitNumber: 4,
      axisName: {
        color: colors.text,
        fontSize: 12
      },
      splitLine: {
        lineStyle: { color: colors.splitLine }
      },
      splitArea: {
        show: false
      },
      axisLine: {
        lineStyle: { color: colors.splitLine }
      }
    },
    series: [{
      type: 'radar',
      data: [{
        value: values,
        name: p.playerName,
        symbol: 'circle',
        symbolSize: 6,
        lineStyle: {
          color: colors.line,
          width: 2
        },
        areaStyle: {
          color: colors.area
        },
        itemStyle: {
          color: colors.line
        }
      }]
    }]
  }, true)
}

function handleResize() {
  chart?.resize()
}

watch(() => props.data, () => {
  nextTick(renderChart)
}, { deep: true })

watch(() => props.isDark, () => {
  nextTick(renderChart)
})

onMounted(() => {
  initChart()
  window.addEventListener('resize', handleResize)
})

onUnmounted(() => {
  window.removeEventListener('resize', handleResize)
  chart?.dispose()
})
</script>

<style scoped>
.radar-chart-wrap {
  background: rgba(20, 20, 35, 0.95);
  border: 1px solid rgba(255,255,255,0.08);
  border-radius: 20px;
  padding: 20px 24px;
  transition: box-shadow 0.3s ease, border-color 0.3s ease;
}

.radar-chart-wrap:hover {
  box-shadow: 0 0 12px -6px var(--bs-primary);
  border-color: rgba(255,255,255,0.12);
}

.light-card.radar-chart-wrap {
  background: var(--bs-bg-dark);
  border-color: var(--bs-border);
}

.panel-header {
  margin-bottom: 16px;
  display: flex;
  align-items: center;
  gap: 10px;
}

.panel-icon {
  width: 32px;
  height: 32px;
  border-radius: 10px;
  background: linear-gradient(135deg, rgba(239,68,68,0.22), rgba(248,113,113,0.1));
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fecaca;
}

.panel-icon :deep(svg) {
  width: 18px;
  height: 18px;
}

.light-card .panel-icon {
  background: linear-gradient(135deg, rgba(37,99,235,0.18), rgba(59,130,246,0.08));
  color: var(--bs-primary);
}

.panel-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--bs-text-primary);
}

.radar-content {
  display: flex;
  align-items: stretch;
  gap: 20px;
  min-height: 240px;
}

/* 左侧雷达图 */
.radar-chart-block {
  width: 60%;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.radar-box {
  width: 100%;
  height: 220px;
}

.current-player-info {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-top: 8px;
}

.player-name {
  font-size: 18px;
  font-weight: 700;
  color: var(--bs-text-primary);
}

.player-position {
  font-size: 13px;
  color: var(--bs-text-secondary);
  margin-top: 2px;
}

/* 右侧球员海报 */
.poster-block {
  width: 40%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.poster-frame {
  width: 100%;
  max-width: 200px;
  aspect-ratio: 3 / 4;
  border-radius: 18px;
  overflow: hidden;
  box-shadow: 0 16px 40px rgba(0,0,0,0.45);
  cursor: pointer;
}

.poster-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
</style>
