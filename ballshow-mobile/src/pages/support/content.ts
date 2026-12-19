import { runtimeEnv } from '../../utils/env'

export type SupportMode = 'help' | 'feedback' | 'recover' | 'about'

export interface SupportStat {
  label: string
  value: string
}

export interface SupportModeMeta {
  eyebrow: string
  title: string
  description: string
}

export interface SupportOption {
  key: SupportMode
  label: string
  description: string
}

export interface SupportCardItem {
  title: string
  description: string
  actionLabel?: string
  mode?: SupportMode
}

export const supportModeOptions: SupportOption[] = [
  { key: 'help', label: '帮助', description: '常见问题与操作入口' },
  { key: 'feedback', label: '反馈', description: '把建议同步到建议池' },
  { key: 'recover', label: '找回', description: '账号登录与找回说明' },
  { key: 'about', label: '关于', description: '产品信息与能力范围' }
]

export const supportModeMetaMap: Record<SupportMode, SupportModeMeta> = {
  help: {
    eyebrow: '帮助中心',
    title: '把高频问题和继续动作收在一个地方',
    description: '先看问题归类，再决定跳去登录、继续浏览，还是转到反馈入口。'
  },
  feedback: {
    eyebrow: '意见反馈',
    title: '把问题与建议同步到社区建议池',
    description: '这里不再做假提交。登录后会把反馈以建议帖形式同步到真实社区链路，方便后续集中跟进。'
  },
  recover: {
    eyebrow: '账号找回',
    title: '先确认账号信息，再回到登录或注册',
    description: '当前先提供明确的自助路径和说明，不再弹一句“稍后开放”就结束。'
  },
  about: {
    eyebrow: '关于产品',
    title: `${runtimeEnv.appName} 正在收口成一套完整移动端产品`,
    description: '这里统一说明产品定位、当前能力和可继续使用的核心模块。'
  }
}

export const supportHelpCards: SupportCardItem[] = [
  {
    title: '登录后看不到内容怎么办',
    description: '先重新登录并回到原页面。如果还是没有内容，优先检查账号权限或当前频道是否存在可读数据。',
    actionLabel: '去找回',
    mode: 'recover'
  },
  {
    title: '赛事资讯暂时没有新内容',
    description: '资讯频道已经接通真实接口。如果当前列表为空，说明这个环境下暂时没有同步到新的赛事内容。',
    actionLabel: '去反馈',
    mode: 'feedback'
  },
  {
    title: '想快速回到常用功能',
    description: '消息、社区、球鞋市集、预约订场都已经在 app 内可继续走主链路，不用再回 Web 端兜圈子。'
  }
]

export const supportRecoverNotes = [
  '先尝试你常用的账号名、手机号或最近一次注册时填写的用户名。',
  '如果只是忘记密码，建议先确认是否仍有其他设备保持登录，并优先在已登录状态下修改密码。',
  '如果当前只是想继续体验功能，也可以先注册新账号进入 app，再补做历史资料迁移。'
]

export const supportAboutCards: SupportCardItem[] = [
  {
    title: '当前版本',
    description: 'v2.4.0 · 统一导航、频道首页和主要任务链路已经完成第一轮收口。'
  },
  {
    title: '已覆盖能力',
    description: '首页、资讯、训练、球鞋市集、球场与赛事、社区、消息、我的、登录注册与数据看板都已进入 app。'
  },
  {
    title: '当前阶段重点',
    description: '优先把已有功能做成真实、顺手、可回测的移动端闭环，而不是继续往 app 里搬新的 Web 一级模块。'
  }
]
