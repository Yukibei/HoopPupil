<template>
  <div ref="pageRootRef" class="verify-wrap" data-agent-key="shoe-verify-root">
    <div class="verify-layout">
      <section class="verify-main">
        <h4 class="verify-title">
          <el-icon><CircleCheck /></el-icon>
          AI 球鞋鉴定
        </h4>
        <p class="verify-subtitle">上传清晰鞋面与鞋底图片，可获得材质、缝线、Logo 等维度的综合判定。</p>

        <!-- 上传区域 -->
        <div class="verify-upload-row" data-agent-key="upload-area">
          <el-upload
            class="verify-upload"
            drag
            multiple
            :auto-upload="false"
            :show-file-list="false"
            accept=".jpg,.jpeg,.png"
            :limit="9"
            :on-change="handleFile"
            :on-exceed="() => {}"
            :file-list="fileList"
          >
            <div class="upload-shell">
              <div class="upload-header">
                <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                  <path d="M7 10V9C7 6.23858 9.23858 4 12 4C14.7614 4 17 6.23858 17 9V10C19.2091 10 21 11.7909 21 14C21 15.4806 20.1956 16.8084 19 17.5M7 10C4.79086 10 3 11.7909 3 14C3 15.4806 3.8044 16.8084 5 17.5M7 10C7.43285 10 7.84965 10.0688 8.24006 10.1959M12 12V21M12 12L15 15M12 12L9 15" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
                </svg>
                <p>Browse File to upload!</p>
              </div>

              <div class="upload-footer">
                <svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                  <path d="M15.331 6H8.5v20h15V14.154h-8.169z"></path>
                  <path d="M18.153 6h-.009v5.342H23.5v-.002z"></path>
                </svg>
                <p>{{ uploadSummary }}</p>
                <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                  <path d="M5.16565 10.1534C5.07629 8.99181 5.99473 8 7.15975 8H16.8402C18.0053 8 18.9237 8.9918 18.8344 10.1534L18.142 19.1534C18.0619 20.1954 17.193 21 16.1479 21H7.85206C6.80699 21 5.93811 20.1954 5.85795 19.1534L5.16565 10.1534Z" stroke="currentColor" stroke-width="2"></path>
                  <path d="M19.5 5H4.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"></path>
                  <path d="M10 3C10 2.44772 10.4477 2 11 2H13C13.5523 2 14 2.44772 14 3V5H10V3Z" stroke="currentColor" stroke-width="2"></path>
                </svg>
              </div>
            </div>
          </el-upload>

          <div class="preview-right" :class="{ empty: !previewUrls.length }" aria-label="uploaded-preview-right">
            <div
              v-if="previewUrls.length"
              class="stack-preview"
              @mouseenter="isStackPaused = true"
              @mouseleave="isStackPaused = false"
            >
              <div class="stack-container" @click="sendTopToBack">
                <div
                  v-for="(item, idx) in visibleStackCards"
                  :key="item.key"
                  class="stack-layer"
                  :style="stackLayerStyle(idx, visibleStackCards.length)"
                >
                  <div class="stack-card">
                    <div class="stack-image-frame">
                      <img :src="item.url" :alt="`已上传图片预览${item.sourceIndex + 1}`" class="stack-image" />
                    </div>
                  </div>
                </div>
              </div>
              <p v-if="previewUrls.length > 1" class="stack-hint" aria-label="stack-hint">
                <span
                  v-for="(char, idx) in stackHintChars"
                  :key="char + idx"
                  class="stack-hint-char"
                  :style="{ animationDelay: `${idx * 60}ms` }"
                >
                  {{ char }}
                </span>
                <span class="stack-hint-count">（{{ previewUrls.length }}）</span>
              </p>
            </div>
            <div v-else class="preview-empty-state">
              <div class="preview-empty-card" aria-hidden="true">
                <div class="preview-empty-orbit">
                  <svg
                    class="preview-empty-circle"
                    xmlns="http://www.w3.org/2000/svg"
                    xml:space="preserve"
                    version="1.1"
                    viewBox="0 0 335.76 195.21"
                  >
                    <path
                      class="fil-shoes1"
                      d="M332.99 147.72c-0.87,-8.61 -2.43,-5.69 -1.57,-16.93 0.7,-9.13 -0.29,-27.37 -1.46,-37.14 -0.23,-1.89 -0.43,-5.19 -1.06,-8.26l-3.31 -12.45c-0.54,-1.82 -0.16,-2.7 -0.7,-4.36 -1.5,-4.56 -2.81,-6.58 -3.32,-12.45 -0.27,-3.05 0.85,-4.81 -1.89,-7.13 -1.31,-1.11 -2.14,-1.33 -3.74,-1.23 -10.29,0.69 -19.1,-4.44 -28.23,-7.89l-5.37 -2.51c-7.84,-3.92 -16.02,-10.9 -23.59,-15.81 -5.06,-3.28 -2.36,-0.49 -4.87,-5.83 -2.48,-5.29 -11.1,-6.93 -16.27,-8.5 -2.53,-0.76 -1.72,-0.99 -3.98,-1.68 -1.14,-0.35 -3.14,-0.5 -3.63,-0.76 -2.09,-1.09 -7.48,-4.47 -9.41,-4.76 -3.83,-0.58 -7,6.85 -9.59,10.32 -1.8,2.42 -3.23,5.65 -3.64,8.83 -0.22,1.71 -1.74,3.48 -2.63,5.16 -8.27,-3.97 -8.47,-1.81 -9.27,0.86 -1.69,5.63 -4.59,10.52 -6.25,16.27 -3.05,10.56 -6.49,6.16 -11.04,12.04 -1.64,2.12 -0.97,2.39 -3.42,3.9 -5.38,3.33 -9.5,0.93 -16.05,7.03 -10.09,9.4 -3.03,2.62 -9.55,5.65 -1.43,0.66 -3.15,2.01 -4.26,3.06 -2.1,2.01 -1.92,2.22 -3.22,4.67 -11.67,0 -10.17,6.25 -14.88,7.64 -4.6,1.36 -6.75,1.85 -9.78,5.42 -1.14,1.35 -2.27,3.88 -3.22,4.66 -1.61,1.31 -2.53,0.56 -4.95,2.37 -3.18,2.38 -6.99,3.65 -9.48,5.71 -2.55,2.1 -1.2,1.6 -4.73,3.15 -5.39,2.38 -10.82,3.14 -15.13,7.39 -1.64,1.62 -16.4,4.41 -18.66,4.98 -11.91,3.03 -25.8,4.05 -37.36,8.24 -6.1,2.21 -4.85,-2.22 -11.16,4.05 -4.74,4.71 -3.68,10.8 -6.22,16.29 -1.07,2.31 -1.69,1.85 -2.68,5.2l-1.44 5.87c-0.73,4.22 -2.36,6.72 -1.86,12.16l1.02 4.62c1.95,5.05 7.38,8.45 12.31,10.21l13.44 4.02c5.09,1.37 11.26,1.47 16.51,2.63 5.72,1.26 34.16,1.33 39.85,0.87 2.59,-0.21 3.66,0.35 5.75,0.84 3.42,0.8 4.45,-0.44 7.03,-0.28 2.33,0.14 3.31,1.06 6.8,1.09 9.62,0.08 90.6,0.66 98.33,-0.28 4.23,-0.52 10.35,0.74 14.86,0.26 11.36,-1.21 24.28,-2.91 36.17,-1.87 7.05,0.61 29.63,1.01 33.07,-1.51 1.48,0.99 29.81,-0.46 33.72,-0.68 8.78,-0.5 17.29,-6.69 16.8,-15.89 -0.1,-9.37 -1.8,-17.8 -2.75,-27.26z"
                    ></path>
                  </svg>
                </div>

                <div class="preview-empty-content">
                  <div class="preview-empty-detail">
                    <div class="preview-empty-detail-text">上传后预览显示在这里</div>
                  </div>
                  <div class="preview-empty-product">
                    <div class="preview-empty-box">
                      <svg
                        class="preview-empty-shoe"
                        xmlns="http://www.w3.org/2000/svg"
                        xml:space="preserve"
                        version="1.1"
                        viewBox="0 0 116.83 182.61"
                      >
                        <path
                          class="fil-shoes2"
                          d="M99.33 20.55c-4.24,-1.91 -3.3,-0.4 -8.3,-3.82 -4.06,-2.78 -12.82,-7.22 -17.68,-9.3 -0.94,-0.4 -2.53,-1.19 -4.13,-1.73l-6.69 -1.8c-0.99,-0.23 -1.3,-0.65 -2.22,-0.84 -2.53,-0.53 -3.82,-0.46 -6.69,-1.8 -1.49,-0.7 -2.01,-1.69 -3.83,-1.04 -0.87,0.31 -1.19,0.64 -1.58,1.41 -2.44,4.98 -7.2,7.7 -11.26,11.02l-2.61 1.83c-3.93,2.6 -9.38,4.53 -13.7,6.73 -2.89,1.47 -0.86,0.97 -4.02,0.7 -3.13,-0.27 -6.21,3.31 -8.33,5.29 -1.04,0.97 -0.92,0.53 -1.85,1.4 -0.47,0.44 -1.08,1.33 -1.33,1.49 -1.07,0.68 -4.09,2.28 -4.75,3.1 -1.3,1.63 1.31,5.1 2.23,7.24 0.64,1.49 1.76,3.02 3.13,4.07 0.74,0.56 1.15,1.74 1.7,2.61 -4.07,2.78 -3.12,3.46 -2.09,4.55 2.17,2.3 3.66,4.97 5.89,7.28 4.1,4.26 1.12,4.68 2.64,8.38 0.55,1.33 0.85,1.09 0.9,2.64 0.11,3.4 -2.12,4.67 -1.04,9.36 1.66,7.23 0.4,2.11 0.06,5.96 -0.07,0.84 0.09,2.01 0.28,2.8 0.37,1.51 0.52,1.49 1.31,2.75 -3.14,5.43 0.18,6.41 -0.44,8.98 -0.6,2.51 -0.95,3.64 -0.11,6.01 0.32,0.9 1.2,2.1 1.3,2.75 0.18,1.1 -0.42,1.33 -0.22,2.94 0.25,2.12 -0.18,4.23 0.11,5.95 0.29,1.75 0.42,0.99 0.2,3.05 -0.34,3.15 -1.45,5.88 -0.63,9.03 0.31,1.2 -2.36,8.82 -2.7,10.03 -1.79,6.36 -5.05,13.1 -6.2,19.61 -0.61,3.43 -2.34,1.66 -1.11,6.28 0.92,3.47 4.04,4.61 5.91,7.28 0.79,1.12 0.41,1.28 1.7,2.65l2.35 2.25c1.77,1.48 2.49,2.9 5.16,4.13l2.42 0.76c2.87,0.45 5.92,-1.16 8.06,-2.98l5.48 -5.18c2.01,-2 3.71,-4.85 5.66,-6.98 2.12,-2.32 9.8,-15.54 11.11,-18.32 0.6,-1.26 1.15,-1.61 1.93,-2.45 1.29,-1.38 0.99,-2.19 1.76,-3.35 0.69,-1.05 1.38,-1.26 2.33,-2.87 2.62,-4.45 24.66,-42 26.3,-45.85 0.9,-2.11 3.13,-4.62 4.12,-6.85 2.49,-5.61 5.17,-12.08 8.85,-17.34 2.18,-3.12 8.43,-13.52 8.19,-15.8 0.86,-0.42 7.8,-14 8.75,-15.88 2.13,-4.22 1.53,-9.85 -2.88,-12.09 -4.39,-2.47 -8.77,-3.95 -13.43,-6.05z"
                        ></path>
                      </svg>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="comic-brutal-button-container">
          <button
            class="comic-brutal-button"
            data-agent-key="verify-btn"
            :disabled="!previewUrls.length || verifying"
            @click="startVerify"
          >
            <div class="button-inner">
              <span class="button-text">开始鉴定!</span>
              <div class="halftone-overlay"></div>
              <div class="ink-splatter"></div>
            </div>
            <div class="button-shadow"></div>
            <div class="button-frame"></div>
          </button>
        </div>

        <div v-if="verifying" class="verify-loading-wrap" aria-live="polite" aria-busy="true">
          <div class="spinner">
            <div></div>
            <div></div>
            <div></div>
            <div></div>
            <div></div>
            <div></div>
          </div>
          <div class="verify-loading-text">AI 正在鉴定中，请稍候...</div>
        </div>

        <el-alert
          v-if="verifyError"
          :title="verifyError"
          type="error"
          :closable="false"
          show-icon
          class="verify-error-alert"
        />

        <!-- 鉴定结果 -->
        <div v-if="verifyResult" class="result-section" data-agent-key="result-area">
          <div class="result-layout">
            <div class="result-left-column">
              <div v-if="verifying" class="scan-bar">
                <div class="scan-fill"></div>
              </div>

              <!-- 鉴定结论 -->
              <div class="verdict-card" :class="'verdict-' + verifyResult.verdict">
                <div class="verdict-icon">
                  <el-icon v-if="verifyResult.verdict === 'real'" :size="44"><CircleCheckFilled /></el-icon>
                  <el-icon v-else-if="verifyResult.verdict === 'suspect'" :size="44"><WarningFilled /></el-icon>
                  <el-icon v-else :size="44"><CircleCloseFilled /></el-icon>
                </div>
                <div class="verdict-text">{{ verdictLabel }}</div>
                <div class="verdict-conf">置信度 {{ verifyResult.confidence }}%</div>
              </div>

              <div class="result-grid">
                <div class="result-left-group">
                  <div class="result-main-panel">
                    <div class="result-panel-title">维度评分明细</div>
                    <div class="feature-list">
                      <div class="feature-head">
                        <span class="feat-index">#</span>
                        <span class="feat-name">特征</span>
                        <span class="feat-track-label">进度</span>
                        <span class="feat-score">分数</span>
                        <span class="feat-state">状态</span>
                      </div>
                      <div v-for="(feat, idx) in verifyResult.features" :key="idx" class="feature-item">
                        <span class="feat-index">{{ idx + 1 }}</span>
                        <span class="feat-name">{{ feat.name }}</span>
                        <div class="feat-track">
                          <div
                            class="feat-fill"
                            :style="{ width: feat.score + '%', background: featColor(feat.score) }"
                          ></div>
                        </div>
                        <span class="feat-score" :style="{ color: featColor(feat.score) }">{{ feat.score }}</span>
                        <el-tag :type="feat.score >= 80 ? 'success' : feat.score >= 50 ? 'warning' : 'danger'" size="small">
                          {{ feat.score >= 80 ? '通过' : feat.score >= 50 ? '存疑' : '异常' }}
                        </el-tag>
                      </div>
                    </div>
                  </div>

                  <div class="result-side-panel">
                    <div class="result-panel-title">风险摘要</div>
                    <div class="risk-stats">
                      <div class="risk-stat-item">
                        <span class="risk-label">平均分</span>
                        <strong>{{ avgFeatureScore }}</strong>
                      </div>
                      <div class="risk-stat-item">
                        <span class="risk-label">低分项</span>
                        <strong>{{ lowScoreCount }}</strong>
                      </div>
                      <div class="risk-stat-item">
                        <span class="risk-label">图片数</span>
                        <strong>{{ rawFiles.length }}</strong>
                      </div>
                    </div>

                    <div class="risk-list-title">重点复检</div>
                    <ul class="risk-list" v-if="riskFeatures.length">
                      <li v-for="item in riskFeatures" :key="item.name">
                        <span>{{ item.name }}</span>
                        <b :style="{ color: featColor(item.score) }">{{ item.score }}</b>
                      </li>
                    </ul>
                    <div v-else class="risk-empty">当前未发现明显低分项，整体表现较稳定。</div>

                    <div class="next-action">
                      <span>建议动作</span>
                      <strong>{{ nextAction }}</strong>
                    </div>
                  </div>
                </div>
              </div>

              <!-- 鉴定说明 -->
              <div class="remark-box">
                <el-icon class="remark-icon"><InfoFilled /></el-icon>
                <span class="remark-text">{{ verifyResult.remark }}</span>
              </div>
            </div>
            <div class="result-right-column">
              <div class="result-insight-panel">
              <div class="insight-card">
                <div class="insight-card-pattern-grid"></div>
                <div class="insight-card-overlay-dots"></div>

                <div class="insight-bold-pattern">
                  <svg viewBox="0 0 100 100" aria-hidden="true">
                    <path
                      stroke-dasharray="15 10"
                      stroke-width="10"
                      stroke="#000"
                      fill="none"
                      d="M0,0 L100,0 L100,100 L0,100 Z"
                    ></path>
                  </svg>
                </div>

                <div class="insight-title-area">
                  <span>球鞋鉴定简报</span>
                  <span class="insight-card-tag">{{ insightTag }}</span>
                </div>

                <div class="insight-body">
                  <div class="insight-description">
                    <div class="insight-model">品牌：{{ brandName }} | 款式：{{ shoeModelName }}</div>
                    <strong>{{ styleSummary }}</strong>
                    <span>{{ authenticitySummary }}</span>
                  </div>

                  <div v-if="matchedCatalogLabel" class="insight-candidates insight-candidates-strong">
                    当前比对基准：{{ matchedCatalogLabel }}
                  </div>
                  <div v-else-if="candidateStyleLabels.length" class="insight-candidates">
                    参考鞋库候选：{{ candidateStyleLabels.join(' / ') }}
                  </div>

                  <div class="insight-meta-grid">
                    <div class="insight-meta-item" v-for="item in insightMeta" :key="item.label">
                      <span>{{ item.label }}</span>
                      <strong>{{ item.value }}</strong>
                    </div>
                  </div>

                  <div class="insight-feature-grid">
                    <div class="insight-feature-item" v-for="item in insightFeatures" :key="item.label">
                      <div class="insight-feature-icon">{{ item.icon }}</div>
                      <span class="insight-feature-text">{{ item.label }}</span>
                    </div>
                  </div>

                  <div class="insight-actions">
                    <div class="insight-price">
                      <span class="insight-price-currency">款式识别</span>{{ styleConfidenceLabel }}
                      <span class="insight-price-period">基于鞋型与细节的匹配把握度</span>
                    </div>
                    <button class="insight-button" type="button">{{ actionTone }}</button>
                  </div>

                  <div class="insight-evidence-group" v-for="section in insightEvidenceSections" :key="section.title">
                    <div class="insight-evidence-title">{{ section.title }}</div>
                    <ul class="insight-evidence-list" v-if="section.items.length">
                      <li v-for="item in section.items" :key="item">{{ item }}</li>
                    </ul>
                    <div v-else class="insight-evidence-empty">{{ section.empty }}</div>
                  </div>

                  <div class="insight-history">{{ historySnippet }}</div>
                  <div class="insight-taste">{{ tastePraise }}</div>
                </div>

                <div class="insight-dots-pattern">
                  <svg viewBox="0 0 80 40" aria-hidden="true">
                    <circle fill="#000" r="3" cy="10" cx="10"></circle>
                    <circle fill="#000" r="3" cy="10" cx="30"></circle>
                    <circle fill="#000" r="3" cy="10" cx="50"></circle>
                    <circle fill="#000" r="3" cy="10" cx="70"></circle>
                    <circle fill="#000" r="3" cy="20" cx="20"></circle>
                    <circle fill="#000" r="3" cy="20" cx="40"></circle>
                    <circle fill="#000" r="3" cy="20" cx="60"></circle>
                    <circle fill="#000" r="3" cy="30" cx="10"></circle>
                    <circle fill="#000" r="3" cy="30" cx="30"></circle>
                    <circle fill="#000" r="3" cy="30" cx="50"></circle>
                    <circle fill="#000" r="3" cy="30" cx="70"></circle>
                  </svg>
                </div>

                <div class="insight-accent-shape"></div>
                <div class="insight-corner-slice"></div>

                <div class="insight-stamp">
                  <span class="insight-stamp-text">Approved</span>
                </div>
              </div>
            </div>
            </div>
          </div>
        </div>
      </section>

      <aside class="verify-side">
        <div class="side-card">
          <h5>鉴定流程</h5>
          <ol class="side-list ordered">
            <li>上传鞋面清晰图（建议正侧角度）</li>
            <li>上传鞋底与细节图（纹路、缝线、Logo）</li>
            <li>AI 多维检测并生成综合判定</li>
          </ol>
        </div>

        <div class="side-card">
          <h5>结果解读</h5>
          <ul class="side-list">
            <li><span class="dot ok"></span>通过：维度分数多数高于 80</li>
            <li><span class="dot warn"></span>存疑：存在 1-2 项中低分</li>
            <li><span class="dot danger"></span>异常：多个核心维度偏低</li>
          </ul>
        </div>

        <div class="side-card">
          <h5>拍摄建议</h5>
          <ul class="side-list">
            <li>避免逆光，保持鞋身完整入镜</li>
            <li>尽量使用原图，减少压缩与滤镜</li>
            <li>重点拍摄鞋标、鞋底纹路与车线</li>
          </ul>
        </div>
      </aside>
    </div>
  </div>
