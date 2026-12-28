import test from 'node:test'
import assert from 'node:assert/strict'
import { deliveryChange, deliveryFields, defaultAddress } from '../src/lib/checkoutDelivery.js'

const profile = { fullName: 'Cliente', phone: '300 000 0000', addresses: [] }
const form = { ...deliveryFields(null, profile), city: 'Bucaramanga', address1: 'Calle 1',
  address2: 'Apto 2', neighborhood: 'Centro', instructions: 'Portería', zip: '680001' }
const row = { id: 'a', label: 'Casa', isDefault: true, ...form, extraJson: {
  recipient: 'Otra persona', phone: '3010000000', neighborhood: form.neighborhood, instructions: form.instructions,
} }
const account = { ...profile, addresses: [row] }

test('first delivery gets a default address without requiring an alias', () => {
  const change = deliveryChange(profile, { form, label: '', remember: true })
  assert.equal(change.method, 'POST')
  assert.deepEqual(change.body, { ...form, label: form.address1, isDefault: true })
  assert.equal(change.body.phone, '3000000000')
})

test('repeat checkout uses the default address with its own recipient and skips redundant writes', () => {
  const saved = defaultAddress([{ id: 'b' }, row])
  const fields = deliveryFields(saved, profile)
  assert.deepEqual(fields, { ...form, phone: '3010000000', recipient: 'Otra persona' })
  assert.equal(deliveryChange(account, { id: saved.id, form: fields, remember: true }), null)
})

test('edits update the selected address in place and preserve its name', () => {
  const fields = { ...deliveryFields(row, profile), phone: '3020000000', instructions: 'Llamar' }
  assert.deepEqual(deliveryChange(account, { id: row.id, form: fields, remember: true }), {
    method: 'PATCH', path: '/a', body: { ...fields, label: 'Casa', isDefault: true },
  })
})

test('one-off deliveries do not create or edit an address', () => {
  for (const id of ['', row.id]) assert.equal(deliveryChange(account, { id, form, remember: false }), null)
})

test('additional address can be saved without changing the default', () => {
  const change = deliveryChange(account, { form, remember: true, label: 'Trabajo', makeDefault: false })
  assert.equal(change.body.isDefault, false)
  assert.equal(change.body.label, 'Trabajo')
})
