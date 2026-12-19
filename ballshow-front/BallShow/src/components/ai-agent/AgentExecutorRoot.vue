<template>
  <div class="agent-executor-root" aria-hidden="true">
    <AgentCursor
      :visible="cursor.visible.value"
      :position="cursor.position.value"
      :target-frame="cursor.targetFrame.value"
      :state="cursor.state.value"
      :show-ripple="cursor.showRipple.value"
      :show-circle="cursor.showCircle.value"
      :show-place="cursor.showPlace.value"
    />
  </div>
</template>

<script setup>
import { onBeforeUnmount, onMounted, provide } from 'vue'
import { useRouter } from 'vue-router'
import AgentCursor from './cursor/AgentCursor.vue'
import { useAgentCursor } from './cursor/useAgentCursor'

// ── 静态适配器 (已有页面，向后兼容) ──
import homePageAdapter from './page-adapters/homePageAdapter.js'
import poseMatchAdapter from './page-adapters/poseMatchAdapter.js'
import shootingLabAdapter from './page-adapters/shootingLabAdapter.js'
import reidImageSearchAdapter from './page-adapters/reidImageSearchAdapter.js'
import reidVideoSearchAdapter from './page-adapters/reidVideoSearchAdapter.js'
import shotChartAdapter from './page-adapters/shotChartAdapter.js'
import userProfileAdapter from './page-adapters/userProfileAdapter.js'
import marketAdapter from './page-adapters/marketAdapter.js'
import communityPostAdapter from './page-adapters/communityPostAdapter.js'
import poseTrainingAdapter from './page-adapters/poseTrainingAdapter.js'
import poseAnalyzeAdapter from './page-adapters/poseAnalyzeAdapter.js'
import communityPostEditAdapter from './page-adapters/communityPostEditAdapter.js'

// ── Manifest 系统 (新页面通过 manifest 自注册，无需逐个写 adapter) ──
import { registerManifest } from './manifest/manifestRegistry.js'
import { createUniversalAdapterForManifest } from './page-adapters/universalAdapter.js'
import aiVideoManifest from './manifests/aiVideoManifest.js'
import aiAvatarManifest from './manifests/aiAvatarManifest.js'
import scoutManifest from './manifests/scoutManifest.js'
import shoeVerifyManifest from './manifests/shoeVerifyManifest.js'
import playerPkManifest from './manifests/playerPkManifest.js'
import reidExplainManifest from './manifests/reidExplainManifest.js'
import reidCompareManifest from './manifests/reidCompareManifest.js'
import newsManifest from './manifests/newsManifest.js'
import { createBrowserPageContext } from './page-contexts/browserPageContext.js'
import { registerAgentPageContext, unregisterAgentPageContext } from './support/agentPageContextRegistry.js'

import {
  clearAgentActionHandler,
  DEFAULT_AGENT_ACTION_HANDLER_KEY,
  setAgentActionHandler,
  setAgentRunLifecycleCallbacks,
  clearAgentRunLifecycleCallbacks
} from './support/agentActionBus'
import { createAgentActionRegistry } from './support/agentActionRegistry'
import { useAgentExecutor } from './useAgentExecutor'

const router = useRouter()
const registry = createAgentActionRegistry()
const cursor = useAgentCursor()

// 静态适配器列表 (向后兼容)
const staticAdapters = [
  homePageAdapter, userProfileAdapter, reidVideoSearchAdapter,
  reidImageSearchAdapter, poseMatchAdapter,
  shotChartAdapter, shootingLabAdapter, marketAdapter,
  communityPostAdapter, communityPostEditAdapter, poseTrainingAdapter,
  poseAnalyzeAdapter
]

// Manifest 列表 → 自动生成 universal adapter
const manifests = [
  aiVideoManifest, aiAvatarManifest, scoutManifest,
  shoeVerifyManifest, playerPkManifest, reidExplainManifest,
  reidCompareManifest, newsManifest
]

const manifestAdapters = manifests.map(m => createUniversalAdapterForManifest(m))
const browserPageManifest = { pageKey: 'browser-page', title: '当前页面' }
const browserPageContext = createBrowserPageContext(router)
const allAdapters = [
  ...staticAdapters,
  ...manifestAdapters,
  createUniversalAdapterForManifest(browserPageManifest)
]

const executor = useAgentExecutor({
  router,
  registry,
  cursor
})
const unregisterAdapters = []
const handlerKeys = [DEFAULT_AGENT_ACTION_HANDLER_KEY]

// 通过 provide 向下游组件暴露光标控制 API
provide('agentCursor', cursor)

onMounted(() => {
  // 注册所有 manifest 到全局注册表 (供 capabilityDirectory / scenarioScripts 动态查询)
  manifests.forEach(m => registerManifest(m))
  registerAgentPageContext(browserPageManifest.pageKey, browserPageContext)

  // 注册所有适配器 (静态 + manifest 生成)
  allAdapters.forEach((adapter) => {
    unregisterAdapters.push(registry.registerAdapter(adapter))
    handlerKeys.push(adapter.pageKey)
    setAgentActionHandler(adapter.pageKey, executor.executeAction)
  })
  setAgentActionHandler(DEFAULT_AGENT_ACTION_HANDLER_KEY, executor.executeAction)

  // 注册光标生命周期：run 开始时 show，结束时 hide
  setAgentRunLifecycleCallbacks({
    onRunStart: () => cursor.show(),
    onRunEnd: () => cursor.hide()
  })
})

onBeforeUnmount(() => {
  unregisterAgentPageContext(browserPageManifest.pageKey)
  unregisterAdapters.splice(0).forEach((unregister) => unregister())
  handlerKeys.splice(0).forEach((handlerKey) => clearAgentActionHandler(handlerKey))
  clearAgentRunLifecycleCallbacks()
})
</script>
