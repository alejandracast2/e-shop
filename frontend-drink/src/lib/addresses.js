import { storefrontRequest } from './storefrontApi'

export { deliveryFields } from './checkoutDelivery'

export async function changeAddress(profile, method, path, body) {
  const result = await storefrontRequest('/storefront/addresses' + path, { method, body })
  profile.addresses = result.addresses
  return result.id
}
