/**
 * Agent 执行器 - 动作目标闪烁效果
 *
 * 在执行按钮点击、表单填写等动作时，短暂高亮目标元素
 * 从原 useAgentExecutor.js 提取
 */

import { ACTION_TARGET_FLASH_MS, ACTION_TARGET_FADE_MS } from './executorConstants.js'
import { getSpotlightPalette, readComputedStyleSafe, captureElementRect } from './executorDomUtils.js'
import { wait } from './executorWait.js'
import { applySpotlightRect, trackSpotlightRect } from './executorSpotlight.js'

/**
 * 获取目标元素的圆角值，用于闪烁遮罩对齐
 */
function getTargetFlashRadius(element) {
  const radius = readComputedStyleSafe(element)?.borderRadius || ''
  return radius && radius !== '0px' ? radius : '14px'
}

/**
 * 在目标元素上播放短暂的闪烁高亮效果
 * 用于标记 "AI 正在操作这个元素"
 */
export async function flashActionTarget(element, signal) {
  if (
    !element ||
    typeof document === 'undefined' ||
    typeof document.createElement !== 'function' ||
    !document.body?.appendChild
  ) {
    return
  }

  const palette = getSpotlightPalette()
  const overlay = document.createElement('div')
  overlay.className = 'agent-target-flash-overlay'
  overlay.style.cssText = [
    'position: fixed',
    'z-index: 1208',
    'pointer-events: none',
    `border-radius: ${getTargetFlashRadius(element)}`,
    `border: 2px solid ${palette.border}`,
    `outline: 1px solid ${palette.outline}`,
    'background: linear-gradient(135deg, rgba(255,255,255,0.08), rgba(255,255,255,0) 48%)',
    `box-shadow: 0 0 0 5px ${palette.glow}, 0 0 18px ${palette.glow}`,
    'transition: opacity 0.16s ease, transform 0.16s ease',
    'opacity: 0',
    'transform: scale(0.985)'
  ].join(';')

  document.body.appendChild(overlay)
  applySpotlightRect(overlay, captureElementRect(element), 4)
  const stopTracking = trackSpotlightRect(overlay, element, 4)

  requestAnimationFrame(() => {
    overlay.style.opacity = '1'
    overlay.style.transform = 'scale(1)'
  })

  try {
    await wait(ACTION_TARGET_FLASH_MS, signal)
    overlay.style.opacity = '0'
    overlay.style.transform = 'scale(1.01)'
    await wait(ACTION_TARGET_FADE_MS, signal)
  } finally {
    stopTracking()
    overlay.remove()
  }
}
