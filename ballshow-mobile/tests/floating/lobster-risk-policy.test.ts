import type { Ref } from 'vue'
import type {
  MobileAgentAction,
  MobileAgentStatus
} from '../../src/utils/ai/mobile-agent/actionTypes.js'
import { resolveCatalogRiskLevel } from '../../src/utils/ai/mobile-agent/catalog/capabilityCatalog.js'
import {
  buildConfirmRequest,
  resolveActionRiskLevel
} from '../../src/utils/ai/mobile-agent/riskPolicy.js'
import { applyLobsterHighRiskBlock } from '../../src/hooks/ai/mobile-agent/lobsterRiskGuard.js'

const assertEqual = (actual: unknown, expected: unknown, message: string) => {
  if (actual !== expected) {
    throw new Error(`${message}: expected ${String(expected)}, received ${String(actual)}`)
  }
}

const assertTruthy = (value: unknown, message: string) => {
  if (!value) {
    throw new Error(message)
  }
}

const createAction = (
  kind: MobileAgentAction['kind'],
  summary: string,
  riskLevel?: MobileAgentAction['payload']['riskLevel']
): MobileAgentAction => ({
  actionId: `risk-${kind}`,
  kind,
  summary,
  payload: {
    pageKey: 'community-create',
    riskLevel
  }
})

const expectCatalogRiskKeywords = () => {
  assertEqual(resolveCatalogRiskLevel('帮我下单这双鞋'), 'high', 'order should be high risk')
  assertEqual(resolveCatalogRiskLevel('删除这条社区帖'), 'high', 'delete should be high risk')
  assertEqual(resolveCatalogRiskLevel('帮我发帖：今天测试 app'), 'medium', 'post should be medium risk')
  assertEqual(resolveCatalogRiskLevel('上传图片识别球员'), null, 'safe reid upload prompt should stay low risk')
  assertEqual(resolveCatalogRiskLevel('上传一张图给我看动作'), null, 'safe pose review upload prompt should stay low risk')
  assertEqual(resolveCatalogRiskLevel('生成 AI 头像'), null, 'avatar generation with selected image should stay low risk')
  assertEqual(resolveCatalogRiskLevel('球探对标'), null, 'scout match should stay low risk')
  assertEqual(resolveCatalogRiskLevel('上传一张图片'), 'medium', 'generic upload prompt should stay medium risk')
}

const expectActionRiskLevels = () => {
  assertEqual(resolveActionRiskLevel(createAction('navigate', '打开页面')), 'low', 'navigate should be low risk')
  assertEqual(resolveActionRiskLevel(createAction('set_field', '填写正文')), 'medium', 'set field should be medium risk')
  assertEqual(resolveActionRiskLevel(createAction('trigger_button', '立即购买')), 'high', 'summary keyword should raise risk')
  assertEqual(resolveActionRiskLevel(createAction('complete_task', '强制高风险', 'high')), 'high', 'payload risk wins')
}

const expectConfirmRequestForMediumAction = () => {
  const action = createAction('upload_user_asset', '上传图片进行识别')
  const confirm = buildConfirmRequest(action)
  assertEqual(confirm.confirmText, '上传并识别', 'upload confirm text')
  assertTruthy(confirm.steps?.some((step) => step.includes('不会自动发布')), 'upload should explain safety boundary')
}

const expectHighRiskBlockUsesFailedStatus = () => {
  const answerText = { value: '' } as Ref<string>
  const status = { value: 'idle' } as Ref<MobileAgentStatus>
  const statusText = { value: '' } as Ref<string>
  const inputVisible = { value: false } as Ref<boolean>
  let blockTitle = ''
  let resetCalled = false

  applyLobsterHighRiskBlock({
    answerText,
    status,
    statusText,
    inputVisible,
    automationTimeline: {
      block: (title) => {
        blockTitle = title
      }
    },
    updateHandoff: () => undefined,
    resetChatSoon: () => {
      resetCalled = true
    }
  })

  assertEqual(status.value, 'failed', 'high risk block should not be marked done')
  assertEqual(statusText.value, '需要你手动确认', 'high risk status text')
  assertEqual(inputVisible.value, true, 'high risk block should keep input visible')
  assertEqual(blockTitle, '安全边界', 'high risk block should update timeline')
  assertEqual(resetCalled, true, 'high risk block should still auto reset later')
}

const run = () => {
  expectCatalogRiskKeywords()
  expectActionRiskLevels()
  expectConfirmRequestForMediumAction()
  expectHighRiskBlockUsesFailedStatus()
  console.log('Lobster risk policy tests passed.')
}

run()
