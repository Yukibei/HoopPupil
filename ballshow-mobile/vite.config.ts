import fs from 'node:fs'
import path from 'node:path'
import { defineConfig, loadEnv, type PluginOption } from 'vite'
import uniModule from '@dcloudio/vite-plugin-uni'

const defaultApiBaseUrl = 'http://localhost:8080'
const appPlusPlatforms = new Set(['app', 'app-plus'])
const assetSyncOutputDirs = new Map<string, string>([
  ['app', path.join('dist', 'build', 'app-plus')],
  ['app-plus', path.join('dist', 'build', 'app-plus')],
  ['h5', path.join('dist', 'build', 'h5')]
])
const zegoNativeViewTags = new Set([
  'ZegoExpress-Local-View',
  'ZegoExpress-Remote-View',
  'ZegoExpress-Mediaplayer-View',
  'zego-local-view',
  'zego-remote-view',
  'zego-express-local-view',
  'zego-express-remote-view',
  'zego-express-mediaplayer-view'
])
type UniPluginFactory = (options?: Record<string, unknown>) => unknown[]

function resolveUniPluginFactory(): UniPluginFactory {
  if (typeof uniModule === 'function') {
    return uniModule as UniPluginFactory
  }

  if (
    typeof uniModule === 'object' &&
    uniModule !== null &&
    'default' in uniModule &&
    typeof uniModule.default === 'function'
  ) {
    return uniModule.default as UniPluginFactory
  }

  throw new Error('无法解析 @dcloudio/vite-plugin-uni 的插件入口')
}

const uni = resolveUniPluginFactory()

function copyDirectoryContents(sourceDir: string, targetDir: string): void {
  for (const entry of fs.readdirSync(sourceDir)) {
    fs.cpSync(path.join(sourceDir, entry), path.join(targetDir, entry), {
      recursive: true,
      force: true
    })
  }
}

function syncDirectoryIfExists(sourceDir: string, targetDir: string, overlaySourceDir?: string): boolean {
  const sourceDirs = [sourceDir, overlaySourceDir].filter(
    (value): value is string => Boolean(value) && fs.existsSync(value)
  )

  if (sourceDirs.length === 0) {
    return false
  }

  fs.rmSync(targetDir, {
    recursive: true,
    force: true
  })
  fs.mkdirSync(targetDir, {
    recursive: true
  })

  for (const currentSourceDir of sourceDirs) {
    copyDirectoryContents(currentSourceDir, targetDir)
  }

  return true
}

