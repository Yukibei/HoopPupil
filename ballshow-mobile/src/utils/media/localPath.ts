const NATIVE_LOCAL_SCHEMES = ['wxfile://', 'file://', 'blob:', 'data:', 'content://'] as const
const WEB_SAFE_LOCAL_SCHEMES = ['blob:', 'data:'] as const

const NATIVE_LOCAL_RELATIVE_PREFIXES = ['_doc/', '_downloads/', '_documents/', '_www/'] as const

const NATIVE_LOCAL_ABSOLUTE_PREFIXES = [
  '/storage/',
  '/sdcard/',
  '/data/user/',
  '/data/data/',
  '/var/mobile/',
  '/private/var/',
  '/tmp/',
  '/Users/',
  '/Volumes/'
] as const

const windowsDrivePathPattern = /^[A-Za-z]:[\\/]/

export const isNativeLocalMediaPath = (value: string) =>
  NATIVE_LOCAL_SCHEMES.some((prefix) => value.startsWith(prefix)) ||
  NATIVE_LOCAL_RELATIVE_PREFIXES.some((prefix) => value.startsWith(prefix)) ||
  NATIVE_LOCAL_ABSOLUTE_PREFIXES.some((prefix) => value.startsWith(prefix)) ||
  windowsDrivePathPattern.test(value)

export const isWebSafeLocalMediaPath = (value: string) =>
  WEB_SAFE_LOCAL_SCHEMES.some((prefix) => value.startsWith(prefix))
