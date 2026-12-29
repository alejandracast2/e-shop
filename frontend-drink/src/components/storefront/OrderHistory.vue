<script setup>
import PickupInfo from './PickupInfo.vue'
import { onMounted, ref, watch } from 'vue'
import { useStorefrontOrdersStore } from '../../stores/storefrontOrders'
import { useStorefrontCheckoutStore } from '../../stores/storefrontCheckout'

const orders = useStorefrontOrdersStore()
const checkout = useStorefrontCheckoutStore()
const history = ref(null)
const loading = ref(false)
const failed = ref(false)
const page = ref(1)
let requestId = 0

const orderLabels = {
  pending_payment: 'Pendiente de pago', paid: 'Pagado', processing: 'En preparación',
  fulfilled: 'Completado', cancelled: 'Cancelado', refunded: 'Reembolsado',
}
const paymentLabels = {
  unpaid: 'Sin pagar', pending: 'Pendiente de validación', paid: 'Confirmado',
  failed: 'Rechazado', refunded: 'Reembolsado',
}
const deliveryLabels = {
  unfulfilled: 'Sin enviar', partial: 'Envío parcial', fulfilled: 'Despachado',
  shipped: 'En camino', delivered: 'Entregado',
}
const pickupLabels = {
  unfulfilled: 'Pendiente de preparación', partial: 'Preparación parcial',
  fulfilled: 'Listo para recoger', delivered: 'Recogido',
}
const date = new Intl.DateTimeFormat('es-CO', {
  day: 'numeric', month: 'long', year: 'numeric', timeZone: 'America/Bogota',
})

function money(order, value) {
  return Number(value).toLocaleString('es-CO', {
    style: 'currency', currency: order.currency, minimumFractionDigits: 0,
  })
}

async function load(nextPage) {
  const id = ++requestId
  page.value = nextPage
  loading.value = true
  failed.value = false
  try {
    const data = await orders.loadHistory(nextPage)
    if (id === requestId) history.value = data
  } catch {
    if (id === requestId) failed.value = true
  } finally {
    if (id === requestId) loading.value = false
  }
}

onMounted(() => load(1))
watch(() => checkout.checkoutResult?.order?.id, id => {
  if (id) load(1)
})
</script>

<template>
  <section class="history" aria-labelledby="profile-title" :aria-busy="loading">
    <p v-if="loading" role="status">Cargando tus pedidos…</p>
    <div v-else-if="failed" class="notice" role="alert">
      <p>No pudimos cargar tus pedidos.</p>
      <button type="button" @click="load(page)">Volver a intentar</button>
    </div>
    <div v-else-if="!history?.total" class="notice">
      <h2>Aún no tienes pedidos</h2>
      <p>Cuando hagas tu primera compra, podrás consultarla aquí.</p>
      <RouterLink :to="{ name: 'products' }">Explorar el catálogo</RouterLink>
    </div>
    <template v-else>
      <header>
        <strong>{{ history.total }} {{ history.total === 1 ? 'pedido' : 'pedidos' }}</strong>
        <button type="button" @click="load(page)">Actualizar</button>
      </header>
      <details v-for="order in history.orders" :key="order.id">
        <summary>
          <div class="identity">
            <strong>Pedido #{{ order.orderNumber }}</strong>
            <time :datetime="order.createdAt">{{ date.format(new Date(order.createdAt)) }}</time>
          </div>
          <span class="badge" :class="order.status">{{ orderLabels[order.status] || order.status }}</span>
          <strong>{{ money(order, order.totalAmount) }}</strong>
          <span class="toggle"><span>Ver detalle</span><span>Ocultar detalle</span></span>
        </summary>
        <div class="body">
          <div class="states">
            <span>Pago · <b>{{ paymentLabels[order.paymentStatus] || order.paymentStatus }}</b></span>
            <span v-if="!['cancelled', 'refunded'].includes(order.status)">
              Entrega · <b>{{ (order.pickup ? pickupLabels : deliveryLabels)[order.fulfillmentStatus] || order.fulfillmentStatus }}</b>
            </span>
          </div>
          <PickupInfo v-if="order.pickup" :pickup="order.pickup" />
          <ul>
            <li v-for="item in order.items" :key="item.id">
              <div>{{ item.titleSnapshot }}<small>{{ item.quantity }} × {{ money(order, item.unitPrice) }}</small></div>
              <strong>{{ money(order, item.totalPrice) }}</strong>
            </li>
          </ul>
          <dl>
            <div><dt>Subtotal</dt><dd>{{ money(order, order.subtotalAmount) }}</dd></div>
            <div v-if="order.discountAmount"><dt>Descuento</dt><dd>−{{ money(order, order.discountAmount) }}</dd></div>
            <div v-if="order.taxAmount"><dt>Impuestos</dt><dd>{{ money(order, order.taxAmount) }}</dd></div>
            <div><dt>{{ order.pickup ? 'Recogida' : 'Envío' }}</dt><dd>{{ order.shippingAmount ? money(order, order.shippingAmount) : 'Gratis' }}</dd></div>
            <div><dt>Total</dt><dd>{{ money(order, order.totalAmount) }}</dd></div>
          </dl>
        </div>
      </details>
      <nav v-if="history.total > history.pageSize" aria-label="Páginas de pedidos">
        <button :disabled="page === 1" @click="load(page - 1)">Anterior</button>
        <span>{{ page }} de {{ Math.ceil(history.total / history.pageSize) }}</span>
        <button :disabled="page * history.pageSize >= history.total" @click="load(page + 1)">Siguiente</button>
      </nav>
    </template>
  </section>
