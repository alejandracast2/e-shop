<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'

import { billingFields, saveBillingChanges } from '../../lib/checkoutProfile'
import DeliveryFields from './DeliveryFields.vue'
import { changeAddress } from '../../lib/addresses'
import { defaultAddress, deliveryChange, deliveryFields } from '../../lib/checkoutDelivery'
import ProductPhoto from './ProductPhoto.vue'
import PickupPicker from './PickupPicker.vue'
import { pickupDay } from '../../lib/pickup'
import PickupInfo from './PickupInfo.vue'
import { storefrontEnvironment, storefrontRequest } from '../../lib/storefrontApi'
import { useStorefrontAuthStore } from '../../stores/storefrontAuth'
import { useStorefrontCartStore } from '../../stores/storefrontCart'
import { useStorefrontCheckoutStore } from '../../stores/storefrontCheckout'
import { useStorefrontPaymentsStore } from '../../stores/storefrontPayments'
import { useStorefrontUiStore } from '../../stores/storefrontUi'

const authStore = useStorefrontAuthStore()
const cartStore = useStorefrontCartStore()
const checkoutStore = useStorefrontCheckoutStore()
const paymentsStore = useStorefrontPaymentsStore()
const uiStore = useStorefrontUiStore()

const { checkoutModalOpen } = storeToRefs(uiStore)
const { cart, cartItems, subtotal, shipping: deliveryFee } = storeToRefs(cartStore)
const { checkoutResult, loading: checkoutLoading, error: checkoutError } = storeToRefs(checkoutStore)
const { paymentMethods, loadingMethods } = storeToRefs(paymentsStore)

const step = ref(1)
const panel = ref(null)
const copyStatus = ref('')
async function copyNequi() {
  const number = String(nequi.value?.nequiNumber || '')
  if (!number) return
  try {
    await navigator.clipboard.writeText(number)
    copyStatus.value = 'Número copiado'
  } catch {
    // Local Wi-Fi testing over HTTP may not expose the Clipboard API.
    const field = panel.value?.querySelector('.nequi-phone')
    if (!field) return
    const range = document.createRange()
    range.selectNodeContents(field)
    const selection = window.getSelection()
    selection.removeAllRanges()
    selection.addRange(range)
    copyStatus.value = 'Mantén pulsado el número para copiarlo'
    try {
      if (document.execCommand('copy')) copyStatus.value = 'Número copiado'
    } catch { /* The number stays selected for manual copying. */ }
  }
}
const personalForm = reactive({
  name: '',
  documentId: '',
  phone: '',
  birthDate: '',
})
const isLaCantina = storefrontEnvironment.storeSlug === 'la-cantina'
const pickup = ref(null)
const pickupError = ref(false)
const pickupLoading = ref(false)
const deliveryMethod = ref('delivery')
const collecting = computed(() => deliveryMethod.value === 'pickup' && pickup.value?.enabled)
const pickupDate = ref(pickupDay())
const pickupAt = ref('')
const slots = ref([])
const selectedSlot = computed(() => slots.value.find(slot => slot.start === pickupAt.value))
const pickupSummary = computed(() => ({
  ...pickup.value, pickupAt: pickupAt.value, pickupUntil: selectedSlot.value?.end,
}))
const slotsLoading = ref(false)
const slotsError = ref('')
const expiredSlot = ref(false)
let slotsRequest = 0

async function loadSlots() {
  const id = ++slotsRequest
  if (step.value === 3) return
  slots.value = []
  slotsError.value = ''
  slotsLoading.value = false
  if (!collecting.value || !pickupDate.value || pickupLoading.value || step.value !== 2) return
  slotsLoading.value = true
  try {
    const options = await storefrontRequest('/storefront/pickup/slots', {
      query: { date: pickupDate.value },
    })
    if (id !== slotsRequest) return
    slots.value = options
    if (!selectedSlot.value) pickupAt.value = ''
  } catch {
    if (id !== slotsRequest) return
    pickupAt.value = ''
    slotsError.value = 'No pudimos consultar las horas disponibles.'
  } finally {
    if (id === slotsRequest) slotsLoading.value = false
  }
}

watch(pickupDate, () => {
  pickupAt.value = ''
  expiredSlot.value = false
})
watch(pickupAt, value => {
  if (value) expiredSlot.value = false
})
watch([pickupDate, collecting, pickupLoading, step], loadSlots)

