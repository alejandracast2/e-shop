import { calculateDiscountedPrice } from '../utils/productTags.js'

// La Cantina's seeded SKUs end in the volume in ml. Other stores may use arbitrary codes.
export function presentationLabel(variant) {
  const attr = variant?.attributes?.find(a => a.attributeDefinition?.code === 'presentacion')
  const sku = variant?.sku || ''
  const volume = sku.match(/^LC-.+-(\d+)$/i)
  return variant?.presentation || variant?.label || attr?.valueOption?.value || attr?.valueText || (volume ? volume[1] + ' ml' : sku || 'Unidad')
}

export function productOptions(product, tags) {
  return (product.variants || []).filter(v => v.isActive !== false).map(v => {
    const basePrice = Number(v.price || 0)
    const stock = Math.max(0, Number(v.availableStock || 0))
    return {
      variantId: v.id, presentation: presentationLabel(v), stock, available: stock > 0,
      basePrice, price: calculateDiscountedPrice(basePrice, tags),
      stockLabel: stock > 0 ? (stock === 1 ? 'Última unidad' : stock + ' disponibles') : 'Agotado',
    }
  })
}

export function matchOptions(product, { size, min, max }) {
  if (!size && !min && !max) return product
  const options = product.options.filter(v =>
    (!size || v.presentation === size) && (!min || v.price >= Number(min)) && (!max || v.price <= Number(max)))
  if (!options.length) return null
  return { ...product, options, ...(options.find(v => v.available) || options[0]) }
}
