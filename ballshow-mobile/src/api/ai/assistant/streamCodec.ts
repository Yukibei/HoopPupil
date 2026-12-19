export const decodeArrayBuffer = (buffer: ArrayBuffer | Uint8Array): string => {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer)
  if (typeof TextDecoder !== 'undefined') {
    try {
      return new TextDecoder('utf-8').decode(bytes)
    } catch {
      // 降级到手动 UTF-8 解码。
    }
  }

  // 小程序旧基础库可能没有 TextDecoder，做一次 UTF-8 手动解码兜底。
  let result = ''
  let i = 0
  while (i < bytes.length) {
    const byte1 = bytes[i++]
    if (byte1 < 0x80) {
      result += String.fromCharCode(byte1)
    } else if (byte1 < 0xe0) {
      const byte2 = bytes[i++] & 0x3f
      result += String.fromCharCode(((byte1 & 0x1f) << 6) | byte2)
    } else if (byte1 < 0xf0) {
      const byte2 = bytes[i++] & 0x3f
      const byte3 = bytes[i++] & 0x3f
      result += String.fromCharCode(((byte1 & 0x0f) << 12) | (byte2 << 6) | byte3)
    } else {
      const byte2 = bytes[i++] & 0x3f
      const byte3 = bytes[i++] & 0x3f
      const byte4 = bytes[i++] & 0x3f
      const codepoint = ((byte1 & 0x07) << 18) | (byte2 << 12) | (byte3 << 6) | byte4
      const adjusted = codepoint - 0x10000
      result += String.fromCharCode(0xd800 + (adjusted >> 10), 0xdc00 + (adjusted & 0x3ff))
    }
  }
  return result
}
