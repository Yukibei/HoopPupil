import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { buildPoseTrainingWorkspace, getPoseTrainingModeMeta } from '../../src/pages/ai/pose/training/training-workspace.js'
import { normalizeEnhancedPoseAnalysis } from '../../src/utils/ai/pose.js'

const assertEqual = (actual: unknown, expected: unknown, message: string) => {
  if (actual !== expected) {
    throw new Error(`${message}: expected ${String(expected)}, received ${String(actual)}`)
  }
}

const assertNotContains = (actual: unknown, pattern: RegExp, message: string) => {
  const text = JSON.stringify(actual)
  if (pattern.test(text)) {
    throw new Error(`${message}: received ${text}`)
  }
}

const assertContains = (actual: unknown, pattern: RegExp, message: string) => {
  const text = JSON.stringify(actual)
  if (!pattern.test(text)) {
    throw new Error(`${message}: received ${text}`)
  }
}

const run = () => {
  const pageContent = readFileSync(resolve(process.cwd(), 'src/pages/ai/pose/training/index.vue'), 'utf8')
  const trainingHookContent = readFileSync(resolve(process.cwd(), 'src/pages/ai/pose/training/usePoseTrainingPage.ts'), 'utf8')
  const poseHookContent = readFileSync(resolve(process.cwd(), 'src/hooks/ai/pose/usePosePage.ts'), 'utf8')
  const uploadPathContent = readFileSync(resolve(process.cwd(), 'src/utils/media/upload/imageUploadPath.ts'), 'utf8')

  assertEqual(pageContent.includes('class="pose-training-page"'), true, 'training page should expose page shell class')
  assertEqual(
    pageContent.includes('class="training-preview-card"') || pageContent.includes('TrainingCapturePanel'),
    true,
    'training page should expose preview card class or capture panel component'
  )
  assertEqual(
    pageContent.includes('readFirstLobsterImageFromQuery') && pageContent.includes('applyAgentImage'),
    true,
    'training page should consume lobster image attachments'
  )
  assertEqual(
    trainingHookContent.includes('prepareUploadImagePath') &&
      trainingHookContent.includes('analyzeEnhancedPose(preparedImage.uploadPath)'),
    true,
    'training submit should prepare uploadable image path before uploading'
  )
  assertEqual(
    poseHookContent.includes('prepareUploadImagePath') &&
      poseHookContent.includes('analyzeEnhancedPose(preparedImage?.uploadPath || filePath)'),
    true,
    'pose workbench should prepare uploadable image path before uploading'
  )
  assertEqual(
    uploadPathContent.includes('uni.downloadFile') && uploadPathContent.includes('uni.compressImage'),
    true,
    'upload path helper should download remote images and create app uploadable temp files'
  )

  const modeMeta = getPoseTrainingModeMeta('shooting_form')

  assertEqual(modeMeta.label, '投篮训练', 'mode meta should expose label')
  assertEqual(modeMeta.targetActionLabel, '跳投 / 上篮', 'mode meta should expose target action label')

  const reached = buildPoseTrainingWorkspace({
    mode: 'shooting_form',
    difficulty: 2,
    attemptCount: 3,
    bestScore: 84,
    completedCount: 1,
    analysis: {
      actionType: 'jump_shot',
      actionLabel: '跳投',
      actionScore: 80,
      techScore: 78,
      safetyScore: 88,
      finalScore: 82,
      actionSteps: ['屈膝蓄力', '抬肘出手'],
      stageAnalyses: [
        {
          stageName: '起跳',
          stageIndex: 1,
          userScore: 76,
          standardScore: 85,
          deviation: '起跳略慢',
          suggestion: '提前屈膝蓄力'
        }
      ],
      safetyDiagnoses: [
        {
          jointName: '膝盖',
          currentAngle: 102,
          safeRangeMin: 95,
          safeRangeMax: 120,
          riskLevel: 'medium',
          injuryType: '膝部压力',
          suggestion: '落地时注意缓冲'
        }
      ],
      llmAdvice: '保持出手点稳定',
      costMs: 1200
    }
  })

  assertEqual(reached.planTitle, '投篮训练 · 中等强度', 'workspace should expose plan title')
  assertEqual(reached.summaryCards[0]?.value, '3', 'summary should expose attempt count')
  assertEqual(reached.summaryCards[1]?.value, '84', 'summary should expose best score')
  assertEqual(reached.summaryCards[2]?.value, '75', 'summary should expose pass line')
  assertEqual(reached.evaluation.badge, '已达标', 'matched action above pass line should pass')
  assertEqual(reached.evaluation.detail, '目标动作匹配：跳投，本轮达到通过线。', 'pass detail should explain result')
  assertEqual(reached.stageRows[0]?.gapText, '-9', 'stage rows should show signed gap')
  assertEqual(reached.diagnosisNotes[0], '膝盖：落地时注意缓冲', 'diagnosis note should join joint and suggestion')
  assertEqual(reached.coachTips[0], '保持出手点稳定', 'coach tips should include llm advice')
  assertEqual(reached.nextAction.label, '继续下一轮', 'passed result should suggest another round')

  const mismatched = buildPoseTrainingWorkspace({
    mode: 'defense_slide',
    difficulty: 3,
    attemptCount: 1,
    bestScore: 72,
    completedCount: 0,
    analysis: {
      actionType: 'jump_shot',
      actionLabel: '跳投',
      actionScore: 70,
      techScore: 72,
      safetyScore: 80,
      finalScore: 72,
      actionSteps: ['收球', '出手'],
      stageAnalyses: [],
      safetyDiagnoses: [],
      llmAdvice: '先把重心放低',
      costMs: 900
    }
  })

  assertEqual(mismatched.evaluation.badge, '动作不匹配', 'unexpected action should not pass')
  assertEqual(
    mismatched.evaluation.detail,
    '当前识别为跳投，建议切换到投篮训练或重新完成目标动作。',
    'mismatch detail should point to correct mode'
  )
  assertEqual(mismatched.nextAction.label, '切换训练模式', 'mismatch should guide user to switch mode')

  const noisyAnalysis = {
    actionType: 'jump_shot',
    actionLabel: '跳投',
    actionScore: 72,
    techScore: 70,
    safetyScore: 78,
    finalScore: 74,
    actionSteps: ['屈膝蓄力', '出手跟腕'],
    stageAnalyses: [
      {
        stageName: 'suspect',
        stageIndex: 1,
        userScore: 68,
        standardScore: 84,
        deviation: '材质质感',
        suggestion: '缝线工艺'
      }
    ],
    safetyDiagnoses: [
      {
        jointName: '鞋底纹路',
        currentAngle: 92,
        safeRangeMin: 90,
        safeRangeMax: 120,
        riskLevel: 'medium',
        injuryType: '球鞋真伪',
        suggestion: '观察鞋底纹路和 Logo'
      }
    ],
    llmAdvice: 'suspect\n缝线工艺\n材质质感',
    llmModel: 'mock-llm',
    costMs: 296
  }

  const normalizedNoisy = normalizeEnhancedPoseAnalysis(noisyAnalysis)
  assertNotContains(
    normalizedNoisy,
    /suspect|缝线|材质|质感|鞋底|纹路|球鞋|真伪|logo|mock-llm/iu,
    'normalized pose analysis should remove shoe/mock copy'
  )
  assertContains(
    normalizedNoisy,
    /肩肘|屈膝|重心|出手|跟腕/u,
    'normalized pose analysis should fallback to motion advice'
  )

  const noisyWorkspace = buildPoseTrainingWorkspace({
    mode: 'shooting_form',
    difficulty: 2,
    attemptCount: 2,
    bestScore: 80,
    completedCount: 0,
    analysis: noisyAnalysis
  })
  assertNotContains(
    noisyWorkspace,
    /suspect|缝线|材质|质感|鞋底|纹路|球鞋|真伪|logo|mock-llm/iu,
    'training workspace should remove shoe/mock copy'
  )
  assertContains(
    noisyWorkspace,
    /肩肘|屈膝|重心|出手|跟腕/u,
    'training workspace should fallback to motion advice'
  )

  console.log('Pose training tests passed.')
}

run()
