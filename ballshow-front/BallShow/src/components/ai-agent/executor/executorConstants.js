/**
 * Agent 执行器 - 时序常量集中管理
 *
 * 所有与动作执行、视觉反馈、等待超时相关的时间常量
 * 从原 useAgentExecutor.js 提取，集中维护避免魔法数字
 */

/** 元素位置稳定检测超时 (ms) */
export const RECT_SETTLE_TIMEOUT_MS = 480

/** 判定元素位置稳定所需的连续帧数 */
export const RECT_STABLE_FRAMES = 2

/** 聚光灯高亮持续时间 (ms) */
export const HIGHLIGHT_HOLD_MS = 1280

/** 聚光灯淡出动画时间 (ms) */
export const HIGHLIGHT_FADE_MS = 180

/** 等待页面上下文可用的超时 (ms) — 跨路由 + v-if 渲染需要更长时间 */
export const PAGE_CONTEXT_WAIT_TIMEOUT_MS = 3200

/** 轮询页面上下文的间隔 (ms) */
export const PAGE_CONTEXT_POLL_INTERVAL_MS = 32

/** 页面导航后等待稳定时间 (ms) */
export const NAVIGATION_SETTLE_MS = 420

/** 光标移动后等待稳定时间 (ms) */
export const CURSOR_SETTLE_MS = 320

/** 动作执行后等待稳定时间 (ms) */
export const ACTION_SETTLE_MS = 360

/** 动作目标闪烁持续时间 (ms) */
export const ACTION_TARGET_FLASH_MS = 320

/** 动作目标闪烁淡出时间 (ms) */
export const ACTION_TARGET_FADE_MS = 140
