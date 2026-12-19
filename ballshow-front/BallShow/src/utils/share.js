export function copyText(text) {
  if (!text) {
    return Promise.reject(new Error('empty text'))
  }
  if (navigator.clipboard?.writeText) {
    return navigator.clipboard.writeText(text)
  }
  return Promise.reject(new Error('clipboard not supported'))
}

export function copyCurrentUrl() {
  return copyText(window.location.href)
}