const shipping = computed(() => collecting.value ? 0 : deliveryFee.value)
const total = computed(() => subtotal.value + shipping.value)
let pickupRequest = 0

async function loadPickup() {
  if (!isLaCantina) return
  const id = ++pickupRequest
  pickupLoading.value = true
  pickupError.value = false
  try {
    const data = await storefrontRequest('/storefront/pickup')
    if (id !== pickupRequest) return
    pickup.value = data
    if (!data.enabled) deliveryMethod.value = 'delivery'
  } catch {
    if (id !== pickupRequest) return
    pickup.value = null
    deliveryMethod.value = 'delivery'
    pickupError.value = true
  } finally {
    if (id === pickupRequest) pickupLoading.value = false
  }
}

const addresses = computed(() => authStore.customerProfile?.addresses || [])
const selection = ref('')
const rememberDelivery = ref(true)
const makeDefault = ref(false)
const selectedAddress = computed(() => addresses.value.find(row => row.id === selection.value))
let initialDelivery = null
const label = ref('')
const saving = ref(false)
const deliveryError = ref('')
const deliveryForm = ref({
  address1: '',
  address2: '',
  city: '',
  state: isLaCantina ? 'Santander' : '',
  zip: '',
  country: 'Colombia',
})
const paymentMethod = ref('')
const methodNames = { nequi: 'Nequi', bank_transfer: 'Transferencia bancaria', cash: 'Efectivo' }
const profileError = ref('')
const loadingProfile = ref(false)
const completedOrder = computed(() => checkoutResult.value?.order)
const nequi = computed(() => {
  const method = checkoutResult.value?.paymentMethod ??
    paymentMethods.value.find(item => item.type === paymentMethod.value)
  return method?.type === 'nequi' ? method.configJson : null
})
const whatsappUrl = computed(() => {
  if (!nequi.value || !completedOrder.value) return ''
  const { orderNumber, totalAmount } = completedOrder.value
  const text = `Hola, envío el comprobante de mi pago por Nequi de ${formatCurrency(totalAmount)} COP para el pedido #${orderNumber}.`
  return `https://wa.me/57${nequi.value.whatsappNumber}?text=${encodeURIComponent(text)}`
})

const profileIsComplete = computed(() =>
  Boolean(authStore.customer?.isCheckoutProfileComplete),
)

watch([step, completedOrder], () => {
  panel.value?.scrollTo({ top: 0 })
  copyStatus.value = ''
}, { flush: 'post' })

watch(checkoutModalOpen, async (isOpen) => {
  if (!isOpen) return
  checkoutStore.resetCheckout()
  step.value = 1
  initialDelivery = null
  deliveryMethod.value = 'delivery'
  pickup.value = null
  pickupDate.value = pickupDay()
  pickupAt.value = ''
  void loadPickup()

  loadingProfile.value = true
  Object.assign(personalForm, billingFields())
  await authStore.restoreSession()
  if (authStore.isAuthenticated) {
    await authStore.loadCustomerProfile()
  }
  profileError.value = ''
  Object.assign(personalForm, billingFields(authStore.customerProfile || authStore.customer, authStore.user))
  loadingProfile.value = false

  const methods = await paymentsStore.loadPaymentMethods()
  paymentMethod.value = methods[0]?.type || ''
})

function selectAddress(id) {
  selection.value = id || ''
  const row = addresses.value.find(item => item.id === id)
  deliveryForm.value = deliveryFields(row, authStore.customerProfile || personalForm)
  initialDelivery = { ...deliveryForm.value }
  rememberDelivery.value = true
  makeDefault.value = !row || !!row.isDefault
  label.value = ''
  deliveryError.value = ''
}

function startDelivery() {
  if (isLaCantina) {
    if (!initialDelivery) {
      selectAddress(defaultAddress(addresses.value)?.id)
    } else {
      // Keep the delivery draft when returning from billing, including one-off edits.
      const updated = deliveryFields(selectedAddress.value, authStore.customerProfile)
      for (const key of ['recipient', 'phone']) {
        if (deliveryForm.value[key] === initialDelivery[key]) deliveryForm.value[key] = updated[key]
      }
      initialDelivery = updated
    }
  }
  step.value = 2
}

