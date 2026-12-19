<template>
  <div ref="pageRootRef" class="reid-query-page" :class="{ 'is-embedded': embedded }" data-agent-key="image-search-root">
    <!-- 页面标题 -->
    <div v-if="!embedded" class="page-header">
      <h1 class="page-title">球员图片检索</h1>
      <p class="page-desc">基于 ReID 技术的球员智能识别，上传球员图片快速检索匹配球员信息</p>
    </div>

    <div class="query-layout">
      <!-- 左侧：上传与检索控制，自然高度 -->
      <div class="panel-left bs-card">
        <div class="panel-header">
          <div class="panel-icon">
            <el-icon :size="20"><Search /></el-icon>
          </div>
          <span class="panel-title">检索配置</span>
        </div>

        <!-- 上传区域 -->
        <div class="upload-section" :class="{ 'has-preview-box': previewUrl }" data-agent-key="upload-dropzone">
          <div v-if="previewUrl" class="upload-dragger-wrap" :style="previewBoxStyle">
            <el-upload
              ref="uploadRef"
              :class="['reid-uploader', { 'has-preview': previewUrl }]"
              drag
              :auto-upload="false"
              :limit="1"
              :on-change="handleFileChange"
              :on-exceed="handleExceed"
              :on-remove="handleRemove"
              accept="image/jpeg,image/jpg,image/png"
              :show-file-list="false"
              data-agent-role="upload-hit"
            >
              <div class="preview-wrapper" @click="triggerReplace">
                <el-image :src="previewUrl" fit="contain" class="preview-img" />
                <div class="preview-mask">
                  <el-icon><ZoomIn /></el-icon>
                  <span>点击可更换</span>
                </div>
              </div>
            </el-upload>
          </div>
          <el-upload
            v-else
            ref="uploadRef"
            class="reid-uploader"
            drag
            :auto-upload="false"
            :limit="1"
            :on-change="handleFileChange"
            :on-exceed="handleExceed"
            :on-remove="handleRemove"
            accept="image/jpeg,image/jpg,image/png"
            data-agent-role="upload-hit"
          >
            <div class="upload-placeholder">
              <el-icon :size="48"><UploadFilled /></el-icon>
              <div class="upload-text">拖拽或点击上传球员图片</div>
              <div class="upload-hint">支持 JPG/PNG，单张不超过 5MB</div>
            </div>
          </el-upload>
          <el-button v-if="previewUrl" type="danger" size="small" class="clear-btn reid-press-btn reid-press-btn--danger reid-press-btn--compact" @click="clearPreview">
            <el-icon><Delete /></el-icon> 清除图片
          </el-button>
          <input
            ref="replaceInputRef"
            type="file"
            accept="image/jpeg,image/jpg,image/png"
            class="replace-input"
            @change="handleReplaceFile"
          />
        </div>

        <!-- 检索参数 -->
        <div class="params-section">
          <div class="section-title">检索参数</div>
          <el-form :model="queryForm" label-position="top" class="params-form">
            <el-form-item label="返回数量">
              <el-input-number
                v-model="queryForm.topK"
                :min="1"
                :max="20"
                :controls="true"
                class="full-width"
              />
            </el-form-item>
            <el-form-item label="比赛 ID（可选）">
              <el-input v-model="queryForm.matchId" placeholder="留空则检索全库" clearable />
            </el-form-item>
          </el-form>
        </div>

        <!-- 操作按钮 -->
        <div class="action-buttons">
          <el-button
            type="primary"
            class="query-btn reid-press-btn reid-press-btn--primary reid-press-btn--wide"
            :loading="querying"
            :disabled="!selectedFile"
            @click="handleQuery"
            data-agent-key="search-button"
          >
            <el-icon v-if="!querying"><Search /></el-icon>
            {{ querying ? '检索中...' : '开始检索' }}
          </el-button>
          <el-button class="reset-btn reid-press-btn reid-press-btn--neutral reid-press-btn--mid" :disabled="!selectedFile && results.length === 0" @click="handleReset">
            <el-icon><RefreshLeft /></el-icon> 重置
          </el-button>
        </div>

        <!-- 任务状态提示 -->
        <el-alert
          v-if="currentTaskId && querying"
          class="task-alert"
          title="检索任务处理中，请稍候..."
          type="info"
          show-icon
          :closable="false"
        />
      </div>

      <!-- 右侧：检索结果，高度跟随左侧，超出时滚动 -->
      <div class="panel-right bs-card" data-agent-key="result-panel">
        <div class="panel-header">
          <div class="panel-icon panel-icon--result">
            <el-icon :size="20"><PictureFilled /></el-icon>
          </div>
          <div class="header-content">
            <span class="panel-title">检索结果</span>
            <el-tag v-if="results.length > 0" type="success" size="small" class="result-count">
              匹配 {{ results.length }} 个球员
            </el-tag>
          </div>
        </div>

        <div v-loading="loadingResults" element-loading-text="加载结果中..." class="results-wrap">
          <el-empty
            v-if="!currentTaskId && results.length === 0"
            description="请先上传球员图片并点击「开始检索」"
            :image-size="100"
            class="empty-state"
          >
            <template #image>
              <el-icon :size="80" color="var(--bs-text-tertiary)"><Picture /></el-icon>
            </template>
          </el-empty>
          <el-empty
            v-else-if="results.length === 0 && currentTaskId"
            description="暂无匹配结果"
            :image-size="80"
            class="empty-state"
          />
          <div v-else class="results-scroll">
            <div class="results-grid" data-agent-key="result-list">
              <div v-for="(item, idx) in results" :key="idx" v-result-height="embedded" class="result-card" :data-agent-key="idx === 0 ? 'result-top1' : undefined" :data-agent-role="idx === 0 ? 'result-focus' : undefined">
                <div class="rank-badge">{{ idx + 1 }}</div>
                <div class="result-main">
                  <div class="result-img-wrap">
                    <el-image :src="getResultImgUrl(item)" :preview-src-list="[getResultImgUrl(item)]" fit="contain" class="result-img" preview-teleported>
                      <template #error>
                        <div class="image-error">
                          <el-icon :size="32"><Picture /></el-icon>
                          <span>加载失败</span>
                        </div>
                      </template>
                    </el-image>
                  </div>
                  <div class="result-info">
                    <div class="info-inline">
                      <span class="info-item"><span class="info-label">球员</span><span class="info-value">{{ item.playerName || '未知球员' }}</span></span>
                      <span class="info-item"><span class="info-label">球员ID</span><span class="info-value">{{ item.playerId ?? '-' }}</span></span>
                      <span class="info-item"><span class="info-label">算法ID</span><span class="info-value">{{ item.imgId ?? item.img_id ?? '-' }}</span></span>
                    </div>
                  </div>
                  <div class="result-confidence">
                    <ConfidenceRing :score="item.score" />
                    <span class="confidence-label">置信度</span>
                  </div>
                </div>
                <div class="result-actions">
                  <el-button
                    :class="['result-action-btn', 'reid-press-btn', item.feedbackDone === 'correct' ? 'reid-press-btn--success' : 'reid-press-btn--primary', 'reid-press-btn--compact']"
                    :type="item.feedbackDone === 'correct' ? 'success' : 'primary'"
                    size="small"
                    :disabled="!!item.feedbackDone"
                    :plain="item.feedbackDone !== 'correct'"
                    @click="markCorrect(item, idx)"
                  >
                    <el-icon v-if="item.feedbackDone !== 'correct'"><Select /></el-icon>
                    {{ item.feedbackDone === 'correct' ? '已确认' : '正确' }}
                  </el-button>
                  <el-button
                    class="result-action-btn reid-press-btn reid-press-btn--danger reid-press-btn--compact"
                    type="danger"
                    size="small"
                    plain
                    :disabled="item.feedbackDone === 'correct'"
                    @click="openFeedback(item, idx)"
                  >
                    <el-icon><Close /></el-icon> 纠正
                  </el-button>
                  <ReidInlineHeatmap
                    :image-url="getResultImgUrl(item)"
                    inline-actions
                    button-class="heatmap-toggle--action"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 历史记录 -->
    <div v-if="showHistory" class="history-section">
      <HistoryTable @load-result="loadTaskResult" />
    </div>

    <FeedbackDialog v-model="feedbackVisible" :task-id="currentTaskId" :target="feedbackTarget" :result-index="feedbackIdx" @submitted="onFeedbackDone" />
  </div>
