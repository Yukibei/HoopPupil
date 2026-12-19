import type {
  NormalizedPoseMatchItem,
  NormalizedPoseMatchResult
} from '../../../../utils/ai/pose.js'
import { resolveBasketballPlayerAvatarUrl } from '../../../../utils/basketball/avatar.js'

interface PoseMatchMetricCard {
  label: string
  value: string
  hint: string
}

export interface PoseMatchCandidateCard {
  key: string
  title: string
  detail: string
  rank: string
  starName: string
  similarityText: string
  templateImg: string
  hasTemplate: boolean
  subtitle: string
  summary: string
  secondaryHint: string
  avatarUrl: string
  hasAvatar: boolean
  teamAbbr: string
  playerId: string
}

export interface PoseMatchActionTile {
  key: string
  title: string
  caption: string
}

export interface PoseMatchPageModel {
  summaryCards: PoseMatchMetricCard[]
  highlightTitle: string
  highlightDetail: string
  candidateCards: PoseMatchCandidateCard[]
  workflowSteps: string[]
  captureTiles: PoseMatchActionTile[]
  captureOverlayText: string
}

const NBA_NAME_ZH_MAP: Record<string, string> = {
  'Stephen Curry': '史蒂芬 · 库里',
  'StephenCurry': '史蒂芬 · 库里',
  'Kevin Durant': '凯文 · 杜兰特',
  'KevinDurant': '凯文 · 杜兰特',
  'Klay Thompson': '克莱 · 汤普森',
  'KlayThompson': '克莱 · 汤普森',
  'Kyrie Irving': '凯里 · 欧文',
  'KyrieIrving': '凯里 · 欧文',
  'LeBron James': '勒布朗 · 詹姆斯',
  'LeBronJames': '勒布朗 · 詹姆斯',
  'Michael Jordan': '迈克尔 · 乔丹',
  'MichaelJordan': '迈克尔 · 乔丹',
  'Kobe Bryant': '科比 · 布莱恩特',
  'KobeBryant': '科比 · 布莱恩特',
  'Giannis Antetokounmpo': '扬尼斯 · 阿德托昆博',
  'GiannisAntetokounmpo': '扬尼斯 · 阿德托昆博',
  'Tim Duncan': '蒂姆 · 邓肯',
  'TimDuncan': '蒂姆 · 邓肯',
  'Hakeem Olajuwon': '哈基姆 · 奥拉朱旺',
  'HakeemOlajuwon': '哈基姆 · 奥拉朱旺'
}

const normalizeNameKey = (value: string) => value.replace(/[\s·.'’-]+/g, '')

const resolveChineseName = (englishName: string, fallback: string) =>
  NBA_NAME_ZH_MAP[englishName] || NBA_NAME_ZH_MAP[normalizeNameKey(englishName)] || fallback || '球星动作模板'

const buildCandidateSummary = (item: NormalizedPoseMatchItem, index: number) => {
  const targetName = item.playerName || item.starName
  if (index === 0) {
    return `${targetName} 当前位列主候选，可优先对照其动作节奏、出手路径和身体延展。`
  }
  return `${targetName} 可作为补充参考模板，适合继续对比动作连贯性与发力结构差异。`
}

const createCandidateCard = (item: NormalizedPoseMatchItem, index: number): PoseMatchCandidateCard => {
  const resolvedAvatarUrl = resolveBasketballPlayerAvatarUrl({
    playerId: item.playerId,
    playerName: item.playerName || item.starName,
    avatarUrl: item.avatarUrl
  })

  const displayName = item.playerName || item.starName
  const subtitle = resolveChineseName(displayName, item.starName)

  return {
    key: item.key,
    title: `${item.rank} / ${item.starName}`,
    detail: `模板风格接近 ${item.starName} 的出手节奏与发力结构，可继续查看报告确认细节。`,
    rank: item.rank,
    starName: displayName,
    similarityText: item.similarityText,
    templateImg: item.templateImg,
    hasTemplate: item.templateImg.length > 0,
    subtitle,
    summary: buildCandidateSummary(item, index),
    secondaryHint: index === 0 ? '主候选模板' : '可作为补充参考模板',
    avatarUrl: resolvedAvatarUrl,
    hasAvatar: resolvedAvatarUrl.length > 0,
    teamAbbr: item.teamAbbr,
    playerId: item.playerId
  }
}

export const buildPoseMatchPageModel = (
  result: NormalizedPoseMatchResult
): PoseMatchPageModel => {
  const topMatch = result.topMatches[0]
  const candidateCards = result.topMatches.map(createCandidateCard)

  return {
    summaryCards: [
      {
        label: '候选球星',
        value: String(candidateCards.length),
        hint: '独立匹配页只保留最核心的参考模板'
      },
      {
        label: '最佳相似度',
        value: topMatch?.similarityText || '--',
        hint: topMatch ? topMatch.starName : '完成一次匹配后自动更新'
      },
      {
        label: '处理耗时',
        value: result.costText,
        hint: '图片匹配结果可直接继续进入报告页'
      }
    ],
    highlightTitle: topMatch
      ? `${topMatch.starName} 是当前动作最值得优先参考的模板`
      : '先完成一次姿态匹配，再挑选参考球星',
    highlightDetail: topMatch
      ? `${topMatch.rank} · 相似度 ${topMatch.similarityText}`
      : '移动端把球星参考拆成独立页面，避免分析页继续堆信息。',
    candidateCards,
    workflowSteps: [
      '上传一张动作截图，优先选择姿态完整、主体清晰的画面。',
      '独立执行球星匹配，只看模板相似度，不在这里混入动作诊断。',
      '确认参考模板后，再回到分析或训练页继续做动作优化。'
    ],
    captureTiles: [
      { key: 'upload', title: '上传截图', caption: 'Action Shot' },
      { key: 'match', title: '发起匹配', caption: 'Run Match' },
      { key: 'template', title: '查看模板', caption: 'Top Result' }
    ],
    captureOverlayText: topMatch ? '模板候选已生成' : '截图已就绪，等待发起匹配'
  }
}