function formatCurrency(value) {
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  }).format(Number(value || 0))
}

function close() {
  if (checkoutLoading.value || saving.value) return
  uiStore.closeCheckoutModal()
}

function returnToCart() {
  uiStore.closeCheckoutModal()
  uiStore.openCart()
}

async function continueFromPersonalData() {
  if (saving.value || loadingProfile.value || authStore.loading) return
  profileError.value = ''
  saving.value = true
  try {
    if (!await saveBillingChanges(authStore, personalForm)) {
      profileError.value = authStore.error || 'No fue posible actualizar tus datos. Inténtalo de nuevo.'
      return
    }
    startDelivery()
  } finally {
    saving.value = false
  }
}

async function continueFromDelivery() {
  if (saving.value || pickupLoading.value) return
  if (collecting.value) {
    if (!selectedSlot.value) return
    if (Date.parse(pickupAt.value) <= Date.now()) {
      pickupAt.value = ''
      expiredSlot.value = true
      await loadSlots()
      return
    }
    step.value = 3
    return
  }
  if (isLaCantina) {
    saving.value = true
    deliveryError.value = ''
    try {
      const profile = authStore.customerProfile
      if (!profile) throw new Error('No pudimos cargar tus direcciones. Vuelve a facturación e inténtalo de nuevo.')
      const change = deliveryChange(profile, {
        id: selection.value, form: deliveryForm.value, label: label.value,
        remember: rememberDelivery.value, makeDefault: makeDefault.value,
      })
      if (change) {
        const id = await changeAddress(profile, change.method, change.path, change.body)
        selectAddress(id)
      }
    } catch (err) {
      deliveryError.value = err.message
      return
    } finally {
      saving.value = false
    }
  }
  step.value = 3
}

async function confirmOrder() {
  if (!cart.value?.id || !paymentMethod.value || checkoutLoading.value) return

  const response = await checkoutStore.confirmCheckout({
    cartId: cart.value.id,
    ...(collecting.value
      ? { deliveryMethod: 'pickup', pickupAddress: pickup.value.address, pickupAt: pickupAt.value }
      : { shippingAddress: { ...deliveryForm.value }, billingAddress: { ...deliveryForm.value } }),
    paymentMethod: paymentMethod.value,
  })
  if (!response) return

  cartStore.resetCart()
}
</script>

