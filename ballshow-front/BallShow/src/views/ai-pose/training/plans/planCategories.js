import { Aim, Basketball, Compass, Odometer } from '@element-plus/icons-vue'

export const categoryIcons = {
  shooting: Aim,
  dribble: Basketball,
  defense: Odometer,
  comprehensive: Compass,
}

export function planCategory(category) {
  return category === 'mixed' ? 'comprehensive' : category
}
