export const basketballCourtDetailPageCopy = {
  topbarEyebrow: '球场服务',
  topbarTitle: '球场详情',
  heroEyebrow: '场地工作台',
  heroTitle: '先确认场馆，再进入预约',
  heroDescription: '把球场信息、服务亮点、可预约时段和下一步动作压在同一条移动链路里，避免在详情页和预约页之间来回跳转。',
  heroFootnote: '当前先用稳定样本打磨详情页节奏，后续可以直接接入真实库存、地图与客服能力。',
  featuredBadge: '场馆概览',
  toolbarAvailable: '可约时段',
  bookingButton: '立即预约',
  listButton: '返回场馆列表',
  centerButton: '回到球场与赛事',
  emptySlotTitle: '当前日期暂无可预约时段',
  emptySlotMessage: '可以先切换到其他日期，或返回场馆列表重新选择场地。',
  errorTitle: '未找到对应球场',
  nextNotes: [
    '这页先解决“这家球场值不值得约”的判断，再把真正的下单动作留给预约页完成。',
    '可预约时段保持在同一张卡里，用户切日期时不需要重新寻找入口。',
    '后续接入真实库存后，可以继续把教练、器材和拼场信息前置到这里。'
  ],
  sections: {
    info: {
      step: 'INFO',
      title: '先看场馆概况',
      description: '先把位置、开放时段和到场成本放在一处，帮助用户快速判断是否值得继续往下看。'
    },
    value: {
      step: 'VALUE',
      title: '服务亮点与规则',
      description: '亮点、配套和入场规则集中展示，避免用户在预约前遗漏关键信息。'
    },
    slots: {
      step: 'SLOTS',
      title: '查看可预约时段',
      description: '日期切换和时段卡片放在同一个工作区里，便于直接衔接到预约流程。'
    },
    next: {
      step: 'NEXT',
      title: '下一步动作',
      description: '把回列表、回中心和立即预约放在页尾，减少用户回头找入口的成本。'
    }
  }
} as const
