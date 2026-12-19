/**
 * Manifest 全局注册表
 *
 * 所有 manifest 页面在 mount 时自注册，unmount 时自注销。
 * capabilityDirectory / scenarioScripts / resultInterpreter 从这里读取动态能力。
 *
 * 设计:
 * - 单例 Map，全局共享
 * - 提供查询接口给 planner / interpreter / adapter 使用
 * - 支持运行时增减，页面切换时自动更新
 */

import { reactive } from 'vue'

/** @type {Map<string, Object>} pageKey → manifest */
const registry = new Map()

/** 引用计数：多个来源（AgentExecutorRoot + usePageAgent）可同时注册同一 manifest */
const refCounts = new Map()

/** 响应式版本号，用于触发依赖方重新计算 */
const state = reactive({ version: 0 })

function bump() {
  state.version++
}

// ─── 注册 / 注销 ────────────────────────────────────────────

export function registerManifest(manifest) {
  if (!manifest?.pageKey) return
  registry.set(manifest.pageKey, manifest)
  refCounts.set(manifest.pageKey, (refCounts.get(manifest.pageKey) || 0) + 1)
  bump()
}

export function unregisterManifest(pageKey) {
  const count = (refCounts.get(pageKey) || 0) - 1
  if (count <= 0) {
    registry.delete(pageKey)
    refCounts.delete(pageKey)
  } else {
    refCounts.set(pageKey, count)
  }
  bump()
}

// ─── 查询接口 ───────────────────────────────────────────────

/** 获取所有已注册的 manifest */
export function getAllManifests() {
  // 读取 state.version 以建立响应式依赖
  void state.version
  return [...registry.values()]
}

/** 按 pageKey 获取 */
export function getManifestByKey(pageKey) {
  return registry.get(pageKey) || null
}

/** 按路由匹配 */
export function getManifestByRoute(route) {
  for (const m of registry.values()) {
    if (m.route === route) return m
  }
  return null
}

// ─── 能力查询 (供 capabilityDirectory 动态扩展) ─────────────

/** 根据意图文本搜索匹配的 manifest 能力 */
export function findManifestsByIntent(intentText) {
  if (!intentText || typeof intentText !== 'string') return []
  const text = intentText.toLowerCase()
  const results = []
  for (const m of registry.values()) {
    // intentTags 元素支持两种形式（与 matchManifestScript 的 triggers 语义对齐）：
    //   - 字符串：text 含该词即匹配（OR 语义）
    //   - 字符串数组：所有词都必须出现才匹配（AND 语义）
    const tags = Array.isArray(m?.intentTags) ? m.intentTags : []
    const matched = tags.some((tag) => {
      if (typeof tag === 'string' && tag.length > 0) {
        return text.includes(tag.toLowerCase())
      }
      if (Array.isArray(tag)) {
        const safeArr = tag.filter((t) => typeof t === 'string' && t.length > 0)
        return safeArr.length > 0 && safeArr.every((t) => text.includes(t.toLowerCase()))
      }
      return false
    })
    if (matched) {
      results.push({
        capabilityKey: m.pageKey,
        pageKey: m.parentPageKey || m.pageKey,
        route: m.route,
        description: m.description,
        intentTags: m.intentTags,
        inputSchema: m.inputSchema,
        outputSchema: m.outputSchema,
        riskLevel: m.riskLevel,
        requiresConfirm: m.requiresConfirm,
        _fromManifest: true
      })
    }
  }
  return results
}

/** 获取所有 manifest 的能力摘要 (供 LLM prompt 注入) */
export function getManifestCapabilitySummary() {
  void state.version
  return [...registry.values()].map(m => ({
    key: m.pageKey,
    pageKey: m.parentPageKey || m.pageKey,
    description: m.description,
    tags: m.intentTags.join(', '),
    route: m.route,
    input: m.inputSchema.required?.join(', ') || '无必填',
    output: m.outputSchema.fields?.join(', ') || '',
    riskLevel: m.riskLevel,
    requiresConfirm: m.requiresConfirm,
    safeButtons: m.requiresConfirm
      ? []
      : m.autoExecuteButtons.flatMap(key => [m.pageKey, m.parentPageKey]
        .filter(Boolean)
        .map(pageKey => `${pageKey}:${key}`))
  }))
}

// ─── 剧本查询 (供 scenarioScripts 动态扩展) ────────────────

/** 根据意图文本匹配 manifest 中的剧本 */
export function matchManifestScript(intentText) {
  if (!intentText || typeof intentText !== 'string') return null
  const text = intentText.toLowerCase()
  let bestMatch = null
  let bestScore = 0

  for (const m of registry.values()) {
    const scripts = Array.isArray(m?.scripts) ? m.scripts : []
    for (const script of scripts) {
      if (!Array.isArray(script?.triggers)) continue
      for (const trigger of script.triggers) {
        // 防御性匹配：trigger 既可能是字符串也可能是字符串数组（多关键词与运算）；
        // 任意非字符串元素一律视为不匹配，避免 toLowerCase 抛错。
        let score = 0
        if (Array.isArray(trigger)) {
          const safeArr = trigger.filter((t) => typeof t === 'string' && t.length > 0)
          if (safeArr.length > 0 && safeArr.every((t) => text.includes(t.toLowerCase()))) {
            score = safeArr.reduce((s, t) => s + t.length, 0)
          }
        } else if (typeof trigger === 'string' && trigger.length > 0) {
          if (text.includes(trigger.toLowerCase())) {
            score = trigger.length
          }
        }
        if (score > bestScore) {
          bestScore = score
          bestMatch = {
            scriptKey: script.key || `${m.pageKey}-auto`,
            goal: script.goal || m.description,
            triggers: script.triggers,
            steps: script.steps || [],
            _fromManifest: true
          }
        }
      }
    }
  }
  return bestMatch
}

/** 获取所有 manifest 剧本概要 (供 LLM 选择) */
export function getManifestScriptSummary() {
  void state.version
  const result = []
  for (const m of registry.values()) {
    for (const script of m.scripts) {
      result.push({
        scriptKey: script.key || `${m.pageKey}-auto`,
        goal: script.goal || m.description,
        triggers: (script.triggers || []).map(t => Array.isArray(t) ? `[${t.join('+')}]` : t).join(', '),
        stepCount: (script.steps || []).length
      })
    }
  }
  return result
}

// ─── 结果解读 (供 resultInterpreter 动态扩展) ───────────────

/** 调用 manifest 定义的结果解读函数 */
export function interpretManifestResult(pageKey, resultData) {
  const m = registry.get(pageKey)
  if (!m?.interpretResult) return null
  try {
    return m.interpretResult(resultData)
  } catch {
    return null
  }
}

/** 判断某个 pageKey 是否有 manifest 解读能力 */
export function hasManifestInterpreter(pageKey) {
  return Boolean(registry.get(pageKey)?.interpretResult)
}

// ─── 调试 ───────────────────────────────────────────────────

export function getRegistrySize() {
  return registry.size
}

export const manifestRegistryState = state
