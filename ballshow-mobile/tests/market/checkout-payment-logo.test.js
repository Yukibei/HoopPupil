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

const checkoutVue = read('src/pages/market/checkout.vue')
const checkoutScss = read('src/pages/market/checkout.scss')

assert(
  checkoutVue.includes('class="checkout-channel__logo" :class="`checkout-channel__logo--${item.key}`"'),
  'checkout page should expose channel-specific logo classes'
)

assert(
  checkoutVue.includes('mode="aspectFit"'),
  'checkout page should keep aspectFit rendering for payment logos'
)

assert(
  checkoutVue.includes("v-if=\"item.key === 'mock'\" class=\"checkout-channel__logo-en\">WeChat Pay</text>"),
  'checkout page should render WeChat Pay english suffix only for wechat channel'
)

assert(
  checkoutScss.includes('.checkout-channel__logo-box {') && checkoutScss.includes('position: relative;'),
  'checkout logo box should anchor the english suffix with relative positioning'
)

assert(
  checkoutScss.includes('.checkout-channel__logo { display: block; max-width: 100%; max-height: 100%; }'),
  'checkout logo base style should stop forcing all channels to fill the whole box'
)

assert(
  checkoutScss.includes('.checkout-channel--mock .checkout-channel__logo-box { background: rgba(7, 193, 96, 0.09); transform: translateX(-4px); }'),
  'wechat channel should shift the combined logo block further left'
)

assert(
  checkoutScss.includes('.checkout-channel__logo-en {') && checkoutScss.includes('position: absolute;') && checkoutScss.includes('right: 10rpx;') && checkoutScss.includes('font-size: 6rpx;') && checkoutScss.includes('transform: translate(-4px, -50%);'),
  'english suffix should move visibly closer to the logo'
)

assert(
  checkoutScss.includes('.checkout-channel--alipay .checkout-channel__logo { width: 100%; height: 28rpx; }'),
  'alipay channel should keep a smaller fixed height'
)

assert(
  checkoutScss.includes('.checkout-channel--transfer .checkout-channel__logo { width: 128rpx; height: 30rpx; }'),
  'bank card channel should use its native logo width instead of filling the whole box'
)

console.log('Checkout payment logo regression tests passed.')
