<template>
  <section class="meta-learning-dashboard">
    <header class="dashboard-header">
      <div>
        <p class="eyebrow">Manifest Meta-Learning</p>
        <h2>离线优化总览</h2>
      </div>
      <p class="description">
        只展示离线重放、命中率和待审核 patch，所有建议默认停留在人工审核阶段。
      </p>
    </header>

    <div class="overview-grid">
      <article
        v-for="card in overview"
        :key="card.key"
        class="overview-card"
      >
        <span class="card-label">{{ card.label }}</span>
        <strong class="card-value">{{ card.value }}</strong>
      </article>
    </div>

    <div class="dashboard-grid">
      <section class="dashboard-panel">
        <div class="panel-head">
          <h3>页面能力排序</h3>
          <span>{{ pageLeaderboard.length }} 个页面</span>
        </div>
        <table v-if="pageLeaderboard.length" class="dashboard-table">
          <thead>
            <tr>
              <th>页面</th>
              <th>命中次数</th>
              <th>成功率</th>
              <th>平均耗时</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="page in pageLeaderboard" :key="page.pageId">
              <td>{{ page.pageId }}</td>
              <td>{{ page.total }}</td>
              <td>{{ formatPercent(page.successRate) }}</td>
              <td>{{ formatLatency(page.averageLatencyMs) }}</td>
            </tr>
          </tbody>
        </table>
        <p v-else class="empty-state">暂无重放样本。</p>
      </section>

      <section class="dashboard-panel">
        <div class="panel-head">
          <h3>待审核 Patch</h3>
          <span>pending {{ patchSummary.pending }}</span>
        </div>
        <ul v-if="pendingPatches.length" class="patch-list">
          <li
            v-for="patch in pendingPatches"
            :key="patch.patchId"
            class="patch-item"
          >
            <div class="patch-row">
              <strong>{{ patch.pageId }}</strong>
              <span>{{ patch.target }} / {{ patch.operation }}</span>
            </div>
            <div class="patch-row">
              <span>置信度 {{ formatPercent(patch.confidence) }}</span>
              <span>证据 {{ patch.evidence.traceCount }} 条</span>
            </div>
            <p class="patch-example">{{ patch.evidence.examples[0] || '无示例' }}</p>
          </li>
        </ul>
        <p v-else class="empty-state">暂无待审核 patch。</p>
      </section>

      <section class="dashboard-panel dashboard-panel-wide">
        <div class="panel-head">
          <h3>剧本失败热点</h3>
          <span>{{ scriptWarnings.length }} 个重点剧本</span>
        </div>
        <table v-if="scriptWarnings.length" class="dashboard-table">
          <thead>
            <tr>
              <th>scriptId</th>
              <th>runCount</th>
              <th>成功率</th>
              <th>最慢步骤</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="script in scriptWarnings" :key="script.scriptId">
              <td>{{ script.scriptId }}</td>
              <td>{{ script.runCount }}</td>
              <td>{{ formatPercent(script.successRate) }}</td>
              <td>{{ script.slowestStepId || '—' }}</td>
            </tr>
          </tbody>
        </table>
        <p v-else class="empty-state">暂无剧本失败热点。</p>
      </section>
    </div>
  </section>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  model: {
    type: Object,
    default: () => ({})
  }
})

const overview = computed(() => props.model?.overview || [])
const patchSummary = computed(() => props.model?.patchSummary || {
  pending: 0,
  approved: 0,
  rejected: 0,
  applied: 0
})
const pageLeaderboard = computed(() => props.model?.pageLeaderboard || [])
const pendingPatches = computed(() => props.model?.pendingPatches || [])
const scriptWarnings = computed(() => props.model?.scriptWarnings || [])

function formatPercent(value) {
  return `${(Number(value || 0) * 100).toFixed(1)}%`
}

function formatLatency(value) {
  return `${Number(value || 0).toFixed(0)} ms`
}
</script>

<style scoped>
.meta-learning-dashboard {
  display: grid;
  gap: 20px;
}

.dashboard-header {
  display: flex;
  justify-content: space-between;
  gap: 24px;
  align-items: end;
}

.eyebrow {
  margin: 0 0 6px;
  font-size: 12px;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: #5f6b7a;
}

.dashboard-header h2,
.panel-head h3 {
  margin: 0;
}

.description,
.empty-state,
.patch-example {
  margin: 0;
  color: #5f6b7a;
}

.overview-grid,
.dashboard-grid {
  display: grid;
  gap: 16px;
}

.overview-grid {
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
}

.dashboard-grid {
  grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
}

.overview-card,
.dashboard-panel {
  border: 1px solid #d8e0ea;
  border-radius: 18px;
  background: linear-gradient(180deg, #ffffff 0%, #f5f8fb 100%);
  padding: 18px;
}

.card-label,
.panel-head span,
.patch-row span {
  color: #5f6b7a;
  font-size: 13px;
}

.card-value {
  display: block;
  margin-top: 8px;
  font-size: 28px;
  color: #142433;
}

.dashboard-panel-wide {
  grid-column: 1 / -1;
}

.panel-head,
.patch-row {
  display: flex;
  justify-content: space-between;
  gap: 12px;
}

.dashboard-table {
  width: 100%;
  border-collapse: collapse;
  margin-top: 14px;
}

.dashboard-table th,
.dashboard-table td {
  padding: 10px 0;
  border-bottom: 1px solid #e8edf3;
  text-align: left;
  font-size: 14px;
}

.patch-list {
  list-style: none;
  display: grid;
  gap: 12px;
  padding: 0;
  margin: 14px 0 0;
}

.patch-item {
  border: 1px solid #e8edf3;
  border-radius: 14px;
  padding: 14px;
  display: grid;
  gap: 8px;
}

@media (max-width: 768px) {
  .dashboard-header {
    flex-direction: column;
    align-items: start;
  }
}
</style>