<template>
  <div v-if="checkoutModalOpen" class="checkout-layer" role="presentation" @click.self="close">
    <section ref="panel" class="checkout-modal" role="dialog" aria-modal="true" aria-label="Finalizar compra">
      <button class="checkout-close" type="button" aria-label="Cerrar checkout" @click="close">×</button>

      <div v-if="completedOrder" class="checkout-success">
        <span class="success-mark">✓</span>
        <h2>Pedido #{{ completedOrder.orderNumber }} creado</h2>
        <PickupInfo v-if="collecting" :pickup="pickupSummary" />
        <template v-if="nequi">
          <strong class="pending">Pago pendiente de validación</strong>
          <div class="nequi-info">
            <p>Transfiere <strong>{{ formatCurrency(completedOrder.totalAmount) }} COP</strong> al Nequi</p>
            <strong class="nequi-phone">{{ nequi.nequiNumber }}</strong>
              <button type="button" class="copy-number" @click="copyNequi">Copiar número</button>
              <small v-if="copyStatus" role="status">{{ copyStatus }}</small>
          </div>
          <p>Envía el comprobante de pago al WhatsApp <strong>{{ nequi.whatsappNumber }}</strong>
            con el número de pedido <strong>#{{ completedOrder.orderNumber }}</strong>.
            {{ collecting ? 'Consulta el estado de la recogida en Mis pedidos.' : 'Cuando confirmemos el pago, enviaremos tus productos.' }}</p>
          <a class="whatsapp" :href="whatsappUrl" target="_blank" rel="noopener noreferrer">Abrir WhatsApp</a>
          <small>El mensaje incluye tu pedido y el total. Adjunta el comprobante antes de enviarlo.</small>
        </template>
        <p v-else>Sigue las instrucciones de pago para completar tu compra.</p>
        <RouterLink class="my-orders" :to="{ name: 'orders' }" @click="close">Ver mis pedidos</RouterLink>
        <button class="secondary-button" type="button" @click="close">Cerrar</button>
      </div>

      <template v-else>
        <header class="checkout-progress" aria-label="Progreso de compra">
          <div :class="{ active: step >= 1 }"><span>1</span><strong>Datos personales</strong></div>
          <i :class="{ active: step >= 2 }" />
          <div :class="{ active: step >= 2 }"><span>2</span><strong>Datos de entrega</strong></div>
          <i :class="{ active: step >= 3 }" />
          <div :class="{ active: step >= 3 }"><span>3</span><strong>Pago</strong></div>
        </header>

        <div class="mobile-total"><span>Total del pedido</span><strong>{{ formatCurrency(total) }}</strong></div>
        <div class="checkout-content">
          <main class="checkout-main">
            <button class="back-link" type="button" :disabled="saving" @click="returnToCart">← Volver al carrito</button>

            <form v-if="step === 1" class="checkout-card" @submit.prevent="continueFromPersonalData">
              <h2>Datos de facturación</h2>
              <p class="account-email">Correo: <strong>{{ authStore.user?.email }}</strong></p>
              <p v-if="loadingProfile" role="status">Cargando tus datos…</p>
              <p v-else-if="!profileIsComplete" class="checkout-alert">
                Completa fecha de nacimiento y cédula para continuar con una compra de licor.
              </p>
              <p v-if="profileError" role="alert" class="form-error">{{ profileError }}</p>
              <fieldset class="field-grid billing-fields" :disabled="loadingProfile || saving">
                <label>Nombre completo
                  <input v-model.trim="personalForm.name" required placeholder="Nombre y apellidos" />
                </label>
                <label>Cédula de ciudadanía
                  <input v-model.trim="personalForm.documentId" inputmode="numeric" required placeholder="Número de documento" />
                </label>
                <label>Teléfono / móvil
                  <input v-model.trim="personalForm.phone" type="tel" maxlength="40" autocomplete="billing tel" required placeholder="300 000 0000" />
                </label>
                <label>Fecha de nacimiento
                  <input v-model="personalForm.birthDate" type="date" required />
                </label>
              </fieldset>
              <button class="primary-button" :disabled="loadingProfile || saving || authStore.loading" type="submit">
                {{ saving ? 'Guardando…' : 'Continuar con entrega' }}
              </button>
            </form>

            <form v-else-if="step === 2" class="checkout-card" @submit.prevent="continueFromDelivery">
              <h2>Datos de entrega</h2>
              <p v-if="pickupLoading" role="status">Consultando opciones de entrega…</p>
              <p v-else-if="pickupError" role="alert">No pudimos consultar la recogida.
                <button type="button" class="back-link" @click="loadPickup">Reintentar</button>
              </p>
              <fieldset v-else-if="pickup?.enabled" class="methods" :disabled="saving" aria-label="Método de entrega">
                <label><input v-model="deliveryMethod" type="radio" value="delivery" name="delivery">
                  <span>A domicilio<small>{{ deliveryFee ? formatCurrency(deliveryFee) : 'Gratis' }}</small></span>
                </label>
                <label><input v-model="deliveryMethod" type="radio" value="pickup" name="delivery">
                  <span>Recoger en tienda<small>Gratis</small></span>
                </label>
              </fieldset>
              <template v-if="collecting">
                <div class="pickup-location">
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/>
                    <circle cx="12" cy="10" r="3"/>
                  </svg>
                  <strong>{{ pickup.address }}</strong>
                  <small>Hora de Colombia</small>
                </div>
                <PickupPicker v-model:date="pickupDate" v-model:selected="pickupAt"
                  :slots="slots" :loading="slotsLoading || pickupLoading" />
                <p v-if="expiredSlot && slots.length" role="alert">La hora elegida ya pasó. Selecciona otra hora.</p>
                <p v-if="slotsError" role="alert">{{ slotsError }}
                  <button class="back-link" type="button" @click="loadSlots">Reintentar</button>
                </p>
                <p v-else-if="pickupDate && !pickupLoading && !slotsLoading && !slots.length" role="status">
                  No hay horarios disponibles para esta fecha. Elige otro día.
                </p>
                <details class="pickup-details">
                  <summary>Ver horario de la tienda</summary>
                  <PickupInfo :pickup="pickup" />
                </details>
              </template>
              <fieldset v-else-if="isLaCantina" class="delivery-options" :disabled="saving">
                <label v-if="addresses.length" class="payment-select">Dirección de entrega
                  <select :value="selection" @change="selectAddress($event.target.value)">
                    <option v-for="row in addresses" :key="row.id" :value="row.id">
                      {{ row.label || row.address1 }} · {{ row.city }} {{ row.isDefault ? '(Predeterminada)' : '' }}
                    </option>
                    <option value="">+ Usar otra dirección</option>
                  </select>
                </label>
                <DeliveryFields v-model="deliveryForm" />
                <div class="remember-delivery">
                  <label>
                    <input v-model="rememberDelivery" type="checkbox" />
                    {{ selection ? 'Guardar los cambios en esta dirección' : 'Guardar esta dirección en mi cuenta' }}
                  </label>
                  <small v-if="!rememberDelivery">Los datos de entrega se usarán solo para este pedido.</small>
                  <template v-else>
                    <label v-if="addresses.length && !selectedAddress?.isDefault">
                      <input v-model="makeDefault" type="checkbox" /> Usar como predeterminada en próximas compras
                    </label>
                    <div v-if="!selection" class="field-grid">
                      <label class="field-wide">Nombre de la dirección (opcional)
                        <input v-model.trim="label" maxlength="80" placeholder="Casa, trabajo u otro" />
                      </label>
                    </div>
                    <small>Se guardará en Mis direcciones al continuar al pago.</small>
                  </template>
                </div>
                <p v-if="deliveryError" role="alert">{{ deliveryError }}</p>
              </fieldset>
              <div v-else class="field-grid">
                <label class="field-wide">Dirección <input v-model.trim="deliveryForm.address1" required placeholder="Calle, carrera y número" /></label>
                <label>Complemento (opcional) <input v-model.trim="deliveryForm.address2" placeholder="Apartamento, torre, etc." /></label>
                <label>Departamento <input v-model.trim="deliveryForm.state" required /></label>
                <label>Ciudad <input v-model.trim="deliveryForm.city" required /></label>
                <label>Código postal <input v-model.trim="deliveryForm.zip" autocomplete="postal-code" maxlength="20" required /></label>
                <label>País <input v-model.trim="deliveryForm.country" required /></label>
              </div>
              <div class="checkout-actions">
                <button class="secondary-button" type="button" :disabled="saving" @click="step = 1">Atrás</button>
                <button class="primary-button" type="submit" :disabled="saving || pickupLoading || (collecting && !selectedSlot)">{{ saving ? 'Guardando…' : 'Continuar al pago' }}</button>
              </div>
            </form>

            <section v-else class="checkout-card">
              <h2>Pago</h2>
              <PickupInfo v-if="collecting" :pickup="pickupSummary" />
              <p v-else-if="isLaCantina"><strong>Entrega para {{ deliveryForm.recipient }}</strong><br />
                {{ [deliveryForm.address1, deliveryForm.address2, deliveryForm.neighborhood, deliveryForm.city].filter(Boolean).join(', ') }}
              </p>
              <p v-if="paymentMethods.length">El pedido se crea al confirmar.</p>
              <label class="payment-select">Método de pago
                <strong v-if="paymentMethods.length === 1 && !loadingMethods">{{ methodNames[paymentMethod] || paymentMethod }}</strong>
                <select v-else v-model="paymentMethod" :disabled="loadingMethods || checkoutLoading">
                  <option v-for="method in paymentMethods" :key="method.id" :value="method.type">
                    {{ methodNames[method.type] || method.type.replaceAll('_', ' ') }}
                  </option>
                  <option v-if="!paymentMethods.length" value="" disabled>{{ loadingMethods ? 'Cargando…' : 'Sin métodos disponibles' }}</option>
                </select>
              </label>
              <div v-if="nequi" class="nequi-info" aria-live="polite">
                <span>Nequi de La Cantina</span>
                <strong class="nequi-phone">{{ nequi.nequiNumber }}</strong>
              <button type="button" class="copy-number" @click="copyNequi">Copiar número</button>
              <small v-if="copyStatus" role="status">{{ copyStatus }}</small>
                <p>Confirma el pedido antes de transferir. Después, envía el comprobante y el número de pedido al WhatsApp <strong>{{ nequi.whatsappNumber }}</strong> para que validemos el pago.</p>
              </div>
              <p v-if="paymentsStore.methodsError" class="form-error">{{ paymentsStore.methodsError }}</p>
              <p v-if="checkoutError" class="form-error">{{ checkoutError }}</p>
              <div class="checkout-actions">
                <button class="secondary-button" type="button"  :disabled="checkoutLoading" @click="step = 2; loadPickup()">Atrás</button>
                <button class="primary-button" :disabled="checkoutLoading || loadingMethods || !paymentMethod" type="button" @click="confirmOrder">
                  {{ checkoutLoading ? 'Creando pedido…' : 'Confirmar pedido' }}
                </button>
              </div>
            </section>
          </main>

          <aside class="checkout-summary">
            <h2>Resumen de la compra</h2>
            <div class="summary-items">
              <article v-for="item in cartItems" :key="item.id" class="summary-product">
                <div class="summary-image" aria-hidden="true">
                  <ProductPhoto :product="item" thumbnail />
                </div>
                <div>
                  <strong>{{ item.title }} {{ item.presentation }}</strong>
                  <span>{{ item.quantity }} {{ item.quantity === 1 ? 'unidad' : 'unidades' }}</span>
                  <b>{{ formatCurrency(item.unitPrice * item.quantity) }}</b>
                </div>
              </article>
            </div>
            <div class="summary-line"><span>Subtotal</span><strong>{{ formatCurrency(subtotal) }}</strong></div>
            <div class="summary-line"><span>{{ collecting ? 'Recogida en tienda' : 'Gastos de envío' }}</span><strong>{{ shipping ? formatCurrency(shipping) : 'Gratis' }}</strong></div>
            <div class="summary-line summary-total"><span>Total</span><strong>{{ formatCurrency(total) }}</strong></div>
          </aside>
        </div>
      </template>
    </section>
  </div>
