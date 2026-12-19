<script setup lang="ts">
import MobileActionButton from '../../../_components/MobileActionButton.vue'
import MobileWorkbenchSectionCard from '../../../_components/MobileWorkbenchSectionCard.vue'
import type { NormalizedMarketVerifyCandidate, NormalizedMarketVerifyResult } from '../../../../utils/market'

interface InsightGroup {
  key: string
  title: string
  tone: 'safe' | 'info' | 'danger'
  items: string[]
}

defineProps<{
  result: NormalizedMarketVerifyResult | null
  verifying: boolean
  canVerify: boolean
  visibleCandidates: NormalizedMarketVerifyCandidate[]
  insightGroups: InsightGroup[]
}>()

defineEmits<{
  (event: 'verify'): void
}>()
</script>

<template>
  <MobileWorkbenchSectionCard
    step="RESULT"
    title="AI 鉴定结论"
    description="主结果卡负责承接真假判断、款式识别、目录命中和模型信息，不再把关键结论拆散。"
  >
    <view v-if="result" class="verdict-card" :class="`verdict-card--${result.verdictTone}`">
      <view class="verdict-card__main">
        <view class="verdict-card__copy">
          <text class="verdict-card__eyebrow">Authentication Result</text>
          <text class="verdict-card__title">{{ result.verdictLabel }}</text>
          <text class="verdict-card__summary">{{ result.authenticitySummary }}</text>
          <text class="verdict-card__meta">{{ result.brand }} · {{ result.series }} · {{ result.styleName }}</text>
          <view class="verdict-tag-row">
            <text class="verdict-tag-row__item">{{ result.styleCode }}</text>
            <text class="verdict-tag-row__item">{{ result.colorway }}</text>
            <text class="verdict-tag-row__item">{{ result.referenceCatalogLabel }}</text>
          </view>
        </view>
        <view class="verdict-card__score">
          <text class="verdict-card__score-value">{{ result.confidenceText }}</text>
          <text class="verdict-card__score-label">可信度</text>
        </view>
      </view>

      <view class="verdict-detail-grid">
        <view class="verdict-detail">
          <text class="verdict-detail__label">参考目录</text>
          <text class="verdict-detail__value">{{ result.matchedCatalog }}</text>
        </view>
        <view class="verdict-detail">
          <text class="verdict-detail__label">分析模型</text>
          <text class="verdict-detail__value">{{ result.serviceModel }}</text>
        </view>
        <view class="verdict-detail">
          <text class="verdict-detail__label">识别鞋款</text>
          <text class="verdict-detail__value">{{ result.styleName }}</text>
        </view>
        <view class="verdict-detail">
          <text class="verdict-detail__label">样本数量</text>
          <text class="verdict-detail__value">{{ result.imageCount }} 张</text>
        </view>
      </view>

      <view class="verdict-note">
        <text class="verdict-note__line">{{ result.styleSummary }}</text>
        <text class="verdict-note__line">{{ result.remark }}</text>
      </view>
    </view>

    <view v-else class="result-empty">
      <text class="result-empty__title">还没有鉴定结果</text>
      <text class="result-empty__desc">先补齐关键样本，再由 AI 生成真假判断、候选鞋款和风险提示。</text>
      <view class="section-action-row">
        <MobileActionButton compact :loading="verifying" :disabled="!canVerify" @tap="$emit('verify')">
          {{ verifying ? '鉴定中...' : '开始鉴定' }}
        </MobileActionButton>
      </view>
    </view>
  </MobileWorkbenchSectionCard>

  <MobileWorkbenchSectionCard
    v-if="result?.features.length"
    step="SCORE"
    title="维度评分"
    description="把鞋面、做工、材料等维度改成稳定卡片，不再堆成松散的纯文本列表。"
  >
    <view class="feature-grid">
      <view v-for="item in result.features" :key="item.name" class="feature-card">
        <view class="feature-card__head">
          <text class="feature-card__name">{{ item.name }}</text>
          <text class="feature-card__score">{{ item.scoreText }}</text>
        </view>
        <view class="feature-card__track">
          <view class="feature-card__bar" :style="{ width: item.scoreText }" />
        </view>
      </view>
    </view>
  </MobileWorkbenchSectionCard>

  <MobileWorkbenchSectionCard
    v-if="visibleCandidates.length"
    step="MATCH"
    title="候选鞋款"
    description="主候选和备选鞋款按稳定卡片排布，最多展示 Top 5，避免有效信息被白边吃掉。"
  >
    <view class="candidate-grid">
      <view
        v-for="(item, index) in visibleCandidates"
        :key="`${item.brand}-${item.styleName}-${index}`"
        class="candidate-card"
        :class="{ 'candidate-card--lead': index === 0 }"
      >
        <text class="candidate-card__rank">Top {{ index + 1 }}</text>
        <text class="candidate-card__name">{{ item.styleName }}</text>
        <text class="candidate-card__brand">{{ item.brand }}</text>
        <text class="candidate-card__label">{{ item.label }}</text>
      </view>
    </view>
  </MobileWorkbenchSectionCard>

  <MobileWorkbenchSectionCard
    v-if="insightGroups.length"
    step="INSIGHT"
    title="参考点与风险提示"
    description="把正品参考、图像亮点和风险点拆成不同色阶的观察卡，信息更容易扫读。"
  >
    <view class="insight-grid">
      <view v-for="group in insightGroups" :key="group.key" class="insight-card" :class="`insight-card--${group.tone}`">
        <view class="insight-card__head">
          <text class="insight-card__title">{{ group.title }}</text>
          <text class="insight-card__count">{{ group.items.length }}</text>
        </view>
        <text v-for="item in group.items" :key="item" class="insight-card__item">{{ item }}</text>
      </view>
    </view>
  </MobileWorkbenchSectionCard>
</template>

<style scoped src="./VerifyDecisionPanel.scss" lang="scss"></style>
