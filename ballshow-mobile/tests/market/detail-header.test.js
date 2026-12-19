import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const projectRoot = path.resolve(__dirname, '../..')

const read = (relativePath) => fs.readFileSync(path.join(projectRoot, relativePath), 'utf8')
const assert = (condition, message) => {
  if (!condition) {
    throw new Error(message)
  }
}

const detailVue = read('src/pages/market/detail.vue')
const detailScss = read('src/pages/market/detail.scss')

assert(
  detailVue.includes("import AppPageHeader from '../_components/AppPageHeader.vue'"),
  'market detail page should import AppPageHeader'
)

assert(
  detailVue.includes('<AppPageHeader subtitle="球鞋详情" :back-url="MARKET_PAGE_ROUTES.center">'),
  'market detail page should use the common AppPageHeader'
)

assert(
  detailVue.includes('class="market-detail-header__action" @tap="handleShare"'),
  'market detail page should keep the share action in the header'
)

assert(
  !detailVue.includes('market-detail-topbar__actions') && !detailVue.includes('market-detail-topbar__action--active'),
  'market detail page header should remove the old favorite action area'
)

assert(
  detailScss.includes('.market-detail-page :deep(.app-page-header) {'),
  'market detail page should style the common app header'
)

assert(
  detailScss.includes('.market-detail-header__action {'),
  'market detail page should provide a dedicated share action style'
)

console.log('Market detail header tests passed.')
