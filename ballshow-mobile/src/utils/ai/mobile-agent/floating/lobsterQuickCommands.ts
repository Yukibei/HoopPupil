export interface LobsterQuickCommand {
  prompt: string
  capabilityKey: string
}

export const lobsterQuickCommands: LobsterQuickCommand[] = [
  {
    prompt: '帮我发帖，今天测试app',
    capabilityKey: 'community-create'
  },
  {
    prompt: '帮我看今日比赛',
    capabilityKey: 'basketball-today'
  },
  {
    prompt: '我要发布球鞋 科比6 42码 999元 九成新',
    capabilityKey: 'market-publish'
  },
  {
    prompt: '上传图片找球员',
    capabilityKey: 'reid-index'
  },
  {
    prompt: '开始互动训练',
    capabilityKey: 'interactive-training'
  }
]

export const getLobsterQuickCommandPrompts = () =>
  lobsterQuickCommands.map((item) => item.prompt)
