const isObject = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value)

const parseJsonValue = (value: unknown) => {
  if (value === null || value === undefined || value === '') {
    return null
  }

  if (typeof value !== 'string') {
    return value
  }

  let nextValue: unknown = value
  for (let index = 0; index < 3; index += 1) {
    if (typeof nextValue !== 'string') {
      return nextValue
    }

    const trimmed = nextValue.trim()
    if (!trimmed) {
      return null
    }

    const looksLikeJson = (
      (trimmed.startsWith('{') && trimmed.endsWith('}')) ||
      (trimmed.startsWith('[') && trimmed.endsWith(']')) ||
      (trimmed.startsWith('"{') && trimmed.endsWith('}"')) ||
      (trimmed.startsWith('"[') && trimmed.endsWith(']"'))
    )

    if (!looksLikeJson) {
      return nextValue
    }

    try {
      nextValue = JSON.parse(trimmed)
    } catch {
      return nextValue
    }
  }

  return nextValue
}

export const POSE_SAFE_ADVICE_FALLBACK = '本轮已完成动作识别，建议重点观察肩肘连线、屈膝深度、重心稳定和出手跟腕。'

const POSE_ADVICE_NOISE_PATTERNS = [
  /训练建议已切换为本地快速模式/u,
  /鞋底|鞋面|鞋款|球鞋|鞋盒|鞋标|鞋舌|鞋垫|中底|鞋头|鞋跟|鞋带|鞋帮|大底|纹路|真伪|鉴定|正品|仿品|瑕疵|成色|尺码|磨损|配色|货号|版本|厂货|复刻|莆田/iu,
  /缝线|车线|走线|针脚|工艺|材质|质感|皮质|皮革|橡胶|logo|商标|防伪|吊牌|盒标|鞋盒/iu,
  /suspect|mock\s*-\s*llm|mock\s*llm|mock\s*结果|mock\s*fallback|本地\s*mock|当前为\s*mock|占位结果|兜底显示/iu,
  /^\s*```?json[\s\S]*```?\s*$/iu,
  /^\s*[\[{][\s\S]*[\]}]\s*$/u
] as const

const extractAdviceText = (value: unknown): string => {
  const parsed = parseJsonValue(value)
  if (typeof parsed === 'string') {
    return parsed.trim()
  }

  if (Array.isArray(parsed)) {
    return parsed.map((item) => extractAdviceText(item)).filter(Boolean).slice(0, 4).join('\n')
  }

  if (!isObject(parsed)) {
    return ''
  }

  const preferredKeys = [
    'coachSummary',
    'coach_summary',
    'llmAdvice',
    'llm_advice',
    'advice',
    'suggestion',
    'summary',
    'detail',
    'text',
    'message'
  ] as const
  const preferred = preferredKeys.map((key) => extractAdviceText(parsed[key])).find(Boolean)
  if (preferred) {
    return preferred
  }

  return Object.values(parsed).map((item) => extractAdviceText(item)).filter(Boolean).slice(0, 3).join('\n')
}

export const isUnsafePoseAdvice = (value: string) => {
  const normalized = String(value || '').trim()
  return !normalized || POSE_ADVICE_NOISE_PATTERNS.some((pattern) => pattern.test(normalized))
}

export const sanitizePoseAdviceText = (
  value: unknown,
  fallback = POSE_SAFE_ADVICE_FALLBACK
) => {
  const source = extractAdviceText(value) || String(value || '')
  const lines = source
    .split('\n')
    .map((item) => item.trim())
    .filter(Boolean)
    .filter((item) => !isUnsafePoseAdvice(item))

  const sanitized = lines.join('\n').trim()
  return isUnsafePoseAdvice(sanitized) ? fallback : sanitized
}

export const sanitizePoseDisplayText = (
  value: unknown,
  fallback: string
) => {
  const source = String(value || '').trim()
  if (!source || isUnsafePoseAdvice(source)) {
    return fallback
  }

  return source
}

export const sanitizePoseAdviceList = (
  values: unknown[],
  fallback = POSE_SAFE_ADVICE_FALLBACK
) => {
  const tips = values
    .map((item) => sanitizePoseAdviceText(item, ''))
    .map((item) => item.trim())
    .filter(Boolean)

  const uniqueTips = tips.filter((item, index) => tips.indexOf(item) === index)
  return uniqueTips.length ? uniqueTips : [fallback]
}
