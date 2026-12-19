<template>
  <iframe
    ref="frame"
    class="runway-frame"
    title="Try the Look — Runway"
    src="/market/runway/index.html"
    :tabindex="active ? 0 : -1"
    :aria-hidden="!active"
  />
</template>

<script setup>
import { onMounted, onUnmounted, ref, watch } from 'vue'
import { ElMessageBox } from 'element-plus'
import { createStoreOrder, getStoreOrderToken } from '@/api/market/store'
import { products } from './lookbookData'
import './lookbook-tab.scss'

const props = defineProps({ active: Boolean })
const emit = defineEmits(['back'])
const frame = ref(null)

function handleMessage(event) {
  if (event.origin !== window.location.origin) return
  if (event.data?.type === 'runway-back') emit('back')
  if (event.data?.type === 'runway-order-add') void createOrders(event)
}

async function createOrders(event) {
  const { requestId, items } = event.data
  try {
    const response = await fetch('/market/runway/native-catalog.json')
    if (!response.ok) throw new Error('The product list could not load.')
    const catalog = await response.json()
    const result = await ElMessageBox.prompt(
      'Please enter your name, phone number and full delivery address',
      'Delivery details',
      { inputPlaceholder: 'Name, phone, address', inputValidator: value => String(value || '').trim().length >= 10 || 'Please enter complete delivery details' }
    )
    const address = result.value.trim()
    const orderNumbers = []
    for (const item of items) {
      const product = catalog.items.find(entry => entry.variants.some(variant => variant.id === item.id && variant.a))
      const variant = product?.variants.find(entry => entry.id === item.id && entry.a)
      const productIndex = product ? Object.keys(products).indexOf(product.id) : -1
      if (!product || !variant || productIndex < 0) throw new Error('Please choose an available size.')
      const token = await getStoreOrderToken()
      const created = await createStoreOrder({
        productCode: `LT-runway-${productIndex}`,
        size: variant.o[0],
        quantity: item.quantity,
        address
      }, token.token)
      if (!created.data?.orderNo) throw new Error('Could not create the order')
      orderNumbers.push(created.data.orderNo)
    }
    respond(requestId, { result: orderNumbers })
  } catch (error) {
    respond(requestId, { error: error === 'cancel' || error === 'close' ? 'Order creation was cancelled.' : error?.message || 'Couldn’t add to bag. Please try again.' })
  }
}

function respond(requestId, payload) {
  frame.value?.contentWindow?.postMessage({ requestId, ...payload }, window.location.origin)
}

onMounted(() => window.addEventListener('message', handleMessage))
onUnmounted(() => window.removeEventListener('message', handleMessage))

watch(() => props.active, active => {
  if (active) frame.value?.contentWindow?.postMessage({ type: 'runway-active' }, window.location.origin)
})
</script>
