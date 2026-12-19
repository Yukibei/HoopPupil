interface TextDecoderDecodeInput {
  buffer?: ArrayBufferLike
  byteOffset?: number
  byteLength?: number
}

const TEXT_CODEC_LOG_PREFIX = '[ballshow-mobile][text-codec]'

const toUtf8PercentEncoded = (input: string) => {
  let encoded = ''
  for (let index = 0; index < input.length; index += 1) {
    const codePoint = input.charCodeAt(index)
    if (
      (codePoint >= 0x30 && codePoint <= 0x39) ||
      (codePoint >= 0x41 && codePoint <= 0x5a) ||
      (codePoint >= 0x61 && codePoint <= 0x7a) ||
      codePoint === 0x2d ||
      codePoint === 0x5f ||
      codePoint === 0x2e ||
      codePoint === 0x7e
    ) {
      encoded += input.charAt(index)
      continue
    }
    encoded += encodeURIComponent(input.charAt(index))
  }
  return encoded
}

const encodeUtf8 = (input: string) => {
  const percentEncoded = toUtf8PercentEncoded(String(input || ''))
  const bytes: number[] = []
  for (let index = 0; index < percentEncoded.length; index += 1) {
    const char = percentEncoded.charAt(index)
    if (char === '%') {
      bytes.push(parseInt(percentEncoded.slice(index + 1, index + 3), 16))
      index += 2
      continue
    }
    bytes.push(percentEncoded.charCodeAt(index))
  }
  return new Uint8Array(bytes)
}

const normalizeDecodeInput = (input?: ArrayBufferLike | ArrayBufferView | TextDecoderDecodeInput | null) => {
  if (!input) {
    return new Uint8Array(0)
  }
  if (input instanceof Uint8Array) {
    return input
  }
  if (input instanceof ArrayBuffer) {
    return new Uint8Array(input)
  }
  const typedArrayInput = input as ArrayBufferView
  if (typedArrayInput.buffer instanceof ArrayBuffer) {
    return new Uint8Array(
      typedArrayInput.buffer,
      typedArrayInput.byteOffset || 0,
      typedArrayInput.byteLength || typedArrayInput.buffer.byteLength
    )
  }
  const bufferLikeInput = input as TextDecoderDecodeInput
  if (bufferLikeInput.buffer instanceof ArrayBuffer) {
    return new Uint8Array(
      bufferLikeInput.buffer,
      bufferLikeInput.byteOffset || 0,
      bufferLikeInput.byteLength || bufferLikeInput.buffer.byteLength
    )
  }
  return new Uint8Array(0)
}

const decodeUtf8 = (input?: ArrayBufferLike | ArrayBufferView | TextDecoderDecodeInput | null) => {
  const bytes = normalizeDecodeInput(input)
  if (bytes.length === 0) {
    return ''
  }
  let percentEncoded = ''
  for (let index = 0; index < bytes.length; index += 1) {
    const byte = bytes[index]
    if (
      (byte >= 0x30 && byte <= 0x39) ||
      (byte >= 0x41 && byte <= 0x5a) ||
      (byte >= 0x61 && byte <= 0x7a) ||
      byte === 0x2d ||
      byte === 0x5f ||
      byte === 0x2e ||
      byte === 0x7e
    ) {
      percentEncoded += String.fromCharCode(byte)
      continue
    }
    percentEncoded += `%${byte.toString(16).padStart(2, '0').toUpperCase()}`
  }
  try {
    return decodeURIComponent(percentEncoded)
  } catch {
    let fallback = ''
    for (let index = 0; index < bytes.length; index += 1) {
      fallback += String.fromCharCode(bytes[index])
    }
    return fallback
  }
}

class AppTextEncoder {
  readonly encoding = 'utf-8'

  encode(input = '') {
    return encodeUtf8(input)
  }

  encodeInto(input = '', destination: Uint8Array) {
    const encoded = this.encode(input)
    const writable = Math.min(encoded.length, destination.length)
    destination.set(encoded.slice(0, writable), 0)
    return {
      read: String(input || '').length,
      written: writable
    }
  }
}

class AppTextDecoder {
  readonly encoding = 'utf-8'
  readonly fatal = false
  readonly ignoreBOM = false

  constructor(_label = 'utf-8', _options?: TextDecoderOptions) {}

  decode(input?: ArrayBufferLike | ArrayBufferView | TextDecoderDecodeInput | null) {
    return decodeUtf8(input)
  }
}

let polyfillReady = false

export const ensureTextCodecPolyfill = () => {
  if (polyfillReady) {
    return
  }

  const runtime = globalThis as typeof globalThis & {
    TextEncoder?: typeof TextEncoder
    TextDecoder?: typeof TextDecoder
  }

  let installed = false

  if (typeof runtime.TextEncoder !== 'function') {
    runtime.TextEncoder = AppTextEncoder as unknown as typeof TextEncoder
    installed = true
  }

  if (typeof runtime.TextDecoder !== 'function') {
    runtime.TextDecoder = AppTextDecoder as unknown as typeof TextDecoder
    installed = true
  }

  polyfillReady = true

  if (installed) {
    console.info(TEXT_CODEC_LOG_PREFIX, 'installed TextEncoder/TextDecoder polyfill')
  }
}
