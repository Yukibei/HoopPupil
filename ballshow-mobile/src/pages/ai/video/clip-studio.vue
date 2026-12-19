<script setup lang="ts">
import { computed } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import MobileWorkbenchPageShell from '../../_components/MobileWorkbenchPageShell.vue'
import MobileWorkbenchSectionCard from '../../_components/MobileWorkbenchSectionCard.vue'
import MobileStateCard from '../../_components/MobileStateCard.vue'
import MobileActionButton from '../../_components/MobileActionButton.vue'
import AiMediaCard from '../_components/shared/AiMediaCard.vue'
import AiTipChipRow from '../_components/shared/AiTipChipRow.vue'
import { useClipStudioPage } from '../../../hooks/ai/video/clip'
import { useAuthStore } from '../../../store/auth'
import { getCurrentPageUrl, openLoginPage } from '../../../utils/auth'

const authStore = useAuthStore()
const {
  selectedVideoPath,
  submittingAnalyze,
  submittingCompose,
  errorMessage,
  currentTask,
  editingEvents,
  globalConfig,
  phase,
  isEditing,
  isComposing,
  isDone,
  isAnalyzing,
  selectedCount,
  chooseVideo,
  submitAnalyze,
  submitCompose,
  toggleEvent,
  updateEventField,
  selectAll,
  clearSelection,
  updateGlobalConfig,
  isLoggedIn
} = useClipStudioPage()

const studioTips = ['上传比赛素材', '识别关键事件', '逐条编辑后合成']
const ratioOptions = [
  { key: '16:9', label: '横屏 16:9' },
  { key: '9:16', label: '竖屏 9:16' },
  { key: '1:1', label: '方形 1:1' }
]
const bgmOptions = [
  { key: 'none', label: '不加 BGM' },
  { key: 'preset_pump_01', label: '燃·热血鼓点' },
  { key: 'preset_pump_02', label: '燃·EDM 电子' },
  { key: 'preset_chill_01', label: '复盘·舒缓' },
  { key: 'preset_solo_01', label: '街头·个人秀' },
  { key: 'preset_short_01', label: '短视频·史诗向' }
]
const templateOptions = [
  { key: '', label: '不套模板' },
  { key: 'mixtape', label: '🔥燃 Mixtape' },
  { key: 'tactical-review', label: '📊战术复盘' },
  { key: 'player-solo', label: '👤个人秀' },
  { key: 'tutorial', label: '🎓教学集锦' },
  { key: 'vertical-short', label: '📱竖屏短视频' }
]
const speedPresets = [0.5, 0.75, 1.0, 1.5, 2.0]

const heroTitle = computed(() => {
  if (isDone.value) return '集锦合成完成'
  if (isComposing.value) return '正在合成成品'
  if (isEditing.value) return `编辑中：已勾选 ${selectedCount.value} / ${editingEvents.value.length}`
  if (isAnalyzing.value) return '正在识别得分事件'
  return selectedVideoPath.value ? '素材已就绪' : '智能剪辑工作室'
})
const heroDescription = computed(() => {
  if (isDone.value) return '查看右下方视频成品,或调整事件后重新合成。'
  if (isComposing.value) return '后端正在按你勾选的事件渲染最终视频,通常 15s 内完成。'
  if (isEditing.value)
    return '勾选要保留的事件,微调前后秒数 / 速度 / 字幕,然后一键合成。'
  if (isAnalyzing.value) return '识别完成后会自动进入编辑阶段,无须等待人工。'
  return '上传比赛视频后,系统会先识别得分事件,你可以逐条编辑后再合成成片。'
})
const heroMetrics = computed(() => [
  {
    value: String(editingEvents.value.length),
    label: '识别事件',
    hint: isEditing.value ? '可选' : '等待识别'
  },
  { value: String(selectedCount.value), label: '已勾选', hint: '将进入合成' },
  {
    value: currentTask.value?.progressText || '--',
    label: '当前进度',
    hint: currentTask.value?.phaseLabel || '等待提交'
  }
])
const heroFootnote = computed(() => {
  if (currentTask.value) {
    return `${currentTask.value.phaseLabel} · ${currentTask.value.summaryText}`
  }
  return '识别 + 合成两步独立,改一次配置无须重跑识别。'
})

const openLogin = () => openLoginPage({ redirect: getCurrentPageUrl() })

const handleSpeedChange = (key: string, speed: number) => {
  updateEventField(key, 'speed', speed)
}

