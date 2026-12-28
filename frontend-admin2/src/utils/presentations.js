export function presentationName(variant) {
  const attr = variant.attributes?.find(a => a.attributeDefinition?.code === 'presentacion')
  const ml = variant.sku?.match(/^LC-.+-(\d+)$/i)?.[1]
  return attr?.valueOption?.value || attr?.valueText || (ml ? ml + ' ml' : '')
}

export function presentationRow(variant = {}) {
  const fields = {
    label: presentationName(variant),
    sku: variant.sku || '',
    barcode: variant.barcode || '',
    price: variant.price ?? '',
    onHand: variant.onHand ?? 0,
    isActive: variant.isActive !== false,
  }
  return { ...fields, id: variant.id, reserved: variant.reserved || 0, initial: variant.id ? fields : {} }
}

export function changes(rows, canManageInventory, hasLabels) {
  const result = []
  for (const row of rows) {
    const fields = ['sku', 'barcode', 'price', 'isActive']
    if (canManageInventory && (row.id || row.onHand)) fields.push('onHand')
    if (hasLabels && row.label) fields.push('label')
    const patch = {}
    for (const key of fields) {
      if (row[key] !== row.initial[key]) patch[key] = row[key]
    }
    if (Object.keys(patch).length) result.push({ id: row.id, ...patch })
  }
  return result
}
