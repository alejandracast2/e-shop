<script setup>
import { computed, ref, onMounted } from 'vue'
import PageHeader from '@/components/PageHeader.vue'
import StatusPill from '@/components/StatusPill.vue'
import { useAdminStore } from '@/stores/admin'
import { formatCurrency, formatDateTime } from '@/utils/formatters'
import { lowStock } from '@/utils/status'
import { toErrorMessage } from '@/lib/api'

const admin = useAdminStore()
const loading = ref(true)
const errorMessage = ref('')
const products = ref([])
const orders = ref([])
const customers = ref([])
async function load() {
  loading.value = true
  errorMessage.value = ''
  try {
    const [items, sales, people] = await Promise.all(['products','orders','customers'].map(key => admin.authorizedRequest('/admin/'+key)))
    products.value = items
    orders.value = [...sales].sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt))
    customers.value = people
  } catch (error) {
    errorMessage.value = toErrorMessage(error, 'No se pudo cargar el resumen.')
  } finally {
    loading.value = false
  }
}
onMounted(load)
const stock = computed(() => products.value.filter(lowStock))
const pending = computed(() => orders.value.filter(o => o.status === 'pending_payment').length)
const paid = computed(() => {
  const totals = new Map()
  for (const order of orders.value) {
    if (order.paymentStatus !== 'paid' || ['cancelled','refunded'].includes(order.status)) continue
    const currency = order.currency || 'COP'
    totals.set(currency,(totals.get(currency) || 0) + Number(order.totalAmount))
  }
  return [...totals].map(([currency,total]) => formatCurrency(total,currency)).join(' · ') || formatCurrency(0)
})
const metrics = computed(() => [
  ['Total cobrado', paid.value, 'Total acumulado', '/orders?payment=paid'],
  ['Pendientes de pago',pending.value,'Revisar pedidos','/orders?status=pending_payment'],
  ['Productos activos',products.value.filter(p => p.status==='active').length,'Ver productos','/products?status=active'],
  ['Inventario bajo',stock.value.length,'Menos de 5 por variante','/products?stock=low'],
])
</script>

<template>
  <PageHeader title="Resumen de la tienda">
    <template #actions>
      <RouterLink class="btn btn-ghost" to="/banners">Gestionar banners</RouterLink>
      <RouterLink class="btn btn-primary" to="/products/new">+ Nuevo producto</RouterLink>
    </template>
  </PageHeader>
  <div v-if="errorMessage" class="status-message status-message--error" role="alert">
    {{ errorMessage }} <button class="btn btn-ghost" @click="load">Reintentar</button>
  </div>
  <p v-else-if="loading" role="status">Cargando resumen…</p>
  <template v-else>
    <section class="metrics" aria-label="Indicadores">
      <RouterLink v-for="[label,value,hint,to] in metrics" :key="to" class="panel metric" :to="to">
        <span>{{ label }}</span><strong>{{ value }}</strong>
        <small>{{ hint }} <span aria-hidden="true">→</span></small>
      </RouterLink>
    </section>
    <div class="overview">
      <section class="panel">
        <header><h2>Últimos pedidos</h2><RouterLink to="/orders">Ver todos →</RouterLink></header>
        <RouterLink v-for="order in orders.slice(0,6)" :key="order.id" class="entry" :to="'/orders/'+order.id">
          <div><strong>#{{ order.orderNumber }}</strong> · {{ order.customer?.fullName || 'Sin cliente' }}
            <small>{{ formatDateTime(order.createdAt) }}</small>
          </div>
          <StatusPill :value="order.status" />
          <strong>{{ formatCurrency(order.totalAmount,order.currency) }}</strong>
        </RouterLink>
        <p v-if="!orders.length" class="muted">Aquí aparecerán los primeros pedidos.</p>
      </section>
      <div class="side">
        <section class="panel">
          <header><h2>Por reponer</h2><RouterLink to="/products?stock=low">Ver todos →</RouterLink></header>
          <RouterLink v-for="item in stock.slice(0,4)" :key="item.id" class="entry" :to="'/products/'+item.id">
            <strong>{{ item.title }}</strong>
            <small v-for="variant in item.variants.filter(v => v.isActive !== false && v.availableStock != null && v.availableStock < 5)" :key="variant.id">
              {{ variant.sku }} · {{ variant.availableStock }} uds.
            </small>
          </RouterLink>
          <p v-if="!stock.length" class="muted">No hay alertas de inventario.</p>
        </section>
        <section class="panel">
          <header><h2>Clientes recientes</h2><RouterLink to="/customers">Ver todos →</RouterLink></header>
          <div v-for="c in customers.slice(0,3)" :key="c.id" class="entry">
            <strong>{{ c.fullName }}</strong><small>{{ c.email || c.phone }}</small>
          </div>
          <p v-if="!customers.length" class="muted">Aún no hay clientes registrados.</p>
        </section>
      </div>
    </div>
  </template>
</template>

<style scoped>
.metrics,.overview,.side,.metric { display:grid; gap:16px; min-width:0 }
.metrics { grid-template-columns:repeat(4,minmax(0,1fr)) }
.metric { gap:10px; align-content:space-between; font-weight:700 }
.metric strong { font-size:clamp(20px,2vw,32px); letter-spacing:-.04em; line-height:1.1 }
.metric:first-child { background:#103572; color:white }
.metric:first-child small { color:#ffda70 }
.metric:hover { border-color:var(--accent); box-shadow:0 3px 10px #112b5014 }
.metric small,.overview header a { color:var(--accent); font-size:13px; font-weight:700 }
.overview { grid-template-columns:minmax(0,1.85fr) minmax(270px,1fr); align-items:start }
header,.entry { display:flex; align-items:center; gap:12px; justify-content:space-between }
header { margin-bottom:10px }
h2 { margin:0; font-size:17px }
.entry { border-top:1px solid var(--outline); padding:16px 0; font-size:14px; overflow-wrap:anywhere }
.entry > div { flex:1 }
.entry small { display:block; color:var(--muted); margin-top:4px; font-size:13px }
.side .entry { display:block; padding:10px 0 }
a.entry:hover,.overview header a:hover { color:var(--accent); text-decoration:underline }
@media(max-width:1150px){ .overview { grid-template-columns:1fr } .side {grid-template-columns:1fr 1fr} }
@media(max-width:1050px){ .metrics { grid-template-columns:repeat(2,minmax(0,1fr)) } }
@media(max-width:650px){
  .side {grid-template-columns:1fr}
  .metrics { gap:9px }
  .metric { padding:12px; font-size:13px; overflow-wrap:anywhere }
  .metric small {font-size:12px}
  .entry { flex-wrap:wrap; gap:7px }
  .entry > div {flex-basis:100%}
}
</style>
