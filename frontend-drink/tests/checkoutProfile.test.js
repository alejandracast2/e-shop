import { test } from 'node:test'
import assert from 'node:assert/strict'
import { billingFields, saveBillingChanges } from '../src/lib/checkoutProfile.js'

const profile = {
  fullName: 'Compra de prueba', documentId: '123456', birthDate: '1990-06-01',
  isCheckoutProfileComplete: true,
}

test('a verified customer can add a missing phone and reuse it on the next purchase', async () => {
  let writes = 0
  let stored = profile
  const auth = {
    customerProfile: profile,
    async completeAgeProfile(data) {
      writes++
      stored = { ...stored, phone: data.phone }
      this.customerProfile = null
      return { customer: { phone: data.phone } }
    },
    async loadCustomerProfile() {
      this.customerProfile = stored
      return stored
    },
  }
  const fields = billingFields(profile)
  fields.phone = '300 000 0000'
  assert.equal(await saveBillingChanges(auth, fields), true)
  const nextPurchase = billingFields(auth.customerProfile)
  assert.equal(nextPurchase.phone, fields.phone)
  assert.equal(await saveBillingChanges(auth, nextPurchase), true)
  assert.equal(writes, 1)
  nextPurchase.phone = '300 000 0001'
  assert.equal(await saveBillingChanges(auth, nextPurchase), true)
  assert.equal(auth.customerProfile.phone, nextPurchase.phone)
  assert.equal(writes, 2)
})

test('failed changes keep the customer on the billing step', async () => {
  const auth = { customerProfile: profile, completeAgeProfile: async () => null }
  assert.equal(await saveBillingChanges(auth, { ...billingFields(profile), name: 'Otro nombre' }), false)
})

test('age confirmation is still required when the profile is incomplete', async () => {
  const incomplete = { ...profile, isCheckoutProfileComplete: false }
  let called = false
  const auth = { customerProfile: incomplete, completeAgeProfile: async () => { called = true } }
  assert.equal(await saveBillingChanges(auth, billingFields(incomplete)), false)
  assert.equal(called, true)
})
