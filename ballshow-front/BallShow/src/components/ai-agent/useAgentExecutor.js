/**
 * Agent 执行器 - 瘦包装入口
 *
 * 原 627 行文件已拆分到 executor/ 目录下 7 个子模块：
 * - executorConstants.js       时序常量
 * - executorDomUtils.js        DOM 工具函数
 * - executorWait.js            等待与超时工具
 * - executorSpotlight.js       聚光灯高亮效果
 * - executorActionFlash.js     动作目标闪烁效果
 * - executorCursorOrchestrator.js 光标动画编排
 * - createAgentExecutor.js     核心执行逻辑
 *
 * 本文件仅做 re-export，保持外部引用路径不变
 */

export { createAgentExecutor, useAgentExecutor } from './executor/createAgentExecutor.js'
