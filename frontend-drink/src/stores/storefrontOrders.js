import { ref } from 'vue'
import { defineStore } from 'pinia'

import { storefrontRequest } from '../lib/storefrontApi'

export const useStorefrontOrdersStore = defineStore('storefrontOrders', () => {
  const order = ref(null)
  const loading = ref(false)
  const error = ref('')

  function loadHistory(page = 1) {
    return storefrontRequest('/storefront/orders', { query: { page } })
  }

  async function loadOrder(orderNumber) {
    if (!orderNumber) {
      error.value = 'Ingresa el número de pedido.'
      order.value = null
      return null
    }

    loading.value = true
    error.value = ''

    try {
      const data = await storefrontRequest(`/storefront/orders/${orderNumber}`)
      order.value = data ?? null
      return order.value
    } catch (requestError) {
      const message =
        requestError instanceof Error ? requestError.message : 'No se pudo consultar la orden.'
      error.value = message
      order.value = null
      return order.value
    } finally {
      loading.value = false
    }
  }

  function resetOrder() {
    order.value = null
    error.value = ''
  }

  return {
    order,
    loading,
    error,
    loadHistory,
    loadOrder,
    resetOrder,
  }
})
