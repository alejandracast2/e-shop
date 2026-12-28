export function deliveryFields(row, profile) {
  const extra = row?.extraJson
  return {
    recipient: extra?.recipient || profile?.fullName || profile?.name || '',
    phone: (extra?.phone || profile?.phone || '').replace(/[ ()-]/g, ''),
    address1: row?.address1 || '',
    address2: row?.address2 || '',
    neighborhood: extra?.neighborhood || '',
    instructions: extra?.instructions || '',
    city: ['Bucaramanga', 'Floridablanca'].includes(row?.city) ? row.city : '',
    state: 'Santander',
    country: 'Colombia',
    zip: row?.zip || '',
  }
}

export function defaultAddress(rows) {
  return rows.find(row => row.isDefault) || rows[0]
}

export function deliveryChange(profile, { id, form, label, remember, makeDefault }) {
  if (!remember) return null
  const row = profile.addresses?.find(item => item.id === id)
  if (id && !row) throw new Error('La dirección ya no está disponible. Elige otra dirección.')
  const isDefault = Boolean(row?.isDefault || makeDefault || !profile.addresses?.length)
  if (row) {
    const saved = deliveryFields(row, profile)
    if (Boolean(row.isDefault) === isDefault && Object.keys(saved).every(key => saved[key] === form[key])) {
      return null
    }
  }
  return {
    method: row ? 'PATCH' : 'POST',
    path: row ? '/' + row.id : '',
    body: {
      ...form,
      label: row?.label || label.trim() || form.address1.trim().slice(0, 80),
      isDefault,
    },
  }
}