</template>

<script setup>
import { ElMessage } from '@/utils/element-message'
import { ref, computed, onBeforeUnmount } from 'vue'
import {
  CircleCheck, InfoFilled,
  CircleCheckFilled, WarningFilled, CircleCloseFilled
} from '@element-plus/icons-vue'
import { verifyShoe } from '@/api/market/shoe'
import { usePageAgent } from '@/components/ai-agent/manifest/usePageAgent.js'
import shoeVerifyManifest from '@/components/ai-agent/manifests/shoeVerifyManifest.js'

const fileList = ref([])
const previewUrls = ref([])
const previewOrder = ref([])
const rawFiles = ref([])
const isStackPaused = ref(false)
let stackAutoplayTimer = null
const verifying = ref(false)
const verifyResult = ref(null)
const verifyError = ref('')

const pageRootRef = ref(null)
usePageAgent(shoeVerifyManifest, {
  rootRef: pageRootRef,
  getResultSummary: () => {
    if (!verifyResult.value) return null
    return {
      verdict: verifyResult.value.verdict || verifyResult.value.conclusion || '',
      confidence: verifyResult.value.confidence || 0,
      riskSummary: verifyResult.value.riskSummary || '',
      brandName: verifyResult.value.brandName || '',
      verifying: verifying.value
    }
  },
  onUpload: (file, options = {}) => {
    // 多图: 优先用 files 数组，单图兜底，支持追加
    const newFiles = (options.files && options.files.length > 1) ? options.files : [file]
    // 追加到已有文件列表（支持多次上传累积）
    const existingNames = new Set(rawFiles.value.map(f => f.name))
    const deduped = newFiles.filter(f => !existingNames.has(f.name))
    rawFiles.value = [...rawFiles.value, ...deduped]
    // 重建预览
    previewUrls.value.forEach(url => { if (url?.startsWith('blob:')) URL.revokeObjectURL(url) })
    previewUrls.value = rawFiles.value.map((f) => URL.createObjectURL(f))
    previewOrder.value = rawFiles.value.map((_, i) => i)
  },
  onTriggerButton: (buttonKey) => {
    if (buttonKey === 'verify-btn' && rawFiles.value.length) {
      startVerify()
    }
  }
})

