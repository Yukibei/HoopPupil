<template>
  <div class="feature-page shooting-lab-page analysis-theme-page">
    <div class="feature-page-header">
      <h1 class="page-title">DTW 投篮实验室</h1>
      <p class="page-subtitle">上传一段投篮视频，在同一页完成 DTW 对标、动力学曲线和投篮画像联动分析。</p>
    </div>

    <AnalysisWorkflowIntro page="dtw" />

    <el-card shadow="never" class="shooting-lab-card">
      <div v-if="analyzing" class="shooting-progress">
        <div class="shooting-progress__copy">
          <span class="shooting-progress__eyebrow">实验处理中</span>
          <strong>{{ analysisStageLabel }}</strong>
        </div>
        <el-progress :percentage="analysisProgress" :stroke-width="10" :show-text="false" />
        <div class="shooting-progress__meta">
          <span>{{ analysisProgress }}%</span>
          <span>将依次生成 DTW 对标、动力学曲线与投篮画像</span>
        </div>
      </div>

      <div class="lab-grid">
        <section class="lab-input">
          <div class="lab-panel-title">
            <el-icon><UploadFilled /></el-icon>
            <span>实验输入</span>
          </div>

          <el-upload
            ref="uploadRef"
            class="pose-upload pose-upload-custom lab-upload"
            drag
            :auto-upload="false"
            accept=".mp4,.avi,.mov"
            :limit="1"
            :on-change="handleVideoChange"
            :on-exceed="handleExceed"
            :file-list="fileList"
          >
            <div class="lab-upload-stack">
              <ShootingLabUploadArt class="lab-upload-art" />
              <div class="lab-upload-copy">
                <strong>{{ fileList.length ? '已选择投篮视频' : '拖拽或点击上传投篮视频' }}</strong>
                <span>建议 2-8 秒，单人动作完整，画面稳定，方便生成更可靠的对标结果。</span>
              </div>
            </div>
          </el-upload>

          <div v-if="fileList.length" class="selected-video-bar">
            <span class="selected-video-bar__label">当前素材</span>
            <strong>{{ fileList[0].name }}</strong>
          </div>

          <div class="lab-template-row">
            <el-select popper-class="analysis-select-popper" v-model="templateName" class="template-select" placeholder="选择标准模板">
              <el-option v-for="item in templateOptions" :key="item.value" :label="item.label" :value="item.value" />
            </el-select>
            <el-button class="clear-action" circle :disabled="analyzing" title="清空素材与结果" aria-label="清空素材与结果" @click="handleClear">
              <el-icon><Delete /></el-icon>
            </el-button>
          </div>

          <div class="lab-actions">
            <el-button
              type="primary"
              round
              class="run-action"
              :loading="analyzing"
              :disabled="!selectedVideo"
              @click="handleAnalyze"
            >
              开始实验
            </el-button>
          </div>

          <div class="lab-preview-shell" :class="{ 'has-preview': previewUrl, 'is-empty': !previewUrl }">
            <div v-if="previewUrl" class="lab-preview-media">
              <video :src="previewUrl" controls class="lab-preview"></video>
            </div>
            <ShootingLabPreviewEmpty v-else />
          </div>
        </section>

        <section class="lab-output">
          <article class="result-card result-card--hero">
            <div class="lab-panel-title">
              <el-icon><VideoPlay /></el-icon>
              <span>DTW 对标</span>
            </div>
            <div class="result-card__body">
              <template v-if="shootingResult">
                <div class="score-hero">
                  <strong>{{ shootingResult.overall_similarity?.toFixed?.(1) ?? shootingResult.overall_similarity }}</strong>
                  <span>{{ currentTemplateLabel }}</span>
                </div>

                <div class="dtw-table">
                  <div class="dtw-table__head">
                    <span>关节维度</span>
                    <span>相似度</span>
                    <span>偏差</span>
                  </div>
                  <div v-for="row in dtwTableRows" :key="row.name" class="dtw-table__row" :class="row.tone">
                    <div class="dtw-table__joint">
                      <strong>{{ row.label }}</strong>
                      <span>{{ row.status }}</span>
                    </div>
                    <div class="dtw-table__score">
                      <el-progress :percentage="row.percentage" :show-text="false" :stroke-width="9" />
                      <strong>{{ row.scoreText }}</strong>
                    </div>
                    <span class="dtw-table__deviation">{{ row.deviationText }}</span>
                  </div>
                </div>

                <ul class="feedback-list">
                  <li v-for="(item, index) in shootingResult.feedback || []" :key="index">{{ item }}</li>
                </ul>
              </template>
              <el-empty v-else description="上传视频后开始实验" />
            </div>
          </article>

          <div class="result-row">
            <article class="result-card">
              <div class="lab-panel-title">
                <el-icon><TrendCharts /></el-icon>
                <span>动力学曲线</span>
              </div>
              <div class="result-card__body">
                <template v-if="curveSeries.length">
                  <div class="lab-curve-wrap">
                    <svg viewBox="0 0 380 180" class="lab-curve">
                      <path
                        v-for="series in curveSeries"
                        :key="series.name"
                        :d="series.path"
                        :stroke="series.color"
                        fill="none"
                        stroke-width="3"
                        stroke-linecap="round"
                      />
                    </svg>
                  </div>
                  <div class="curve-legend">
                    <span v-for="series in curveSeries" :key="series.name" class="legend-item">
                      <i class="legend-dot" :style="{ backgroundColor: series.color }"></i>
                      {{ series.label }}
                    </span>
                  </div>
                  <div class="curve-meta">
                    <span>峰值速度 {{ formatMetric(dynamicsResult?.velocity?.peak_velocity_value) }}</span>
                    <span>峰值加速度 {{ formatMetric(dynamicsResult?.velocity?.peak_acceleration_value) }}</span>
                  </div>
                </template>
                <el-empty v-else description="等待动力学结果" />
              </div>
            </article>

            <article class="result-card">
              <div class="lab-panel-title">
                <el-icon><DataAnalysis /></el-icon>
                <span>投篮画像</span>
              </div>
              <div class="result-card__body">
                <template v-if="profileResult">
                  <div class="profile-grid">
                    <div class="profile-item"><span>平均相似度</span><strong>{{ profileResult.avg_similarity || '--' }}</strong></div>
                    <div class="profile-item"><span>一致性</span><strong>{{ profileResult.consistency_score || '--' }}</strong></div>
                    <div class="profile-item"><span>最强关节</span><strong>{{ profileResult.strongest_joint || '--' }}</strong></div>
                    <div class="profile-item"><span>待优化关节</span><strong>{{ profileResult.weakest_joint || '--' }}</strong></div>
                  </div>
                  <ul class="feedback-list">
                    <li v-for="(item, index) in profileResult.suggestions || []" :key="index">{{ item }}</li>
                  </ul>
                </template>
                <el-empty v-else description="等待画像结果" />
              </div>
            </article>
          </div>
        </section>
      </div>
    </el-card>
  </div>
