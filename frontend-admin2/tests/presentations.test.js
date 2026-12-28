import test from 'node:test'
import assert from 'node:assert/strict'
import { changes, presentationRow } from '../src/utils/presentations.js'

test('editing the second price sends only its ID and price, even with reservations', () => {
  const rows = ['a','b'].map(id => presentationRow({ id, price: 4000, onHand: 8, reserved: 3, availableStock: 5 }))
  assert.deepEqual(changes(rows, true, true), [])
  assert.equal(rows[1].onHand, 8)
  rows[1].price = 7000
  assert.deepEqual(changes(rows, true, true), [{ id: 'b', price: 7000 }])
})

test('stock follows the correct row and respects inventory permissions', () => {
  const row = presentationRow({ id: 'a', barcode: '0012', onHand: 7 })
  row.barcode = ''
  row.onHand = 0
  assert.deepEqual(changes([row], false, true), [{ id: 'a', barcode: '' }])
  assert.deepEqual(changes([row], true, true), [{ id: 'a', barcode: '', onHand: 0 }])
})

test('new presentation has its own price, label and physical quantity', () => {
  const row = { ...presentationRow(), label: '750 ml', sku: 'A-75', price: 25000, onHand: 6 }
  assert.deepEqual(JSON.parse(JSON.stringify(changes([row], true, true))), [
    { label: '750 ml', sku: 'A-75', price: 25000, onHand: 6, barcode: '', isActive: true },
  ])
})