const verdictLabel = computed(() => {
  const m = { real: '鉴定为正品', suspect: '存疑，建议复检', fake: '疑似非正品' }
  return m[verifyResult.value?.verdict] || ''
})

const uploadSummary = computed(() => {
  const count = rawFiles.value.length
  if (!count) return 'Not selected file'
  if (count === 1) return rawFiles.value[0].name
  return `已选择 ${count} 张图片`
})

const stackHintChars = computed(() => '自动轮播中，悬停暂停，点击切换'.split(''))

const avgFeatureScore = computed(() => {
  const features = verifyResult.value?.features || []
  if (!features.length) return 0
  const total = features.reduce((sum, item) => sum + Number(item.score || 0), 0)
  return Math.round(total / features.length)
})

const lowScoreCount = computed(() => {
  const features = verifyResult.value?.features || []
  return features.filter((item) => Number(item.score) < 70).length
})

const riskFeatures = computed(() => {
  const features = (verifyResult.value?.features || []).map((item) => ({
    name: item.name,
    score: Number(item.score || 0)
  }))
  return features
    .filter((item) => item.score < 75)
    .sort((a, b) => a.score - b.score)
    .slice(0, 3)
})

const nextAction = computed(() => {
  const verdict = verifyResult.value?.verdict
  if (verdict === 'real') return '可直接进入成交流程'
  if (verdict === 'suspect') return '建议补充多角度细节图复检'
  if (verdict === 'fake') return '建议人工鉴定并核对购买渠道'
  return '等待鉴定结果'
})

const insightTag = computed(() => {
  const verdict = verifyResult.value?.verdict
  if (verdict === 'real') return '可信'
  if (verdict === 'suspect') return '复检'
  if (verdict === 'fake') return '谨慎'
  return '分析中'
})

const brandName = computed(() => {
  const data = verifyResult.value || {}
  return data.brand || data.series || '未识别品牌'
})

const referencePoints = computed(() => toTextList(verifyResult.value?.referencePoints))

const observedHighlights = computed(() => toTextList(verifyResult.value?.observedHighlights))

const professionalRiskPoints = computed(() => {
  const points = toTextList(verifyResult.value?.riskPoints)
  if (points.length) return points
  return riskFeatures.value.map((item) => `${item.name}：${item.score}分`)
})

const candidateStyleLabels = computed(() => {
  const list = verifyResult.value?.candidateStyles
  if (!Array.isArray(list)) return []
  return list
    .map((item) => String(item?.label || item?.styleName || '').trim())
    .filter(Boolean)
    .slice(0, 3)
})

const matchedCatalogLabel = computed(() => {
  const value = verifyResult.value?.matchedCatalog
  return value ? String(value).trim() : ''
})

const styleSummary = computed(() => {
  if (verifyResult.value?.styleSummary) return verifyResult.value.styleSummary
  const features = verifyResult.value?.features || []
  const top = [...features].sort((a, b) => Number(b.score || 0) - Number(a.score || 0))[0]
  if (!top) return '已完成多角度基础识别，但后端暂未返回更具体的鞋款识别说明。'
  return `当前图像里「${top.name}」维度最稳定，说明该部位更适合作为后续人工复核的重点参考。`
})

const authenticitySummary = computed(() => {
  if (verifyResult.value?.authenticitySummary) return verifyResult.value.authenticitySummary
  const verdict = verifyResult.value?.verdict
  const conf = verifyResult.value?.confidence ?? 0
  if (verdict === 'real') return `当前结果更倾向于正品，综合鉴定置信度 ${conf}%。`
  if (verdict === 'suspect') return `当前存在存疑点，建议补充更多角度细节后复检，当前置信度 ${conf}%。`
  if (verdict === 'fake') return `当前风险较高，建议暂停交易并转人工复核，当前置信度 ${conf}%。`
  return `正在汇总多维结果，当前综合置信度 ${conf}%。`
})

const styleConfidenceLabel = computed(() => {
  const value = verifyResult.value?.styleConfidence
  if (value === undefined || value === null || value === '') return '未返回'
  return `${value}%`
})

const historySnippet = computed(() => {
  if (referencePoints.value.length) {
    return `正品参考特征：${referencePoints.value.join('；')}`
  }
  return '当前结果主要基于鞋型轮廓、鞋底纹路、材质纹理和 Logo 比例等公开细节做交叉比对。'
})

const tastePraise = computed(() => {
  if (observedHighlights.value.length) {
    return `实拍命中点：${observedHighlights.value.join('；')}`
  }
  return '当前尚未提取到更细的命中细节描述，可继续补充鞋舌、后跟、鞋标和鞋垫等区域。'
})

