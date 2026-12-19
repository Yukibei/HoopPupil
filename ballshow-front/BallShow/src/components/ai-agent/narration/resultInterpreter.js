/**
 * 根据页面实际数据生成结果解读文案。
 * @param {string} sceneKey - 场景标识: 'reid' | 'pose' | 'report'
 * @param {Object} resultData - 从 pageContext.getResultSummary() 获取的结构化数据
 * @returns {string} 自然语言解读
 */

import { interpretManifestResult, hasManifestInterpreter } from '../manifest/manifestRegistry.js'
function normalizePercent(value) {
  const raw = Number(value)
  if (!Number.isFinite(raw) || raw <= 0) {
    return 0
  }
  const normalized = raw <= 1 ? raw * 100 : raw
  return Math.round(normalized * 10) / 10
}

function summarizeReidResult(resultData) {
  if (Array.isArray(resultData?.segments) && resultData.segments.length > 0) {
    let topTimeRange = ''
    let topConfidence = 0

    for (const segment of resultData.segments) {
      const confidence = normalizePercent(segment?.confidence ?? segment?.score)
      if (confidence > topConfidence) {
        topConfidence = confidence
        topTimeRange = segment?.timeRange || segment?.time_range || ''
      }
    }

    return {
      segmentCount: resultData.segments.length,
      topConfidence,
      topTimeRange
    }
  }

  return {
    segmentCount: Number(resultData?.segmentCount ?? 0),
    topConfidence: normalizePercent(resultData?.topConfidence),
    topTimeRange: resultData?.topTimeRange || ''
  }
}

function summarizePoseResult(resultData) {
  const topMatches = Array.isArray(resultData?.topMatches) ? resultData.topMatches : []
  const topMatch = topMatches[0] || {}

  return {
    actionType: resultData?.actionType || resultData?.action_type || resultData?.actionLabel || '',
    topMatchName: resultData?.topMatchName || resultData?.top_match_name || resultData?.playerName || topMatch?.playerName || topMatch?.starName || '',
    similarity: normalizePercent(resultData?.similarity ?? resultData?.score ?? topMatch?.similarity ?? topMatch?.score ?? topMatch?.overallSimilarity ?? topMatch?.overall_similarity)
  }
}


