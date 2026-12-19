import { listMarketShoes } from '../../../../api/market/index.js'
import { normalizeMarketShoe } from '../../../market/index.js'
import { MARKET_PAGE_ROUTES } from '../../../pageRoutes.js'
import { resolveErrorMessage } from '../../../format.js'
import type { MobileAgentAction, MobileAgentExecutionResult } from '../actionTypes.js'
import type { MobileAgentSnapshot, MobilePageResult } from '../observer/mobilePageSnapshotTypes.js'
import type { MobilePageAgentAdapter } from '../registry/mobilePageAdapterTypes.js'

const TARGETS = [
  {
    targetKey: 'on-sale-shoes',
    label: '在售球鞋',
    kind: 'result' as const,
    enabled: true,
    visible: true,
    hint: '读取当前在售球鞋数量和热门鞋款'
  },
  {
    targetKey: 'market-tools',
    label: '市集工具',
    kind: 'section' as const,
    enabled: true,
    visible: true,
    hint: '定位趋势、鉴定和售后工具'
  }
]

const buildSnapshot = async (): Promise<MobileAgentSnapshot> => {
  try {
    const response = await listMarketShoes({
      pageNum: 1,
      pageSize: 5,
      status: '0'
    })
    const shoes = (response.rows || []).map(normalizeMarketShoe)
    const shoeLine = shoes
      .slice(0, 3)
      .map((item) => `${item.shoeName}（${item.brand}，${item.priceText}，${item.conditionLabel}）`)
      .join('；')
    const result: MobilePageResult = {
      resultKey: 'market-on-sale-shoes',
      title: '球鞋市集',
      summary: shoes.length
        ? `当前读取到 ${response.total || shoes.length} 双在售球鞋。推荐关注：${shoeLine}`
        : '当前暂未读取到在售球鞋，可进入市集调整筛选或查看趋势工具。',
      detail: '购买、下单、支付必须由用户在页面内手动确认。'
    }

    return {
      route: MARKET_PAGE_ROUTES.center,
      pageKey: 'market-center',
      title: '球鞋市集',
      ready: true,
      summary: '可浏览在售球鞋、价格走势、鉴定担保和售后入口。',
      capabilities: [
        {
          key: 'read-market-shoes',
          label: '读取在售球鞋',
          description: '读取在售球鞋数量和前几双推荐鞋款。',
          actionKinds: ['read_result_summary'],
          riskLevel: 'low'
        },
        {
          key: 'focus-market-tools',
          label: '定位市集工具',
          description: '定位到趋势、鉴定和售后工具入口。',
          actionKinds: ['focus_section'],
          riskLevel: 'low'
        }
      ],
      targets: TARGETS,
      result
    }
  } catch (error) {
    return {
      route: MARKET_PAGE_ROUTES.center,
      pageKey: 'market-center',
      title: '球鞋市集',
      ready: true,
      summary: resolveErrorMessage(error, '球鞋市集摘要暂时读取失败，可先进入市集页面浏览。'),
      capabilities: [],
      targets: TARGETS
    }
  }
}

const ok = (
  action: MobileAgentAction,
  message: string,
  snapshot: MobileAgentSnapshot
): MobileAgentExecutionResult => ({
  actionId: action.actionId,
  status: 'ok',
  message,
  resultSummary: snapshot.result?.summary || snapshot.summary,
  snapshotSummary: snapshot.summary
})

export const marketCenterAdapter: MobilePageAgentAdapter = {
  pageKey: 'market-center',
  routes: [MARKET_PAGE_ROUTES.center],
  observe: buildSnapshot,
  execute: async (action) => {
    const snapshot = await buildSnapshot()
    if (action.kind === 'read_result_summary') {
      return ok(action, '已读取球鞋市集摘要', snapshot)
    }
    if (action.kind === 'focus_section') {
      return ok(action, '已定位到球鞋市集工具入口', snapshot)
    }
    return {
      actionId: action.actionId,
      status: 'blocked',
      message: '球鞋市集暂不支持这个自动动作'
    }
  }
}