</template>

<script setup name="ReidQuery">
import { ref } from 'vue'
import { vResultHeight } from './query/resultHeight'
import { Picture, Search, UploadFilled, ZoomIn, Delete, RefreshLeft, PictureFilled, Select, Close } from '@element-plus/icons-vue'
import { getResultImgUrl } from '@/utils/reid-image'
import FeedbackDialog from '@/views/reid/components/FeedbackDialog.vue'
import HistoryTable from '@/views/reid/components/HistoryTable.vue'
import ReidInlineHeatmap from '@/views/reid/components/ReidInlineHeatmap.vue'
import ConfidenceRing from '@/views/reid/components/ConfidenceRing.vue'
import { useReidImageQuery } from './query/useReidImageQuery.js'

defineProps({
  embedded: { type: Boolean, default: false },
  showHistory: { type: Boolean, default: true }
})
const uploadRef = ref(null)
const replaceInputRef = ref(null)
const pageRootRef = ref(null)
const {
  selectedFile, previewUrl, querying, currentTaskId, results, loadingResults,
  previewBoxStyle, queryForm, feedbackVisible, feedbackTarget, feedbackIdx,
  clearPreview, openFeedback, onFeedbackDone, markCorrect, handleFileChange,
  triggerReplace, handleReplaceFile, handleExceed, handleRemove, handleReset,
  handleQuery, loadTaskResult
} = useReidImageQuery({ uploadRef, replaceInputRef, pageRootRef })

defineExpose({ handleReset, loadTaskResult })
</script>

<style scoped src="./query/query.scss"></style>
<style scoped src="./reid-press-buttons.css"></style>