function createBuildAssetSyncPlugin(rootDir: string): PluginOption {
  return {
    name: 'ballshow-build-asset-sync',
    apply: 'build',
    closeBundle() {
      const platform = process.env.UNI_PLATFORM ?? ''
      const outputDir = assetSyncOutputDirs.get(platform)
      if (!outputDir) {
        return
      }

      const targetOutputDir = path.join(rootDir, outputDir)
      const sourceStaticDir = path.join(rootDir, 'static')
      const sourceSrcStaticDir = path.join(rootDir, 'src', 'static')
      const targetStaticDir = path.join(targetOutputDir, 'static')
      const sourceImgDir = path.join(rootDir, 'img')
      const sourceSrcImgDir = path.join(rootDir, 'src', 'img')
      const targetImgDir = path.join(targetOutputDir, 'img')

      if (!fs.existsSync(targetOutputDir)) {
        return
      }

      if (appPlusPlatforms.has(platform)) {
        const sourceManifest = path.join(rootDir, 'manifest.json')
        const targetManifest = path.join(targetOutputDir, 'manifest.json')

        if (fs.existsSync(sourceManifest)) {
          if (fs.existsSync(targetManifest)) {
            console.log(`[ballshow-build-manifest-sync] keep ${targetManifest}`)
          } else {
            fs.copyFileSync(sourceManifest, targetManifest)
            console.log(`[ballshow-build-manifest-sync] fallback ${targetManifest}`)
          }
        }
      }

      if (syncDirectoryIfExists(sourceStaticDir, targetStaticDir, sourceSrcStaticDir)) {
        console.log(`[ballshow-build-asset-sync] sync ${targetStaticDir}`)
      }

      if (syncDirectoryIfExists(sourceImgDir, targetImgDir, sourceSrcImgDir)) {
        console.log(`[ballshow-build-asset-sync] sync ${targetImgDir}`)
      }
    }
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const apiBaseUrl = env.VITE_PROXY_API_TARGET || defaultApiBaseUrl
  const trainingServiceUrl = env.VITE_PROXY_TRAINING_TARGET || 'http://127.0.0.1:8000'

  return {
    plugins: [
      uni({
        vueOptions: {
          template: {
            compilerOptions: {
              isCustomElement: (tag) => zegoNativeViewTags.has(tag)
            }
          }
        }
      }),
      createBuildAssetSyncPlugin(process.cwd())
    ],
    css: {
      preprocessorOptions: {
        // 当前 uni/vite 依赖链固定在 Vite 5.2.8，内部仍通过 legacy JS API 调 Dart Sass。
        scss: {
          silenceDeprecations: ['legacy-js-api']
        },
        sass: {
          silenceDeprecations: ['legacy-js-api']
        }
      }
    },
    define: {
      __UNI_FEATURE_I18N_EN__: false,
      __UNI_FEATURE_I18N_ES__: false,
      __UNI_FEATURE_I18N_FR__: false,
      __UNI_FEATURE_I18N_LOCALE__: false,
      __UNI_FEATURE_I18N_ZH_HANS__: true,
      __UNI_FEATURE_I18N_ZH_HANT__: false,
      __UNI_FEATURE_LEFTWINDOW__: false,
      __UNI_FEATURE_LONGPRESS__: false,
      __UNI_FEATURE_NAVIGATIONBAR__: true,
      __UNI_FEATURE_NAVIGATIONBAR_BUTTONS__: false,
      __UNI_FEATURE_NAVIGATIONBAR_SEARCHINPUT__: false,
      __UNI_FEATURE_NAVIGATIONBAR_TRANSPARENT__: false,
      __UNI_FEATURE_PAGES__: true,
      __UNI_FEATURE_PULL_DOWN_REFRESH__: true,
      __UNI_FEATURE_RESPONSIVE__: false,
      __UNI_FEATURE_RIGHTWINDOW__: false,
      __UNI_FEATURE_ROUTER_MODE__: JSON.stringify('hash'),
      __UNI_FEATURE_TABBAR__: false,
      __UNI_FEATURE_TABBAR_MIDBUTTON__: false,
      __UNI_FEATURE_TOPWINDOW__: false,
      __UNI_FEATURE_UNI_CLOUD__: false,
      __UNI_FEATURE_WX__: false,
      __UNI_FEATURE_WXS__: false
    },
    resolve: {
      alias: process.env.UNI_PLATFORM === 'h5'
        ? {
            vue: '@dcloudio/uni-h5-vue'
          }
        : undefined
    },
    server: {
      host: true,
      port: 5174,
      open: false,
      watch: {
        ignored: [
          '**/dist/**',
          '**/unpackage/**',
          '**/logs/**',
          '**/docs/**',
          '**/discuss/**',
          '**/.playwright-mcp/**',
          '**/.tmp/**',
          '**/tmp/**',
          '**/tmp-*/**'
        ]
      },
      proxy: {
        '/dev-api': {
          target: apiBaseUrl,
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/dev-api/, '')
        },
        '/training': {
          target: trainingServiceUrl,
          changeOrigin: true,
          ws: true
        },
        '/profile': {
          target: apiBaseUrl,
          changeOrigin: true
        },
        '/ws': {
          target: apiBaseUrl,
          changeOrigin: true,
          ws: true
        }
      }
    }
  }
})
