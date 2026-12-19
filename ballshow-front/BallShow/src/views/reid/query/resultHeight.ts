import type { ObjectDirective } from 'vue'

const cardHeights = new ResizeObserver(entries => {
  for (const entry of entries) {
    const card = entry.target
    if (!(card instanceof HTMLElement)) continue
    const height = entry.borderBoxSize[0].blockSize
    const gap = parseFloat(getComputedStyle(card).marginBottom)
    card.style.gridRowEnd = `span ${Math.max(1, Math.ceil(height + gap))}`
  }
})

export const vResultHeight: ObjectDirective<HTMLElement, boolean> = {
  mounted(card, { value: embedded }) {
    if (embedded) cardHeights.observe(card, { box: 'border-box' })
  },
  unmounted(card) {
    cardHeights.unobserve(card)
  }
}