const handlePreSecChange = (key: string, e: { detail: { value: number } }) => {
  updateEventField(key, 'preSec', Number(e.detail.value))
}

const handlePostSecChange = (key: string, e: { detail: { value: number } }) => {
  updateEventField(key, 'postSec', Number(e.detail.value))
}

const handleTitleInput = (key: string, e: { detail: { value: string } }) => {
  updateEventField(key, 'title', e.detail.value || '')
}

onShow(() => {
  authStore.bootstrap()
})
</script>

<template>
  <MobileWorkbenchPageShell
    eyebrow="智能剪辑工作室"
    :title="heroTitle"
    :description="heroDescription"
    :metrics="heroMetrics"
    :footnote="heroFootnote"
    show-brand-bar
  >
    <view v-if="!isLoggedIn" class="state-wrap">
      <MobileStateCard
        title="登录后继续使用"
        message="登录后可上传比赛视频、编辑得分事件、合成自定义集锦。"
        button-text="去登录"
        @action="openLogin"
      />
    </view>
    <template v-else>
      <view v-if="errorMessage" class="state-wrap">
        <MobileStateCard title="当前提示" :message="errorMessage" tone="error" />
      </view>

      <!-- 阶段 1: 选素材 + 识别 -->
      <MobileWorkbenchSectionCard
        v-if="!currentTask || !isEditing"
        step="1"
        title="选择素材并识别得分事件"
        description="工作室会先跑识别,得到事件清单后再进入编辑阶段。"
      >
        <AiTipChipRow :items="studioTips" />
        <AiMediaCard
          v-if="selectedVideoPath"
          :src="selectedVideoPath"
          kind="video"
          title="本轮上传素材"
          description="识别完成后将进入事件编辑"
          flush
        />
        <view v-else class="material-empty">
          <text class="material-empty__title">还没有选择视频素材</text>
          <text class="material-empty__desc">支持从相册或相机选择最长 3 分钟的比赛片段。</text>
        </view>
        <view class="action-row">
          <MobileActionButton compact variant="ghost" @tap="chooseVideo">
            {{ selectedVideoPath ? '重新选择视频' : '选择视频' }}
          </MobileActionButton>
          <MobileActionButton
            compact
            :loading="submittingAnalyze"
            :disabled="submittingAnalyze || !selectedVideoPath"
            @tap="submitAnalyze"
          >
            {{ submittingAnalyze ? '识别中...' : '开始识别事件' }}
          </MobileActionButton>
        </view>
        <view v-if="isAnalyzing" class="phase-hint">
          <text>{{ currentTask?.phaseLabel || '识别中' }} · {{ currentTask?.progressText || '0%' }}</text>
        </view>
      </MobileWorkbenchSectionCard>

      <!-- 阶段 2: 全局配置 -->
      <MobileWorkbenchSectionCard
        v-if="isEditing || isComposing || isDone"
        step="2"
        title="全局配置"
        description="模板套用全部默认值,你可以再单独改某个事件。"
      >
        <view class="config-row">
          <text class="config-row__label">模板</text>
          <view class="chip-row">
            <text
              v-for="item in templateOptions"
              :key="item.key || 'none'"
              class="chip"
              :class="{ 'chip--active': globalConfig.template === item.key }"
              @tap="updateGlobalConfig('template', item.key)"
            >
              {{ item.label }}
            </text>
          </view>
        </view>
        <view class="config-row">
          <text class="config-row__label">输出比例</text>
          <view class="chip-row">
            <text
              v-for="item in ratioOptions"
              :key="item.key"
              class="chip"
              :class="{ 'chip--active': globalConfig.ratio === item.key }"
              @tap="updateGlobalConfig('ratio', item.key as any)"
            >
              {{ item.label }}
            </text>
          </view>
        </view>
        <view class="config-row">
          <text class="config-row__label">背景音乐</text>
          <view class="chip-row">
            <text
              v-for="item in bgmOptions"
              :key="item.key"
              class="chip"
              :class="{ 'chip--active': globalConfig.bgm === item.key }"
              @tap="updateGlobalConfig('bgm', item.key)"
            >
              {{ item.label }}
            </text>
          </view>
        </view>
      </MobileWorkbenchSectionCard>

      <!-- 阶段 2: 事件清单 -->
      <MobileWorkbenchSectionCard
        v-if="isEditing || isComposing"
        step="3"
        :title="`事件清单 (${selectedCount} / ${editingEvents.length} 已选)`"
        description="勾选要保留的事件,展开可微调前后秒数 / 播放速度 / 字幕。"
      >
        <view class="action-row action-row--single">
          <MobileActionButton compact variant="ghost" @tap="selectAll">全选</MobileActionButton>
          <MobileActionButton compact variant="ghost" @tap="clearSelection">清空</MobileActionButton>
        </view>
        <view v-if="!editingEvents.length" class="result-empty">
          <text class="result-empty__title">没有识别到可用事件</text>
          <text class="result-empty__desc">请尝试更换素材,或回到首步重新上传。</text>
        </view>
        <view v-else class="event-list">
          <view
            v-for="evt in editingEvents"
            :key="evt.key"
            class="event-item"
            :class="{ 'event-item--selected': evt.selected }"
          >
            <view class="event-item__head" @tap="toggleEvent(evt.key)">
              <view class="event-item__checkbox" :class="{ 'event-item__checkbox--on': evt.selected }">
                <text v-if="evt.selected">✓</text>
              </view>
              <view class="event-item__main">
                <text class="event-item__time">{{ evt.timeText }}</text>
                <text class="event-item__player">{{ evt.playerLabel }}</text>
                <text class="event-item__meta">{{ evt.levelLabel }} · 置信 {{ evt.confidenceText }}</text>
              </view>
            </view>
            <view v-if="evt.selected" class="event-item__editor">
              <view class="editor-field">
                <text class="editor-field__label">前置 {{ evt.preSec.toFixed(1) }}s</text>
                <slider
                  :value="evt.preSec"
                  :min="0.5"
                  :max="5.0"
                  :step="0.5"
                  activeColor="#2453ff"
                  backgroundColor="#dbeafe"
                  @change="(e: any) => handlePreSecChange(evt.key, e)"
                />
              </view>
              <view class="editor-field">
                <text class="editor-field__label">后置 {{ evt.postSec.toFixed(1) }}s</text>
                <slider
                  :value="evt.postSec"
                  :min="0.5"
                  :max="5.0"
                  :step="0.5"
                  activeColor="#2453ff"
                  backgroundColor="#dbeafe"
                  @change="(e: any) => handlePostSecChange(evt.key, e)"
                />
              </view>
              <view class="editor-field">
                <text class="editor-field__label">速度</text>
                <view class="chip-row chip-row--compact">
                  <text
                    v-for="speed in speedPresets"
                    :key="speed"
                    class="chip chip--small"
                    :class="{ 'chip--active': Math.abs(evt.speed - speed) < 0.01 }"
                    @tap="handleSpeedChange(evt.key, speed)"
                  >
                    {{ speed }}x
                  </text>
                </view>
              </view>
              <view class="editor-field">
                <text class="editor-field__label">字幕</text>
                <input
                  class="editor-field__input"
                  :value="evt.title"
                  placeholder="可选,如:韦德式压哨"
                  @input="(e: any) => handleTitleInput(evt.key, e)"
                />
              </view>
            </view>
          </view>
        </view>
      </MobileWorkbenchSectionCard>

      <!-- 阶段 2: 合成按钮 -->
      <view v-if="isEditing" class="action-row action-row--bottom">
        <MobileActionButton
          :loading="submittingCompose"
          :disabled="submittingCompose || selectedCount === 0"
          @tap="submitCompose"
        >
          {{ submittingCompose ? '合成中...' : `合成成品（${selectedCount} 段）` }}
        </MobileActionButton>
      </view>

      <!-- 合成结果 -->
      <MobileWorkbenchSectionCard
        v-if="isDone && currentTask"
        step="4"
        title="合成结果"
        description="不满意可改动配置后再次提交合成,无需重跑识别。"
      >
        <video
          v-if="currentTask.outputVideoUrl"
          class="video-player"
          :src="currentTask.outputVideoUrl"
          controls
          object-fit="contain"
        />
        <view v-else class="result-empty">
          <text class="result-empty__title">合成完成,但未获取到视频地址</text>
          <text class="result-empty__desc">请刷新或重新合成。</text>
        </view>
        <view class="action-row">
          <MobileActionButton compact variant="ghost" @tap="submitCompose">
            重新合成
          </MobileActionButton>
        </view>
      </MobileWorkbenchSectionCard>
    </template>
  </MobileWorkbenchPageShell>
</template>

<style scoped src="./clip-studio.scss" lang="scss"></style>