const insightFeatures = computed(() => {
  const data = verifyResult.value || {}
  const items = []
  if (brandName.value && brandName.value !== '未识别品牌') {
    items.push({ icon: '牌', label: `品牌 ${brandName.value}` })
  }
  if (data.colorway) {
    items.push({ icon: '色', label: `配色 ${data.colorway}` })
  }
  if (data.styleCode) {
    items.push({ icon: '码', label: `货号 ${data.styleCode}` })
  }
  if (data.imageCount) {
    items.push({ icon: '图', label: `样本 ${data.imageCount} 张` })
  }
  if (!items.length) {
    items.push({ icon: 'AI', label: '等待后端返回鞋款识别详情' })
  }
  return items.slice(0, 4)
})

const insightMeta = computed(() => {
  const data = verifyResult.value || {}
  return [
    { label: '品牌', value: brandName.value },
    { label: '配色', value: data.colorway || '未返回' },
    { label: '货号', value: data.styleCode || '未返回' },
    { label: '图像数', value: data.imageCount ? `${data.imageCount} 张` : `${rawFiles.value.length} 张` }
  ]
})

const insightEvidenceSections = computed(() => {
  return [
    {
      title: '正品参考特征',
      items: referencePoints.value,
      empty: '后端暂未返回该鞋款的公开正品参考特征。'
    },
    {
      title: '实拍命中特征',
      items: observedHighlights.value,
      empty: '后端暂未返回图片里已命中的关键细节。'
    },
    {
      title: '风险与待补图点',
      items: professionalRiskPoints.value,
      empty: '当前未发现明显风险点。'
    }
  ]
})

const actionTone = computed(() => {
  const verdict = verifyResult.value?.verdict
  if (verdict === 'real') return '可继续交易'
  if (verdict === 'suspect') return '补图复检'
  if (verdict === 'fake') return '暂停交易'
  return '等待结果'
})

const shoeModelName = computed(() => {
  const data = verifyResult.value || {}
  const candidate = data.styleName || data.shoeModel || data.skuName || data.series || ''
  if (!candidate) return '未识别具体款式（需后端返回）'
  const normalized = String(candidate).toLowerCase()
  if (normalized.includes('qwen') || normalized.includes('gpt') || normalized.includes('llm') || normalized.includes('model')) {
    return '未识别具体款式（需后端返回）'
  }
  return candidate
})

function toTextList(value) {
  if (!Array.isArray(value)) return []
  return value
    .map((item) => String(item || '').trim())
    .filter(Boolean)
    .slice(0, 4)
}

const visibleStackCards = computed(() => {
  const topCount = 4
  const order = previewOrder.value.slice(-topCount)
  return order.map((sourceIndex, idx) => ({
    key: `${sourceIndex}-${idx}`,
    sourceIndex,
    url: previewUrls.value[sourceIndex]
  }))
})

function cleanupPreviewUrls() {
  previewUrls.value.forEach((url) => URL.revokeObjectURL(url))
  previewUrls.value = []
}

function stopStackAutoplay() {
  if (!stackAutoplayTimer) return
  clearInterval(stackAutoplayTimer)
  stackAutoplayTimer = null
}

function startStackAutoplay() {
  stopStackAutoplay()
  if (previewOrder.value.length <= 1) return
  stackAutoplayTimer = setInterval(() => {
    if (isStackPaused.value) return
    sendTopToBack()
  }, 3000)
}

function handleFile(_file, files) {
  const validFiles = files
    .map((item) => item.raw)
    .filter((raw) => raw && raw.size <= 10 * 1024 * 1024)

  rawFiles.value = validFiles
  fileList.value = files.filter((item) => item.raw && item.raw.size <= 10 * 1024 * 1024)
  cleanupPreviewUrls()
  previewUrls.value = rawFiles.value.map((raw) => URL.createObjectURL(raw))
  previewOrder.value = previewUrls.value.map((_, idx) => idx)
  isStackPaused.value = false
  startStackAutoplay()
  verifyResult.value = null
  verifyError.value = ''
}

function sendTopToBack() {
  if (previewOrder.value.length <= 1) return
  const newOrder = [...previewOrder.value]
  const top = newOrder.pop()
  newOrder.unshift(top)
  previewOrder.value = newOrder
}

function stackLayerStyle(idx, total) {
  const levelFromTop = total - idx - 1
  const rotate = levelFromTop * 3.2
  const scale = 1 - levelFromTop * 0.06
  const offsetY = levelFromTop * 8
  return {
    zIndex: idx + 1,
    transform: `translateY(${offsetY}px) rotateZ(${rotate}deg) scale(${scale})`,
    transformOrigin: '88% 88%'
  }
}

onBeforeUnmount(() => {
  stopStackAutoplay()
  cleanupPreviewUrls()
})

function featColor(score) {
  if (score >= 80) return 'var(--bs-success, #10b981)'
  if (score >= 50) return 'var(--bs-warning, #f59e0b)'
  return 'var(--bs-error, #ef4444)'
}

function startVerify() {
  if (!rawFiles.value.length) return
  verifying.value = true
  verifyResult.value = null
  verifyError.value = ''

  const formData = new FormData()
  formData.append('file', rawFiles.value[0])
  rawFiles.value.forEach((file) => {
    formData.append('files', file)
  })

  verifyShoe(formData).then((res) => {
    if (!res?.data) {
      throw new Error('AI 鉴定服务未返回有效结果')
    }
    if (res.data.mock) {
      throw new Error('当前返回的是 mock 结果，已被前端拦截')
    }
    verifyResult.value = res.data
  }).catch((error) => {
    verifyResult.value = null
    const rawMessage = error?.message || ''
    verifyError.value = rawMessage && rawMessage.includes('超时')
      ? 'AI 鉴定耗时较长，请稍候重试或减少上传图片数量'
      : (rawMessage || 'AI 鉴定服务暂时不可用，请稍后重试')
    ElMessage.error(verifyError.value)
  }).finally(() => { verifying.value = false })
}
</script>

<style scoped>
.verify-wrap {
  background: var(--bs-bg-dark);
  border: 1px solid var(--bs-border);
  border-radius: var(--bs-radius-card, 12px);
  padding: 28px;
}

.verify-layout {
  display: grid;
  grid-template-columns: minmax(0, 3fr) minmax(240px, 0.85fr);
  gap: 18px;
}

.verify-subtitle {
  margin: 0 0 14px;
  color: var(--bs-text-secondary);
  font-size: 13px;
  line-height: 1.6;
}

