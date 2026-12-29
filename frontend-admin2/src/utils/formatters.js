export const formatCurrency = (amount, currency = 'COP') => {
  const code = currency || 'COP'
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: code,
    currencyDisplay: code === 'COP' ? 'symbol' : 'code',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(Number(amount || 0))
}

export const formatAmountWithCurrency = formatCurrency

export const formatDateTime = (value, locale = 'es-CO') => {
  if (!value) return '--'

  return new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))
}

export const shortId = (value, size = 8) => {
  if (!value) return '--'
  return String(value).slice(0, size)
}

const pickupDateTime = new Intl.DateTimeFormat('es-CO', {
  timeZone: 'America/Bogota', dateStyle: 'medium', timeStyle: 'short', hour12: true,
})
const pickupEndTime = new Intl.DateTimeFormat('es-CO', {
  timeZone: 'America/Bogota', timeStyle: 'short', hour12: true,
})
export const formatPickup = ({ pickupAt, pickupUntil }) =>
  pickupDateTime.format(new Date(pickupAt)) + (pickupUntil ? ' - ' + pickupEndTime.format(new Date(pickupUntil)) : '')
