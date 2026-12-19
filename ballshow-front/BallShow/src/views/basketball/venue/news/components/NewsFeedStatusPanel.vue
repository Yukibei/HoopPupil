<template>
  <div class="feed-status-panel">
    <div class="panel-header">
      <div>
        <div class="panel-title">实时资讯缓存状态</div>
        <div class="panel-subtitle">用于确认当前资讯缓存是否已预热，以及最近一次落库时间</div>
      </div>
      <div class="panel-header-right">
        <el-tag :type="cacheReady ? 'success' : 'warning'" effect="dark" round>
          {{ cacheReady ? '缓存就绪' : '待预热' }}
        </el-tag>
        <div class="panel-actions">
          <el-button
            class="action-btn action-btn--refresh"
            size="small"
            type="primary"
            :loading="actionLoading.refresh"
            @click="emit('refresh')"
          >
            刷新
          </el-button>
          <el-button
            class="action-btn action-btn--preheat"
            size="small"
            type="success"
            :loading="actionLoading.preheat"
            @click="emit('preheat')"
          >
            预热
          </el-button>
          <el-button
            class="action-btn action-btn--cleanup"
            size="small"
            type="danger"
            :loading="actionLoading.cleanup"
            @click="emit('cleanup')"
          >
            清理过期
          </el-button>
        </div>
      </div>
    </div>

    <div class="status-grid">
      <div class="status-card">
        <span class="status-label">缓存条数</span>
        <strong class="status-value">{{ status?.cachedCount ?? 0 }}</strong>
      </div>
      <div class="status-card">
        <span class="status-label">缓存窗口</span>
        <strong class="status-value">{{ status?.cacheHours ?? 0 }} 小时</strong>
      </div>
      <div class="status-card">
        <span class="status-label">最近发布时间</span>
        <strong class="status-value status-value--small">{{ status?.latestPublishedTime || '暂无' }}</strong>
      </div>
      <div class="status-card">
        <span class="status-label">远端数据源</span>
        <strong class="status-value">{{ sourceCount }}</strong>
      </div>
    </div>

    <div class="panel-meta">
      <div class="meta-row">
        <span class="meta-label">缓存来源</span>
        <div class="tag-list">
          <el-tag v-for="item in cachedSources" :key="item" size="small" type="info" effect="plain">
            {{ item }}
          </el-tag>
          <span v-if="!cachedSources.length" class="meta-empty">暂无缓存来源</span>
        </div>
      </div>

      <div class="meta-row">
        <span class="meta-label">拉取状态</span>
        <div class="tag-list">
          <el-tag
            v-for="(value, key) in normalizedSourceStatus"
            :key="key"
            size="small"
            :type="resolveTagType(value)"
            effect="light"
          >
            {{ key }} / {{ value }}
          </el-tag>
          <span v-if="!Object.keys(normalizedSourceStatus).length" class="meta-empty">暂无状态回执</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  status: {
    type: Object,
    default: () => ({})
  },
  sourcesStatus: {
    type: Object,
    default: () => ({})
  },
  actionLoading: {
    type: Object,
    default: () => ({
      refresh: false,
      preheat: false,
      cleanup: false
    })
  }
})
const emit = defineEmits(['refresh', 'preheat', 'cleanup'])

const cacheReady = computed(() => Boolean(props.status?.cacheReady))
const cachedSources = computed(() => Array.isArray(props.status?.cachedSources) ? props.status.cachedSources : [])
const normalizedSourceStatus = computed(() => props.sourcesStatus || {})
const sourceCount = computed(() => Object.keys(normalizedSourceStatus.value).length || cachedSources.value.length)

function resolveTagType(status) {
  if (status === 'ok' || status === 'database') return 'success'
  if (status === 'timeout' || status === 'error') return 'danger'
  return 'warning'
}
</script>

<style scoped>
.feed-status-panel {
  display: flex;
  flex-direction: column;
  gap: 16px;
  margin-bottom: 20px;
  padding: 18px 20px;
  background: var(--bs-bg-dark);
  border: 1px solid var(--bs-border);
  border-radius: 16px;
  transition: box-shadow 0.3s ease, border-color 0.3s ease;
}

.feed-status-panel:hover {
  box-shadow: 0 4px 16px rgba(0,0,0,0.06), 0 0 10px -6px var(--bs-primary);
  border-color: rgba(var(--bs-primary-rgb), 0.22);
}

.panel-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
}

.panel-header-right {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  justify-content: flex-end;
}

.panel-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.action-btn {
  min-width: 74px;
  height: 30px;
  border-radius: 999px;
  font-weight: 600;
  letter-spacing: 0.2px;
  border: 1px solid transparent;
  transition: transform 0.2s ease, box-shadow 0.2s ease, opacity 0.2s ease;
}

.action-btn:hover:not(.is-disabled):not(.is-loading) {
  transform: translateY(-1px);
}

.action-btn:active:not(.is-disabled):not(.is-loading) {
  transform: translateY(0);
}

.action-btn.is-loading,
.action-btn.is-disabled {
  opacity: 0.72;
}

.action-btn--refresh {
  box-shadow: 0 6px 14px rgba(37, 99, 235, 0.22);
}

.action-btn--refresh:hover:not(.is-disabled):not(.is-loading) {
  box-shadow: 0 8px 18px rgba(37, 99, 235, 0.3);
}

.action-btn--preheat {
  box-shadow: 0 6px 14px rgba(16, 185, 129, 0.2);
}

.action-btn--preheat:hover:not(.is-disabled):not(.is-loading) {
  box-shadow: 0 8px 18px rgba(16, 185, 129, 0.28);
}

.action-btn--cleanup {
  box-shadow: 0 6px 14px rgba(239, 68, 68, 0.2);
}

.action-btn--cleanup:hover:not(.is-disabled):not(.is-loading) {
  box-shadow: 0 8px 18px rgba(239, 68, 68, 0.28);
}

.panel-title {
  font-size: 16px;
  font-weight: 700;
  color: var(--el-text-color-primary);
}

.panel-subtitle {
  margin-top: 4px;
  font-size: 12px;
  color: var(--bs-text-secondary);
}

.status-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
}

.status-card {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-height: 86px;
  padding: 14px;
  background: var(--bs-bg-dark-hover);
  border: 1px solid var(--bs-border);
  border-radius: 12px;
}

.status-label {
  font-size: 12px;
  color: var(--bs-text-secondary);
}

.status-value {
  font-size: 22px;
  font-weight: 800;
  color: var(--el-text-color-primary);
  line-height: 1.2;
}

.status-value--small {
  font-size: 15px;
}

.panel-meta {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.meta-row {
  display: flex;
  align-items: flex-start;
  gap: 12px;
}

.meta-label {
  width: 72px;
  flex-shrink: 0;
  padding-top: 4px;
  font-size: 12px;
  font-weight: 600;
  color: var(--bs-text-secondary);
}

.tag-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.meta-empty {
  font-size: 12px;
  color: var(--bs-text-tertiary);
  line-height: 24px;
}

@media (max-width: 960px) {
  .status-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .panel-header {
    flex-direction: column;
  }

  .panel-header-right {
    width: 100%;
    justify-content: flex-start;
  }

  .meta-row {
    flex-direction: column;
    gap: 6px;
  }

  .meta-label {
    width: auto;
    padding-top: 0;
  }
}
</style>