</template>

<style scoped>
.pickup-location { display:flex; flex-wrap:wrap; align-items:center; gap:6px 9px; padding:12px 14px; background:var(--bone-4); border-radius:12px; color:var(--ink); font-size:14px }
.pickup-location svg { width:20px; height:20px; stroke:var(--wine); stroke-width:1.8; fill:none }
.pickup-location strong { overflow-wrap:anywhere }
.pickup-location small { margin-left:auto; color:var(--text-secondary); font-size:12px }
.pickup-details { border-top:1px solid var(--line); padding-top:14px }
.pickup-details summary { cursor:pointer; color:var(--text-brand); font-size:14px; font-weight:700 }
.pickup-details[open] summary { margin-bottom:10px }
.methods { border:0; padding:0; margin:0; display:grid; grid-template-columns:1fr 1fr; gap:10px; min-width:0 }
.methods label { display:flex; gap:9px; align-items:center; border:1px solid var(--line); border-radius:12px; padding:13px; font-weight:700; cursor:pointer; font-size:14px }
.methods input { accent-color:var(--wine); margin:0 }
.methods small { display:block; margin-top:4px; font-weight:500 }
.methods label:has(:checked) { border-color:var(--wine); color:var(--wine); background:var(--wine-wash) }
@media(max-width:480px) { .methods { grid-template-columns:1fr } }

