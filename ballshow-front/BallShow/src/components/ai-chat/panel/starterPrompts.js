function normalizeText(value) {
  return typeof value === 'string' ? value.trim() : ''
}

export const AI_STARTER_PROMPTS = Object.freeze([
  Object.freeze({
    id: 'shooting-practice',
    group: 'guide',
    label: '投篮训练',
    description: '安排一次 20 分钟的个人投篮练习',
    content: '我有一个篮球和半场，想提高投篮稳定性。请直接给我一份 20 分钟的单人训练计划，列出每组用时、出手次数和动作要点。'
  }),
  Object.freeze({
    id: 'community-publish',
    group: 'guide',
    label: '帮我发帖',
    description: '整理帖子草稿，确认后再发布',
    content: '帮我写一条社区动态。先问我主题和要点，整理成草稿让我确认后再发布。'
  }),
  Object.freeze({
    id: 'shoe-verify',
    group: 'guide',
    label: '球鞋鉴定',
    description: '上传多角度照片，进入 AI 鉴定',
    content: '帮我鉴定这双球鞋。先引导我上传鞋头、鞋侧、鞋标和鞋底照片，再打开球鞋市场的 AI 鉴定页。'
  }),
  Object.freeze({
    id: 'shoe-order',
    group: 'guide',
    label: '球鞋市场',
    description: '打开商城，按品牌、价格和尺码筛选',
    content: '打开球鞋市场，浏览商品并使用品牌、价格和尺码筛选。'
  }),
  Object.freeze({
    id: 'court-booking',
    group: 'guide',
    label: '预约球馆',
    description: '查询可用时段，确认后提交预约',
    content: '帮我预约篮球场。先询问所在区域、日期和时间，再查询可用球馆及时段；提交前把球馆、日期和时间列出来让我确认。'
  })
])

export function shouldShowStarterPrompts({ loading, errorMessage, messages }) {
  if (Boolean(loading)) {
    return false
  }

  if (normalizeText(errorMessage)) {
    return false
  }

  return !Array.isArray(messages) || messages.length === 0
}
