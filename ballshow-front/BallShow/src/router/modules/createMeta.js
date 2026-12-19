export function createMeta(title, icon, extra = {}) {
  return { title, icon, ...extra }
}
