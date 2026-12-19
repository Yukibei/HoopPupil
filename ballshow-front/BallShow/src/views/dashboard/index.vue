<template>
  <div class="dashboard-screen" :class="{ 'is-dark': isDark }">
    <div class="court-bg" :class="{ 'dark-bg': isDark, 'light-bg': !isDark }">
      <div class="court-lines"></div>
    </div>

    <div class="screen-body">
      <div class="screen-header">
        <div class="header-left">
          <div class="logo-mark">
            <img src="/logo.png" alt="智瞳篮途" class="dashboard-logo-img" />
          </div>
          <div class="title-group">
            <h1 class="screen-title">智瞳篮途</h1>
            <span class="screen-title-en">HOOP PUPIL</span>
            <span class="screen-subtitle">篮球智能识别系统</span>
          </div>
        </div>
        <div class="header-right">
          <div class="live-indicator" :class="{ 'is-refreshing': isRefreshing }">
            <span class="live-dot"></span>
            <span>{{ isRefreshing ? '刷新中' : '自动刷新' }}</span>
          </div>
          <div class="refresh-btn" :class="{ 'is-refreshing': isRefreshing }" @click="refreshAllData" title="刷新数据">
            <el-icon class="refresh-icon"><Refresh /></el-icon>
            <span>{{ isRefreshing ? '刷新中...' : '刷新' }}</span>
          </div>
          <div class="weather-info">
            <el-icon><Sunny v-if="!isDark" /><Moon v-else /></el-icon>
            <span>{{ isDark ? '夜间模式' : '日间模式' }}</span>
          </div>
          <div class="clock-display">
            <span class="time-value">{{ currentTime }}</span>
          </div>
        </div>
      </div>

      <div
        v-if="dashboardDataStatus === 'partial' || dashboardDataStatus === 'unavailable'"
        class="dashboard-data-notice"
        role="status"
      >
        <span class="dashboard-data-notice__message">
          {{ dashboardDataStatus === 'unavailable' ? '看板数据暂不可用，请检查后端与数据服务。' : '部分看板数据暂不可用，可以重新加载。' }}
        </span>
        <button class="dashboard-data-notice__action" type="button" :disabled="isRefreshing" @click="refreshAllData">
          {{ isRefreshing ? '正在刷新' : '重新加载' }}
        </button>
      </div>

      <div class="dashboard-grid">
        <div class="col-left">
          <KpiOverviewPanel :summary="summary" :isDark="isDark" />
          <TaskProgressPanel :summary="summary" :trend-data="trendData" :isDark="isDark" />
          <div class="left-dist-row">
            <PieChart :data="playerPositionDist" title="球员位置分布" :isDark="isDark" class="position-pie" />
            <PieChart :data="matchTypeDist" title="比赛类型分布" :isDark="isDark" :large="true" class="match-type-pie" />
          </div>
          <SneakerTradeChart :isDark="isDark" :trades="tradeTrend" />
        </div>

        <div class="col-center">
          <MapChart :data="userLocation" :isDark="isDark" />
          <div class="main-chart-wrap">
            <TrendChart :trend-data="trendData" :days="days" :isDark="isDark" @change-days="handleChangeDays" />
          </div>
          <div class="center-row">
            <GaugeChart :trend-data="trendData" :isDark="isDark" />
            <RadarChart :data="playerAbility" :isDark="isDark" />
          </div>
        </div>

        <div class="col-right">
          <MatchSchedule :matches="matches" :isDark="isDark" />
          <TaskSnapshotPanel :summary="summary" :trend-data="trendData" :isDark="isDark" />
          <RecentActivity :activities="recentActivities" :isDark="isDark" />
          <SystemStatusPanel
            :summary="summary"
            :trend-data="trendData"
            :matches="matches"
            :recent-activities="recentActivities"
            :current-time="currentTime"
            :last-refresh-time="lastRefreshTime"
            :is-refreshing="isRefreshing"
            :is-dark="isDark"
          />
        </div>
      </div>

      <div class="bottom-section">
        <TeamDistBarChart :team-stats="teamStats" :isDark="isDark" />
      </div>

      <div class="screen-footer">
        <div class="footer-item">
          <el-icon><Monitor /></el-icon>
          <span>ReID 检索: <em class="service-status" :class="'service-status--' + serviceHealth.reid">{{ serviceStatusLabel(serviceHealth.reid) }}</em></span>
        </div>
        <div class="footer-item">
          <el-icon><Connection /></el-icon>
          <span>后端 API: <em class="service-status" :class="'service-status--' + serviceHealth.backend">{{ serviceStatusLabel(serviceHealth.backend) }}</em></span>
        </div>
        <div class="footer-item">
          <el-icon><VideoCamera /></el-icon>
          <span>动作识别: <em class="service-status" :class="'service-status--' + serviceHealth.action">{{ serviceStatusLabel(serviceHealth.action) }}</em></span>
        </div>
        <div class="footer-item" v-if="lastRefreshTime">
          <el-icon><Clock /></el-icon>
          <span>最后刷新: <em>{{ lastRefreshTime }}</em></span>
        </div>
        <div class="footer-copyright">
          © 2026 智瞳篮途 HOOP PUPIL 篮球智能识别系统 v1.0
        </div>
      </div>
    </div>
  </div>
</template>

<script setup name="Dashboard">
import { Monitor, Connection, Sunny, Moon, VideoCamera, Refresh, Clock } from '@element-plus/icons-vue'
import TrendChart from './components/charts/TrendChart.vue'
import GaugeChart from './components/charts/GaugeChart.vue'
import RecentActivity from './components/activity/RecentActivity.vue'
import MatchSchedule from './components/schedule/MatchSchedule.vue'
import KpiOverviewPanel from './components/overview/KpiOverviewPanel.vue'
import SystemStatusPanel from './components/overview/SystemStatusPanel.vue'
import TaskProgressPanel from './components/overview/TaskProgressPanel.vue'
import TaskSnapshotPanel from './components/overview/TaskSnapshotPanel.vue'
import TeamDistBarChart from './components/charts/TeamDistBarChart.vue'
import RadarChart from './components/charts/RadarChart.vue'
import PieChart from './components/charts/PieChart.vue'
import MapChart from './components/charts/MapChart.vue'
import SneakerTradeChart from './components/charts/SneakerTradeChart.vue'
import { useDashboardPage } from './useDashboardPage'

const {
  isDark,
  summary,
  trendData,
  tradeTrend,
  recentActivities,
  matches,
  teamStats,
  playerAbility,
  matchTypeDist,
  playerPositionDist,
  userLocation,
  days,
  currentTime,
  lastRefreshTime,
  isRefreshing,
  dashboardDataStatus,
  serviceHealth,
  refreshAllData,
  handleChangeDays
} = useDashboardPage()

const serviceStatusLabels = {
  checking: '检测中',
  available: '可用',
  unavailable: '不可用',
  mock: '模拟模式',
  unknown: '未知'
}

const serviceStatusLabel = (status) => serviceStatusLabels[status] || serviceStatusLabels.unknown
</script>

<style scoped src="./dashboard.css"></style>
