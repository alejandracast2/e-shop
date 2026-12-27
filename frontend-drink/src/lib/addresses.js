import { storefrontRequest } from './storefrontApi'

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

export async function changeAddress(profile, method, path, body) {
  const result = await storefrontRequest('/storefront/addresses' + path, { method, body })
  profile.addresses = result.addresses
  return result.id
}