.verify-title {
  display: flex; align-items: center; gap: 8px;
  font-size: 16px; font-weight: 700;
  color: var(--bs-text-primary); margin: 0 0 18px;
}
.verify-title .el-icon { color: var(--bs-success, #34d399); }

/* 上传 */
.verify-upload {
  width: 300px;
  flex: 0 0 300px;
}
.verify-upload :deep(.el-upload-dragger) {
  width: 300px;
  height: 300px;
  border: none;
  background: transparent;
  padding: 0;
  border-radius: 10px;
  box-shadow: none;
}

.verify-upload :deep(.el-upload-dragger:hover) {
  border: none;
}

.verify-upload-row {
  display: flex;
  align-items: flex-start;
  gap: 18px;
}

.upload-shell {
  width: 300px;
  height: 300px;
  border-radius: 10px;
  box-shadow: 4px 4px 30px rgba(0, 0, 0, 0.2);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  padding: 10px;
  gap: 6px;
  background-color: rgba(0, 110, 255, 0.05);
}

.upload-header {
  flex: 1;
  width: 100%;
  border: 2px dashed royalblue;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-direction: column;
  color: #111827;
}

.upload-header svg {
  width: 94px;
  height: 94px;
}

.upload-header p {
  text-align: center;
  margin: 0;
  color: #111827;
  font-size: 14px;
}

.preview-right {
  width: 270px;
  height: 340px;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  box-sizing: border-box;
  margin-left: 111px;
}

.preview-right.empty {
  justify-content: center;
  align-items: center;
}

.preview-empty-state {
  --preview-empty-surface: #e7e7e7;
  --preview-empty-ink: #333333;
  --preview-empty-shadow:
    0 0 3px 1px rgba(24, 24, 24, 0.24),
    2px 2px 3px rgba(24, 24, 24, 0.35),
    inset 2px 2px 2px rgba(255, 255, 255, 0.92);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 14px;
  width: 100%;
  min-height: 100%;
}

.preview-empty-card {
  position: relative;
  width: 240px;
  height: 240px;
  border: none;
  background: transparent;
}

.preview-empty-orbit {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 156px;
  height: 156px;
  border-radius: 50%;
  background: var(--preview-empty-surface);
  box-shadow: var(--preview-empty-shadow);
  transition: all 0.3s ease-in-out, opacity 0.3s ease;
  transition-delay: 0.35s, 0s;
}

.preview-empty-circle {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 106px;
  height: auto;
  filter: drop-shadow(2px 2px 2px rgba(24, 24, 24, 0.5));
  transition: all 0.3s ease-in-out;
  transition-delay: 0.18s;
}

.preview-empty-content {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 156px;
  height: 156px;
  padding: 18px;
  box-sizing: border-box;
  border-radius: 14px;
  background: var(--preview-empty-surface);
  box-shadow: var(--preview-empty-shadow);
  opacity: 0;
  visibility: hidden;
  transition: 0.3s ease-in-out;
  transition-delay: 0s;
  z-index: 1;
}

.preview-empty-detail {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: flex-start;
  padding-left: 2px;
  padding-right: 6px;
  box-sizing: border-box;
}

.preview-empty-detail-text {
  max-width: 82px;
  font-size: 12px;
  line-height: 1.7;
  font-weight: 700;
  letter-spacing: 0.03em;
  color: #181818;
  text-wrap: pretty;
}

.preview-empty-product {
  position: relative;
  width: 100%;
  height: 100%;
}

.preview-empty-box {
  position: absolute;
  top: 0;
  left: -22%;
  display: flex;
  width: 100%;
  height: 114%;
  opacity: 0;
  transform: scale(0.54);
  transition: all 0.5s ease-in-out;
  transition-delay: 0s;
}

.preview-empty-shoe {
  margin: auto;
  width: 6.8rem;
  height: auto;
}

.preview-empty-card:hover .preview-empty-orbit {
  opacity: 0;
  border-radius: 14px;
  transition-delay: 0s, 0.26s;
}

.preview-empty-card:hover .preview-empty-circle {
  opacity: 0;
  transition-delay: 0s;
}

.preview-empty-card:hover .preview-empty-content {
  width: 228px;
  height: 156px;
  opacity: 1;
  visibility: visible;
  transition-delay: 0.22s;
}

.preview-empty-card:hover .preview-empty-box {
  top: -18%;
  left: 0;
  opacity: 1;
  transform: scale(1);
  transition-delay: 0.14s;
}

.preview-empty-card .fil-shoes1,
.preview-empty-card .fil-shoes2 {
  fill: var(--preview-empty-ink);
}


.stack-preview {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
}

.stack-container {
  position: relative;
  width: 244px;
  height: 286px;
  perspective: 700px;
}

.stack-layer {
  position: absolute;
  inset: 0;
  transition: transform 0.35s cubic-bezier(0.2, 0.8, 0.2, 1);
  cursor: pointer;
}

.stack-card {
  width: 100%;
  height: 100%;
  border-radius: 4px;
  background: #f8fafc;
  border: 4px solid #0f172a;
  box-shadow: 0 10px 18px rgba(15, 23, 42, 0.2);
  padding: 10px 10px 34px;
  box-sizing: border-box;
  overflow: hidden;
}

.stack-image-frame {
  width: 100%;
  height: 100%;
  border: 4px solid #0f172a;
  background: #e5e7eb;
  overflow: hidden;
}

.stack-image {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  pointer-events: none;
  user-select: none;
  -webkit-user-drag: none;
}

.stack-hint {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-wrap: wrap;
  gap: 1px;
  margin-top: 12px;
  font-size: 12px;
  line-height: 1.7;
  letter-spacing: 0.2px;
  color: var(--bs-text-tertiary, #64748b);
  text-align: center;
}

.stack-hint-char {
  display: inline-block;
  opacity: 0;
  filter: blur(10px);
  transform: translateY(-12px);
  animation: hintBlurIn 0.48s cubic-bezier(0.2, 0.8, 0.2, 1) forwards;
}

.stack-hint-count {
  margin-left: 4px;
  color: var(--bs-text-secondary, #475569);
  font-weight: 600;
}

@keyframes hintBlurIn {
  0% {
    opacity: 0;
    filter: blur(10px);
    transform: translateY(-12px);
  }

  60% {
    opacity: 0.7;
    filter: blur(4px);
    transform: translateY(2px);
  }

  100% {
    opacity: 1;
    filter: blur(0);
    transform: translateY(0);
  }
}

.upload-footer {
  background-color: rgba(0, 110, 255, 0.08);
  width: 100%;
  height: 40px;
  padding: 8px;
  border-radius: 10px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  color: #111827;
}

.upload-footer svg {
  height: 130%;
  fill: royalblue;
  color: #111827;
  background-color: rgba(70, 66, 66, 0.12);
  border-radius: 50%;
  padding: 2px;
  box-shadow: 0 2px 20px rgba(0, 0, 0, 0.2);
}

.upload-footer p {
  flex: 1;
  text-align: center;
  margin: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  font-size: 12px;
}

.comic-brutal-button-container {
  --primary-color: #ff3d3d;
  --secondary-color: #3d3dff;
  --text-color: #000000;
  --accent-color: #ffef00;
  --panel-color: #ffffff;
  --shadow-color: rgba(0, 0, 0, 0.75);

  display: flex;
  width: 300px;
  justify-content: center;
  align-items: center;
  margin-top: -23px;
  padding: 10px 0;
}

.comic-brutal-button {
  position: relative;
  font-size: 1.16em;
  border: none;
  background: none;
  cursor: pointer;
  padding: 0;
  transform: rotate(-2deg);
  transform-origin: center;
  transition: transform 0.15s cubic-bezier(0.22, 0.61, 0.36, 1);
}

.button-inner {
  position: relative;
  display: flex;
  justify-content: center;
  align-items: center;
  background-color: var(--primary-color);
  color: var(--text-color);
  padding: 0.58em 0.88em;
  z-index: 3;
  overflow: hidden;
  transform: skew(-3deg, 1deg);
  transition: transform 0.15s cubic-bezier(0.22, 0.61, 0.36, 1);
  clip-path: polygon(
    0% 10%,
    3% 0%,
    97% 0%,
    100% 10%,
    100% 90%,
    97% 100%,
    3% 100%,
    0% 90%
  );
}

.button-text {
  position: relative;
  font-weight: 900;
  font-size: 0.96em;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  z-index: 5;
  color: var(--text-color);
  text-shadow:
    0.05em 0.05em 0 var(--panel-color),
    -0.05em -0.05em 0 var(--panel-color),
    0.05em -0.05em 0 var(--panel-color),
    -0.05em 0.05em 0 var(--panel-color);
  transform: rotate(2deg);
}

.button-frame {
  position: absolute;
  top: -0.3em;
  left: -0.3em;
  right: -0.3em;
  bottom: -0.3em;
  background-color: var(--accent-color);
  border: 0.15em solid var(--text-color);
  z-index: 1;
  transition: transform 0.15s cubic-bezier(0.22, 0.61, 0.36, 1);
}

.button-shadow {
  position: absolute;
  top: 0.4em;
  left: 0.4em;
  right: -0.4em;
  bottom: -0.4em;
  background-color: var(--shadow-color);
  z-index: 0;
  transition: all 0.15s cubic-bezier(0.22, 0.61, 0.36, 1);
}

.halftone-overlay {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-image: radial-gradient(circle at 30% 30%, rgba(0, 0, 0, 0.2) 0.1em, transparent 0.1em);
  background-size: 0.5em 0.5em;
  background-position: 0 0;
  opacity: 0.3;
  z-index: 2;
  mix-blend-mode: multiply;
}

.ink-splatter {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  z-index: 1;
  opacity: 0;
  transition: opacity 0.2s ease;
  background:
    radial-gradient(circle at 20% 30%, rgba(0, 0, 0, 0.15) 0%, rgba(0, 0, 0, 0.08) 20%, transparent 50%),
    radial-gradient(circle at 70% 65%, rgba(0, 0, 0, 0.15) 0%, rgba(0, 0, 0, 0.08) 25%, transparent 50%),
    radial-gradient(circle at 40% 50%, rgba(0, 0, 0, 0.15) 0%, rgba(0, 0, 0, 0.08) 30%, transparent 60%),
    radial-gradient(circle at 85% 15%, rgba(0, 0, 0, 0.15) 0%, rgba(0, 0, 0, 0.08) 15%, transparent 40%);
}

.comic-brutal-button:hover {
  transform: rotate(-1deg) scale(1.05);
}

.comic-brutal-button:hover .button-inner {
  transform: skew(-5deg, 2deg);
  background-color: var(--secondary-color);
}

.comic-brutal-button:hover .button-text {
  color: var(--panel-color);
  text-shadow:
    0.05em 0.05em 0 var(--text-color),
    -0.05em -0.05em 0 var(--text-color),
    0.05em -0.05em 0 var(--text-color),
    -0.05em 0.05em 0 var(--text-color);
}

.comic-brutal-button:hover .button-shadow {
  transform: translate(0.2em, 0.2em);
}

.comic-brutal-button:hover .ink-splatter {
  opacity: 1;
}

.comic-brutal-button:focus {
  outline: none;
}

.comic-brutal-button:focus .button-frame {
  border-color: var(--secondary-color);
}

.comic-brutal-button:active {
  transform: rotate(0) scale(0.98);
}

.comic-brutal-button:active .button-inner {
  transform: skew(0, 0);
}

.comic-brutal-button:active .button-shadow {
  transform: translate(0.1em, 0.1em);
}

@keyframes burst {
  0% { transform: scale(0.95); }
  50% { transform: scale(1.05); }
  100% { transform: scale(1); }
}

.comic-brutal-button:active .button-text {
  animation: burst 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275);
}

@keyframes dash {
  to { stroke-dashoffset: -20; }
}

.comic-brutal-button:focus::after {
  content: '';
  position: absolute;
  top: -0.5em;
  left: -0.5em;
  right: -0.5em;
  bottom: -0.5em;
  border: 0.15em dashed var(--text-color);
  z-index: 0;
  animation: dash 1s linear infinite;
  pointer-events: none;
}

.comic-brutal-button::before {
  content: '';
  position: absolute;
  top: 0.4em;
  left: 0.8em;
  width: 1em;
  height: 1em;
  background-color: var(--accent-color);
  border-radius: 50%;
  z-index: 2;
  opacity: 0;
  transition: opacity 0.2s ease;
}

.comic-brutal-button:hover::before {
  opacity: 0.7;
}

@keyframes action-lines {
  0% {
    opacity: 0;
    transform: scale(0.7);
  }

  50% { opacity: 1; }

  100% {
    opacity: 0;
    transform: scale(1.2);
  }
}

.comic-brutal-button:active::before {
  content: '';
  position: absolute;
  top: -1em;
  left: -1em;
  right: -1em;
  bottom: -1em;
  background-image:
    radial-gradient(var(--text-color) 0%, transparent 70%),
    repeating-conic-gradient(transparent 0%, transparent 5%, var(--text-color) 5%, var(--text-color) 6%);
  opacity: 0;
  z-index: 6;
  mix-blend-mode: overlay;
  pointer-events: none;
  animation: action-lines 0.5s ease-out forwards;
}

.verify-loading-wrap {
  margin-top: 8px;
  margin-bottom: 6px;
  width: 340px;
  min-height: 92px;
  display: flex;
  align-items: center;
  justify-content: flex-start;
  gap: 18px;
  padding: 14px 16px 14px 24px;
  border-radius: 10px;
  background: rgba(59, 130, 246, 0.08);
  border: 1px solid rgba(59, 130, 246, 0.18);
}

.verify-loading-text {
  font-size: 12px;
  color: var(--bs-text-secondary);
  line-height: 1.5;
  margin-left: 4px;
}

.spinner {
  width: 44px;
  height: 44px;
  animation: spinner-y0fdc1 2s infinite ease;
  transform-style: preserve-3d;
  flex: 0 0 auto;
  margin-left: 4px;
}

.spinner > div {
  background-color: rgba(0, 77, 255, 0.2);
  height: 100%;
  position: absolute;
  width: 100%;
  border: 2px solid #004dff;
}

.spinner div:nth-of-type(1) {
  transform: translateZ(-22px) rotateY(180deg);
}

.spinner div:nth-of-type(2) {
  transform: rotateY(-270deg) translateX(50%);
  transform-origin: top right;
}

.spinner div:nth-of-type(3) {
  transform: rotateY(270deg) translateX(-50%);
  transform-origin: center left;
}

.spinner div:nth-of-type(4) {
  transform: rotateX(90deg) translateY(-50%);
  transform-origin: top center;
}

.spinner div:nth-of-type(5) {
  transform: rotateX(-90deg) translateY(50%);
  transform-origin: bottom center;
}

.spinner div:nth-of-type(6) {
  transform: translateZ(22px);
}

@keyframes spinner-y0fdc1 {
  0% {
    transform: rotate(45deg) rotateX(-25deg) rotateY(25deg);
  }

  50% {
    transform: rotate(45deg) rotateX(-385deg) rotateY(25deg);
  }

  100% {
    transform: rotate(45deg) rotateX(-385deg) rotateY(385deg);
  }
}


:global(html.dark) .verify-upload :deep(.el-upload-dragger),
:global(html.theme-dark) .verify-upload :deep(.el-upload-dragger),
:global(body.dark) .verify-upload :deep(.el-upload-dragger),
:global(body.theme-dark) .verify-upload :deep(.el-upload-dragger),
:global(.dark) .verify-upload :deep(.el-upload-dragger),
:global(.theme-dark) .verify-upload :deep(.el-upload-dragger) {
  background: transparent;
  box-shadow: none;
}

:global(html.dark) .upload-shell,
:global(html.theme-dark) .upload-shell,
:global(body.dark) .upload-shell,
:global(body.theme-dark) .upload-shell,
:global(.dark) .upload-shell,
:global(.theme-dark) .upload-shell {
  background-color: rgba(239, 68, 68, 0.08);
  box-shadow: 4px 4px 30px rgba(0, 0, 0, 0.45);
}

:global(html.dark) .preview-right,
:global(html.theme-dark) .preview-right,
:global(body.dark) .preview-right,
:global(body.theme-dark) .preview-right,
:global(.dark) .preview-right,
:global(.theme-dark) .preview-right {
  background: transparent;
}

:global(html.dark) .preview-empty-state,
:global(html.theme-dark) .preview-empty-state,
:global(body.dark) .preview-empty-state,
:global(body.theme-dark) .preview-empty-state,
:global(.dark) .preview-empty-state,
:global(.theme-dark) .preview-empty-state {
  --preview-empty-surface: #17191f;
  --preview-empty-ink: #f3f4f6;
  --preview-empty-shadow:
    0 0 3px 1px rgba(0, 0, 0, 0.32),
    2px 2px 3px rgba(0, 0, 0, 0.48),
    inset 2px 2px 2px rgba(255, 255, 255, 0.06);
}

:global(html.dark) .preview-empty-detail-text,
:global(html.theme-dark) .preview-empty-detail-text,
:global(body.dark) .preview-empty-detail-text,
:global(body.theme-dark) .preview-empty-detail-text,
:global(.dark) .preview-empty-detail-text,
:global(.theme-dark) .preview-empty-detail-text {
  color: #f3f4f6;
}

:global(html.dark) .upload-header,
:global(html.theme-dark) .upload-header,
:global(body.dark) .upload-header,
:global(body.theme-dark) .upload-header,
:global(.dark) .upload-header,
:global(.theme-dark) .upload-header {
  border-color: rgba(248, 113, 113, 0.9);
  color: #e5e7eb;
  background: rgba(22, 27, 34, 0.6);
}

:global(html.dark) .upload-header p,
:global(html.theme-dark) .upload-header p,
:global(body.dark) .upload-header p,
:global(body.theme-dark) .upload-header p,
:global(.dark) .upload-header p,
:global(.theme-dark) .upload-header p {
  color: #e5e7eb;
}

:global(html.dark) .upload-footer,
:global(html.theme-dark) .upload-footer,
:global(body.dark) .upload-footer,
:global(body.theme-dark) .upload-footer,
:global(.dark) .upload-footer,
:global(.theme-dark) .upload-footer {
  background-color: rgba(239, 68, 68, 0.14);
  color: #e5e7eb;
}

:global(html.dark) .upload-footer svg,
:global(html.theme-dark) .upload-footer svg,
:global(body.dark) .upload-footer svg,
:global(body.theme-dark) .upload-footer svg,
:global(.dark) .upload-footer svg,
:global(.theme-dark) .upload-footer svg {
  fill: #f87171;
  color: #fca5a5;
  background-color: rgba(127, 29, 29, 0.35);
}

/* 扫描动画 */
.scan-bar {
  height: 4px; border-radius: 2px;
  background: var(--bs-bg-dark-hover);
  overflow: hidden; margin: 20px 0;
}
.scan-fill {
  height: 100%; width: 40%;
  background: linear-gradient(90deg, transparent, var(--bs-primary), var(--bs-primary-light, #60a5fa), transparent);
  border-radius: 2px;
  animation: scanMove 1.5s ease-in-out infinite;
}
@keyframes scanMove {
  0% { transform: translateX(-100%); }
  100% { transform: translateX(350%); }
}

/* 鉴定结论 */
.result-section {
  margin-top: 18px;
  width: calc(100% + 260px);
  margin-right: -260px;
}

.result-layout {
  display: flex;
  width: 100%;
  gap: 24px;
  align-items: start;
  min-width: 0;
}

.result-left-column {
  flex: 1 1 0%;
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-width: 0;
}

.result-right-column {
  flex: 0 0 350px;
  margin-left: auto;
  min-width: 0;
}

.verify-error-alert {
  margin-top: 14px;
}

.verdict-card {
  display: flex; flex-direction: column;
  align-items: center; gap: 8px;
  padding: 24px; border-radius: 14px;
  margin-bottom: 20px;
}

.verdict-real {
  background: rgba(16, 185, 129, 0.1);
  border: 1px solid rgba(16, 185, 129, 0.25);
  box-shadow: 0 0 24px rgba(16, 185, 129, 0.1);
}
.verdict-real .verdict-icon, .verdict-real .verdict-text { color: #34d399; }

.verdict-suspect {
  background: rgba(245, 158, 11, 0.1);
  border: 1px solid rgba(245, 158, 11, 0.25);
  box-shadow: 0 0 24px rgba(245, 158, 11, 0.1);
}

.verdict-fake {
  background: rgba(239, 68, 68, 0.1);
  border: 1px solid rgba(239, 68, 68, 0.25);
  box-shadow: 0 0 24px rgba(239, 68, 68, 0.1);
}
.verdict-fake .verdict-icon, .verdict-fake .verdict-text { color: #f87171; }

.verdict-text { font-size: 18px; font-weight: 800; }
.verdict-conf { font-size: 13px; color: var(--bs-text-tertiary); }

/* 特征分析 */
.result-grid {
  display: block;
}

.result-left-group {
  display: grid;
  width: 100%;
  grid-template-columns: minmax(0, 2.45fr) minmax(260px, 1fr);
  gap: 16px;
  min-width: 0;
}

.result-main-panel,
.result-side-panel {
  background: var(--bs-bg-dark-hover);
  border: 1px solid var(--bs-border);
  border-radius: 12px;
  padding: 12px;
}

.result-insight-panel {
  display: flex;
  align-items: stretch;
  min-width: 0;
}

.result-insight-panel .insight-card {
  width: 100%;
  min-height: 0;
  max-height: 540px;
  display: flex;
  flex-direction: column;
}

.result-panel-title {
  margin: 0 0 10px;
  font-size: 13px;
  font-weight: 700;
  color: var(--bs-text-primary);
}

.feature-list { display: flex; flex-direction: column; gap: 8px; }

.feature-head,
.feature-item {
  display: grid;
  grid-template-columns: 24px 96px minmax(0, 1fr) 40px 56px;
  align-items: center;
  gap: 8px;
}

.feature-head {
  font-size: 11px;
  color: var(--bs-text-tertiary);
  padding: 0 2px;
}

.feature-item {
  padding: 7px 8px;
  border-radius: 8px;
  background: rgba(148, 163, 184, 0.08);
}

.feat-index {
  font-size: 11px;
  color: var(--bs-text-tertiary);
  text-align: center;
}

.feat-name {
  font-size: 12px;
  color: var(--bs-text-tertiary);
  text-align: left;
  white-space: nowrap;
}

.feat-track-label {
  font-size: 11px;
  color: var(--bs-text-tertiary);
}

.feat-track {
  height: 7px; border-radius: 4px;
  background: var(--bs-bg-dark-hover); overflow: hidden;
}
.feat-fill {
  height: 100%; border-radius: 4px;
  transform-origin: left;
  animation: barGrow 0.8s ease-out both;
}
@keyframes barGrow { from { transform: scaleX(0); } }
.feature-item:nth-child(2) .feat-fill { animation-delay: 0.08s; }
.feature-item:nth-child(3) .feat-fill { animation-delay: 0.16s; }
.feature-item:nth-child(4) .feat-fill { animation-delay: 0.24s; }
.feature-item:nth-child(5) .feat-fill { animation-delay: 0.32s; }
.feature-item:nth-child(6) .feat-fill { animation-delay: 0.4s; }

.feat-score {
  width: auto; font-size: 12px;
  font-weight: 700; text-align: right; flex-shrink: 0;
}

.feat-state {
  font-size: 11px;
  color: var(--bs-text-tertiary);
}

.risk-stats {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}

.risk-stat-item {
  border-radius: 8px;
  padding: 8px 6px;
  text-align: center;
  background: rgba(59, 130, 246, 0.08);
}

.risk-label {
  display: block;
  font-size: 11px;
  color: var(--bs-text-tertiary);
  margin-bottom: 3px;
}

.risk-stat-item strong {
  font-size: 15px;
  color: var(--bs-text-primary);
}

.risk-list-title {
  margin-top: 10px;
  margin-bottom: 6px;
  font-size: 12px;
  color: var(--bs-text-secondary);
}

.risk-list {
  margin: 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.risk-list li {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 6px 8px;
  border-radius: 8px;
  background: rgba(245, 158, 11, 0.12);
  font-size: 12px;
  color: var(--bs-text-secondary);
}

.risk-list li b {
  font-size: 13px;
}

.risk-empty {
  margin-top: 8px;
  font-size: 12px;
  color: var(--bs-text-tertiary);
  line-height: 1.5;
}

.next-action {
  margin-top: 10px;
  border-radius: 8px;
  padding: 8px 10px;
  background: rgba(16, 185, 129, 0.1);
  border: 1px solid rgba(16, 185, 129, 0.2);
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.next-action span {
  font-size: 11px;
  color: var(--bs-text-tertiary);
}

.next-action strong {
  font-size: 12px;
  color: var(--bs-text-primary);
}

.insight-card {
  --primary: #ff3e00;
  --secondary: #4d61ff;
  --accent: #00e0b0;
  --text: #050505;
  --bg: #ffffff;
  --shadow-color: #000000;
  --pattern-color: #cfcfcf;

  position: relative;
  margin-top: 12px;
  width: 100%;
  background: var(--bg);
  border: 0.28em solid var(--text);
  border-radius: 0.6em;
  box-shadow: 0.5em 0.5em 0 var(--shadow-color);
  overflow: hidden;
}

.insight-card-pattern-grid {
  position: absolute;
  inset: 0;
  background-image: linear-gradient(to right, rgba(0, 0, 0, 0.05) 1px, transparent 1px),
    linear-gradient(to bottom, rgba(0, 0, 0, 0.05) 1px, transparent 1px);
  background-size: 0.5em 0.5em;
  opacity: 0.45;
  z-index: 1;
}

.insight-card-overlay-dots {
  position: absolute;
  inset: 0;
  background-image: radial-gradient(var(--pattern-color) 1px, transparent 1px);
  background-size: 1em 1em;
  background-position: -0.5em -0.5em;
  opacity: 0.15;
  z-index: 1;
}

.insight-bold-pattern {
  position: absolute;
  top: 0;
  right: 0;
  width: 5em;
  height: 5em;
  opacity: 0.14;
  z-index: 1;
}

.insight-title-area {
  position: relative;
  z-index: 2;
  padding: 1em;
  background: var(--primary);
  color: var(--bg);
  font-size: 0.95em;
  font-weight: 800;
  border-bottom: 0.28em solid var(--text);
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.insight-card-tag {
  background: var(--bg);
  color: var(--text);
  font-size: 0.62em;
  padding: 0.35em 0.7em;
  border: 0.14em solid var(--text);
  border-radius: 0.3em;
  box-shadow: 0.18em 0.18em 0 var(--shadow-color);
}

.insight-body {
  position: relative;
  z-index: 2;
  padding: 1em;
  display: flex;
  flex-direction: column;
  gap: 10px;
  overflow-y: auto;
  max-height: 458px;
}

.insight-body::-webkit-scrollbar {
  width: 7px;
}

.insight-body::-webkit-scrollbar-thumb {
  background: rgba(15, 23, 42, 0.28);
  border-radius: 999px;
}

.insight-body::-webkit-scrollbar-track {
  background: rgba(148, 163, 184, 0.15);
}

.insight-description {
  display: flex;
  flex-direction: column;
  gap: 5px;
  font-size: 12px;
  line-height: 1.5;
  color: var(--text);
}

.insight-model {
  font-size: 11px;
  font-weight: 700;
  color: #334155;
}

.insight-description strong {
  font-size: 12px;
}

.insight-candidates {
  font-size: 11px;
  line-height: 1.5;
  color: #334155;
  background: rgba(255, 255, 255, 0.58);
  border: 1px dashed rgba(0, 0, 0, 0.18);
  border-radius: 8px;
  padding: 8px 10px;
}

.insight-candidates-strong {
  border-style: solid;
  font-weight: 700;
}

.insight-meta-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}

.insight-meta-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 8px;
  border: 1px solid rgba(0, 0, 0, 0.12);
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.56);
}

.insight-meta-item span {
  font-size: 10px;
  color: #475569;
}

.insight-meta-item strong {
  font-size: 11px;
  color: var(--text);
  word-break: break-word;
}

.insight-feature-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}

.insight-feature-item {
  display: flex;
  align-items: center;
  gap: 6px;
}

.insight-feature-icon {
  width: 18px;
  height: 18px;
  border: 2px solid var(--text);
  border-radius: 4px;
  background: var(--secondary);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 10px;
  font-weight: 800;
}

.insight-feature-text {
  font-size: 11px;
  font-weight: 600;
  color: var(--text);
}

.insight-actions {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-top: 8px;
  border-top: 2px dashed rgba(0, 0, 0, 0.15);
}

.insight-price {
  font-size: 17px;
  font-weight: 800;
  color: var(--text);
}

.insight-price-currency {
  font-size: 11px;
  margin-right: 2px;
}

.insight-price-period {
  display: block;
  font-size: 10px;
  color: rgba(0, 0, 0, 0.6);
}

.insight-button {
  background: var(--secondary);
  color: #fff;
  border: 2px solid var(--text);
  border-radius: 6px;
  box-shadow: 0.2em 0.2em 0 var(--shadow-color);
  padding: 0.45em 0.7em;
  font-size: 11px;
  font-weight: 700;
}

.insight-evidence-group {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 8px 10px;
  background: rgba(255, 255, 255, 0.55);
  border: 1px solid rgba(0, 0, 0, 0.12);
  border-radius: 8px;
}

.insight-evidence-title {
  font-size: 11px;
  font-weight: 700;
  color: var(--text);
}

.insight-evidence-list {
  margin: 0;
  padding-left: 16px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 11px;
  line-height: 1.5;
  color: var(--text);
}

.insight-evidence-empty {
  font-size: 11px;
  line-height: 1.5;
  color: #64748b;
}

.insight-history,
.insight-taste {
  font-size: 11px;
  line-height: 1.5;
  color: var(--text);
}

.insight-taste {
  background: rgba(0, 224, 176, 0.12);
  border: 1px solid rgba(0, 0, 0, 0.15);
  border-radius: 7px;
  padding: 7px 8px;
  font-weight: 600;
}

.insight-dots-pattern {
  position: absolute;
  bottom: 1em;
  left: -1.5em;
  width: 6em;
  height: 3em;
  opacity: 0.25;
  z-index: 1;
}

.insight-accent-shape {
  position: absolute;
  width: 2em;
  height: 2em;
  background: var(--secondary);
  border: 0.15em solid var(--text);
  border-radius: 0.3em;
  transform: rotate(45deg);
  bottom: -1em;
  right: 1.5em;
  z-index: 1;
}

.insight-corner-slice {
  position: absolute;
  bottom: 0;
  left: 0;
  width: 1.2em;
  height: 1.2em;
  background: var(--bg);
  border-right: 0.2em solid var(--text);
  border-top: 0.2em solid var(--text);
  border-radius: 0 0.4em 0 0;
  z-index: 2;
}

.insight-stamp {
  position: absolute;
  bottom: 1.2em;
  right: 0.9em;
  width: 3.5em;
  height: 3.5em;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 0.14em solid rgba(0, 0, 0, 0.3);
  border-radius: 50%;
  transform: rotate(-12deg);
  opacity: 0.25;
  z-index: 1;
}

.insight-stamp-text {
  font-size: 0.58em;
  font-weight: 800;
  text-transform: uppercase;
}

/* 说明 */
.remark-box {
  display: flex; align-items: flex-start; gap: 8px;
  padding: 12px 16px;
  background: rgba(59, 130, 246, 0.06);
  border: 1px solid rgba(59, 130, 246, 0.12);
  border-radius: 10px;
}
.remark-icon { color: var(--bs-primary); font-size: 16px; margin-top: 1px; flex-shrink: 0; }
.remark-text { font-size: 13px; color: var(--bs-text-secondary); line-height: 1.5; }

.verify-side {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.side-card {
  background: var(--bs-bg-dark-hover);
  border: 1px solid var(--bs-border);
  border-radius: 12px;
  padding: 14px;
}

.side-card h5 {
  margin: 0 0 10px;
  font-size: 14px;
  font-weight: 700;
  color: var(--bs-text-primary);
}

.side-list {
  margin: 0;
  padding-left: 16px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  color: var(--bs-text-secondary);
  font-size: 12px;
  line-height: 1.5;
}

.side-list.ordered {
  list-style: decimal;
}

.side-list:not(.ordered) {
  list-style: none;
  padding-left: 0;
}

.dot {
  display: inline-block;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  margin-right: 8px;
}

.dot.ok { background: #10b981; }
.dot.warn { background: #f59e0b; }
.dot.danger { background: #ef4444; }

@media (max-width: 1100px) {
  .verify-layout {
    grid-template-columns: 1fr;
  }

  .verify-upload-row {
    flex-direction: column;
  }

  .verify-upload {
    width: 100%;
    flex: 1 1 auto;
  }

  .preview-right {
    margin-left: 0;
    margin-right: 0;
  }

  .verify-upload :deep(.el-upload-dragger),
  .preview-right {
    width: 100%;
  }

  .result-grid {
    display: block;
  }

  .result-layout {
    display: grid;
    grid-template-columns: 1fr;
  }

  .result-section {
    width: 100%;
    margin-right: 0;
  }

  .result-left-group {
    grid-template-columns: 1fr;
  }

  .result-insight-panel {
    margin-top: 2px;
  }

  .result-insight-panel .insight-card {
    max-height: none;
  }

  .insight-body {
    max-height: none;
    overflow: visible;
  }

  .comic-brutal-button-container {
    justify-content: center;
  }

  .verify-loading-wrap {
    width: 100%;
  }

  .result-right-column {
    flex: 1 1 auto;
  }
}
</style>

<!-- 不 scoped，确保深色主题命中并覆盖到位 -->
<style lang="scss">
html.dark .verify-wrap .verify-upload .el-upload-dragger,
html.theme-dark .verify-wrap .verify-upload .el-upload-dragger,
body.dark .verify-wrap .verify-upload .el-upload-dragger,
body.theme-dark .verify-wrap .verify-upload .el-upload-dragger,
.dark .verify-wrap .verify-upload .el-upload-dragger,
.theme-dark .verify-wrap .verify-upload .el-upload-dragger {
  background: transparent !important;
  border: none !important;
  box-shadow: none !important;
}

html.dark .verify-wrap .upload-shell,
html.theme-dark .verify-wrap .upload-shell,
body.dark .verify-wrap .upload-shell,
body.theme-dark .verify-wrap .upload-shell,
.dark .verify-wrap .upload-shell,
.theme-dark .verify-wrap .upload-shell {
  background-color: rgba(239, 68, 68, 0.08) !important;
  border: 1px solid rgba(239, 68, 68, 0.5) !important;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.4) !important;
}

html.dark .verify-wrap .upload-header,
html.theme-dark .verify-wrap .upload-header,
body.dark .verify-wrap .upload-header,
body.theme-dark .verify-wrap .upload-header,
.dark .verify-wrap .upload-header,
.theme-dark .verify-wrap .upload-header {
  border-color: rgba(239, 68, 68, 0.9) !important;
  color: #f8fafc !important;
  background: rgba(30, 41, 59, 0.46) !important;
}

html.dark .verify-wrap .upload-header svg,
html.theme-dark .verify-wrap .upload-header svg,
body.dark .verify-wrap .upload-header svg,
body.theme-dark .verify-wrap .upload-header svg,
.dark .verify-wrap .upload-header svg,
.theme-dark .verify-wrap .upload-header svg {
  color: #f8fafc !important;
}

html.dark .verify-wrap .upload-header p,
html.theme-dark .verify-wrap .upload-header p,
body.dark .verify-wrap .upload-header p,
body.theme-dark .verify-wrap .upload-header p,
.dark .verify-wrap .upload-header p,
.theme-dark .verify-wrap .upload-header p {
  color: #f8fafc !important;
  font-weight: 700 !important;
}

html.dark .verify-wrap .upload-footer,
html.theme-dark .verify-wrap .upload-footer,
body.dark .verify-wrap .upload-footer,
body.theme-dark .verify-wrap .upload-footer,
.dark .verify-wrap .upload-footer,
.theme-dark .verify-wrap .upload-footer {
  background-color: rgba(239, 68, 68, 0.16) !important;
  color: #e2e8f0 !important;
}

html.dark .verify-wrap .upload-footer p,
html.theme-dark .verify-wrap .upload-footer p,
body.dark .verify-wrap .upload-footer p,
body.theme-dark .verify-wrap .upload-footer p,
.dark .verify-wrap .upload-footer p,
.theme-dark .verify-wrap .upload-footer p {
  color: #e2e8f0 !important;
}

html.dark .verify-wrap .upload-footer svg,
html.theme-dark .verify-wrap .upload-footer svg,
body.dark .verify-wrap .upload-footer svg,
body.theme-dark .verify-wrap .upload-footer svg,
.dark .verify-wrap .upload-footer svg,
.theme-dark .verify-wrap .upload-footer svg {
  fill: #fca5a5 !important;
  color: #fecaca !important;
  background-color: rgba(127, 29, 29, 0.45) !important;
}

html.dark .verify-wrap .preview-right,
html.theme-dark .verify-wrap .preview-right,
body.dark .verify-wrap .preview-right,
body.theme-dark .verify-wrap .preview-right,
.dark .verify-wrap .preview-right,
.theme-dark .verify-wrap .preview-right {
  background: transparent !important;
  box-shadow: none !important;
}

html.dark .verify-wrap .preview-empty-state,
html.theme-dark .verify-wrap .preview-empty-state,
body.dark .verify-wrap .preview-empty-state,
body.theme-dark .verify-wrap .preview-empty-state,
.dark .verify-wrap .preview-empty-state,
.theme-dark .verify-wrap .preview-empty-state {
  --preview-empty-surface: #17191f !important;
  --preview-empty-ink: #f3f4f6 !important;
  --preview-empty-shadow:
    0 0 3px 1px rgba(0, 0, 0, 0.32),
    2px 2px 3px rgba(0, 0, 0, 0.48),
    inset 2px 2px 2px rgba(255, 255, 255, 0.06) !important;
}

html.dark .verify-wrap .stack-card,
html.theme-dark .verify-wrap .stack-card,
body.dark .verify-wrap .stack-card,
body.theme-dark .verify-wrap .stack-card,
.dark .verify-wrap .stack-card,
.theme-dark .verify-wrap .stack-card {
  background: #e2e8f0 !important;
  border-color: #0f172a !important;
  box-shadow: 0 12px 24px rgba(0, 0, 0, 0.45) !important;
}

html.dark .verify-wrap .stack-image-frame,
html.theme-dark .verify-wrap .stack-image-frame,
body.dark .verify-wrap .stack-image-frame,
body.theme-dark .verify-wrap .stack-image-frame,
.dark .verify-wrap .stack-image-frame,
.theme-dark .verify-wrap .stack-image-frame {
  border-color: #0f172a !important;
  background: #cbd5e1 !important;
}

html.dark .verify-wrap .insight-card,
html.theme-dark .verify-wrap .insight-card,
body.dark .verify-wrap .insight-card,
body.theme-dark .verify-wrap .insight-card,
.dark .verify-wrap .insight-card,
.theme-dark .verify-wrap .insight-card {
  --bg: #f8fafc;
  --text: #0f172a;
  --shadow-color: #0f172a;
}

html.dark .verify-wrap .stack-hint-count,
html.theme-dark .verify-wrap .stack-hint-count,
body.dark .verify-wrap .stack-hint-count,
body.theme-dark .verify-wrap .stack-hint-count,
.dark .verify-wrap .stack-hint-count,
.theme-dark .verify-wrap .stack-hint-count {
  color: #cbd5e1 !important;
}
</style>
