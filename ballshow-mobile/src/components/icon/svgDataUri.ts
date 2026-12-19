const SVG_DATA_URI_PREFIX = 'data:image/svg+xml'

const decodeSvgPayload = (payload: string) => {
  if (!payload) {
    return ''
  }

  try {
    return decodeURIComponent(payload)
  } catch {
    return payload
  }
}

const decodeBase64Payload = (payload: string) => {
  if (!payload) {
    return ''
  }

  if (typeof atob === 'function') {
    return atob(payload)
  }

  return payload
}

const replaceFixedBlackColor = (markup: string) =>
  markup
    .replace(/#000000/gi, 'currentColor')
    .replace(/#000\b/gi, 'currentColor')
    .replace(/\bblack\b/gi, 'currentColor')

export const extractSvgMarkup = (src: string) => {
  const normalizedSrc = String(src || '').trim()
  if (!normalizedSrc.startsWith(SVG_DATA_URI_PREFIX)) {
    return ''
  }

  const commaIndex = normalizedSrc.indexOf(',')
  if (commaIndex < 0) {
    return ''
  }

  const header = normalizedSrc.slice(0, commaIndex)
  const payload = normalizedSrc.slice(commaIndex + 1)
  const rawMarkup = /;base64/i.test(header)
    ? decodeBase64Payload(payload)
    : decodeSvgPayload(payload)

  return rawMarkup.trim()
}

export const buildInlineSvgMarkup = (src: string) => {
  const svgMarkup = replaceFixedBlackColor(extractSvgMarkup(src))
  return svgMarkup.startsWith('<svg') ? svgMarkup : ''
}
