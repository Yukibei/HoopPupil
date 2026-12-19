let pendingImage = null

export function queuePlayerImageSearch(file) {
  pendingImage = file
}

export function consumePlayerImageSearch() {
  const file = pendingImage
  pendingImage = null
  return file
}

export function clearPlayerImageSearch() {
  pendingImage = null
}