</template>

<style scoped>
.history { min-width: 0; display: grid; gap: 14px; font-size: 14px; color: #292320; }
header, nav, li, dl div, .states { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
button, a, .toggle { font-weight: 700; color: var(--wine); }
button:disabled { opacity: .45; cursor: default; }
.notice, details { border: 1px solid #e9e2dd; border-radius: 14px; background: white; }
.notice { padding: 42px 20px; text-align: center; }
.notice h2 { font-family: var(--font-display); font-size: 28px; margin: 0; }
.notice p { color: #706560; margin: 12px 0 22px; }
summary { display: grid; grid-template-columns: 1fr auto auto auto; align-items: center; gap: 20px; padding: 22px; cursor: pointer; list-style: none; }
summary::-webkit-details-marker { display: none; }
.identity { display: grid; gap: 6px; }
.identity strong { font-size: 16px; }
time, small { color: #766b65; font-size: 13px; }
.badge { justify-self: start; padding: 6px 10px; border-radius: 20px; background: #f4eee9; font-size: 12px; font-weight: 700; }
.pending_payment { background: #fff1d8; color: #774b06; }
.fulfilled, .paid { background: #e4f4eb; color: #165535; }
.cancelled { background: #fbe9e6; color: #91291e; }
.toggle span:last-child, details[open] .toggle span:first-child { display: none; }
details[open] .toggle span:last-child { display: inline; }
.body { padding: 0 22px 22px; }
.states { flex-wrap: wrap; background: #faf7f4; padding: 14px; border-radius: 10px; font-size: 13px; }
ul { padding: 0; margin: 0; }
li { padding: 16px 0; border-bottom: 1px solid #eee8e4; overflow-wrap: anywhere; }
li strong, dd { white-space: nowrap; }
small { display: block; margin-top: 4px; }
dl { display: grid; gap: 9px; margin: 18px 0 0 auto; max-width: 320px; }
dd { margin: 0; }
dl div:last-child { font-weight: 800; font-size: 16px; }
@media (max-width: 1080px) {
  summary { grid-template-columns: 1fr auto; gap: 14px 8px; padding: 16px; }
  .body { padding: 0 16px 16px; }
  .toggle, .badge { justify-self: end; }
}
@media (max-width: 390px) {
  summary { grid-template-columns: 1fr; }
  .toggle, .badge { justify-self: start; }
}

@media(max-width:760px){
  .history { grid-template-columns:minmax(0,1fr); overflow-wrap:anywhere }
  details,li > div { min-width:0 }
  .body { padding-inline:12px }
  header,nav,li { flex-wrap:wrap }
  button { min-height:44px }
}

</style>
