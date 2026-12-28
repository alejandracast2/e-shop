<script setup>
import { computed, ref, watch } from 'vue'
import StatusPill from '@/components/StatusPill.vue'
import { normalize, statusLabel } from '@/utils/status'
import PageHeader from '@/components/PageHeader.vue'
import { useAdminStore } from '@/stores/admin'
import { useAuthStore } from '@/stores/auth'
import { formatAmountWithCurrency, formatDateTime, shortId } from '@/utils/formatters'
import { toErrorMessage } from '@/lib/api'

const auth = useAuthStore()
const admin = useAdminStore()

const loading = ref(false)
const errorMessage = ref('')
const actionLoadingId = ref('')
const intents = ref([])
const nequi = ref(null)
const saving = ref(false)
const saved = ref(false)

async function saveNequi() {
  saving.value = true
  saved.value = false
  errorMessage.value = ''
  try {
    nequi.value = await admin.authorizedRequest('/admin/payments/nequi', {
      method: 'POST',
      body: { ...nequi.value },
    })
    saved.value = true
  } catch (error) {
    errorMessage.value = toErrorMessage(error, 'No se pudieron guardar los números.')
  } finally {
    saving.value = false
  }
}

const loadPayments = async () => {
  if (!auth.isAuthenticated) return

  loading.value = true
  errorMessage.value = ''

  try {
    const payload = await admin.authorizedRequest('/admin/payments')
    intents.value = Array.isArray(payload) ? payload : []
    if (auth.canModeratePayments && !nequi.value) {
      const scope = admin.requestScopeKey
      const config = await admin.authorizedRequest('/admin/payments/nequi')
      if (scope === admin.requestScopeKey) nequi.value = config
    }
  } catch (error) {
    errorMessage.value = toErrorMessage(error, 'No se pudieron cargar los pagos.')
  } finally {
    loading.value = false
  }
}

watch(
  () => admin.requestScopeKey,
  () => {
    nequi.value = null
    saved.value = false
    void loadPayments()
  },
  { immediate: true },
)

const canReview = computed(() => auth.canModeratePayments)
const search = ref('')
const state = ref('')
const states = computed(() => [...new Set(intents.value.map(i => i.status))])
const sortedIntents = computed(() =>
  intents.value.filter(i => (!state.value || i.status === state.value) &&
    normalize([i.referenceCode,i.id,i.orderId,'#'+i.order?.orderNumber,i.method?.type].join(' ')).includes(normalize(search.value))).sort((left, right) => new Date(right.createdAt) - new Date(left.createdAt)),
)

const reviewableStatuses = new Set(['pending', 'submitted'])

const confirmPayment = async (intentId) => {
  actionLoadingId.value = intentId
  errorMessage.value = ''

  try {
    await admin.authorizedRequest(`/admin/payments/${intentId}/confirm`, {
      method: 'POST',
    })
    await loadPayments()
  } catch (error) {
    errorMessage.value = toErrorMessage(error, 'No se pudo confirmar el pago.')
  } finally {
    actionLoadingId.value = ''
  }
}

const rejectPayment = async (intentId) => {
  actionLoadingId.value = intentId
  errorMessage.value = ''

  try {
    await admin.authorizedRequest(`/admin/payments/${intentId}/reject`, {
      method: 'POST',
    })
    await loadPayments()
  } catch (error) {
    errorMessage.value = toErrorMessage(error, 'No se pudo rechazar el pago.')
  } finally {
    actionLoadingId.value = ''
  }
}
</script>

<template>
  <PageHeader
    title="Pagos"
    description="Verifica el ingreso en tu cuenta antes de confirmar cada pago."
  />

  <div v-if="errorMessage" class="status-message status-message--error fade-in">{{ errorMessage }}</div>
  <div v-if="!canReview" class="status-message fade-in">Tu rol puede ver pagos, pero no confirmarlos ni rechazarlos.</div>

  <details v-if="canReview && nequi" class="panel nequi-settings">
    <summary>Pago por Nequi · {{ nequi.isActive ? 'Activado' : 'Desactivado' }}</summary>
    <form @submit.prevent="saveNequi" @input="saved = false">
      <p class="muted">Usa números colombianos de 10 dígitos sin +57. Ambos serán visibles para los clientes.</p>
      <div class="field-grid">
        <label class="field">Nequi para recibir pagos
          <input v-model.trim="nequi.nequiNumber" type="tel" pattern="3[0-9]{9}" maxlength="10" required />
        </label>
        <label class="field">WhatsApp para comprobantes
          <input v-model.trim="nequi.whatsappNumber" type="tel" pattern="3[0-9]{9}" maxlength="10" required />
        </label>
      </div>
      <label><input v-model="nequi.isActive" type="checkbox" /> Ofrecer Nequi en la tienda</label>
      <div class="actions-row">
        <button class="btn btn-primary" type="submit" :disabled="saving">Guardar configuración</button>
        <span v-if="saved" role="status">Configuración guardada</span>
      </div>
    </form>
  </details>

  <section v-if="loading" class="panel fade-in">
    <p class="muted">Cargando pagos...</p>
  </section>

  <section v-else class="panel fade-in">
    <div class="field-grid">
      <label class="field">Buscar pago<input type="search" v-model="search" placeholder="Referencia o número de pedido"></label>
      <label class="field">Estado<select v-model="state"><option value="">Todos</option>
        <option v-for="item in states" :key="item" :value="item">{{ statusLabel(item) }}</option>
      </select></label>
    </div>
    <p role="status" class="muted">{{ sortedIntents.length }} de {{ intents.length }} pagos</p>
    <div v-if="sortedIntents.length" class="table-wrap">
      <table class="table responsive">
        <thead>
          <tr>
            <th>Referencia</th>
            <th>Pedido</th>
            <th>Método</th>
            <th>Monto</th>
            <th>Estado</th>
            <th>Fecha</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="intent in sortedIntents" :key="intent.id">
            <td>{{ intent.referenceCode || shortId(intent.id) }}</td>
            <td data-label="Pedido">{{ intent.order?.orderNumber ? '#' + intent.order.orderNumber : shortId(intent.orderId) }}</td>
            <td data-label="Método">{{ ({ nequi: 'Nequi', bank_transfer: 'Transferencia', cash: 'Efectivo' })[intent.method?.type] || intent.method?.type || '—' }}</td>
            <td data-label="Monto">{{ formatAmountWithCurrency(intent.amount, intent.currency) }}</td>
            <td data-label="Estado"><StatusPill :value="intent.status"/></td>
            <td data-label="Fecha">{{ formatDateTime(intent.createdAt) }}</td>
            <td>
              <div class="actions-row" v-if="canReview && reviewableStatuses.has(intent.status)">
                <button
                  class="btn btn-primary"
                  type="button"
                  :disabled="actionLoadingId === intent.id"
                  @click="confirmPayment(intent.id)"
                >
                  Confirmar
                </button>
                <button
                  class="btn btn-danger"
                  type="button"
                  :disabled="actionLoadingId === intent.id"
                  @click="rejectPayment(intent.id)"
                >
                  Rechazar
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div v-else class="empty-state">No hay pagos que coincidan con estos filtros.</div>
  </section>
</template>

<style scoped>
.nequi-settings { margin-bottom: 16px; }
.nequi-settings summary { cursor: pointer; font-weight: 600; }
.nequi-settings form { display: grid; gap: 16px; margin-top: 16px; }
</style>