</template>

<script setup name="PoseShootingLab">
import AnalysisWorkflowIntro from '@/workspace/analysis/AnalysisWorkflowIntro.vue'
import { computed, getCurrentInstance, ref } from 'vue'
import { DataAnalysis, Delete, TrendCharts, UploadFilled, VideoPlay } from '@element-plus/icons-vue'
import { analyzeDynamics, analyzeShooting, buildShootingProfile } from '@/api/pose'
import ShootingLabPreviewEmpty from './ShootingLabPreviewEmpty.vue'
import ShootingLabUploadArt from './ShootingLabUploadArt.vue'
import {
  buildCurvePath,
  buildDtwTableRows,
  formatMetric,
  normalizeDynamicsResult,
  normalizeShootingAnalyzeResult,
  normalizeShootingProfileResult,
  shootingTemplateOptions
} from './shootingLabSupport'

const { proxy } = getCurrentInstance()
const uploadRef = ref(null)
const selectedVideo = ref(null)
const previewUrl = ref('')
const fileList = ref([])
const analyzing = ref(false)
const templateName = ref('standard_jump_shot')
const shootingResult = ref(null)
const dynamicsResult = ref(null)
const profileResult = ref(null)
const analysisProgress = ref(0)
const analysisStageLabel = ref('等待开始')
const templateOptions = shootingTemplateOptions
const currentTemplateLabel = computed(() => templateOptions.find((item) => item.value === templateName.value)?.label || '标准模板')
const dtwTableRows = computed(() => buildDtwTableRows(shootingResult.value))
const curveSeries = computed(() => {
  const jointAngles = dynamicsResult.value?.dynamics?.joint_angles || {}
  const sampleSize = Math.max(1, dynamicsResult.value?.dynamics?.timestamps?.length || 0)
  const colors = ['#14b8a6', '#2563eb', '#f97316']
  return Object.entries(jointAngles).slice(0, 3).map(([name, values], index) => ({ name, label: name.replaceAll('_', ' '), color: colors[index % colors.length], path: buildCurvePath(values, sampleSize) }))
})

