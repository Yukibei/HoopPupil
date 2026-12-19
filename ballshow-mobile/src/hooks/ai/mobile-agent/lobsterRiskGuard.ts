import type { Ref } from 'vue'
import type { MobileAgentStatus } from '../../../utils/ai/mobile-agent/actionTypes.js'

const HIGH_RISK_BLOCK_MESSAGE =
  '这个操作需要你手动完成。我可以帮你找到相关页面，但不会静默支付、下单、退款或删除。'

interface LobsterRiskTimelineLike {
  block: (title: string, description: string) => void
}

interface LobsterHighRiskHandoffPatch {
  answerPreview?: string
  lastResult?: string
}

export interface ApplyLobsterHighRiskBlockOptions {
  answerText: Ref<string>
  status: Ref<MobileAgentStatus>
  statusText: Ref<string>
  inputVisible: Ref<boolean>
  automationTimeline: LobsterRiskTimelineLike
  updateHandoff: (patch: LobsterHighRiskHandoffPatch) => void
  resetChatSoon: () => void
}

export const applyLobsterHighRiskBlock = ({
  answerText,
  status,
  statusText,
  inputVisible,
  automationTimeline,
  updateHandoff,
  resetChatSoon
}: ApplyLobsterHighRiskBlockOptions) => {
  answerText.value = HIGH_RISK_BLOCK_MESSAGE
  updateHandoff({
    answerPreview: HIGH_RISK_BLOCK_MESSAGE,
    lastResult: '已阻断高风险静默动作'
  })
  status.value = 'failed'
  statusText.value = '需要你手动确认'
  automationTimeline.block('安全边界', HIGH_RISK_BLOCK_MESSAGE)
  inputVisible.value = true
  resetChatSoon()
}