.billing-fields { border: 0; margin: 0; padding: 0; min-width: 0; }
.checkout-layer { position: fixed; inset: 0; z-index: 180; display: grid; place-items: center; padding: 24px; background: rgba(14, 12, 11, .66); }
.checkout-modal { width: min(1180px, 100%); max-height: min(94dvh, 850px); overflow: auto; position: relative; background: #fff; color: var(--text-primary); box-shadow: 0 30px 80px rgba(0,0,0,.3); }
.checkout-close { position: absolute; top: 14px; right: 16px; z-index: 1; width: 38px; height: 38px; border: 0; border-radius: 50%; background: #efefef; color: var(--text-primary); font-size: 30px; line-height: 1; }
.checkout-progress { display: flex; align-items: flex-start; justify-content: center; gap: 10px; padding: 23px 74px; border-bottom: 1px solid #f0eeee; }
.checkout-progress div { display: grid; justify-items: center; gap: 7px; min-width: 130px; color: var(--text-secondary); font-size: 12px; font-weight: 800; }
.checkout-progress span { display: grid; width: 34px; height: 34px; place-items: center; border-radius: 50%; background: #eff0f1; }
.checkout-progress div.active { color: var(--text-primary); }
.checkout-progress div.active span { background: var(--wine); }
.checkout-progress i { width: min(135px, 15vw); height: 3px; margin-top: 15px; background: #ececec; }
.checkout-progress i.active { background: var(--wine); }
.checkout-content { display: grid; grid-template-columns: minmax(0, 1.32fr) minmax(290px, .78fr); gap: 42px; padding: 42px 58px 58px; }
.checkout-main { min-width: 0; }
.back-link { border: 0; background: transparent; color: var(--text-brand); font-weight: 800; text-decoration: underline; }
.checkout-card { display: grid; gap: 20px; margin-top: 17px; padding: 28px; border: 1px solid #dedbd8; border-radius: 18px; }
.checkout-card h2, .checkout-summary h2 { margin: 0; font-size: 18px; letter-spacing: .04em; text-transform: uppercase; }
.checkout-card > p { margin: 0; color: var(--text-secondary); line-height: 1.5; }
.account-email { font-size: 14px; }
.checkout-alert { border-radius: 10px; padding: 11px 13px; background: var(--wine-wash); color: var(--text-brand-dark) !important; font-size: 13px; }
.delivery-options { border:0; min-width:0; margin:0; padding:0; font-size:14px; }
.delivery-options input[type=checkbox] { accent-color:var(--wine); }
.remember-delivery { display:grid; gap:10px; margin-top:18px; padding-top:14px; border-top:1px solid #ddd; }
.remember-delivery > label { display:flex; gap:8px; align-items:center; cursor:pointer; }
.remember-delivery input[type=checkbox] { width:17px; height:17px; flex:none; margin:0; }
.remember-delivery small { color:var(--text-secondary); }
.field-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 17px 12px; }
.field-grid label, .payment-select { display: grid; gap: 7px; color: var(--text-secondary); font-size: 13px; }
.field-grid input, .field-grid select, .payment-select select { width: 100%; min-height: 46px; border: 1px solid #ccc8c4; border-radius: 8px; padding: 11px 14px; background: #fff; color: var(--text-primary); font: inherit; outline: none; }
.field-grid input:focus, .field-grid select:focus, .payment-select select:focus { border-color: var(--wine); box-shadow: 0 0 0 3px rgba(0, 61, 165, .18); }
.field-wide { grid-column: 1 / -1; }
.field-grid small { font-size: 11px; }
.primary-button, .secondary-button { min-height: 47px; padding: 12px 20px; border-radius: 8px; font: inherit; font-size: 14px; font-weight: 800; }
.primary-button { border: 0; background: var(--text-accent); color: var(--ink); }
.primary-button:disabled { opacity: .6; cursor: not-allowed; }
.secondary-button { border: 1px solid #d5d0cc; background: #fff; color: var(--text-primary); }
.checkout-actions { display: flex; justify-content: flex-end; gap: 10px; }
.form-error { padding: 10px 12px; border-radius: 10px; background: #fff0f0; color: var(--text-brand-dark) !important; font-size: 13px; }
.checkout-summary { align-self: start; display: grid; gap: 17px; padding-top: 44px; }
.summary-product { display: grid; grid-template-columns: 72px 1fr; gap: 13px; align-items: center; }
.summary-image { width: 72px; height: 72px; display: grid; place-items: center; overflow: hidden; border-radius: 12px; background: #f6f5f4; color: var(--text-secondary); font-weight: 800; }
.summary-items { display:grid; gap:14px; min-width:0; overflow-wrap:anywhere }
.summary-product div:last-child { display: grid; gap: 2px; font-size: 13px; }
.summary-product strong { line-height: 1.35; }
.summary-product span { color: var(--text-secondary); }
.summary-product b { font-size: 14px; }
.summary-line { display: flex; justify-content: space-between; gap: 18px; color: var(--text-primary); font-size: 14px; }
.summary-total { margin-top: 2px; padding-top: 15px; border-top: 1px solid #dedbd8; color: var(--text-primary); font-size: 20px; font-weight: 800; }
.checkout-success { display: grid; justify-items: center; gap: 14px; padding: 52px 20px 32px; text-align: center; }
.checkout-success h2, .checkout-success p { margin: 0; }
.checkout-success p { max-width: 420px; color: var(--text-secondary); line-height: 1.6; }
.nequi-info { display: grid; gap: 8px; background: #f9f4fa; border: 1px solid #ebdeed; border-radius: 16px; padding: 18px; width: 100%; max-width: 460px; color: #351435; line-height: 1.5; }
.nequi-info p { margin: 0; font-size: 14px; }
.nequi-phone { font-size: 24px; letter-spacing: .04em; user-select: all; }
.my-orders { color: var(--wine); font-weight: 700; }
.pending { background: #fff2d6; color: #78510d; padding: 6px 12px; border-radius: 20px; font-size: 13px; }
.whatsapp { background: #126746; color: white; border-radius: 28px; padding: 14px 26px; font-weight: 700; text-decoration: none; }
.whatsapp:hover { background: #0b5035; }
.checkout-success small { max-width: 340px; line-height: 1.5; }
.success-mark { display: grid; width: 60px; height: 60px; place-items: center; border-radius: 50%; background: var(--wine); color: var(--text-on-dark); font-size: 32px; font-weight: 800; }
@media (max-width: 800px) { .checkout-layer { padding: 0; } .checkout-modal { min-height: 100dvh; max-height: 100dvh; } .checkout-progress { padding: 20px 38px; gap: 4px; } .checkout-progress div { min-width: 74px; font-size: 10px; text-align: center; } .checkout-progress i { width: 10vw; } .checkout-content { grid-template-columns: 1fr; gap: 22px; padding: 28px 20px 40px; } .checkout-summary { padding-top: 0; } }
@media (max-width: 480px) { .field-grid { grid-template-columns: 1fr; } .field-wide { grid-column: auto; } .checkout-progress { padding-left: 22px; padding-right: 48px; } .checkout-progress div { min-width: 65px; } .checkout-progress strong { max-width: 70px; } }

.mobile-total { display:none }
.copy-number { color:var(--wine-2); background:white; border-radius:22px; border:1px solid var(--line); min-height:44px; font-weight:800; padding:8px 15px }
.checkout-progress div.active span { color:white }
@media(max-width:900px){
  .checkout-layer { padding:0; grid-template-columns:minmax(0,1fr) }
  .checkout-modal { height:100dvh; max-height:100dvh; padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom); overscroll-behavior:contain; scroll-padding:70px 0 90px; overflow-wrap:anywhere }
  .checkout-progress { padding:16px 52px 14px 12px; gap:5px }
  .checkout-progress div { min-width:0; width:76px; text-align:center; font-size:11px }
  .checkout-progress i { width:7vw; flex-shrink:1 }
  .checkout-close { top:calc(10px + env(safe-area-inset-top)); right:8px; width:42px; height:42px }
  .mobile-total { display:flex; justify-content:space-between; align-items:center; padding:12px 16px; background:var(--bone-2); color:var(--wine-2); position:sticky; top:0; z-index:2 }
  .checkout-content { grid-template-columns:minmax(0,1fr); gap:22px; padding:14px 14px 28px }
  .checkout-card,.checkout-success,.checkout-summary,.payment-select,.field-grid label { grid-template-columns:minmax(0,1fr); min-width:0 }
  .checkout-card { padding:16px; gap:16px; margin-top:10px }
  .checkout-summary { display:contents }
  .checkout-summary h2 { order:-2; font-size:14px }
  .summary-items { order:-1; display:flex; overflow-x:auto; scroll-snap-type:x proximity; margin-block:-10px; padding-bottom:6px; gap:12px }
  .summary-product { flex:0 0 min(86%,300px); scroll-snap-align:start; border:1px solid var(--line); border-radius:12px; padding:8px }
  .summary-product:only-child { flex-basis:100% }
  .checkout-actions { flex-wrap:wrap; gap:8px }
  .checkout-actions button { padding:10px 12px; font-size:13px }
  .checkout-actions .primary-button { flex:1 }
  .back-link { min-height:40px }
  .checkout-success { padding:60px 16px 26px }
  .checkout-success .whatsapp { width:100%; max-width:420px }
  .nequi-info { padding:14px; min-width:0 }
  .summary-product { grid-template-columns:60px minmax(0,1fr) }
  .summary-image { width:60px; height:60px }
}

</style>
