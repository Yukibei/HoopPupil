<template>
  <section class="panel panel--result" data-agent-key="result-panel">
    <div class="panel-head">
      <div>
        <p class="panel-kicker">识别结果</p>
        <div class="panel-heading">动作识别结果</div>
      </div>
      <span class="panel-pill" :class="{ 'is-ready': result }">{{ result ? '已生成结果' : '等待识别' }}</span>
    </div>

    <div class="result-body" data-agent-role="result-focus">
      <template v-if="result">
        <div class="result-hero">
          <div>
            <p>动作标签</p>
            <h2>{{ actionLabel }}</h2>
            <span>{{ actionType || '未识别' }}</span>
          </div>
          <div class="confidence-pill">{{ primaryConfidenceText }}</div>
        </div>

        <div v-if="resultWarning" class="result-warning">
          <span v-if="resultWarningTag" class="result-warning__badge">{{ resultWarningTag }}</span>
          <p>{{ resultWarning }}</p>
        </div>

        <div class="meta-grid">
          <article v-for="item in metaCards" :key="item.label" class="meta-card">
            <span>{{ item.label }}</span>
            <strong>{{ item.value }}</strong>
          </article>
        </div>

        <div class="panel-heading panel-heading--inline">
          <span>Top-N 置信度</span>
          <span class="panel-note">当前展示 Top {{ topNCount }}</span>
        </div>

        <div class="top-list">
          <div v-for="item in topPredictions" :key="item.rank" class="top-item">
            <div class="top-item-head">
              <div class="top-item-label">
                <span class="top-item-rank">{{ item.rank }}</span>
                <span>{{ item.label }}</span>
              </div>
              <strong class="top-item-confidence">{{ item.confidenceText }}</strong>
            </div>
            <el-progress :percentage="item.percentage" :show-text="false" :stroke-width="10" />
          </div>
        </div>
      </template>

      <div v-else class="empty-shell">
        <el-empty description="上传素材后即可查看 ST-GCN 识别结果" />
      </div>
    </div>
  </section>
</template>

<script setup>
defineProps({
  result: {
    type: Object,
    default: null
  },
  actionLabel: {
    type: String,
    default: '--'
  },
  actionType: {
    type: String,
    default: ''
  },
  primaryConfidenceText: {
    type: String,
    default: '0%'
  },
  resultWarningTag: {
    type: String,
    default: ''
  },
  resultWarning: {
    type: String,
    default: ''
  },
  topNCount: {
    type: Number,
    default: 5
  },
  topPredictions: {
    type: Array,
    default: () => []
  },
  metaCards: {
    type: Array,
    default: () => []
  }
})
</script>

<style scoped lang="scss">
@use './stgcn-result-panel.scss';
</style>
