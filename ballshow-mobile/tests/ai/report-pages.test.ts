import {
  buildPoseReportModel,
  buildPoseReportUrl
} from '../../src/pages/ai/pose/report/pose-report.js'
import {
  buildScoutReportModel,
  buildScoutReportUrl
} from '../../src/pages/ai/scout/report/scout-report.js'

const assertEqual = (actual: unknown, expected: unknown, message: string) => {
  if (actual !== expected) {
    throw new Error(`${message}: expected ${String(expected)}, received ${String(actual)}`)
  }
}

const assertIncludes = (actual: string, expected: string, message: string) => {
  if (!actual.includes(expected)) {
    throw new Error(`${message}: expected "${actual}" to include "${expected}"`)
  }
}

const run = () => {
  const poseUrl = buildPoseReportUrl('301', '302')
  assertEqual(
    poseUrl,
    '/pages/ai/pose/report/index?analysisTaskId=301&matchTaskId=302',
    'pose report url should include both task ids'
  )

  const poseReport = buildPoseReportModel({
    analysisTaskId: '301',
    matchTaskId: '302',
    analysis: {
      actionType: 'jump_shot',
      actionLabel: '跳投',
      actionScore: 83,
      techScore: 81,
      safetyScore: 89,
      finalScore: 85,
      actionSteps: ['沉肩蓄力', '垂直起跳', '高点出手'],
      stageAnalyses: [
        {
          stageName: '起跳',
          stageIndex: 1,
          userScore: 78,
          standardScore: 86,
          deviation: '起跳速度略慢',
          suggestion: '提前完成屈膝蓄力'
        }
      ],
      safetyDiagnoses: [
        {
          jointName: '膝盖',
          currentAngle: 104,
          safeRangeMin: 95,
          safeRangeMax: 120,
          riskLevel: 'medium',
          injuryType: '膝部压力',
          suggestion: '落地时保持屈膝缓冲'
        }
      ],
      llmAdvice: '出手点已经稳定，可以继续提升起跳连贯性',
      llmModel: 'gpt-basketball',
      costMs: 1180
    },
    match: {
      taskId: '302',
      topMatches: [
        {
          rank: 1,
          starName: 'Stephen Curry',
          similarity: 0.921,
          templateImg: 'https://img.example.com/curry.png'
        }
      ],
      costMs: 640
    }
  })

  assertEqual(poseReport.heroTitle, 'AI 姿态报告', 'pose report should expose title')
  assertEqual(poseReport.scoreCards[0]?.label, '动作评分', 'pose report should expose score cards')
  assertEqual(poseReport.scoreCards[3]?.value, '85', 'pose report should expose final score')
  assertEqual(poseReport.stageRows[0]?.gapText, '-8', 'pose report should expose signed stage gap')
  assertEqual(poseReport.topMatches[0]?.starName, 'Stephen Curry', 'pose report should expose top match')
  assertIncludes(poseReport.shareLine, 'analysisTaskId=301', 'pose report share line should include analysis task id')
  assertEqual(poseReport.profileLine, '跳投 当前综合评分 85，主参考模板为 Stephen Curry，建议先从起跳开始修正。', 'pose report should expose profile line')
  assertEqual(poseReport.reportSummaryCards[0]?.label, '动作识别', 'pose report should expose conclusion cards')
  assertEqual(poseReport.reportSections[0]?.title, '主发展模板', 'pose report should expose structured sections')
  assertEqual(poseReport.nextAction.label, '先修正起跳', 'pose report should expose next action')

  const scoutUrl = buildScoutReportUrl('5501')
  assertEqual(
    scoutUrl,
    '/pages/ai/scout/report/index?reportId=5501',
    'scout report url should include report id'
  )

  const scoutReport = buildScoutReportModel({
    reportId: '5501',
    status: '1',
    statusLabel: '已完成',
    imageUrl: 'https://img.example.com/player.png',
    bodyScore: '84',
    techScore: '88',
    styleScore: '91',
    courtScore: '86',
    finalScore: '89',
    profileLine: '运动型 / 身高 198 cm / 臂展 206 cm',
    styleTags: ['持球推进', '外线火力'],
    abilityTags: ['第一步爆发', '急停跳投'],
    llmEvaluation: '整体上限较高，适合向现代双能卫方向打磨。',
    llmModel: 'gpt-scout',
    reportUrl: 'https://report.example.com/5501',
    costText: '1620 ms',
    errorMessage: '',
    displayTime: '2026-03-25 10:18',
    topStars: [
      {
        key: 'star-0',
        rankLabel: 'TOP 1',
        starName: 'Devin Booker',
        metaLine: 'SG / Suns',
        similarityText: '92.6%',
        avatarUrl: 'https://img.example.com/booker.png'
      }
    ]
  })

  assertEqual(scoutReport.heroTitle, 'AI 球探报告 #5501', 'scout report should expose title')
  assertEqual(scoutReport.summaryCards[4]?.value, '89', 'scout report should expose final score')
  assertEqual(scoutReport.primaryTags[0], '持球推进', 'scout report should expose style tags')
  assertEqual(scoutReport.secondaryTags[1], '急停跳投', 'scout report should expose ability tags')
  assertEqual(scoutReport.topStars[0]?.metaLine, 'SG / Suns', 'scout report should expose star meta')
  assertIncludes(scoutReport.shareLine, 'reportId=5501', 'scout report share line should include report id')

  console.log('AI report page tests passed.')
}

run()
