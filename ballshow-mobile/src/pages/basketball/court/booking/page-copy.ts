export const basketballCourtBookingPageCopy = {
  topbarEyebrow: '球场服务',
  topbarTitle: '球场预约',
  heroEyebrow: '预约工作台',
  heroTitle: '锁定时段，再补全预约信息',
  heroDescription: '把日期、时段、联系信息和提交反馈压在同一条移动预约链路里，避免表单和时段卡互相打断。',
  heroFootnote: '当前版本会在本机生成正式预约回执，并保留同一时段的登记结果，避免重复提交。',
  previewBadge: '预约摘要',
  submitButton: '登记预约',
  detailButton: '查看球场详情',
  centerButton: '回到球场与赛事',
  errorTitle: '预约数据不可用',
  sections: {
    summary: {
      step: 'SUMMARY',
      title: '先确认预约摘要',
      description: '先把球场、费用和联系人摘要摆正，避免用户在提交前还不清楚自己到底约了什么。'
    },
    date: {
      step: 'DATE',
      title: '切换预约日期',
      description: '把日期选择单独放在一张卡里，后续接入优惠、闭馆或天气规则时不会挤压表单。'
    },
    slot: {
      step: 'SLOT',
      title: '选择预约时段',
      description: '时段卡与表单解耦，用户先完成时间判断，再决定是否继续填写联系人和备注。'
    },
    form: {
      step: 'FORM',
      title: '补全联系人信息',
      description: '把联系人、人数和备注放在最后，确保前面已经锁定好日期和时段。'
    },
    result: {
      step: 'RESULT',
      title: '预约回执',
      description: '提交后会在本机保留一份正式回执，再次进入同一时段时也能直接看到登记结果。'
    }
  },
  contactLabel: '联系人',
  teamSizeLabel: '参赛人数',
  remarkLabel: '训练备注',
  contactPlaceholder: '填写联系人姓名或队名',
  teamSizePlaceholder: '填写到场人数',
  remarkPlaceholder: '补充训练强度、拼场需求或器材说明',
  summaryNotes: [
    '预约页先解决“什么时候来、谁来、有什么要求”，结果会直接沉淀成可回看的回执。',
    '如果还在比较场馆，先回到详情页确认规则，再回来登记，避免出现信息不一致。'
  ]
} as const
