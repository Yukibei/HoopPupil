import { defineConfig, loadEnv } from 'vite'
import path from 'path'
import createVitePlugins from './vite/plugins'

const baseUrl = 'http://localhost:8080'
const trainingServiceUrl = 'http://127.0.0.1:8000'

export default defineConfig(({ mode, command }) => {
  const env = loadEnv(mode, process.cwd())
  const { VITE_APP_ENV } = env

  return {
    base: VITE_APP_ENV === 'production' ? '/' : '/',
    plugins: createVitePlugins(env, command === 'build'),
    resolve: {
      alias: {
        '~': path.resolve(__dirname, './'),
        '@': path.resolve(__dirname, './src'),
      },
      dedupe: ['vue'],
      extensions: ['.mjs', '.js', '.ts', '.jsx', '.tsx', '.json', '.vue'],
    },
    optimizeDeps: {
      include: ['echarts']
    },
    build: {
      sourcemap: command === 'build' ? false : 'inline',
      outDir: 'dist',
      assetsDir: 'assets',
      chunkSizeWarningLimit: 2000,
      rollupOptions: {
        output: {
          chunkFileNames: 'static/js/[name]-[hash].js',
          entryFileNames: 'static/js/[name]-[hash].js',
          assetFileNames: 'static/[ext]/[name]-[hash].[ext]',
        },
      },
    },
    server: {
      port: 80,
      host: true,
      open: true,
      proxy: {
        '/ws': {
          target: baseUrl,
          changeOrigin: true,
          ws: true,
        },
        '/training': {
          target: trainingServiceUrl,
          changeOrigin: true,
          ws: true,
        },
        '/court-api': {
          target: trainingServiceUrl,
          changeOrigin: true,
          timeout: 600000,
          proxyTimeout: 600000,
          rewrite: (p) => p.replace(/^\/court-api/, '/court'),
        },
        '/profile': {
          target: baseUrl,
          changeOrigin: true,
        },
        '/oss-proxy': {
          target: 'https://ballshow.oss-cn-beijing.aliyuncs.com',
          changeOrigin: true,
          rewrite: (p) => p.replace(/^\/oss-proxy/, ''),
        },
        '/dev-api/reid': {
          target: baseUrl,
          changeOrigin: true,
          rewrite: (p) => p.replace(/^\/dev-api/, ''),
          timeout: 120000,
        },
        '/dev-api/dashboard': {
          target: baseUrl,
          changeOrigin: true,
          rewrite: (p) => p.replace(/^\/dev-api/, ''),
        },
        '/dev-api': {
          target: baseUrl,
          changeOrigin: true,
          rewrite: (p) => p.replace(/^\/dev-api/, ''),
        },
        '^/v3/api-docs/(.*)': {
          target: baseUrl,
          changeOrigin: true,
        },
      },
    },
    css: {
      postcss: {
        plugins: [
          {
            postcssPlugin: 'internal:charset-removal',
            AtRule: {
              charset: (atRule) => {
                if (atRule.name === 'charset') {
                  atRule.remove()
                }
              },
            },
          },
        ],
      },
    },
  }
})
