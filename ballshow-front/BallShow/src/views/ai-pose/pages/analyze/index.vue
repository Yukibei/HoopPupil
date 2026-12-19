<template>
  <div class="feature-page pose-analyze-page analysis-theme-page" ref="pageRootRef" data-agent-key="pose-analyze-root">
    <div class="feature-page-header">
      <h1 class="page-title">动作拆解</h1>
      <p class="page-subtitle">上传图片或视频后，快速查看动作评分、阶段拆解与训练建议。</p>
    </div>
    <AnalysisWorkflowIntro page="analyze" />

    <div class="feature-content">
      <!-- 涓诲崱鐗囷細鍖呭惈妯″紡鍒囨崲 + 宸﹀彸涓ゆ爮甯冨眬 -->
      <el-card shadow="never" class="main-card analyze-main-card">
        <!-- 鍗＄墖澶撮儴锛氭ā寮忓垏鎹?-->
        <div class="card-header-section">
          <!-- 妯″紡鍒囨崲锛氱幓鐠冩嫙鎬佸崟閫?-->
          <div class="glass-radio-group" data-agent-key="mode-switch">
            <input type="radio" name="analyze-mode" id="glass-basic" value="basic" :checked="analyzeMode === 'basic'" @change="analyzeMode = 'basic'" />
            <label for="glass-basic">基础分析</label>
            <input type="radio" name="analyze-mode" id="glass-enhanced" value="enhanced" :checked="analyzeMode === 'enhanced'" @change="analyzeMode = 'enhanced'" />
            <label for="glass-enhanced">增强分析</label>
            <input type="radio" name="analyze-mode" id="glass-video" value="video" :checked="analyzeMode === 'video'" @change="analyzeMode = 'video'" />
            <label for="glass-video">视频分析</label>
            <div class="glass-glider"></div>
          </div>
        </div>

        <!-- 宸﹀彸涓ゆ爮鍐呭 -->
        <div class="card-body-section" :class="{ 'has-result': result }">
          <!-- 宸︿晶锛氫笂浼犲尯鍩?-->
          <div class="left-panel" data-agent-key="upload-panel">
            <!-- 鍗＄墖鏍囬 -->
            <div class="card-title">
              <el-icon><UploadFilled /></el-icon>
              <span>{{ analyzeMode === 'video' ? '上传篮球动作视频' : '上传篮球动作图片' }}</span>
            </div>

            <el-upload v-if="analyzeMode === 'video'" ref="videoUploadRef" class="pose-upload pose-upload-custom" drag
              :auto-upload="false" accept=".mp4,.avi,.mov" :limit="1"
              :on-change="handleVideoChange" :on-exceed="handleExceed" :file-list="videoFileList">
              <div class="upload-card">
                <div class="upload-card-header">
                  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                    <path d="M7 10V9C7 6.23858 9.23858 4 12 4C14.7614 4 17 6.23858 17 9V10C19.2091 10 21 11.7909 21 14C21 15.4806 20.1956 16.8084 19 17.5M7 10C4.79086 10 3 11.7909 3 14C3 15.4806 3.8044 16.8084 5 17.5M7 10C7.43285 10 7.84965 10.0688 8.24006 10.1959M12 12V21M12 12L15 15M12 12L9 15" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
                  </svg>
                  <p>拖拽或点击上传视频</p>
                </div>
                <div class="upload-card-footer">
                  <svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                    <path d="M15.331 6H8.5v20h15V14.154h-8.169z"></path>
                    <path d="M18.153 6h-.009v5.342H23.5v-.002z"></path>
                  </svg>
                  <p>{{ videoFileList.length ? videoFileList[0].name : 'Not selected file' }}</p>
                  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                    <path d="M5.16565 10.1534C5.07629 8.99181 5.99473 8 7.15975 8H16.8402C18.0053 8 18.9237 8.9918 18.8344 10.1534L18.142 19.1534C18.0619 20.1954 17.193 21 16.1479 21H7.85206C6.80699 21 5.93811 20.1954 5.85795 19.1534L5.16565 10.1534Z" stroke="currentColor" stroke-width="2"></path>
                    <path d="M19.5 5H4.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"></path>
                    <path d="M10 3C10 2.44772 10.4477 2 11 2H13C13.5523 2 14 2.44772 14 3V5H10V3Z" stroke="currentColor" stroke-width="2"></path>
                  </svg>
                </div>
              </div>
              <template #tip><div class="el-upload__tip">支持 MP4/AVI/MOV，不超过 100MB</div></template>
            </el-upload>

            <el-upload v-else ref="uploadRef" class="pose-upload pose-upload-custom" drag
              :auto-upload="false" accept=".jpg,.jpeg,.png" :limit="1"
              :on-change="handleFileChange" :on-exceed="handleExceed" :file-list="fileList">
              <div class="upload-card">
                <div class="upload-card-header">
                  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                    <path d="M7 10V9C7 6.23858 9.23858 4 12 4C14.7614 4 17 6.23858 17 9V10C19.2091 10 21 11.7909 21 14C21 15.4806 20.1956 16.8084 19 17.5M7 10C4.79086 10 3 11.7909 3 14C3 15.4806 3.8044 16.8084 5 17.5M7 10C7.43285 10 7.84965 10.0688 8.24006 10.1959M12 12V21M12 12L15 15M12 12L9 15" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
                  </svg>
                  <p>拖拽或点击上传图片</p>
                </div>
                <div class="upload-card-footer">
                  <svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                    <path d="M15.331 6H8.5v20h15V14.154h-8.169z"></path>
                    <path d="M18.153 6h-.009v5.342H23.5v-.002z"></path>
                  </svg>
                  <p>{{ fileList.length ? fileList[0].name : 'Not selected file' }}</p>
                  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                    <path d="M5.16565 10.1534C5.07629 8.99181 5.99473 8 7.15975 8H16.8402C18.0053 8 18.9237 8.9918 18.8344 10.1534L18.142 19.1534C18.0619 20.1954 17.193 21 16.1479 21H7.85206C6.80699 21 5.93811 20.1954 5.85795 19.1534L5.16565 10.1534Z" stroke="currentColor" stroke-width="2"></path>
                    <path d="M19.5 5H4.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"></path>
                    <path d="M10 3C10 2.44772 10.4477 2 11 2H13C13.5523 2 14 2.44772 14 3V5H10V3Z" stroke="currentColor" stroke-width="2"></path>
                  </svg>
                </div>
              </div>
              <template #tip><div class="el-upload__tip">支持 JPG/PNG，不超过 10MB</div></template>
            </el-upload>

            <div v-if="analyzeMode === 'video' && videoPreviewUrl" class="video-preview-wrap">
              <video :src="videoPreviewUrl" controls class="video-preview"></video>
            </div>

            <!-- 鎸夐挳鍖哄煙锛氭斁鍦ㄤ笂浼犲尯鍩熶笅鏂?-->
            <div class="action-bar" data-agent-key="action-bar">
              <div class="btn-wrapper">
                <button
                  type="button"
                  class="btn btn-analyze"
                  data-agent-key="analyze-button"
                  :class="{ 'is-loading': analyzing }"
                  :disabled="analyzing || (analyzeMode === 'video' ? !selectedVideo : !selectedFile)"
                  @click="handleAnalyze"
                >
                  <svg class="btn-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      d="M9.813 15.904 9 18.75l-.813-2.846a4.5 4.5 0 0 0-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 0 0 3.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 0 0 3.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 0 0-3.09 3.09ZM18.259 8.715 18 9.75l-.259-1.035a3.375 3.375 0 0 0-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 0 0 2.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 0 0 2.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 0 0-2.456 2.456ZM16.894 20.567 16.5 21.75l-.394-1.183a2.25 2.25 0 0 0-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 0 0 1.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 0 0 1.423 1.423l1.183.394-1.183.394a2.25 2.25 0 0 0-1.423 1.423Z"
                    ></path>
                  </svg>
                  <div class="txt-wrapper">
                    <div class="txt-1">
                      <span class="btn-letter">开</span>
                      <span class="btn-letter">始</span>
                      <span class="btn-letter">分</span>
                      <span class="btn-letter">析</span>
                    </div>
                    <div class="txt-2">
                      <span class="btn-letter">分</span>
                      <span class="btn-letter">析</span>
                      <span class="btn-letter">中</span>
                    </div>
                  </div>
                </button>
              </div>

              <button
                type="button"
                class="clear-icon-btn"
                data-agent-key="clear-button"
                :disabled="analyzing"
                @click="handleClear"
                aria-label="清除"
                title="清除"
              >
                <el-icon><Delete /></el-icon>
              </button>
            </div>

            <!-- 楠ㄩ鍏抽敭鐐瑰彲瑙嗗寲 -->
            <div v-if="result" class="skeleton-section">
              <div class="skeleton-toolbar">
                <div class="section-label">骨骼关键点可视化</div>
                <label class="switch">
                  <input v-model="showSkeletonLabels" type="checkbox" class="checkbox">
                  <div class="slider"></div>
                </label>
              </div>
              <SkeletonCanvas
                :image-url="previewUrl"
                :keypoints="result.keypoints || []"
                :width="520"
                :height="420"
                :show-labels="showSkeletonLabels"
              />
            </div>

            <!-- 鍏抽敭甯?strip -->
            <KeyFrameStrip v-if="analyzeMode === 'video' && videoFrames.length"
              :frames="videoFrames"
              :selected-index="selectedFrameIdx"
              :show-labels="showSkeletonLabels"
              @select="handleFrameSelect" />

          </div>

          <!-- 鍙充晶锛氬垎鏋愮粨鏋?-->
          <div class="right-panel" data-agent-key="result-panel">
            <div v-if="result" class="result-area" :class="{ 'result-area--video': isVideoMode }" data-agent-key="result-area">
              <div class="action-type-bar">
                <el-tag :type="actionTagType" effect="dark" size="large" round>
                  {{ currentActionLabel }}
                </el-tag>
                <span class="confidence-text">{{ scoreSummaryText }}</span>
              </div>
              <div class="score-card-slot">
                <ActionScore :score="displayScore" :title="scoreCardTitle" :action-type="currentActionType"
                  :action-label="currentActionLabel" :cost-ms="currentCostMs" />
              </div>
              <div v-if="displayActionSteps.length" class="steps-section">
                <h4 class="steps-title">动作拆解</h4>
                <el-steps direction="vertical" :active="displayActionSteps.length" finish-status="success">
                  <el-step v-for="(step, idx) in displayActionSteps" :key="idx" :title="step" />
                </el-steps>
              </div>
              <div
                v-if="isVideoMode && (videoActionCandidates.length || videoJointEvidence)"
                class="video-judge-slot"
              >
                <JointActionPanel
                  :candidates="videoActionCandidates"
                  :evidence="videoJointEvidence"
                  :action-type="currentActionType"
                />
              </div>
            </div>
            <el-empty v-else :description="isVideoMode ? '上传视频后点击分析，即可查看结果' : '上传图片后点击分析，即可查看结果'" />
          </div>
        </div>
      </el-card>

      <!-- 基础 / 增强分析共用的辅助诊断 -->
      <el-row v-if="result && !isVideoMode" :gutter="24" class="enhance-row enhance-row--balanced enhance-row--medium">
        <el-col :span="14">
          <RadarCompare :keypoints="result.keypoints || []" :action-type="currentActionType" :action-score="displayScore" />
        </el-col>
        <el-col :span="10">
          <TrainingAdvice :action-type="currentActionType" :action-score="displayScore"
            :action-label="currentActionLabel || '投篮'" :llm-suggestion="currentLlmAdvice"
            :llm-model="currentLlmModel" :llm-loading="llmLoading" />
        </el-col>
      </el-row>

      <!-- 增强分析：单帧精检 -->
      <el-row v-if="isEnhancedMode && result" :gutter="24" class="enhance-row enhance-row--diagnosis">
        <el-col :span="enhancedInsightSpan">
          <StaticInsightPanel
            class="advanced-static-insight"
            :keypoints="enhancedKeypoints"
            :action-type="currentActionType"
            :posture-metrics="enhancedPostureMetrics"
          />
        </el-col>
        <el-col v-if="enhancedPostureMetrics" :span="12">
          <PostureMetrics :posture-metrics="enhancedPostureMetrics" />
        </el-col>
      </el-row>

      <el-row v-if="isEnhancedMode && result && enhancedCorrection" :gutter="24" class="enhance-row enhance-row--full">
        <el-col :span="24">
          <ShootingCorrection :shooting-correction="enhancedCorrection" />
        </el-col>
      </el-row>

      <el-row v-if="isEnhancedMode && enhancedBiomechanics" :gutter="24" class="enhance-row enhance-row--full">
        <el-col :span="24">
          <BiomechanicsPanel :biomechanics="enhancedBiomechanics" title="单帧 3D / 生物力学结果" />
        </el-col>
      </el-row>

      <!-- 视频分析：全过程专家分析 -->
      <el-row v-if="isVideoMode && hasVideoDynamicPanels" :gutter="24" class="enhance-row enhance-row--balanced enhance-row--video-dynamic">
        <el-col v-if="videoSafetyDiagnoses.length" :span="videoDynamicSpan">
          <SafetyPanel class="advanced-safety-panel" :diagnoses="videoSafetyDiagnoses" />
        </el-col>
        <el-col v-if="videoStageAnalyses.length" :span="videoDynamicSpan">
          <StageTimeline class="advanced-stage-timeline" :stages="videoStageAnalyses" :current-stage="0" />
        </el-col>
      </el-row>

      <el-row v-if="isVideoMode && hasVideoEvidencePanels" :gutter="24" class="enhance-row enhance-row--balanced enhance-row--video-evidence">
        <el-col v-if="videoPostureMetrics" :span="videoEvidenceSpan" class="video-posture-slot">
          <PostureMetrics :posture-metrics="videoPostureMetrics" />
        </el-col>
        <el-col v-if="videoSpeedHeatmap" :span="videoEvidenceSpan" class="video-motion-slot">
          <SpeedHeatmap
            :speed-heatmap="videoSpeedHeatmap"
            :frames="videoFrames"
            :current-frame-index="currentVideoFrameIndex"
            @select-frame="handleTimelineFrameSelect"
          />
        </el-col>
      </el-row>

      <el-row v-if="isVideoMode && videoCorrection" :gutter="24" class="enhance-row enhance-row--full">
        <el-col :span="24">
          <ShootingCorrection :shooting-correction="videoCorrection" />
        </el-col>
      </el-row>

      <el-row v-if="isVideoMode && videoBiomechanics" :gutter="24" class="enhance-row enhance-row--full">
        <el-col :span="24">
          <BiomechanicsPanel :biomechanics="videoBiomechanics" title="序列 3D / 生物力学结果" />
        </el-col>
      </el-row>

      <!-- 鍘嗗彶璁板綍 -->
      <el-card shadow="never" class="history-card" data-agent-key="history-card">
        <template #header>
          <div class="history-header">
            <div class="history-header__title">
              <span class="history-header__icon">
                <el-icon><Clock /></el-icon>
              </span>
              <span class="history-header__label">分析历史</span>
            </div>
            <div class="history-header__actions">
              <div class="refresh-wrap" @click="loadHistory" role="button" aria-label="Refresh">
                <button type="button" class="icon-btn" data-social="refresh" aria-label="Refresh">
                  <span class="filled"></span>
                  <el-icon><Refresh /></el-icon>
                </button>
              </div>
            </div>
          </div>
        </template>
        <el-table v-loading="histLoading" :data="historyList" size="small" class="history-table">
          <el-table-column label="ID" prop="taskId" width="50" />
          <el-table-column label="动作类型" width="90">
            <template #default="scope"><el-tag size="small" type="primary">{{ scope.row.actionType || '-' }}</el-tag></template>
          </el-table-column>
          <el-table-column label="评分" prop="actionScore" width="60">
            <template #default="scope">{{ scope.row.actionScore != null ? scope.row.actionScore.toFixed(1) : '-' }}</template>
          </el-table-column>
          <el-table-column label="状态" width="70">
            <template #default="scope">
              <el-tag :type="scope.row.status === '1' ? 'success' : scope.row.status === '2' ? 'danger' : 'warning'" size="small">
                {{ { '0': '处理中', '1': '成功', '2': '失败' }[scope.row.status] || '未知' }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="耗时" width="70">
            <template #default="scope">{{ scope.row.costMs ? scope.row.costMs + 'ms' : '-' }}</template>
          </el-table-column>
          <el-table-column label="创建时间" prop="createTime" width="140" />
          <el-table-column label="操作" width="80" fixed="right" align="center">
            <template #default="scope">
              <ul class="action-orbs" @click.stop>
                <li class="icon-content">
                  <button type="button" class="icon-btn" data-social="clean" aria-label="Delete" @click.stop="handleDelete(scope.row)">
                    <span class="filled"></span>
                    <el-icon><Delete /></el-icon>
                  </button>
                  <div class="tooltip">删除</div>
                </li>
              </ul>
            </template>
          </el-table-column>
        </el-table>
        <pagination v-show="histTotal > 0" :total="histTotal" v-model:page="histParams.pageNum" v-model:limit="histParams.pageSize" @pagination="loadHistory" />
      </el-card>
    </div>
  </div>
</template>

<script setup name="PoseAnalyze">
import AnalysisWorkflowIntro from '@/workspace/analysis/AnalysisWorkflowIntro.vue'
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { UploadFilled, Clock, Refresh, Delete } from '@element-plus/icons-vue'
import { createRecoverableAsyncComponent } from '@/utils/async/createRecoverableAsyncComponent'
import SkeletonCanvas from '@/views/ai-pose/components/SkeletonCanvas.vue'
import TrainingAdvice from '@/views/ai-pose/components/analyze/shared/TrainingAdvice.vue'
import SafetyPanel from '@/views/ai-pose/components/analyze/video/SafetyPanel.vue'
import StageTimeline from '@/views/ai-pose/components/analyze/video/StageTimeline.vue'
import KeyFrameStrip from '@/views/ai-pose/components/analyze/video/KeyFrameStrip.vue'
import JointActionPanel from '@/views/ai-pose/components/analyze/video/JointActionPanel.vue'
import PostureMetrics from '@/views/ai-pose/components/analyze/shared/PostureMetrics.vue'
import SpeedHeatmap from '@/views/ai-pose/components/analyze/video/SpeedHeatmap.vue'
import ShootingCorrection from '@/views/ai-pose/components/analyze/biomechanics/ShootingCorrection.vue'
import BiomechanicsPanel from '@/views/ai-pose/components/analyze/biomechanics/BiomechanicsPanel.vue'
import StaticInsightPanel from '@/views/ai-pose/components/analyze/shared/StaticInsightPanel.vue'
import { usePoseAnalyze } from '@/views/ai-pose/composables/usePoseAnalyze'
import {
  buildVideoCorrectionFallback,
  buildVideoPostureMetricsFallback,
  buildVideoSpeedHeatmapFallback
} from '@/views/ai-pose/composables/videoInsightFallback'
import {
  normalizeBiomechanicsPayload,
  buildSingleFrameBiomechanicsPayload,
  buildSequenceBiomechanicsPayload
} from '@/views/ai-pose/composables/poseResultNormalizer'
import { createPoseAnalyzePageContext } from '@/components/ai-agent/page-contexts/poseAnalyzePageContext'
import { registerAgentPageContext, unregisterAgentPageContext } from '@/components/ai-agent/support/agentPageContextRegistry'

const ActionScore = createRecoverableAsyncComponent(
  () => import('@/views/ai-pose/components/ActionScore.vue'),
  { errorMessage: '评分图表加载失败，请刷新页面后重试。' }
)

const RadarCompare = createRecoverableAsyncComponent(
  () => import('@/views/ai-pose/components/analyze/shared/RadarCompare.vue'),
  { errorMessage: '姿态雷达图加载失败，请刷新页面后重试。' }
)

const pageRootRef = ref(null)
const uploadRef = ref(null)
const videoUploadRef = ref(null)
const showSkeletonLabels = ref(true)

const {
  analyzing, llmLoading, selectedFile, selectedVideo,
  previewUrl, videoPreviewUrl, result, enhancedResult,
  fileList, videoFileList, analyzeMode,
  videoFrames, selectedFrameIdx,
  histLoading, histTotal, historyList, histParams,
  actionTagType,
  handleFileChange, handleExceed, handleClear,
  handleVideoChange, handleFrameSelect, handleAnalyze,
  loadHistory, handleDelete
} = usePoseAnalyze()

const isEnhancedMode = computed(() => analyzeMode.value === 'enhanced')
const isVideoMode = computed(() => analyzeMode.value === 'video')

const enhancedPostureMetrics = computed(() => enhancedResult.value?.postureMetrics || enhancedResult.value?.posture_metrics || null)
const enhancedCorrection = computed(() => enhancedResult.value?.shootingCorrection || enhancedResult.value?.shooting_correction || null)
const enhancedKeypoints = computed(() => enhancedResult.value?.keypoints || result.value?.keypoints || [])
const enhancedBiomechanics = computed(() => (
  normalizeBiomechanicsPayload(enhancedResult.value?.biomechanics) ||
  buildSingleFrameBiomechanicsPayload(
    enhancedResult.value?.keypoints3d ||
    enhancedResult.value?.keypoints_3d ||
    result.value?.keypoints3d ||
    result.value?.keypoints_3d ||
    []
  )
))
const currentActionType = computed(() => result.value?.actionType || result.value?.action_type || 'shoot')
const currentActionLabel = computed(() => result.value?.actionLabel || result.value?.action_label || result.value?.actionType || result.value?.action_type || '--')
const currentActionScore = computed(() => Number(result.value?.actionScore ?? result.value?.action_score ?? result.value?.finalScore ?? result.value?.final_score ?? 0))
const currentFinalScore = computed(() => Number(result.value?.finalScore ?? result.value?.final_score ?? currentActionScore.value ?? 0))
const currentCostMs = computed(() => Number(result.value?.costMs ?? result.value?.cost_ms ?? 0))
const currentLlmAdvice = computed(() => result.value?.llmAdvice || result.value?.llm_advice || '')
const currentLlmModel = computed(() => result.value?.llmModel || result.value?.llm_model || '')
const displayScore = computed(() => ((isEnhancedMode.value || isVideoMode.value) ? currentFinalScore.value : currentActionScore.value))
const scoreCardTitle = computed(() => ((isEnhancedMode.value || isVideoMode.value) ? '综合评分' : '动作评分'))
const scoreSummaryText = computed(() => (
  (isEnhancedMode.value || isVideoMode.value)
    ? `综合评分 ${displayScore.value.toFixed(1)}`
    : `置信度 ${currentActionScore.value.toFixed(1)}%`
))

const videoSafetyDiagnoses = computed(() => {
  const list = result.value?.safetyDiagnoses || result.value?.safety_diagnoses || []
  return Array.isArray(list) ? list : []
})

const videoStageAnalyses = computed(() => {
  const list = result.value?.stageAnalyses || result.value?.stage_analyses || []
  return Array.isArray(list) ? list : []
})

const videoPostureMetrics = computed(() => (
  result.value?.postureMetrics ||
  result.value?.posture_metrics ||
  buildVideoPostureMetricsFallback(result.value?.keypoints || [], currentActionType.value)
))
const videoActionCandidates = computed(() => {
  const list = result.value?.actionCandidates || result.value?.action_candidates || []
  return Array.isArray(list) ? list : []
})
const videoJointEvidence = computed(() => (
  result.value?.jointEvidence ||
  result.value?.joint_evidence ||
  null
))
const videoCorrection = computed(() => (
  result.value?.shootingCorrection ||
  result.value?.shooting_correction ||
  buildVideoCorrectionFallback(result.value?.keypoints || [], currentActionType.value)
))
const videoSpeedHeatmap = computed(() => (
  result.value?.speedHeatmap ||
  result.value?.speed_heatmap ||
  buildVideoSpeedHeatmapFallback(videoFrames.value)
))
const videoBiomechanics = computed(() => (
  normalizeBiomechanicsPayload(result.value?.biomechanics) ||
  buildSequenceBiomechanicsPayload(videoFrames.value, selectedFrameIdx.value)
))
const currentVideoFrameIndex = computed(() => {
  const currentFrame = videoFrames.value[selectedFrameIdx.value]
  return Number.isFinite(Number(currentFrame?.frameIndex)) ? Number(currentFrame.frameIndex) : -1
})

const hasVideoDynamicPanels = computed(() => videoSafetyDiagnoses.value.length > 0 || videoStageAnalyses.value.length > 0)
const hasVideoEvidencePanels = computed(() => Boolean(videoPostureMetrics.value || videoSpeedHeatmap.value))

const enhancedInsightSpan = computed(() => enhancedPostureMetrics.value ? 12 : 24)
const videoDynamicSpan = computed(() => (videoSafetyDiagnoses.value.length > 0 && videoStageAnalyses.value.length > 0 ? 12 : 24))
const videoEvidenceSpan = computed(() => (videoPostureMetrics.value && videoSpeedHeatmap.value ? 12 : 24))

const displayActionSteps = computed(() => {
  const directSteps = result.value?.actionSteps || result.value?.action_steps
  if (Array.isArray(directSteps) && directSteps.length) {
    return directSteps
  }

  if (isVideoMode.value) {
    const resultStageAnalyses = result.value?.stageAnalyses || result.value?.stage_analyses
    if (Array.isArray(resultStageAnalyses) && resultStageAnalyses.length) {
      return resultStageAnalyses.map((stage, idx) => {
        if (typeof stage === 'string') return stage
        return stage?.stageName || stage?.stage_name || stage?.stage || stage?.name || `阶段 ${idx + 1}`
      })
    }

    // 视频分析兜底：若未返回阶段拆解，则用关键帧生成步骤列表
    if (Array.isArray(videoFrames.value) && videoFrames.value.length) {
      return videoFrames.value.slice(0, 8).map((frame, idx) => {
        const frameNo = Number(frame?.frameIndex)
        if (Number.isFinite(frameNo)) {
          return `关键帧 ${frameNo}`
        }
        return `关键帧 ${idx + 1}`
      })
    }
  }

  return []
})

function handleTimelineFrameSelect(frameIndex) {
  if (!Array.isArray(videoFrames.value) || !videoFrames.value.length) {
    return
  }
  const target = Number(frameIndex)
  if (!Number.isFinite(target)) {
    return
  }
  let nearestIndex = 0
  let nearestDistance = Number.POSITIVE_INFINITY
  videoFrames.value.forEach((frame, index) => {
    const current = Number(frame?.frameIndex)
    if (!Number.isFinite(current)) {
      return
    }
    const distance = Math.abs(current - target)
    if (distance < nearestDistance) {
      nearestDistance = distance
      nearestIndex = index
    }
  })
  handleFrameSelect(nearestIndex)
}

/* ---- Agent 接线 ---- */
const poseAnalyzeContext = createPoseAnalyzePageContext({
  rootRef: pageRootRef,
  analyzeMode,
  analyzing,
  selectedFile,
  selectedVideo,
  fileList,
  videoFileList,
  previewUrl,
  videoPreviewUrl,
  result,
  enhancedResult,
  videoFrames,
  selectedFrameIdx,
  handleAnalyze,
  handleClear
})

onMounted(() => {
  registerAgentPageContext('pose-analyze', poseAnalyzeContext)
})

onUnmounted(() => {
  unregisterAgentPageContext('pose-analyze')
})
</script>

<style scoped lang="scss">
@use '../../pose-analyze.scss';
</style>

<style lang="scss">
@use '../../pose-analyze-theme-fix.scss';
</style>

<style src="../../pose-analyze-video-panels.scss" lang="scss"></style>