export function interpretResult(sceneKey, resultData) {
  // R-006 修复: 无结果时如实说明，不掩盖
  if (!resultData) return '操作已完成，但未能读取到页面结果数据。'

  // 通用空结果标记处理
  if (resultData.empty === true) {
    return resultData.message || '当前条件下暂无数据。'
  }

  // 优先查找 manifest 动态注册的解读器
  if (hasManifestInterpreter(sceneKey)) {
    const dynamicResult = interpretManifestResult(sceneKey, resultData)
    if (dynamicResult) return dynamicResult
  }

  if (sceneKey === 'reid') {
    // 兼容视频检索（segments）和图片检索（matchCount）两种数据格式
    if (resultData.matchCount != null || resultData.topPlayerName != null) {
      const count = resultData.matchCount || 0
      if (count === 0) {
        return '图片检索完成，但未匹配到任何球员。可以尝试更换图片或调整检索参数。'
      }
      const name = resultData.topPlayerName || ''
      const score = normalizePercent(resultData.topScore)
      const hasName = name && !name.startsWith('编号')
      // 根据相似度分级描述
      let confidenceDesc
      if (score >= 90) {
        confidenceDesc = '匹配置信度很高'
      } else if (score >= 70) {
        confidenceDesc = '匹配置信度较好'
      } else {
        confidenceDesc = '相似度偏低，建议更换更清晰的图片确认'
      }
      const topDesc = hasName
        ? `最佳匹配为 ${name}（相似度 ${score}%），${confidenceDesc}。`
        : `最佳匹配相似度为 ${score}%，${confidenceDesc}。`
      return `图片检索完成，共匹配到 ${count} 位候选球员。` +
        topDesc +
        (score >= 70 ? '请先确认识别对象，再到 AI 助手查询该球员的真实赛季数据。' : '')
    }
    const { segmentCount, topConfidence, topTimeRange } = summarizeReidResult(resultData)
    return `检索完成，共识别出 ${segmentCount} 个时间段。` +
      (topTimeRange ? `${topTimeRange} 置信度最高（${topConfidence}%），` : '') +
      '说明该片段球员特征非常清晰。'
  }

  if (sceneKey === 'shot-chart') {
    const zoneCount = resultData.zoneCount || 0
    const totalPct = normalizePercent(resultData.totalPct)
    const bestZone = resultData.bestZoneName || ''
    const bestPct = normalizePercent(resultData.bestZonePct)
    const volumeZone = resultData.volumeZoneName || ''
    return `热图加载完成，共 ${zoneCount} 个投篮区域，总命中率 ${totalPct}%。` +
      (bestZone ? `最高效率区是${bestZone}（${bestPct}%），` : '') +
      (volumeZone ? `主要出手区是${volumeZone}。` : '')
  }

  if (sceneKey === 'shooting-lab') {
    const score = resultData.score ?? resultData.overallScore ?? null
    const feedback = resultData.feedback || resultData.summary || ''
    if (score != null) {
      return `投篮动作分析完成，综合评分 ${score}/100。` +
        (feedback ? `建议: ${feedback}` : '详情见右侧结果面板。')
    }
    return '投篮动作分析完成。' + (feedback || '详情见右侧结果面板。')
  }

  if (sceneKey === 'pose') {
    const { actionType, topMatchName, similarity } = summarizePoseResult(resultData)
    return `匹配完成，识别动作类型为${actionType}。` +
      (topMatchName ? `Top 1 匹配是 ${topMatchName}，相似度 ${similarity}%。` : '')
  }


  if (sceneKey === 'market') {
    const tabNames = { shop: '球鞋商城', publish: '我的发布', trades: '我的交易', verify: 'AI鉴定' }
    const tabName = tabNames[resultData.activeTab] || resultData.activeTab || ''
    return `篮途商城当前页签: ${tabName}。` +
      (resultData.publishVisible ? '发布弹窗已打开。' : '')
  }

  if (sceneKey === 'community') {
    const count = resultData.postCount || 0
    const kw = resultData.keyword || ''
    return `社区帖子加载完成，共 ${count} 条动态。` +
      (kw ? `当前搜索: ${kw}。` : '') +
      (resultData.onlyFollowing ? '仅展示关注用户的内容。' : '')
  }

  if (sceneKey === 'training') {
    const modeNames = { dribble_touch: '运球触点', shooting_form: '投篮训练', defense_slide: '防守脚步', free_practice: '自由练习' }
    const modeName = modeNames[resultData.mode] || resultData.mode || ''
    if (resultData.status === 'running') {
      return `互动训练进行中，当前模式: ${modeName}。`
    }
    if (resultData.status === 'completed') {
      return `训练完成! 得分 ${resultData.score || 0}，准确率 ${resultData.accuracy || 0}%，` +
        `最高连击 ${resultData.maxCombo || 0}，用时 ${resultData.durationSec || 0} 秒。`
    }
    return '训练尚未开始，请选择模式后点击开始。'
  }

  if (sceneKey === 'pose-analyze') {
    const label = resultData.actionLabel || resultData.actionType || '--'
    const score = resultData.score ?? 0
    const mode = { basic: '基础分析', enhanced: '增强分析', video: '视频分析' }[resultData.analyzeMode] || ''
    return `动作分析完成（${mode}），识别动作: ${label}，评分: ${score}。` +
      '详细拆解和建议见右侧面板。'
  }

  if (sceneKey === 'reid-explain') {
    const regions = resultData.topRegions || resultData.regionCount || 0
    const method = resultData.method || ''
    if (resultData.heatmapUrl) {
      return `可解释性分析完成（${method || '整体关注'}），已生成热区可视化。` +
        (regions ? `模型主要关注 ${regions} 个高显著区域。` : '') +
        '热区越亮表示模型越关注该特征。'
    }
    return '可解释性分析已完成。'
  }

  if (sceneKey === 'reid-compare') {
    const common = resultData.commonRegions || 0
    const support = resultData.matchSupport || ''
    if (common || support) {
      return `热区对比完成。${common ? `共同关注 ${common} 个区域。` : ''}` +
        `${support ? `匹配支持度: ${support}。` : ''}详细差异分析见对比面板。`
    }
    return '热区对比已完成。'
  }

  return '演示完成。'
}
