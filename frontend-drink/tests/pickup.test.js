import test from 'node:test'
import assert from 'node:assert/strict'
import { pickupDay, pickupSchedule, pickupTime } from '../src/lib/pickup.js'

test('shows overnight shifts under their opening day and groups equal days', () => {
  const hours = Array.from({ length: 7 }, (_, i) => ({ closed: i === 0, open: '10:00', close: '02:00' }))
  assert.deepEqual(pickupSchedule(hours), [
    { days: 'Lunes', time: 'Cerrado' },
    { days: 'Martes a domingo', time: '10:00 a. m. – 2:00 a. m. del día siguiente' },
  ])
})

test('separates exceptions and formats noon and midnight', () => {
  const hours = [
    { open: '12:00', close: '18:30' },
    { open: '12:00', close: '00:00' },
    { open: '12:00', close: '18:30' },
  ]
  assert.deepEqual(pickupSchedule(hours).map(row => row.time), [
    '12:00 p. m. – 6:30 p. m.', '12:00 p. m. – 12:00 a. m. del día siguiente', '12:00 p. m. – 6:30 p. m.',
  ])
})

test('uses the Colombian day and time regardless of device timezone', () => {
  const date = new Date('2026-12-29T04:45:00Z')
  assert.equal(pickupDay(date), '2026-12-28')
  assert.match(pickupTime.format(date), /11:45/)
})

test('day cards cross month and year boundaries in Colombia', async () => {
  const { pickupCard, windowTime } = await import('../src/lib/pickup.js')
  assert.deepEqual(pickupCard('2026-12-28'), {
    date: '2026-12-28', short: 'lun', number: 28, label: 'lunes, 28 de dic',
  })
  assert.equal(pickupCard('2026-12-31', 1).date, '2027-01-01')
  assert.equal(windowTime('2026-12-28T13:59:00-05:00'), '01:59 p. m.')
  assert.equal(windowTime('2026-12-28T00:00:00-05:00'), '12:00 a. m.')
})
