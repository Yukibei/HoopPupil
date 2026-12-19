<script setup lang="ts">
import MobileWorkbenchPageShell from '../../../_components/MobileWorkbenchPageShell.vue'
import MobileWorkbenchSectionCard from '../../../_components/MobileWorkbenchSectionCard.vue'
import MobileStateCard from '../../../_components/MobileStateCard.vue'
import { useCommunityArticleDetailPage } from './useCommunityArticleDetailPage'

const { article, errorMessage } = useCommunityArticleDetailPage()
</script>

<template>
  <MobileWorkbenchPageShell
    class="community-article-detail-page"
    eyebrow="社区专栏"
    :title="article?.title || '专栏详情'"
    :description="article?.subtitle || '把导语、正文与阅读结论收进统一阅读工作台，先稳定内容层级。'"
    :metrics="article?.summaryCards || []"
    footnote="先把阅读骨架稳定下来，收藏、分享和作者主页等延展入口后续再补。"
    show-brand-bar
  >
    <view v-if="errorMessage" class="state-wrap">
      <MobileStateCard title="专栏加载失败" :message="errorMessage" tone="error" />
    </view>

    <template v-else-if="article">
      <MobileWorkbenchSectionCard
        step="导读"
        title="导语与封面"
        description="先交代文章背景、封面与关键标签，让阅读入口更聚焦。"
      >
        <view class="lead-panel">
          <image class="cover-image" :src="article.coverImage" mode="aspectFill" />
          <view class="lead-panel__body">
            <text class="lead-panel__eyebrow">导读</text>
            <text class="lead-text">{{ article.lead }}</text>
            <view class="tag-list">
              <text v-for="item in article.takeawayList" :key="item" class="tag">{{ item }}</text>
            </view>
          </view>
        </view>
      </MobileWorkbenchSectionCard>

        <MobileWorkbenchSectionCard
        v-for="(section, index) in article.sections"
        :key="section.heading"
        :step="`正文 ${index + 1}`"
        :title="section.heading"
        description="把正文按段组织成稳定阅读块，后续扩展目录导航和锚点更容易。"
      >
        <view class="paragraph-list">
          <view v-for="(item, paragraphIndex) in section.paragraphs" :key="`${section.heading}-${paragraphIndex}`" class="paragraph-card">
            <text class="paragraph">{{ item }}</text>
          </view>
        </view>
      </MobileWorkbenchSectionCard>

      <MobileWorkbenchSectionCard
        step="收束"
        title="阅读结论"
        description="用统一收束卡片承接关键结论和后续动作，避免结尾信息散掉。"
      >
        <view class="takeaway-list">
          <view v-for="(item, index) in article.takeawayList" :key="item" class="takeaway-card">
            <text class="takeaway-card__index">0{{ index + 1 }}</text>
            <text class="takeaway-item">{{ item }}</text>
          </view>
        </view>
        <view class="cta-card">
          <text class="cta-card__eyebrow">下一步</text>
          <text class="cta-line">{{ article.ctaLine }}</text>
        </view>
      </MobileWorkbenchSectionCard>
    </template>
  </MobileWorkbenchPageShell>
</template>

<style scoped src="./index.scss" lang="scss"></style>