function resetResults() {
  shootingResult.value = null
  dynamicsResult.value = null
  profileResult.value = null
}

function revokePreviewUrl() {
  if (previewUrl.value) URL.revokeObjectURL(previewUrl.value)
}

function handleVideoChange(file) {
  revokePreviewUrl()
  fileList.value = [file]
  selectedVideo.value = file.raw
  previewUrl.value = URL.createObjectURL(file.raw)
  resetResults()
  analysisProgress.value = 0
  analysisStageLabel.value = '等待开始'
}

function handleExceed() {
  proxy?.$modal?.msgWarning?.('每次只能上传一个视频')
}

function handleClear() {
  revokePreviewUrl()
  selectedVideo.value = null
  previewUrl.value = ''
  fileList.value = []
  resetResults()
  analysisProgress.value = 0
  analysisStageLabel.value = '等待开始'
  uploadRef.value?.clearFiles?.()
}

function buildVideoFormData() {
  const formData = new FormData()
  formData.append('video', selectedVideo.value)
  return formData
}

async function handleAnalyze() {
  if (!selectedVideo.value) return
  analyzing.value = true
  resetResults()
  analysisProgress.value = 14
  analysisStageLabel.value = '正在上传实验视频'
  try {
    const [dtwRes, dynamicsRes] = await Promise.all([analyzeShooting(buildVideoFormData(), templateName.value), analyzeDynamics(buildVideoFormData())])
    const shootingData = normalizeShootingAnalyzeResult(dtwRes.data, templateName.value)
    analysisProgress.value = 68
    analysisStageLabel.value = '正在整理 DTW 对标与动力学曲线'
    shootingResult.value = shootingData
    dynamicsResult.value = normalizeDynamicsResult(dynamicsRes.data)
    analysisProgress.value = 86
    analysisStageLabel.value = '正在生成投篮画像'
    const profileRes = await buildShootingProfile({ records: [{ template_name: shootingData.template_name, overall_similarity: shootingData.overall_similarity, joint_similarities: shootingData.joint_similarities, joint_deviations: shootingData.joint_deviations, key_frames_user: shootingData.key_frames, feedback: shootingData.feedback }] })
    profileResult.value = normalizeShootingProfileResult(profileRes.data)
    analysisProgress.value = 100
    analysisStageLabel.value = '结果已生成'
  } catch (error) {
    analysisProgress.value = 0
    analysisStageLabel.value = '实验失败'
    const backendMsg = error?.response?.data?.msg || error?.response?.data?.message
    proxy?.$modal?.msgError?.(backendMsg || '投篮实验失败')
  } finally {
    analyzing.value = false
  }
}
</script>

<style scoped lang="scss">
@use './shooting-lab.scss';
</style>
