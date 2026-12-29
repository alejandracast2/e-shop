<script setup>
import { computed, ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import PageHeader from '@/components/PageHeader.vue'
import StatusPill from '@/components/StatusPill.vue'
import { useAdminStore } from '@/stores/admin'
import { formatCurrency, formatDateTime, formatPickup } from '@/utils/formatters'
import { orderStatuses, statusLabel, normalize } from '@/utils/status'
import { toErrorMessage } from '@/lib/api'

const admin = useAdminStore()
const pickupFor = order => order.addresses?.find(a => a.addressJson?.deliveryMethod === 'pickup')?.addressJson
const route = useRoute()
const router = useRouter()
const loading = ref(true)
const errorMessage = ref('')
const orders = ref([])
const search = ref('')
function queryFilter(key) {
  return computed({
    get: () => route.query[key] || '',
    set: value => router.replace({query:{ ...route.query,[key]:value || undefined }}),
  })
}
const status = queryFilter('status')
const payment = queryFilter('payment')
function reset() {
  search.value = ''
  router.replace('/orders')
}
async function load() {
  loading.value = true
  errorMessage.value = ''
  try {
    const data = await admin.authorizedRequest('/admin/orders')
    orders.value = [...data].sort((a,b) => new Date(b.createdAt)-new Date(a.createdAt))
  } catch (error) {
    errorMessage.value = toErrorMessage(error, 'No se pudieron cargar los pedidos.')
  } finally {
    loading.value = false
  }
}
onMounted(load)
const filtered = computed(() => {
  const needle = normalize(search.value)
  return orders.value.filter(o =>
    (!status.value || o.status === status.value) &&
    (!payment.value || o.paymentStatus === payment.value) &&
    (payment.value !== 'paid' || !['cancelled','refunded'].includes(o.status)) &&
    normalize(['#'+o.orderNumber, o.customer?.fullName, o.customer?.email, o.customer?.phone].join(' ')).includes(needle))
})
</script>
<template>
  <PageHeader title="Pedidos" />
  <section class="panel field-grid filters">
    <label class="field">Buscar pedido
      <input type="search" v-model="search" placeholder="Número, cliente, correo o teléfono">
    </label>
    <label class="field">Estado del pedido
      <select v-model="status">
        <option value="">Todos</option>
        <option v-for="key in orderStatuses" :key="key" :value="key">{{ statusLabel(key) }}</option>
      </select>
    </label>
    <label class="field">Pago
      <select v-model="payment">
        <option value="">Todos</option>
        <option v-for="key in ['unpaid','pending','paid','failed','refunded']" :key="key" :value="key">{{ statusLabel(key) }}</option>
      </select>
    </label>
    <button class="btn btn-ghost" :disabled="!search && !status && !payment" @click="reset">Limpiar filtros</button>
  </section>
  <div v-if="errorMessage" role="alert" class="status-message status-message--error">
    {{ errorMessage }} <button class="btn btn-ghost" @click="load">Reintentar</button>
  </div>
  <p v-else-if="loading" role="status">Cargando pedidos…</p>
  <section v-else class="panel">
    <p class="results" role="status">{{ filtered.length }} de {{ orders.length }} pedidos</p>
    <div v-if="filtered.length" class="table-wrap">
      <table class="table responsive">
        <thead><tr><th>Pedido</th><th>Cliente</th><th>Total</th><th>Estado</th><th>Pago</th><th>Entrega</th><th></th></tr></thead>
        <tbody>
          <tr v-for="o in filtered" :key="o.id">
            <td><strong>#{{ o.orderNumber }}</strong>
              <small v-if="pickupFor(o)">Recogida en tienda
                <b v-if="pickupFor(o).pickupAt">{{ formatPickup(pickupFor(o)) }}</b>
              </small>
              <small class="muted">{{ formatDateTime(o.createdAt) }}</small></td>
            <td data-label="Cliente">{{ o.customer?.fullName || 'Sin cliente' }}</td>
            <td data-label="Total">{{ formatCurrency(o.totalAmount,o.currency) }}</td>
            <td data-label="Estado"><StatusPill :value="o.status"/></td>
            <td data-label="Pago"><StatusPill :value="o.paymentStatus"/></td>
            <td data-label="Entrega">
              <span v-if="pickupFor(o) && o.fulfillmentStatus === 'fulfilled'" class="pill">Listo para recoger</span>
              <StatusPill v-else :value="o.fulfillmentStatus || 'unfulfilled'"/>
            </td>
            <td><RouterLink class="btn btn-ghost" :to="'/orders/'+o.id">Ver pedido</RouterLink></td>
          </tr>
        </tbody>
      </table>
    </div>
    <div v-else class="empty-state">No hay pedidos que coincidan con estos filtros.</div>
  </section>
</template>
