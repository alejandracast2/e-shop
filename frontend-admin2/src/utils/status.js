export const labels = {
  active: 'Activo', draft: 'Borrador', archived: 'Archivado',
  pending_payment: 'Pendiente de pago', paid: 'Pagado', processing: 'En preparación',
  fulfilled: 'Completado', cancelled: 'Cancelado', refunded: 'Reembolsado',
  unpaid: 'Sin pagar', pending: 'Pendiente', failed: 'Fallido', submitted: 'En revisión',
  rejected: 'Rechazado', confirmed: 'Confirmado', unfulfilled: 'Sin preparar',
  partial: 'Parcial', shipped: 'Enviado', delivered: 'Entregado',
}
export const statusLabel = key => labels[key] || key || '—'
export const orderStatuses = ['pending_payment','paid','processing','fulfilled','cancelled','refunded']
export const normalize = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim()
export const lowStock = product => product.status === 'active' &&
  product.variants?.some(v => v.isActive !== false && v.availableStock != null && Number(v.availableStock) < 5)
