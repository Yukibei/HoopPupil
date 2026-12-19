<template>
  <div class="baseline-compare" :class="{ 'baseline-compare--expanded': isExpanded }">
    <button class="compare-toggle" @click="isExpanded = !isExpanded">
      <svg class="compare-icon" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6">
        <rect x="2" y="4" width="7" height="12" rx="1.5" />
        <rect x="11" y="6" width="7" height="10" rx="1.5" />
        <path d="M9 10h2" stroke-dasharray="1.5 1" />
      </svg>
      <span>{{ isExpanded ? '收起对比' : 'Baseline 对比' }}</span>
      <svg class="compare-chevron" :class="{ 'is-open': isExpanded }" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M3 5l3 3 3-3" />
      </svg>
    </button>

    <Transition name="compare-slide">
      <div v-if="isExpanded" class="compare-body">
        <section class="compare-section">
          <div class="compare-section-head">
            <h4 class="compare-section-title">消融实验 Ablation Study</h4>
            <span class="compare-section-badge">逐步增量</span>
          </div>
          <div class="ablation-table-wrap">
            <table class="ablation-table">
              <colgroup>
                <col class="col-id" />
                <col class="col-method" />
                <col class="col-metric" />
                <col class="col-metric" />
                <col class="col-delta" />
              </colgroup>
              <thead>
                <tr>
                  <th>编号</th>
                  <th>方法</th>
                  <th>mAP(%)</th>
                  <th>Rank-1(%)</th>
                  <th>ΔmAP</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="row in ablationData" :key="row.id" :class="{ 'is-baseline': row.isBaseline, 'is-final': row.isFinal }">
                  <td class="cell-id">{{ row.id }}</td>
                  <td class="cell-method">{{ row.method }}</td>
                  <td class="cell-metric">
                    <div class="metric-cell">
                      <span class="metric-bar-wrap" aria-hidden="true">
                        <span class="metric-bar" :style="{ width: `${mapBarWidth(row.mAP)}%` }" :class="metricBarClass(row)"></span>
                      </span>
                      <strong>{{ formatMetric(row.mAP) }}</strong>
                    </div>
                  </td>
                  <td class="cell-metric">
                    <div class="metric-cell">
                      <span class="metric-bar-wrap" aria-hidden="true">
                        <span class="metric-bar" :style="{ width: `${rankBarWidth(row.rank1)}%` }" :class="metricBarClass(row)"></span>
                      </span>
                      <strong>{{ formatMetric(row.rank1) }}</strong>
                    </div>
                  </td>
                  <td class="cell-delta">
                    <span class="delta-pill" :class="deltaPillClass(row.deltaMap)">
                      {{ formatDelta(row.deltaMap) }}
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <div class="compare-chart-row">
          <AblationMetricChart
            title="mAP 提升曲线"
            subtitle="检索精度逐步抬升"
            :series="mapSeries"
            :target-value="91.5"
            target-label="目标 91.50%"
            accent="map"
          />
          <AblationMetricChart
            title="Rank-1 提升曲线"
            subtitle="首位命中能力变化"
            :series="rankSeries"
            :target-value="94"
            target-label="目标 94.00%"
            accent="rank"
          />
        </div>

        <div class="final-summary">
          <div class="summary-item">
            <span class="summary-label">Baseline</span>
            <span class="summary-value summary-value--baseline">{{ baselineText }}</span>
          </div>
          <svg class="summary-arrow" viewBox="0 0 24 12" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M2 6h18M16 2l4 4-4 4" />
          </svg>
          <div class="summary-item">
            <span class="summary-label">优化后 (Final)</span>
            <span class="summary-value summary-value--final">{{ finalText }}</span>
          </div>
          <div class="summary-delta">
            <span class="delta-badge delta-badge--up">{{ formatDelta(totalMapGain) }}%</span>
            <span class="delta-badge delta-badge--up">{{ formatDelta(totalRankGain) }}%</span>
          </div>
        </div>
      </div>
    </Transition>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import AblationMetricChart from './baseline/AblationMetricChart.vue'

const isExpanded = ref(false)

const ablationData = [
  { id: 'A0', method: 'ViT Baseline', mAP: 88.90, rank1: 92.50, deltaMap: 0, isBaseline: true, isFinal: false },
  { id: 'A1', method: '+ SIE', mAP: 89.47, rank1: 93.10, deltaMap: 0.57, isBaseline: false, isFinal: false },
  { id: 'A2', method: '+ JPM', mAP: 90.15, rank1: 93.80, deltaMap: 0.68, isBaseline: false, isFinal: false },
  { id: 'A3', method: '+ OAA', mAP: 91.08, rank1: 94.30, deltaMap: 0.93, isBaseline: false, isFinal: false },
  { id: 'A4', method: '+ SmallPart', mAP: 91.20, rank1: 94.60, deltaMap: 0.12, isBaseline: false, isFinal: false },
  { id: 'A5', method: '+ JerseyLoss', mAP: 91.10, rank1: 93.90, deltaMap: -0.10, isBaseline: false, isFinal: false },
  { id: 'A6', method: '+ MotionBlur(Final)', mAP: 91.61, rank1: 94.40, deltaMap: 0.51, isBaseline: false, isFinal: true }
]

const baselineRow = computed(() => ablationData[0])
const finalRow = computed(() => ablationData[ablationData.length - 1])
const totalMapGain = computed(() => finalRow.value.mAP - baselineRow.value.mAP)
const totalRankGain = computed(() => finalRow.value.rank1 - baselineRow.value.rank1)

const mapSeries = computed(() => ablationData.map((row) => ({
  id: row.id,
  label: row.id,
  method: row.method,
  value: row.mAP,
  isFinal: row.isFinal
})))

const rankSeries = computed(() => ablationData.map((row) => ({
  id: row.id,
  label: row.id,
  method: row.method,
  value: row.rank1,
  isFinal: row.isFinal
})))

const baselineText = computed(() => `mAP ${formatMetric(baselineRow.value.mAP)}% / Rank-1 ${formatMetric(baselineRow.value.rank1)}%`)
const finalText = computed(() => `mAP ${formatMetric(finalRow.value.mAP)}% / Rank-1 ${formatMetric(finalRow.value.rank1)}%`)

function clampPercent(value) {
  return Math.max(0, Math.min(100, value))
}

function mapBarWidth(mAP) {
  return clampPercent(((mAP - 88) / 4) * 100)
}

function rankBarWidth(rank1) {
  return clampPercent(((rank1 - 91.5) / 3.5) * 100)
}

function formatMetric(value) {
  return Number(value).toFixed(2)
}

function formatDelta(value) {
  if (value === 0) return '—'
  return `${value > 0 ? '+' : ''}${value.toFixed(2)}`
}

function metricBarClass(row) {
  if (row.isBaseline) return 'metric-bar--baseline'
  if (row.isFinal) return 'metric-bar--final'
  return 'metric-bar--step'
}

function deltaPillClass(value) {
  return {
    'delta-pill--neutral': value === 0,
    'delta-pill--positive': value > 0,
    'delta-pill--negative': value < 0
  }
}
</script>

<style scoped src="./baseline/baseline-compare.css"></style>
